// Minimal browser-side shim for MaXMB-derived modules (no Rust backend).

export const Input = {
  lastKind: "keyboard",
  held: { l2: false, r2: false, enter: false },
  sticks: null,
  picking: 0,
};

export function call() {
  return Promise.resolve(null);
}

export function logLine() {}

export function assetUrl(path) {
  return path;
}
