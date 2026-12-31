// Minimal MaXMB side menu port (PS3 game/options menu style).
// Used for Background Color selection (swatches) like MaXMB's real XMB.

import { esc } from "./icons.js";

const SM_VISIBLE = 7;

export class SideMenu {
  constructor(audio) {
    this.audio = audio;
    this.el = document.getElementById("sidemenu");
    this._open = false;
    // (bound once: addEventListener would otherwise call _outsideTap with
    // `this` = document)
    this._onOutside = this._outsideTap.bind(this);
  }

  get isOpen() { return this._open; }

  // (touch: there is no Escape key on a phone, so tapping outside the menu
  // dismisses it. The menu's root is pointer-events: none, so such a tap lands
  // on whatever is below -- block that follow-up click too, as main.js does
  // after a drag.)
  _outsideTap(e) {
    if (!this._open) return;
    if (e.target && e.target.closest && e.target.closest(".gamemenu")) return;
    this.audio.play("back", 0.4);
    const cb = this.onCancel;
    this.close();
    window.addEventListener("click", (ev) => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true });
    cb && cb();
  }

  open(items, { title = "", sel = 0, swatches = false } = {}, onPick, onCancel) {
    this.items = items || [];
    this.sel = Math.max(0, Math.min(this.items.length - 1, sel | 0));
    this.top = 0;
    this.onPick = onPick;
    this.onCancel = onCancel;
    this.title = title;
    this.swatches = swatches;
    this._open = true;
    this.audio.play("options", 0.5);
    try { window.__menuTint && window.__menuTint(); } catch (e) {}
    if (this.sel >= SM_VISIBLE) this.top = this.sel - SM_VISIBLE + 1;
    const withBg = true;
    if (this.el.__fadeStop) { this.el.__fadeStop(); this.el.__fadeStop = null; }
    this.el.className = `gamemenu show bg${withBg ? "" : " nobg"}${swatches ? " swatches setline" : " setline"}`;
    document.body.classList.add("menu-open");
    document.removeEventListener("pointerdown", this._onOutside, true);
    document.addEventListener("pointerdown", this._onOutside, true);
    this._render();
  }

  _render() {
    if (!this.el) return;
    if (this.swatches) {
      this.el.innerHTML = `<div class="gm-line"></div><div class="gm-swatch-list">${this.items.map((it, i) =>
        `<div class="gm-item${it.swatch ? " gm-sw" : ""}${i === this.sel ? " sel" : ""}" data-i="${i}">${it.swatch
          ? `<span class="gm-swatch" style="background:${esc(it.swatch)}"></span>`
          : `<span class="gm-label">${esc(it.label)}</span>`}</div>`).join("")}</div>`;
      this.el.querySelectorAll(".gm-item").forEach((n) => n.addEventListener("click", () => {
        this.sel = +n.dataset.i;
        this._pick();
      }));
      return;
    }
    const shown = this.items.slice(this.top, this.top + SM_VISIBLE);
    this.el.innerHTML = `<div class="gm-line"></div>
      <div class="gm-lower">
        ${this.top > 0 ? `<img class="gm-more up" src="./assets/icons/system/arrow_left.png" alt="">` : ""}
        ${shown.map((it, k) => {
          const i = this.top + k;
          return `<div class="gm-item${i === this.sel ? " sel" : ""}" data-i="${i}"><span class="gm-label">${esc(it.label)}</span></div>`;
        }).join("")}
        ${this.top + SM_VISIBLE < this.items.length ? `<div class="gm-more dn"></div>` : ""}
      </div>`;
    this.el.querySelectorAll(".gm-item").forEach((n) => n.addEventListener("click", () => {
      this.sel = +n.dataset.i;
      this._pick();
    }));
  }

  close() {
    this._open = false;
    document.removeEventListener("pointerdown", this._onOutside, true);
    if (!this.el) return;
    const el = this.el;
    if (!el.classList.contains("show")) { document.body.classList.remove("menu-open"); el.className = "gamemenu"; el.innerHTML = ""; return; }
    if (el.classList.contains("closing")) return;
    el.classList.add("closing");
    if (el.__fadeStop) el.__fadeStop();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      el.removeEventListener("animationend", onEnd);
      el.__fadeStop = null;
      document.body.classList.remove("menu-open");
      if (el.classList.contains("closing")) { el.className = "gamemenu"; el.innerHTML = ""; }
    };
    const onEnd = (e) => { if (e.target === el) finish(); };
    el.addEventListener("animationend", onEnd);
    const t = setTimeout(finish, 180);
    el.__fadeStop = () => { clearTimeout(t); el.removeEventListener("animationend", onEnd); };
  }

  _upd() {
    if (this.sel < this.top) this.top = this.sel;
    if (this.sel >= this.top + SM_VISIBLE) this.top = this.sel - SM_VISIBLE + 1;
    this._render();
  }

  _pick() {
    this.audio.play("enter", 0.6);
    const item = this.items[this.sel];
    if (this.onPick) this.onPick(item, this.sel);
  }

  onInput(a) {
    if (a === "up" && this.sel > 0) {
      this.sel--;
      this.audio.play("cursor_up", 0.4);
      this._upd();
    } else if (a === "down" && this.sel < this.items.length - 1) {
      this.sel++;
      this.audio.play("cursor_down", 0.4);
      this._upd();
    } else if (a === "enter") {
      this._pick();
    } else if (a === "back" || a === "left") {
      this.audio.play("back", 0.4);
      const cb = this.onCancel;
      this.close();
      cb && cb();
    }
  }
}
