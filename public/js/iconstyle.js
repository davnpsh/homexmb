// Shades category and service icons into MaXMB's PS3-style glossy glass icons.
// Service icons (Simple Icons logos) are normalized to a consistent visual
// footprint first so no logo looks bigger than another.

import { shadeIcon, shadeSrc, loadIconImage, cachedShade, colorKey, pruneShades } from "./iconshade.js";

const _imgCache = new Map();
// Normalized (72% fill) pictures, kept per source: shading a service icon
// runs on the normalized canvas, and redoing that canvas work on every render
// is slow enough to be seen.
const _normCache = new Map();
function getIconImage(src) {
  if (_imgCache.has(src)) return _imgCache.get(src);
  const p = Promise.resolve(loadIconImage(src)).then((im) => {
    if (im) _imgCache.set(src, im); else _imgCache.delete(src);
    return im;
  }, (e) => { _imgCache.delete(src); throw e; });
  _imgCache.set(src, p);
  return p;
}

// Icon Color "Original" (as on the console): the icons take the background's
// colour — its brighter end brought up to full brightness (same hue), then
// mixed 55 % toward white, so they come out as pale as in the captures
// (green → #6ba36b, blue → #7abed7). wave.js computes it (_updateIconAuto,
// from the background's bright end as it is drawn right now, rounded to 1/32
// so a slowly changing background only re-shades the icons now and then);
// white before the background is drawn or over a picture.
function iconTint() {
  return window.__wave?.iconAutoRgb || [1, 1, 1];
}

function normalizeIcon(img, src) {
  if (src && _normCache.has(src)) return _normCache.get(src);
  const S = 192;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");
  const iw = img.naturalWidth || img.width || S;
  const ih = img.naturalHeight || img.height || S;
  const sc = Math.min(S / iw, S / ih);
  ctx.drawImage(img, (S - iw * sc) / 2, (S - ih * sc) / 2, iw * sc, ih * sc);

  const d = ctx.getImageData(0, 0, S, S).data;
  let x0 = S, y0 = S, x1 = -1, y1 = -1;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (d[(y * S + x) * 4 + 3] > 16) {
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < x0 || y1 < y0) return img;

  const inkW = x1 - x0 + 1;
  const inkH = y1 - y0 + 1;
  const fill = 0.72;
  const k = (S * fill) / Math.max(inkW, inkH);
  const nw = inkW * k;
  const nh = inkH * k;
  const out = document.createElement("canvas");
  out.width = S;
  out.height = S;
  const octx = out.getContext("2d");
  octx.drawImage(c, x0, y0, inkW, inkH, (S - nw) / 2, (S - nh) / 2, nw, nh);
  if (src) _normCache.set(src, out);
  return out;
}

// The shaded blob: URL for a picture when its shading is already in the cache
// (null otherwise). icons.js uses it to write finished icons straight into the
// markup, so they paint shaded on their very first frame.
export function shadedSrcFor(src) {
  if (!src) return null;
  try {
    const u = cachedShade(src, iconTint(), "glossy");
    return u ? shadeSrc(u) : null;
  } catch (_) { return null; }
}

// Apply an already shaded picture to its wrapper. cs-shown marks the icon as
// visible; unlike cs-done/cs-ready it survives a re-shade (refreshIconShading
// only clears those two), so a color change never blanks the icons or brings
// the gloss placeholder back.
function applyShaded(wrap, url) {
  const img = wrap.querySelector(".cust-img");
  if (!img) return;
  img.src = shadeSrc(url);
  wrap.classList.add("cs-ready", "cs-shown");
}

async function applyIconStyle(root = document) {
  const nodes = [...root.querySelectorAll(".custwrap.cs-tint:not(.cs-done)")];
  const tint = iconTint();
  // Synchronous pass: an icon whose shading is cached is applied right away —
  // this runs from the MutationObserver, a microtask before the next paint,
  // so a cached icon is never seen unshaded, not even for a frame.
  const pending = [];
  for (const wrap of nodes) {
    const src = wrap.dataset.tsrc;
    if (!src) continue;
    wrap.classList.add("cs-done");
    const cached = cachedShade(wrap.dataset.tkey || src, tint, "glossy");
    if (cached) { applyShaded(wrap, cached); continue; }
    pending.push(wrap);
  }
  await Promise.all(pending.map(async (wrap) => {
    const src = wrap.dataset.tsrc;
    try {
      const im = await getIconImage(src);
      // (a picture that can't be loaded: show it as it is, never blank)
      if (!im) { wrap.classList.add("cs-shown"); return; }
      const isService = wrap.classList.contains("svc-icon") || src.startsWith("/icons/");
      const key = wrap.dataset.tkey || src;
      // Glossy with MaXMB-style translucency (non-solid)
      const shaded = shadeIcon(isService ? normalizeIcon(im, src) : im, iconTint(), key, "glossy", false, false);
      applyShaded(wrap, shaded);
    } catch (_) { wrap.classList.add("cs-shown"); }
  }));
  // (Icon Color Original follows the background, which changes with the
  // month and the time of day, so new tints keep coming: only the tints in
  // use are kept in the cache, as in MaXMB -- the others are dropped, with
  // their blob: links)
  pruneShades([colorKey(tint), colorKey([1, 1, 1])]);
}

// Load, normalize and shade every picture the dashboard can show (main.js
// calls this at boot), so columns find their icons in the cache and write
// them pre-shaded. The server serves the Simple Icons pictures from memory
// (main.ts warms its cache), so this is quick. A few at a time, yielding
// between icons so the wave animation keeps running.
export function preShadeSources(srcs, parallel = 4) {
  const list = [...new Set(srcs)].filter(Boolean);
  const tint = iconTint();
  const worker = async () => {
    while (list.length) {
      const src = list.shift();
      try {
        // (already shaded: the picture isn't needed at all)
        if (cachedShade(src, tint, "glossy")) continue;
        const im = await getIconImage(src);
        if (!im) continue;
        const isService = src.startsWith("/icons/");
        shadeIcon(isService ? normalizeIcon(im, src) : im, tint, src, "glossy", false, false);
      } catch (_) {}
    }
  };
  return Promise.all(Array.from({ length: parallel }, worker));
}

export function watchIconShading(root = document) {
  applyIconStyle(root).catch(() => {});
  // (one observer per root: _renderItems re-renders into the same node often,
  // and a fresh observer each time would stack up duplicate passes)
  if (root.__iconWatcher) return;
  const mo = new MutationObserver(() => applyIconStyle(root).catch(() => {}));
  mo.observe(root, { childList: true, subtree: true });
  root.__iconWatcher = mo;
}

let _refreshing = false;
let _refreshPending = false;
let _refreshRoot = document;

export function refreshIconShading(root = document) {
  _refreshRoot = root;
  if (_refreshing) { _refreshPending = true; return; }
  _refreshing = true;
  const run = async () => {
    while (true) {
      _refreshPending = false;
      _refreshRoot.querySelectorAll(".custwrap.cs-tint.cs-done").forEach((wrap) => {
        wrap.classList.remove("cs-done", "cs-ready");
      });
      try { await applyIconStyle(_refreshRoot); } catch (_) {}
      if (!_refreshPending) break;
    }
    _refreshing = false;
  };
  run();
}
