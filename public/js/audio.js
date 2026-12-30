// Plays the bundled PS3 XMB sound effects through Web Audio.
// The AudioContext is created on the first user gesture (autoplay policy, and
// avoids blocking page load in browsers without an audio device).

export class AudioManager {
  constructor(manifest) {
    this.files = manifest.sounds || {};
    this.buffers = {};
    this.enabled = true;
    this.hold = false;
    this.master = 1;
    this.sfxVol = 1;
    this.ctx = null;
    const wake = () => this._ensure();
    window.addEventListener("keydown", wake, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
  }

  _ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)({
        latencyHint: "interactive",
      });
      // Keep the Web Audio output warm so the first cursor tick isn't late.
      const keep = this.ctx.createConstantSource();
      keep.offset.value = 0.000001;
      keep.connect(this.ctx.destination);
      keep.start();
      for (const role of Object.keys(this.files)) this.load(role);
    } catch (e) {
      this.ctx = null;
    }
    return this.ctx;
  }

  async load(role) {
    if (this.buffers[role]) return this.buffers[role];
    const file = this.files[role];
    if (!file || !this.ctx) return null;
    const url = /^(\.\/|https?:|blob:|data:)/.test(file)
      ? file
      : `./assets/sounds/${file}`;
    try {
      const data = await (await fetch(url)).arrayBuffer();
      const buf = await new Promise((resolve, reject) => {
        const q = this.ctx.decodeAudioData(data, resolve, reject);
        if (q && q.catch) q.catch(() => {});
      });
      this.buffers[role] = buf;
      return buf;
    } catch (e) {
      return null;
    }
  }

  ready(role) {
    return this.load(role);
  }

  play(role, volume = 0.6) {
    if (!this.enabled || this.hold) return;
    const ctx = this._ensure();
    if (!ctx) return;
    const buf = this.buffers[role] || (role === "ok" ? this.buffers.enter : null);
    if (!buf) {
      if (this.files[role]) this.load(role);
      return;
    }
    try {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buf;
      gain.gain.value = Math.max(0, Math.min(1, volume * this.sfxVol * this.master));
      src.connect(gain).connect(ctx.destination);
      src.start();
    } catch (e) {}
  }

  release() {
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }
}
