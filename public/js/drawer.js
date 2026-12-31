// Mobile app drawer: the categories as a grid of at most 3 columns of icons;
// tapping one shows a full-screen list of its services over a dimmed wave,
// and the selected service's description appears at the bottom. Coarse-pointer
// phones get this instead of the XMB cross -- main.js picks the mode and marks
// it with body.drawer-mode.

import { esc, iconHTML, itemIcon } from "./icons.js";
import { watchIconShading } from "./iconstyle.js";
import { openService } from "./api.js";

export class Drawer {
  constructor(audio) {
    this.audio = audio;
    this.root = document.getElementById("drawer");
    this.columns = [];
    this.cat = -1; // open category index, -1 = the grid
    this.drill = []; // items drilled into (Settings > Theme Settings > ...)
    this.sel = -1; // selected row of the open list
    this.root.innerHTML = `<div class="drawer-dim"></div><div class="drawer-view"></div>`;
    this.$view = this.root.querySelector(".drawer-view");
    window.addEventListener("popstate", () => this._onPop());
  }

  setColumns(columns) {
    this.columns = columns || [];
    this.cat = -1;
    this.drill = [];
    this.sel = -1;
  }

  show() {
    this._render();
  }

  _items() {
    const last = this.drill[this.drill.length - 1];
    if (last) {
      return typeof last.childrenFn === "function" ? last.childrenFn() : (last.children || []);
    }
    return this.columns[this.cat]?.items || [];
  }

  _listTitle() {
    const last = this.drill[this.drill.length - 1];
    return last ? (last.title || "") : (this.columns[this.cat]?.label || "");
  }

  _render() {
    this.root.classList.toggle("cat-open", this.cat >= 0);
    // (a fresh view node each render, so its entry animation replays)
    const view = document.createElement("div");
    view.className = "drawer-view";
    view.innerHTML = this.cat < 0 ? this._gridHTML() : this._listHTML();
    this.root.replaceChild(view, this.$view);
    this.$view = view;
    if (this.cat < 0) {
      this.$view.querySelectorAll(".drawer-cell").forEach((el) =>
        el.addEventListener("click", () => this._openCat(+el.dataset.i)));
    } else {
      this.$view.querySelector(".drawer-back").addEventListener("click", () => history.back());
      this.$view.querySelectorAll(".drawer-row").forEach((el) =>
        el.addEventListener("click", () => this._tapRow(+el.dataset.j)));
      if (this.sel >= 0) this._selectRow(this.sel);
    }
    watchIconShading(this.root);
  }

  _gridHTML() {
    // (no header of its own: the info box -- date, time and the clock -- sits
    // above the grid, centred; see body.drawer-mode #infobox in styles.css)
    const cells = this.columns.map((c, i) =>
      `<div class="drawer-cell" data-i="${i}">${iconHTML(c.icon)}` +
      `<span class="drawer-cell-label">${esc(c.label)}</span></div>`).join("");
    return `<div class="drawer-grid">${cells}</div>`;
  }

  _listHTML() {
    const rows = this._items().map((it, j) => {
      const t = typeof it.title === "function" ? it.title() : (it.title || "");
      return `<div class="drawer-row${j === this.sel ? " sel" : ""}" data-j="${j}">` +
        `${itemIcon(it)}<span class="drawer-row-title">${esc(t)}</span></div>`;
    }).join("");
    return `<div class="drawer-head">` +
      `<div class="drawer-back"><img src="./assets/icons/system/arrow_left.png" alt=""></div>` +
      `<span class="drawer-catname">${esc(this._listTitle())}</span></div>` +
      `<div class="drawer-list">${rows}</div>` +
      `<div class="drawer-desc"></div>`;
  }

  _openCat(i) {
    this.cat = i;
    this.drill = [];
    this.sel = -1;
    this.audio.play("enter", 0.6);
    history.pushState({ drawer: 1 }, "");
    this._render();
  }

  _tapRow(j) {
    const it = this._items()[j];
    if (!it) return;
    if (it.children || it.childrenFn) {
      this.audio.play("enter", 0.6);
      this.drill.push(it);
      this.sel = -1;
      history.pushState({ drawer: 1 }, "");
      this._render();
      return;
    }
    if (typeof it.action === "function") {
      this.audio.play("enter", 0.6);
      it.action();
      return;
    }
    // (a link: the first tap selects it and shows its description at the
    // bottom; a second tap on the selected row opens it -- mistap-proof)
    if (this.sel !== j) {
      this.audio.play("cursor_down", 0.4);
      this._selectRow(j);
      return;
    }
    this.audio.play("enter", 0.6);
    openService(it.url);
  }

  _selectRow(j) {
    this.sel = j;
    this.$view.querySelectorAll(".drawer-row").forEach((el, i) =>
      el.classList.toggle("sel", i === j));
    const it = this._items()[j];
    const sub = it ? (typeof it.sub === "function" ? it.sub() : it.sub) : "";
    const desc = this.$view.querySelector(".drawer-desc");
    desc.textContent = sub || "";
    desc.classList.toggle("show", !!(it && sub));
  }

  // (the back button and the phone's own back gesture both land here: every
  // open category and drill level pushed exactly one history entry)
  _onPop() {
    if (this.cat < 0) return;
    this.audio.play("back", 0.5);
    if (this.drill.length) this.drill.pop();
    else this.cat = -1;
    this.sel = -1;
    this._render();
  }
}