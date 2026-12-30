// Top-right PS3 XMB info box: date, time and the analog clock.

export class InfoBox {
  constructor(el) {
    this.el = el;
    this.timeFormat = "24";
    this.dateFormat = "DD/MM/YYYY";
    this._build();
    this._tick();
    setInterval(() => this._tick(), 10000);
  }

  setTimeFormat(fmt) {
    this.timeFormat = fmt === "12" ? "12" : "24";
    this._tick();
  }

  setDateFormat(fmt) {
    if (["DD/MM/YYYY", "MM/DD/YYYY", "YYYY/MM/DD"].includes(fmt)) {
      this.dateFormat = fmt;
      this._tick();
    }
  }

  _build() {
    this.el.innerHTML = `
      <div class="ib-box">
        <span class="ib-dt"><span class="ib-date"></span><span class="ib-time"></span></span>
        <svg class="ib-clock" viewBox="0 0 40 40" width="26" height="26" aria-hidden="true">
          <defs><radialGradient id="ibFace" cx="0.6" cy="0.62" r="0.62">
            <stop offset="0" stop-color="#000" stop-opacity="0.2"/>
            <stop offset="0.6" stop-color="#000" stop-opacity="0.26"/>
            <stop offset="1" stop-color="#000" stop-opacity="0.55"/>
          </radialGradient></defs>
          <circle class="ib-face" cx="20" cy="20" r="15.8" fill="url(#ibFace)"/>
          <circle cx="20" cy="20" r="17.5" fill="none" stroke="currentColor" stroke-width="3.6"/>
          <line class="ib-hour" x1="20" y1="20" x2="20" y2="11" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
          <line class="ib-min" x1="20" y1="20" x2="20" y2="8" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
        </svg>
      </div>`;
    this.$date = this.el.querySelector(".ib-date");
    this.$time = this.el.querySelector(".ib-time");
    this.$hour = this.el.querySelector(".ib-hour");
    this.$min = this.el.querySelector(".ib-min");
  }

  _tick() {
    const d = new Date();
    const dd = String(d.getDate());
    const mo = String(d.getMonth() + 1);
    this.$date.textContent = this.dateFormat === "MM/DD/YYYY" ? `${mo}/${dd}` : `${dd}/${mo}`;
    const mm = String(d.getMinutes()).padStart(2, "0");
    if (this.timeFormat === "12") {
      const h = d.getHours();
      this.$time.textContent = `${h % 12 || 12}:${mm} ${h < 12 ? "AM" : "PM"}`;
    } else {
      this.$time.textContent = `${d.getHours()}:${mm}`;
    }
    const minAngle = ((d.getMinutes() + d.getSeconds() / 60) * 6) % 360;
    const hourAngle = (((d.getHours() % 12) + d.getMinutes() / 60) * 30) % 360;
    this.$min.setAttribute("transform", `rotate(${minAngle} 20 20)`);
    this.$hour.setAttribute("transform", `rotate(${hourAngle} 20 20)`);
  }
}
