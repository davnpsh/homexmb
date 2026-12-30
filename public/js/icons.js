// XMB layout metrics (measured from real 1920x1080 PS3 captures by MaXMB)
// and category / item icon & label markup.

import { shadedSrcFor } from "./iconstyle.js";

export const SPINE_X = 0.295;
export const CAT_Y = 290 / 1080;
export const CAT_SEL_Y = 281 / 1080;
export const CAT_GAP_SEL = 210 / 1920;
export const CAT_GAP = 199 / 1920;
export const ITEM_SPINE_Y = 505 / 1080;
export const ITEM_BELOW_Y = 680 / 1080;
export const ITEM_ABOVE_Y = 120 / 1080;
export const ITEM_PITCH = 80 / 1080;
export const DRILL_ACTIVE_X = 625 / 1920;
export const DRILL_ANCHOR_X = 303 / 1920;
export const DRILL_STEP = 322 / 1920;
export const GHOST_DX = 152 / 1920;

export function drillX(li, active) {
  if (active === 0) return SPINE_X;
  if (li === active) return DRILL_ACTIVE_X;
  return DRILL_ANCHOR_X - (active - 1 - li) * DRILL_STEP;
}

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function dimTo(el, v) {
  el.style.opacity = v;
  el.style.setProperty("--io", v);
}

// Resolve an icon name to the picture URL it is shaded from: a system
// filename, "cust:...:<url>", "url:<url>", or a plain URL. Shared with the
// boot pre-shading in main.js so both resolve the exact same URLs.
export function iconSrc(name) {
  if (!name) return null;
  if (name.startsWith("url:")) return name.slice(4);
  if (name.startsWith("cust:")) {
    const i = name.indexOf(":", 5);
    return name.slice(i + 1);
  }
  return /^(https?:|\/|\.\/)/.test(name) ? name : `./assets/icons/system/${name}`;
}

// Every icon is wrapped the same way so MaXMB's glass shader
// (iconstyle.js + iconshade.js) can give it the PS3's glossy look.
// Accepts a system filename, "cust:...:<url>", "url:<url>", or a plain URL.
// When the shaded version is already in the cache it is written straight into
// the markup, finished and marked ready, so the icon paints shaded on its
// very first frame — there is never an unshaded moment to see.
export function iconHTML(name, extra = "") {
  if (!name) return `<span class="sysicon ${extra}"></span>`;
  if (name.startsWith("url:")) return `<img class="sysicon customicon secpic ${extra}" src="${esc(name.slice(4))}" alt="">`;
  const url = iconSrc(name);
  const shaded = shadedSrcFor(url);
  const mask = `-webkit-mask-image:url('${esc(url)}');mask-image:url('${esc(url)}')`;
  const key = esc(url);
  const ready = shaded ? " cs-done cs-ready cs-shown" : "";
  return `<span class="sysicon custwrap cs-tint${ready} ${extra}" data-tsrc="${esc(url)}" data-tkey="${key}"><img class="cust-img" src="${esc(shaded || url)}" alt=""><span class="cust-gloss" style="${mask}"></span></span>`;
}

export function itemIcon(it) {
  return iconHTML(it.icon && it.icon.sys, "item-sys");
}

export function labelHTML(it) {
  return `<div class="item-label"><div class="il-title">${esc(it.title || "")}</div><div class="il-body"></div></div>`;
}
