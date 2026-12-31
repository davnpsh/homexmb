// The PS3 XMB cross: horizontal category bar, vertical service list,
// MaXMB geometry and CSS, with keyboard / mouse / controller navigation.

import {
  CAT_GAP, CAT_GAP_SEL, CAT_SEL_Y, CAT_Y,
  DRILL_ACTIVE_X, DRILL_ANCHOR_X, DRILL_STEP, GHOST_DX,
  ITEM_ABOVE_Y, ITEM_BELOW_Y, ITEM_PITCH, ITEM_SPINE_Y, SPINE_X,
  dimTo, drillX, esc, iconHTML, itemIcon, labelHTML,
} from "./icons.js";
import { watchIconShading } from "./iconstyle.js";
import { openService } from "./api.js";

export class Xmb {
  constructor(audio) {
    this.audio = audio;
    this.root = document.getElementById("xmb");
    this.columns = [];
    this.selCat = 0;
    this.levels = [{ items: [], sel: 0 }];
    // column-switch list crossfade state
    this._colSwapOld = null;
    this._colSwapPending = false;
  }

  show() {
    this.root.classList.add("show");
  }

  setColumns(columns) {
    this.columns = columns;
    this.columns.forEach((c) => { if (typeof c.sel !== "number") c.sel = 0; });
    this.selCat = 0;
    const first = this.columns[0];
    this.levels = [{ items: first?.items || [], sel: Math.min(first?.sel || 0, Math.max(0, (first?.items?.length || 1) - 1)) }];
  }

  _level() {
    return this.levels[this.levels.length - 1];
  }

  _top() {
    return this.levels.length === 1;
  }

  _drill(item) {
    const children = typeof item.childrenFn === "function" ? item.childrenFn() : item.children;
    if (!children || !children.length) return false;
    this.levels.push({ items: children, sel: 0, title: item.title });
    this.audio.play("enter", 0.6);
    this._renderItems();
    return true;
  }

  _back() {
    if (this._top()) return false;
    this.levels.pop();
    this.audio.play("back", 0.5);
    this._renderItems();
    return true;
  }

  _render() {
    this.root.innerHTML = `<div class="cat-row"></div><div class="item-col"></div>`;
    this.$cats = this.root.querySelector(".cat-row");
    this.$items = this.root.querySelector(".item-col");
    this.columns.forEach((c, i) => {
      const el = document.createElement("div");
      el.className = "cat";
      el.innerHTML = `${iconHTML(c.icon)}<div class="cat-label">${esc(c.label)}</div>`;
      el.addEventListener("click", () => this._gotoCat(i));
      this.$cats.appendChild(el);
      c._el = el;
    });
    watchIconShading(this.$cats);
    this._renderItems();
  }

  _isSetOpt(it) {
    return !!(it && it.icon && it.icon.sys === "icon_setting_item.png" && this.columns?.[this.selCat]?.id === "settings");
  }

  _renderItems() {
    if (!this.$items) return;
    this.$items.innerHTML = "";
    const fresh = true;
    const active = this.levels.length - 1;
    this.levels.forEach((lvl, li) => {
      const isActive = li === active;
      if (isActive) {
        lvl.items.forEach((it, j) => {
          const el = document.createElement("div");
          el.className = "item" + (this._isSetOpt(it) ? " item-setopt" : "") + (fresh ? " fresh" : "");
          el.innerHTML = `${itemIcon(it)}${labelHTML(it)}`;
          el.addEventListener("click", () => {
            if (lvl.sel !== j) {
              lvl.sel = j;
              if (this._top()) {
                const col = this.columns[this.selCat];
                if (col) col.sel = j;
              }
              this._layout();
              this._onSelect();
            }
            this.onInput("enter");
          });
          this.$items.appendChild(el);
          it._el = el;
        });
      } else {
        // ancestor anchor: the item that was drilled into, with back arrow
        const it = lvl.items[lvl.sel];
        const el = document.createElement("div");
        el.className = "item item-anchor" + (this._isSetOpt(it) ? " item-setopt" : "") + (fresh ? " fresh" : "");
        el.innerHTML = `${itemIcon(it)}<img class="drill-arrow" src="./assets/icons/system/arrow_left.png" alt="">`;
        this.$items.appendChild(el);
        lvl._anchorEl = el;
        lvl._anchorItem = it;
        it._el = el;
        // parent siblings as faint ghosts (only for the level just before active)
        lvl._ghosts = [];
        if (li === active - 1) {
          lvl.items.forEach((o, j) => {
            if (j === lvl.sel || Math.abs(j - lvl.sel) > 10) return;
            const g = document.createElement("div");
            g.className = "item item-ghost" + (this._isSetOpt(o) ? " item-setopt" : "") + (fresh ? " fresh" : "");
            g.innerHTML = itemIcon(o);
            this.$items.appendChild(g);
            lvl._ghosts.push({ j, el: g, it: o });
          });
        }
      }
    });
    watchIconShading(this.$items);
    this._layout();
    this._onSelect();
    if (fresh) {
      // Drop the no-transition marker after the first paint so in-column moves animate.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          this.$items?.querySelectorAll(".item.fresh").forEach((el) => el.classList.remove("fresh"));
        });
      });
    }
  }

  _rowTops(lvl, h) {
    const pitch = ITEM_PITCH * h;
    const sel = lvl.sel, n = lvl.items.length;
    const tops = new Array(n);
    tops[sel] = h * ITEM_SPINE_Y;
    for (let j = sel + 1; j < n; j++) {
      tops[j] = (j === sel + 1 ? h * ITEM_BELOW_Y : tops[j - 1]) + (j === sel + 1 ? 0 : pitch);
    }
    for (let j = sel - 1; j >= 0; j--) {
      tops[j] = (j === sel - 1 ? h * ITEM_ABOVE_Y : tops[j + 1]) - (j === sel - 1 ? 0 : pitch);
    }
    return tops;
  }

  _layout(catsOnly = false) {
    const w = this.root.clientWidth, h = this.root.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    const onPx = (v) => Math.round(v * dpr) / dpr;
    const active = this.levels.length - 1;
    const drilled = active > 0;

    this.columns.forEach((c, i) => {
      if (drilled) {
        const isCur = i === this.selCat;
        const anchorX = w * drillX(0, active);
        c._el.style.left = `${anchorX}px`;
        c._el.style.top = `${h * CAT_SEL_Y}px`;
        c._el.classList.toggle("sel", isCur);
        dimTo(c._el, isCur ? "0.85" : "0");
        c._el.style.pointerEvents = isCur ? "auto" : "none";
        return;
      }
      const d = i - this.selCat, ad = Math.abs(d);
      const off = ad === 0 ? 0 : Math.sign(d) * (CAT_GAP_SEL + (ad - 1) * CAT_GAP) * w;
      c._el.style.left = `${w * SPINE_X + off}px`;
      c._el.style.top = `${h * (d === 0 ? CAT_SEL_Y : CAT_Y)}px`;
      c._el.classList.toggle("sel", d === 0);
      c._el.style.pointerEvents = "auto";
      dimTo(c._el, d === 0 ? "1" : "0.78");
    });
    if (catsOnly) return;

    this.levels.forEach((lvl, li) => {
      const isActive = li === active;
      if (isActive) {
        const tops = this._rowTops(lvl, h);
        const sx = onPx(w * drillX(li, active));
        lvl.items.forEach((it, j) => {
          const el = it._el;
          if (!el) return;
          const isSel = j === lvl.sel;
          el.classList.toggle("sel", isSel);
          el.style.left = `${sx}px`;
          el.style.top = `${onPx(tops[j])}px`;
          el.style.zIndex = isSel ? "5" : "1";
          dimTo(el, isSel ? "1" : "0.55");
          this._fillLabel(it, isSel);
        });
      } else {
        // anchor for drilled parent
        const anchorX = onPx(w * drillX(li, active));
        const el = lvl._anchorEl;
        if (el) {
          el.classList.toggle("sel", false);
          el.style.left = `${anchorX}px`;
          el.style.top = `${onPx(h * ITEM_SPINE_Y)}px`;
          el.style.zIndex = "4";
          dimTo(el, li === active - 1 ? "0.8" : "0.5");
        }
        // ghosts
        if (lvl._ghosts && lvl._ghosts.length) {
          const tops = this._rowTops(lvl, h);
          const gx = onPx(w * (drillX(li, active) + GHOST_DX));
          for (const g of lvl._ghosts) {
            g.el.style.left = `${gx}px`;
            g.el.style.top = `${onPx(tops[g.j])}px`;
            g.el.style.zIndex = "1";
            dimTo(g.el, "0.30");
          }
        }
      }
    });
  }

  _fillLabel(it, isSel) {
    const lab = it._el && it._el.querySelector(".item-label");
    if (!lab) return;
    const title = lab.querySelector(".il-title");
    const t = typeof it.title === "function" ? it.title() : (it.title || "");
    if (title._srcHTML !== t) {
      title.textContent = t;
      title._srcHTML = t;
    }
    const body = lab.querySelector(".il-body");
    const sub = typeof it.sub === "function" ? it.sub() : it.sub;
    const html = isSel && sub ? `<div class="d-sub">${esc(sub)}</div>` : "";
    if (body._srcHTML !== html) {
      body.innerHTML = html;
      body._srcHTML = html;
    }
  }

  _onSelect() {
    const lvl = this._level();
    lvl.items.forEach((it, j) => this._fillLabel(it, j === lvl.sel));
    if (window.__syncGlows) window.__syncGlows();
  }

  _gotoCat(i) {
    if (i === this.selCat || i < 0 || i >= this.columns.length) return;
    const oldIdx = this.selCat;
    const cur = this.columns[oldIdx];
    if (cur && this._top()) cur.sel = this._level().sel;
    this.audio.play(i > oldIdx ? "cursor_down" : "cursor_up", 0.5);
    this.selCat = i;
    const col = this.columns[i];
    const sel = Math.min(col.sel || 0, Math.max(0, col.items.length - 1));
    this.levels = [{ items: col.items, sel }];
    this._layout(true);
    this._swapLists();
  }

  // The column-switch list effect (as on the console): the old list fades
  // out while the new column's list fades in. The old rows are parked in a
  // temporary overlay so they can fade without being dropped at once; the
  // new rows are rendered fresh (no scale animation for the newly
  // selected row: that only happens when the selection changes within a
  // column).
  _swapLists() {
    const wrap = this.$items;
    if (!wrap) { this._renderItems(); return; }
    this._cancelListSwap();
    // Park the old rows in a temporary overlay (same box as .item-col)
    // so they can fade out while the new list fades in.
    const old = document.createElement("div");
    old.className = "item-col";
    while (wrap.firstChild) old.appendChild(wrap.firstChild);
    this.root.appendChild(old);
    this._colSwapOld = old;
    old.style.transition = "opacity 0.2s ease";
    old.style.opacity = "0";
    // The new list starts invisible and fades in.
    wrap.style.transition = "opacity 0.2s ease";
    wrap.style.opacity = "0";
    this._renderItems();
    // Fade the new list in: the opacity 0 has to be committed first,
    // then the transition to 1 plays (0.2s ease).
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        wrap.style.opacity = "1";
      });
    });
    // The parked old rows are gone once their fade has played.
    setTimeout(() => {
      if (this._colSwapOld === old) { old.remove(); this._colSwapOld = null; }
    }, 250);
    // Ignore input while the swap is fading.
    this._colSwapPending = true;
    setTimeout(() => { this._colSwapPending = false; }, 300);
  }

  _cancelListSwap() {
    if (this._colSwapOld) {
      this._colSwapOld.remove();
      this._colSwapOld = null;
    }
    if (this.$items) {
      this.$items.style.transition = "";
      this.$items.style.opacity = "";
    }
  }

  onInput(a) {
    if (this._colSwapPending) {
      // Finalize a pending column swap so input acts on the new list.
      this._cancelListSwap();
      this._colSwapPending = false;
    }
    const lvl = this._level();
    if (a === "left") {
      if (!this._top()) { this._back(); return; }
      if (this.selCat > 0) this._gotoCat(this.selCat - 1);
    } else if (a === "right") {
      const it = lvl.items[lvl.sel];
      if (it && (it.children || it.childrenFn)) { this._drill(it); return; }
      if (this._top() && this.selCat < this.columns.length - 1) this._gotoCat(this.selCat + 1);
    } else if (a === "up" || a === "down") {
      const n = lvl.items.length;
      if (!n) return;
      const d = a === "down" ? 1 : -1;
      lvl.sel = (lvl.sel + d + n) % n;
      if (this._top()) {
        const col = this.columns[this.selCat];
        if (col) col.sel = lvl.sel;
      }
      this.audio.play(d > 0 ? "cursor_down" : "cursor_up", 0.5);
      this._layout();
      this._onSelect();
    } else if (a === "enter") {
      const it = lvl.items[lvl.sel];
      if (!it) return;
      if (it.children || it.childrenFn) { this._drill(it); return; }
      if (typeof it.action === "function") {
        this.audio.play("enter", 0.6);
        it.action();
        this._onSelect();
        return;
      }
      if (!it.url) return;
      this.audio.play("enter", 0.6);
      openService(it.url);
    } else if (a === "back") {
      this._back();
    }
  }
}
