# AGENTS.md

Guidance for AI coding agents working in this repository.

## What this is

HomeXMB — a minimal, self-hosted **services dashboard**. It displays your
self-hosted services grouped by category. There is no database and no service
health checking — the backend simply renders whatever you put in a TOML config
file, using a faithful recreation of the PS3 XMB UI.

## Stack (DASH, no SQLite)

- **Deno** + **oak** — HTTP server (`main.ts`). JSR dependencies (`@oak/oak`,
  `@std/toml` for the config) are pinned in `deno.json` imports; keep
  `deno.lock` in sync when they change.
- **MaXMB-derived frontend** (`public/`) — a slim set of vanilla JS ES modules,
  one pure CSS file, the PS3's own wave and sparkles (Original wave engine,
  with a procedural WebGL2 fallback), PS3 font/icons/sounds. No build
  step, no framework, no boot animation, no PSN/friends/trophies/games/media.
  Based on https://github.com/MaxiBono/MaXMB (MIT for its own code; bundled
  PlayStation assets are not MIT — personal, non-commercial use).
- `public/js/main.js` reads the embedded config, maps TOML categories/services
  onto `public/js/xmb.js`, appends a built-in **Settings** column, and wires
  keyboard, mouse, and Web Gamepad navigation plus XMB sound effects.

## Conventions

- Follow `STYLE.md` (repo root): keep comments minimal — only *why*, provenance,
  and user-tuned values — and write code a human can read at a glance.
- Config is read **fresh on every request** from the TOML file — do not cache it
  in memory. `main.ts` injects it into `public/index.html` as
  `window.__dashboardConfig` and also exposes `/services.json`.
- Background: `public/js/wave.js` (MaXMB's `WaveBackground` shim) drives one of
  two engines: **Original** (`public/js/ps3wave/`, a port of
  [sagemono/moyou](https://github.com/sagemono/moyou) — the PS3's own wave rope
  simulation, RSX shaders and `particles.elf` sparkles, drawn from the
  console's `lines.qrc`, firmware 4.93) or **linkev** (`public/js/wavegl.js`,
  the procedural WebGL2 recreation). Original is the default and falls back to
  linkev automatically when `lines.qrc` is missing or the GPU can't run it.
  `lines.qrc` goes in `public/assets/wave/` — git- and Docker-ignored (Sony
  firmware: never commit it, never bake it into an image). Keep
  `ps3wave/LICENSE-moyou.txt` (MIT, © sagemono) with the port.
- `public/js/main.js` builds columns from `categories:`; each service becomes a
  row whose `sub` is the description and whose Simple Icons logo is shaded into
  MaXMB's glass icon style via `/icons/:slug.svg` (proxied by `main.ts` so
  canvas shading is not blocked by CORS). A built-in `Settings` column
  (`Theme Settings` → `Color`) opens a MaXMB-style side swatch menu and applies
  the chosen color the MaXMB way: the console's measured background gradient
  for that square (`SQUARE_LOOKS`, with the Original wave's capture-fitted
  `ORIG_SQUARES` values), month colors off, and the square's wave/sparkle
  tints (white light with the Original wave); the choice is persisted in
  `localStorage` (`homelsp.bgColor`).
- XMB drilldown is MaXMB-style (anchor/ghost context, not an in-place column
  replacement). Per-column selection is remembered (`col.sel` in `public/js/xmb.js`).
- Sizes are tuned, not all capture-measured (user's choices — don't "fix" them
  back): the top-right info box (`.ib-box` in `public/styles.css`) uses
  MaXMB's full-form width (30.78vw, x 1329 of the 1920x1080 capture — not the
  logged-out short 21.4vw form, even though the page is always `no-user`), and
  category icons are bigger than MaXMB's captures (12.8vh, 18vh selected, vs
  the 16.64vh selected service icon).
- Icon shading (`public/js/iconshade.js` / `public/js/iconstyle.js`): service
  icons are normalized by visible alpha bbox to a 72% fill (aspect ratio
  preserved), then shaded with MaXMB `glossy` (translucent, non-solid). Category
  PS3 system icons are shaded with the same glossy path. The glass brightness
  constants are user-tuned (softer than MaXMB's originals, which are kept in
  the `iconshade.js` comments) — don't revert them. The tint is Icon Color
  "Original" as on the console: the wave's `iconAutoRgb` (the background's
  brighter end at full brightness, mixed 55% toward white — `_updateIconAuto`),
  re-shaded via `wave.onIconAuto` and checked every minute for Month and Time
  Colors; the shade cache keeps only the tints in use (`pruneShades`). The tint
  follows the background's cross-fade to a new colour rather than jumping ahead
  of it: the Original wave reads the colours back from what's actually drawn
  (`backgroundPixelsLive` / `bgFading` in `public/js/ps3wave/renderer.js`), and
  `wave.js`'s `_followBgFade` re-reads the tint while the fade runs. SVGs are
  reloaded with explicit `width`/`height` from their `viewBox` before shading to
  avoid the Firefox 300x150 intrinsic-size distortion.
- Static assets under `public/` are served by `main.ts` with a safe path check;
  the binary still needs `public/` next to it. `public/assets/` holds the Rodin
  font, the PS3 system icons used by the XMB, navigation sounds, and
  `manifest.json`. `public/js/` holds the vanilla JS modules used by the XMB
  cross (including `sidemenu.js` for the color picker).
- Do not introduce a CSS framework, bundler, or build step.

## Testing

To save tokens, **never test changes yourself** (no spinning up the server, no
curl/browser checks, no running the app to verify behavior). Instead, prompt the
user to test the changes or fixes and give feedback on them.

## Running

Local dev uses Docker (hot reload via bind mount):

```bash
docker compose -f docker-compose.dev.yml up --build   # serves config.example.toml, hot-reloads
```

For a bare Deno run (requires Deno 2.x locally): `deno task dev` (config.example.toml)
or `deno task start` (reads ./config/config.toml).

## Config

- `config.toml` — the real config (gitignored; not committed).
- `config.example.toml` — committed template. `[[categories]]` tables list the
  sections; each has `[[categories.services]]` entries with `name`, `url`,
  `icon` (Simple Icons slug, optional), and `description` (optional). A
  service `icon` may use an `xmb:` prefix (e.g. `icon = "xmb:music"`) to pick
  a PS3 system icon — the name is shorthand for `icon_<name>.png` (only those
  exist). An
  optional `icon` on a category selects a MaXMB system icon (e.g.
  `icon_network.png`, or a `url` / `cust` picture). A top-level `title` sets
  the browser page title. The files are tab-indented for readability; the
  indentation is cosmetic — TOML ignores leading whitespace.

## Docker

### Production image
Multi-stage `Dockerfile`: the `denoland/deno:debian-2.9.2` stage compiles a
standalone binary via `deno compile`; the runtime stage is `debian:13-slim`.
A minimal default config is baked at `/app/config/config.toml`.

CI (`.github/workflows/docker.yml`) builds and pushes the image to GitHub
Container Registry (`ghcr.io/<owner>/<repo>:latest`) on every push to `main`.
The published package defaults to **private** — set it public in the repo's
Packages settings if you want others to pull.

`docker-compose.yml` is production-only. It bind-mounts `./config` (the TOML
config) and, read-only, `./public/assets/wave` — the host directory where the
user drops the console's `lines.qrc` (Sony firmware, `.dockerignore`d, never
in the image); the container serves it from there and the Original wave picks
it up with no rebuild. An empty/missing directory just means the procedural
wave fallback.

### Dev environment
`Dockerfile.dev` runs the source directly with `deno run --watch` (no compile).
`docker-compose.dev.yml` bind-mounts the repo and serves `config.example.toml`
by default. Lift it with:

```bash
docker compose -f docker-compose.dev.yml up --build
```
