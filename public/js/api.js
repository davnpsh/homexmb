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

// Open a service URL in a new tab. Shared by the XMB cross and the mobile app
// drawer, so both open services the same way.
export function openService(url) {
  if (!url || url === "#") return;
  window.open(url, "_blank", "noopener,noreferrer");
}
