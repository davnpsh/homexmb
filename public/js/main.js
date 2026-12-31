// Boots the MaXMB XMB cross for the HomeXMB TOML service dashboard.
// No boot animation, no login, no backend beyond the TOML config.

import { Input } from "./api.js";
import { Keybinds } from "./keybinds.js";
import { AudioManager } from "./audio.js";
import { WaveBackground, BG_COLORS, bgColorByHex } from "./wave.js";
import { InfoBox } from "./clock.js";
import { Xmb } from "./xmb.js";
import { SideMenu } from "./sidemenu.js";
import { Drawer } from "./drawer.js";
import { startMarquees } from "./marquee.js";
import { iconSrc } from "./icons.js";
import { refreshIconShading, preShadeSources } from "./iconstyle.js";

// Map a category name to a PS3 / MaXMB XMB icon.
// A category may also set `icon` explicitly (a MaXMB icon filename, or
// "url:..." / "cust:..." like MaXMB's custom section pictures).
const CATEGORY_ICONS = [
  [/media|video|movie|film|tv|stream/i, "icon_video.png"],
  [/music|audio|sound/i, "icon_music.png"],
  [/photo|image|picture|gallery/i, "icon_photo.png"],
  [/game|play/i, "icon_game.png"],
  [/network|vpn|dns|web|cloud|proxy/i, "icon_network.png"],
  [/home|house|iot|automation|smart/i, "icon_user.png"],
  [/monitor|metric|stat|health|uptime|search/i, "icon_mediaserver_search.png"],
  [/secur|auth|firewall|protect|block/i, "icon_security_setting.png"],
  [/dev|code|git|tool/i, "icon_setting.png"],
  [/stor|file|backup|drive|sync|savedata/i, "icon_vmc.png"],
  [/productiv|doc|wiki|note|rss|office/i, "icon_accountmanage.png"],
  [/friend|user|people|social/i, "icon_friend.png"],
];

function categoryIcon(name, explicit) {
  if (explicit) return explicit;
  const match = CATEGORY_ICONS.find(([re]) => re.test(String(name || "")));
  return match ? match[1] : "tex_sysconf.png";
}

function serviceIcon(slug) {
  if (!slug) return "icon_onlinemanual.png";
  const s = String(slug);
  // "xmb:<name>" picks a PS3 system icon: the name is shorthand for
  // icon_<name>.png (only those exist), e.g. "xmb:music".
  if (s.startsWith("xmb:")) {
    const name = s.slice(4);
    return /^[a-z0-9_]+$/i.test(name) ? `icon_${name}.png` : "icon_onlinemanual.png";
  }
  // Simple Icons white logo served from our own origin (see /icons/:slug.svg in
  // main.ts), shaded into MaXMB's glass icon style.
  return `cust:s+c:/icons/${encodeURIComponent(s)}.svg`;
}

const BG_COLOR_KEY = "homelsp.bgColor";

function loadBgColor() {
  try {
    const v = localStorage.getItem(BG_COLOR_KEY);
    return v && (v === "auto" || bgColorByHex(v)) ? v : "auto";
  } catch (e) { return "auto"; }
}

function saveBgColor(hex) {
  try { localStorage.setItem(BG_COLOR_KEY, hex); } catch (e) {}
}

function bgColorLabel(hex) {
  const c = bgColorByHex(hex);
  return c ? c.name : "Original";
}

function openBgColorMenu(wave, sideMenu) {
  const items = BG_COLORS.map((c) => ({
    label: c.name,
    hex: c.hex,
    swatch: c.hex === "auto" ? null : (c.swatch || c.hex),
  }));
  const cur = Math.max(0, items.findIndex((c) => String(c.hex).toLowerCase() === String(wave.bgColor || "auto").toLowerCase()));
  sideMenu.open(items, { title: "Color", sel: cur, swatches: true },
    (choice) => {
      if (!choice) return;
      wave.setBackgroundColor(choice.hex);
      saveBgColor(choice.hex);
      // (the wave re-shades the icons itself when the colour changes --
      // onIconAuto --; this covers picking the same one again)
      refreshIconShading();
      sideMenu.close();
    },
    () => { sideMenu.close(); }
  );
}

function buildSettingsColumn(wave, sideMenu) {
  return {
    id: "settings",
    label: "Settings",
    icon: "icon_setting.png",
    items: [
      {
        kind: "drill",
        title: "Theme Settings",
        sub: "Adjust settings related to the appearance of the HomeXMB screen.",
        icon: { sys: "icon_theme_setting.png" },
        children: [
          {
            title: "Color",
            sub: () => "Sets the color if the background and options menu.",
            icon: { sys: "icon_setting_item.png" },
            action: () => openBgColorMenu(wave, sideMenu),
          },
        ],
      },
    ],
  };
}

export function buildColumns(config, wave, sideMenu) {
  const cols = (config.categories || []).map((category, index) => ({
    id: `cat_${index}`,
    label: String(category.name || `Category ${index + 1}`),
    icon: categoryIcon(category.name, category.icon),
    items: (category.services || []).map((service) => ({
      title: String(service.name || ""),
      sub: service.description ? String(service.description) : (service.url || ""),
      url: String(service.url || "#"),
      icon: { sys: serviceIcon(service.icon) },
    })),
  }));
  cols.push(buildSettingsColumn(wave, sideMenu));
  return cols;
}

// Every picture the columns can show (category icons, service icons and any
// drilldown children), resolved the same way iconHTML resolves them, so the
// boot pass shades the exact URLs the markup will ask for.
function collectIconSrcs(columns) {
  const srcs = [];
  const walk = (items) => {
    for (const it of items || []) {
      const n = it.icon && it.icon.sys;
      if (n) srcs.push(iconSrc(n));
      const children = typeof it.childrenFn === "function" ? it.childrenFn() : it.children;
      walk(children);
    }
  };
  for (const c of columns) {
    if (c.icon) srcs.push(iconSrc(c.icon));
    walk(c.items);
  }
  return srcs.filter(Boolean);
}

async function loadConfig() {
  if (window.__dashboardConfig) return window.__dashboardConfig;
  const r = await fetch("/services.json");
  if (!r.ok) throw new Error(`config: HTTP ${r.status}`);
  return await r.json();
}

document.documentElement.setAttribute("data-icons", "xmbw");
document.body.classList.add("no-user");

const manifest = await (await fetch("./assets/manifest.json")).json();
const audio = new AudioManager(manifest);
const wave = new WaveBackground();
const infobox = new InfoBox(document.getElementById("infobox"));
const xmb = new Xmb(audio);
const sideMenu = new SideMenu(audio);
window.__xmb = xmb;
window.__wave = wave;
window.__menuTint = () => wave.updateMenuTint();
// Icon Color "Original" (as on the console): the icons take the background's
// colour, so they're shaded again whenever that colour changes (the wave
// fires onIconAuto, rounded so a slowly changing background only re-shades
// now and then), and checked every minute for Month and Time Colors, as in
// MaXMB.
wave.onIconAuto = (rgb) => {
  // (MaXMB's applyIconColorVar "Original": the icons drawn by the CSS -- not
  // the shaded ones -- take the same colour, as its --icon-color)
  document.documentElement.style.setProperty("--icon-color",
    "#" + rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join(""));
  refreshIconShading();
};
setInterval(() => { try { wave.updateMenuTint(); } catch (e) {} }, 60000);

const savedBg = loadBgColor();
if (savedBg && savedBg !== "auto") wave.setBackgroundColor(savedBg);

const config = await loadConfig();
let columns = buildColumns(config, wave, sideMenu);
if (columns.length === 0) {
  columns = [buildSettingsColumn(wave, sideMenu)];
}
// Shade every icon the dashboard can show, in the background (never blocking
// the page): the server answers the Simple Icons fetches from memory, so this
// finishes quickly, and from then on iconHTML writes each icon pre-shaded —
// columns show finished icons, nothing is ever seen loading.
preShadeSources(collectIconSrcs(columns));

// Drawer mode: a coarse primary pointer (touch is the device's main input) on
// a phone-sized screen, in either orientation. Phones get the app drawer
// instead of the XMB cross; tablets and touchscreen laptops keep the cross.
// body.drawer-mode marks it for the CSS (side menu, info box, drawer).
const DRAWER_MQ =
  "(pointer: coarse) and (max-width: 500px), (pointer: coarse) and (max-height: 500px)";
const drawerMQ = matchMedia(DRAWER_MQ);
const drawer = new Drawer(audio);
drawer.setColumns(columns);

function showXmb() {
  xmb.setColumns(columns);
  xmb.show();
  xmb._render();
}
function applyMode() {
  const m = drawerMQ.matches;
  document.body.classList.toggle("drawer-mode", m);
  if (m) {
    xmb.root.classList.remove("show");
    drawer.show();
  } else {
    showXmb();
  }
}
drawerMQ.addEventListener("change", applyMode);
applyMode();

// Sync every glowing pulse on one clock, like MaXMB's main.js.
const GLOW_ANIMS = new Set(["xmbLabelGlow", "xmbLabelGlowF", "xmbPickGlow", "iconGlowPulse", "colorGlowPulse"]);
let _glowRaf = 0;
function syncGlows() {
  if (_glowRaf) return;
  _glowRaf = requestAnimationFrame(() => requestAnimationFrame(() => {
    _glowRaf = 0;
    try {
      for (const an of document.getAnimations()) {
        if (!GLOW_ANIMS.has(an.animationName) || an.playState !== "running" || an.startTime === 0) continue;
        an.startTime = 0;
      }
    } catch (e) {}
  }));
}
window.__syncGlows = syncGlows;
document.addEventListener("mouseover", syncGlows, { passive: true });

// ------------------------------------------------------------------- input
Keybinds.load();
Input.lastKind = "keyboard";
const HOLD_KEYS = ["l2", "r2", "enter", "up", "down", "left", "right"];
const kbHeld = Object.fromEntries(HOLD_KEYS.map((k) => [k, false]));
const holdOf = (code) => {
  const a = Keybinds.actionFor(code);
  return HOLD_KEYS.includes(a) ? a : null;
};
let _hadPad = null;
const syncKbHeld = () => {
  for (const k of HOLD_KEYS) if (!_hadPad) Input.held[k] = kbHeld[k];
};
const DIR_ACTIONS = ["up", "down", "left", "right", "ls_up", "ls_down", "ls_left", "ls_right"];
const holdPace = (a) => (a === "up" || a === "down" || a === "ls_up" || a === "ls_down" ? [300, 1000 / 15] : [380, 130]);

const kbRep = { code: null, a: null, next: 0, raf: 0 };
function kbRepStop() {
  if (kbRep.raf) cancelAnimationFrame(kbRep.raf);
  kbRep.code = kbRep.a = null;
  kbRep.raf = 0;
}
function kbRepTick() {
  kbRep.raf = 0;
  if (!kbRep.code) return;
  const now = performance.now();
  if (now >= kbRep.next) {
    const every = holdPace(kbRep.a)[1];
    kbRep.next = Math.max(kbRep.next + every, now - every);
    Input.lastKind = "keyboard";
    dispatch(kbRep.a);
  }
  kbRep.raf = requestAnimationFrame(kbRepTick);
}

const LS = { ls_up: [0, -1], ls_down: [0, 1], ls_left: [-1, 0], ls_right: [1, 0] };
const lsHeld = new Set();
function lsTick() {
  if (!lsHeld.size) return;
  let lx = 0, ly = 0;
  for (const k of lsHeld) { lx += LS[k][0]; ly += LS[k][1]; }
  Input.sticks = { lx, ly, rx: 0, ry: 0, at: performance.now() };
  requestAnimationFrame(lsTick);
}

const _keysDown = new Set();
function toggleHud() {
  document.body.classList.toggle("hud-off");
}
function bindAction(a, e) {
  if (!a) return;
  e && e.preventDefault();
  if (a in LS) {
    if (lsHeld.size === 0) requestAnimationFrame(lsTick);
    lsHeld.add(a);
    a = { ls_up: "up", ls_down: "down", ls_left: "left", ls_right: "right" }[a];
  }
  if (a === "hud") { toggleHud(); return; }
  if (["quit", "screenshot", "brnexttab", "brfullscreen", "musicprev", "musicplay", "musicnext"].includes(a)) return;
  dispatch(a);
}
function dispatch(a) {
  if (!a || document.body.classList.contains("hud-off")) return;
  if (sideMenu.isOpen) {
    sideMenu.onInput(a);
    syncGlows();
    return;
  }
  xmb.onInput(a);
  syncGlows();
}

window.addEventListener("keyup", (e) => {
  _keysDown.delete(e.code);
  if (e.code === kbRep.code) kbRepStop();
  const k = holdOf(e.code);
  if (k) { kbHeld[k] = false; syncKbHeld(); }
  const a = Keybinds.actionFor(e.code);
  if (a in LS) lsHeld.delete(a);
});
window.addEventListener("blur", () => {
  _keysDown.clear();
  kbRepStop();
  lsHeld.clear();
  for (const k of HOLD_KEYS) kbHeld[k] = false;
  syncKbHeld();
});
window.addEventListener("keydown", (e) => {
  Input.lastKind = "keyboard";
  const rep = e.repeat || _keysDown.has(e.code);
  _keysDown.add(e.code);
  if (Keybinds.capture) { e.preventDefault(); e.stopPropagation(); Keybinds.capture(e.code); return; }
  if ((e.key === "Escape" || e.key === "Backspace") && !(e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) {
    bindAction("back", e);
    return;
  }
  const k = holdOf(e.code);
  if (k) { kbHeld[k] = true; syncKbHeld(); }
  if (!(e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) {
    const a = Keybinds.actionFor(e.code);
    if (DIR_ACTIONS.includes(a)) {
      if (rep) { e.preventDefault(); return; }
      kbRepStop();
      kbRep.code = e.code;
      kbRep.a = a;
      kbRep.next = performance.now() + holdPace(a)[0];
      kbRep.raf = requestAnimationFrame(kbRepTick);
    }
  }
  if (e.target && e.target.tagName === "INPUT" && !["Enter", "Escape", "ArrowUp", "ArrowDown"].includes(e.key)) return;
  bindAction(Keybinds.actionFor(e.code), e);
}, true);

let cursorTimer = null;
function hideCursor() { document.body.classList.add("hide-cursor"); }
function showCursor() {
  clearTimeout(cursorTimer);
  document.body.classList.remove("hide-cursor");
  cursorTimer = setTimeout(hideCursor, 1000);
}
hideCursor();
let _mx = null, _my = null;
window.addEventListener("mousemove", (e) => {
  const moved = !!(e.movementX || e.movementY) || (_mx !== null && (e.screenX !== _mx || e.screenY !== _my));
  _mx = e.screenX;
  _my = e.screenY;
  if (moved) showCursor();
}, { passive: true });
window.addEventListener("mousedown", showCursor, { passive: true });
window.addEventListener("mousedown", (e) => {
  if (![1, 3, 4].includes(e.button)) return;
  if (Keybinds.capture) { e.preventDefault(); e.stopPropagation(); Keybinds.capture("Mouse" + e.button); return; }
  bindAction(Keybinds.actionFor("Mouse" + e.button), e);
}, true);
window.addEventListener("auxclick", (e) => e.preventDefault());

let wheelLock = false;
window.addEventListener("wheel", (e) => {
  showCursor();
  if (document.body.classList.contains("hud-off") || wheelLock) return;
  wheelLock = true;
  setTimeout(() => (wheelLock = false), 90);
  Input.lastKind = "mouse";
  const dir = e.deltaY > 0 ? 1 : -1;
  dispatch(e.shiftKey ? (dir > 0 ? "right" : "left") : (dir > 0 ? "down" : "up"));
}, { passive: true });

// Click and drag across the XMB to pull the menu along.
{
  let drag = null;
  window.addEventListener("pointerdown", (e) => {
    drag = null;
    if (e.button !== 0 || !e.target.closest || !e.target.closest("#xmb")) return;
    drag = { x: e.clientX, y: e.clientY, axis: null, acc: 0, moved: false };
  }, true);
  window.addEventListener("pointermove", (e) => {
    if (!drag || !(e.buttons & 1)) { drag = null; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.axis) {
      if (Math.hypot(dx, dy) < 10) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    const step = drag.axis === "x" ? innerWidth * 0.105 : innerHeight * 0.085;
    const d = drag.axis === "x" ? dx : dy;
    while (Math.abs(d - drag.acc) >= step) {
      const s = Math.sign(d - drag.acc);
      drag.acc += s * step;
      drag.moved = true;
      Input.lastKind = "mouse";
      dispatch(drag.axis === "x" ? (s < 0 ? "left" : "right") : (s < 0 ? "up" : "down"));
    }
  }, { passive: true });
  window.addEventListener("pointerup", () => {
    if (drag && drag.moved) {
      window.addEventListener("click", (ev) => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true });
    }
    drag = null;
  }, true);
}
window.addEventListener("contextmenu", (e) => e.preventDefault());

// Controller: standard Web Gamepad API (DualShock 4 / DualSense / Xbox).
function padMap(pad) {
  const id = (pad.id || "").toLowerCase();
  const isSony = id.includes("054c") || id.includes("dualshock") || id.includes("dualsense") || id.includes("wireless controller");
  if (pad.mapping === "standard") return { cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, select: 8, start: 9, l3: 10, r3: 11, dpad: "buttons" };
  if (isSony) return { cross: 1, circle: 2, square: 0, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, select: 8, start: 9, l3: 10, r3: 11, dpad: "hat" };
  return { cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, select: 8, start: 9, l3: 10, r3: 11, dpad: "buttons" };
}
function hatDir(v) {
  if (v == null || v > 1.1 || v < -1.1) return null;
  if (v <= -0.5) return "up";
  if (v >= -0.5 && v < -0.2) return "right";
  if (v >= -0.2 && v < 0.3) return "down";
  if (v >= 0.3 && v < 0.95) return "left";
  return "up";
}
const gp = { prev: {}, dir: null, dirNext: 0 };
function readGamepad() {
  const pad = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean)[0];
  const anyPad = !!pad;
  if (anyPad !== _hadPad) { _hadPad = anyPad; document.body.classList.toggle("has-pad", anyPad); }
  if (!pad) return;
  const map = padMap(pad);
  const press = (i) => pad.buttons[i] && pad.buttons[i].pressed;
  const edge = (i, n) => { const p = press(i), w = gp.prev[n]; gp.prev[n] = p; return p && !w; };
  const gpd = (a) => { Input.lastKind = "controller"; dispatch(a); };
  Input.held.l2 = !!press(map.l2) || !!kbHeld.l2;
  Input.held.r2 = !!press(map.r2) || !!kbHeld.r2;
  Input.held.enter = !!press(map.cross) || !!kbHeld.enter;
  let dir = map.dpad === "buttons"
    ? (press(12) ? "up" : press(13) ? "down" : press(14) ? "left" : press(15) ? "right" : null)
    : hatDir(pad.axes[9]);
  Input.sticks = { lx: pad.axes[0] || 0, ly: pad.axes[1] || 0, rx: pad.axes[2] || 0, ry: pad.axes[3] || 0, at: performance.now() };
  if (!dir) {
    const dz = 0.5;
    const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
    if (ay < -dz) dir = "up"; else if (ay > dz) dir = "down";
    else if (ax < -dz) dir = "left"; else if (ax > dz) dir = "right";
  }
  for (const k of ["up", "down", "left", "right"]) Input.held[k] = dir === k || !!kbHeld[k];
  const now = performance.now();
  if (dir) {
    if (dir !== gp.dir) { gp.dir = dir; gpd(dir); gp.dirNext = now + holdPace(dir)[0]; }
    else if (now >= gp.dirNext) {
      const every = holdPace(dir)[1];
      gpd(dir);
      gp.dirNext = Math.max(gp.dirNext + every, now - every);
    }
  } else { gp.dir = null; gp.dirNext = 0; }
  if (edge(map.cross, "cross")) gpd("enter");
  if (edge(map.circle, "circle")) gpd("back");
  if (edge(map.triangle, "triangle")) gpd("options");
  if (edge(map.square, "square")) gpd("square");
}
function pollGamepad() {
  try { readGamepad(); } catch (e) {}
  if (document.hidden) setTimeout(pollGamepad, 50); else requestAnimationFrame(pollGamepad);
}
requestAnimationFrame(pollGamepad);
window.addEventListener("gamepadconnected", () => { Input.lastKind = "controller"; });

window.addEventListener("resize", () => xmb._layout());
startMarquees();
