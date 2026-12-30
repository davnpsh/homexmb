# Styling guide

How the code in this repository should look and read. The backend is Deno +
oak (`main.ts`); the frontend is vanilla JS ES modules and one pure CSS file
under `public/`. There is no build step, so nothing here is enforced by a
formatter on commit — follow it by hand.

## Comments: minimal, and only the things code can't say

Comments are the most common way code stops being readable. The rule for this
project:

- **Default to no comment.** If the comment restates what the code does, delete
  it. `// loop over categories` above `for (const c of categories)` is noise.
- **Explain *why*, never *what*.** Why a constant has that value, why a
  workaround exists, why a branch is unreachable in practice. That knowledge is
  not recoverable from the code; the code itself is.
- **Record provenance.** This frontend is a port/recreation of MaXMB and the PS3
  wave engine (sagemono/moyou), and many values are measured from real
  1920x1080 XMB captures. Where a magic number came from (a capture pixel, a
  firmware value, an upstream constant we deliberately changed), say so in one
  line — e.g. `// x 1329 of the 1920x1080 capture`. Future readers (including
  agents) will otherwise try to "fix" tuned values.
- **Mark user-tuned choices.** Where a value is deliberately different from the
  upstream/reference we port from, note it (AGENTS.md lists the standing ones)
  so nobody reverts them.
- **Keep comments short.** One or two lines. If a comment needs a paragraph,
  the code usually wants a small named function or a clearer name instead.
- **No commented-out code.** Delete it; git remembers.
- **Empty catch blocks get a one-liner** explaining why swallowing is fine
  (`// serve anyway`, `// try the next candidate`).

## Code should be understandable by a human

The codebase is small and stays small. Write for the person reading it at 2am:

- **Small functions, one job each.** Name them after what they return or do
  (`loadConfig`, `warmIcons`, `escapeHtml`).
- **Guard clauses and early returns** over nested `if/else`.
- **No clever one-liners.** A readable `.map` chain beats a dense regex or a
  ternary pyramid. If a line needs squinting, split it.
- **Name your magic numbers.** Layout metrics live as named constants at the top
  of their module (`public/js/icons.js` is the model: `CAT_Y`, `ITEM_PITCH`,
  `DRILL_STEP`, each a fraction of the 1920x1080 reference frame).
- **Avoid state you can derive.** Prefer recomputing from the config (which is
  read fresh per request by design) over caching or mirroring it.
- **Keep modules single-purpose.** `public/js/` already splits cleanly:
  `api.js` (input), `audio.js` (sounds), `clock.js` (info box), `icons.js` /
  `iconshade.js` / `iconstyle.js` (icon shading), `wave.js` / `wavegl.js` /
  `ps3wave/` (backgrounds), `xmb.js` (the cross), `sidemenu.js`, `marquee.js`,
  `keybinds.js`. New behavior goes in the matching module, or a new one — not
  into `main.js` unless it's boot wiring.

## Formatting

- **Deno defaults for everything TypeScript/JS**: 2-space indent, double
  quotes, semicolons, ~80-column lines. `deno fmt` if you run it; don't fight
  its choices.
- **TOML configs are tab-indented** for readability (`config.example.toml`);
  the indentation is cosmetic.
- **CSS**: one file, `public/styles.css`, organized with banner comments
  (`/* ---------- section name ---------- */`). Keep rules compact — the file
  uses single-line rules for small selectors and multi-line only when a rule
  genuinely needs several properties. Use `vh`/`vw`/`vmin` units for XMB sizes
  so everything scales with the console's aspect; tokens (fonts, colors) go in
  `:root`.
- **No minification, no build step, no framework, no CSS framework.** Ever.

## Naming

- `camelCase` for variables, functions, and module exports; `UPPER_SNAKE_CASE`
  for module-level constants and lookup tables (`TOML_PATH`, `MIME`,
  `CATEGORY_ICONS`).
- CSS classes and IDs: lowercase, hyphen-separated (`.ib-box`, `.p3tbg`),
  matching the MaXMB-derived markup where they exist.
- Keep MaXMB-derived names (`xmb.js`, `WaveBackground`, `iconshade.js`) — they
  trace the code back to its upstream.

## Things not to touch

- Don't cache the TOML config in memory; it is re-read on every request on
  purpose.
- Don't "fix" the tuned sizes, glass-shading brightness constants, or the
  info-box width listed in AGENTS.md — they are the user's choices.
- Don't commit or bake `lines.qrc` (Sony firmware) into the repo or an image.
- Don't change the public surface (`/services.json`, `/icons/:slug.svg`,
  `window.__dashboardConfig`) without a reason stated in the code.
