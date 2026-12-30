// The console's wave file, read once: lines.qrc (decoded and its programs transpiled).

import { Archive } from "./formats.js";
import { loadAssets } from "./renderer.js";

// The PS3's own files (firmware 4.93, see assets/wave/README.txt) are served
// from public/assets/wave/ (untracked, never committed): fetched from there.
// A checkout or image without them has none, and the Original wave gives up
// to linkev's (wave.js).
export async function fetchPs3File(name) {
  const r = await fetch("./assets/wave/" + name);
  if (!r.ok) throw new Error("no " + name + (r.status ? " (" + r.status + ")" : ""));
  return new Uint8Array(await r.arrayBuffer());
}

let _files = null;
export function loadFiles() {
  if (_files) return _files;
  _files = (async () => {
    const archive = await Archive.fromBytes(await fetchPs3File("lines.qrc"));
    return { archive, assets: loadAssets(archive) };
  })();
  _files.catch(() => { _files = null; });
  return _files;
}