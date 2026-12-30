import { Application, Router } from "@oak/oak";
import { parse } from "@std/toml";

interface Service {
  name: string;
  url: string;
  icon?: string;
  description?: string;
}

interface Category {
  name: string;
  icon?: string;
  services: Service[];
}

interface Config {
  title?: string;
  categories: Category[];
}

const TOML_PATH = Deno.env.get("CONFIG_PATH") ?? "config/config.toml";
const PUBLIC_DIR = "public";

// Simple Icons SVG proxy: serving them from our own origin lets MaXMB's icon
// shader read them into a canvas without CORS tainting, and avoids a burst of
// cross-origin requests from the browser on first load.
const iconCache = new Map<string, string>();

async function simpleIcon(slug: string): Promise<string | null> {
  const cached = iconCache.get(slug);
  if (cached !== undefined) return cached;
  try {
    const res = await fetch(`https://cdn.simpleicons.org/${slug}/ffffff`);
    if (!res.ok) return null;
    const svg = await res.text();
    if (iconCache.size > 500) iconCache.clear();
    iconCache.set(slug, svg);
    return svg;
  } catch {
    return null;
  }
}

// Warm the Simple Icons cache for the slugs a config uses, so the browser's
// first fetch of each logo is answered from memory instead of the CDN — a
// cold CDN fetch per icon is what made the first page load show icons
// "loading".
function warmIcons(config: Config): Promise<unknown> {
  const slugs = new Set<string>();
  for (const c of config.categories || []) {
    for (const s of c.services || []) {
      // "xmb:..." icons are PS3 system files, not Simple Icons slugs.
      if (s.icon && !String(s.icon).startsWith("xmb:")) {
        slugs.add(String(s.icon).toLowerCase());
      }
    }
  }
  return Promise.all([...slugs].map((slug) => simpleIcon(slug)));
}

const MIME: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".ogg": "audio/ogg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".wav": "audio/wav",
  ".webm": "video/webm",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

async function loadConfig(): Promise<{ config: Config; path: string }> {
  const candidates = [TOML_PATH, "config.example.toml"];
  for (const path of candidates) {
    try {
      const raw = await Deno.readTextFile(path);
      const cfg = parse(raw) as Partial<Config>;
      return {
        config: { title: cfg.title, categories: cfg.categories ?? [] },
        path,
      };
    } catch {
      // try the next candidate
    }
  }
  return { config: { title: "Services", categories: [] }, path: TOML_PATH };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// JSON embedded in an HTML <script> must not be able to close the tag.
function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

const router = new Router();

router.get("/", async (ctx) => {
  const { config } = await loadConfig();
  // Keep the icon cache warm for whatever the config now points at (a no-op
  // for slugs that are already cached).
  void warmIcons(config);
  const title = escapeHtml(config.title ?? "Services");
  const html = await Deno.readTextFile(`${PUBLIC_DIR}/index.html`);
  const injected =
    `<script>window.__dashboardConfig = ${safeJson(config)};</script>`;
  ctx.response.type = "text/html; charset=utf-8";
  ctx.response.body = html
    .replaceAll("{{TITLE}}", title)
    .replace("<!-- {{CONFIG}} -->", injected);
});

router.get("/services.json", async (ctx) => {
  const { config } = await loadConfig();
  ctx.response.type = "application/json; charset=utf-8";
  ctx.response.body = config;
});

router.get("/icons/:file", async (ctx) => {
  const match = /^([a-z0-9-]+)\.svg$/i.exec(ctx.params.file ?? "");
  if (!match) {
    ctx.response.status = 400;
    return;
  }
  const svg = await simpleIcon(match[1].toLowerCase());
  if (svg === null) {
    // Unknown Simple Icons slug: fall back to the PS3 info icon.
    ctx.response.type = "image/png";
    ctx.response.body = await Deno.readFile(`${PUBLIC_DIR}/assets/icons/system/tex_info.png`);
    return;
  }
  ctx.response.headers.set("cache-control", "public, max-age=86400");
  ctx.response.type = "image/svg+xml; charset=utf-8";
  ctx.response.body = svg;
});

// Serve the MaXMB-derived static frontend from public/.
router.get("/(.*)", async (ctx) => {
  const pathname = ctx.request.url.pathname;
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0 || segments.some((s) => s === "." || s === "..")) {
    ctx.response.status = 400;
    return;
  }
  const file = `${PUBLIC_DIR}/${segments.join("/")}`;
  const ext = segments[segments.length - 1].includes(".")
    ? "." + segments[segments.length - 1].split(".").pop()!.toLowerCase()
    : "";
  try {
    const data = await Deno.readFile(file);
    ctx.response.type = MIME[ext] ?? "application/octet-stream";
    ctx.response.headers.set("cache-control", "no-cache");
    ctx.response.body = data;
  } catch {
    ctx.response.status = 404;
    ctx.response.body = "Not found";
  }
});

const app = new Application();
app.use(router.routes());
app.use(router.allowedMethods());

// Warm the icon cache from the active config before serving, so the very
// first page load is answered from memory. Bounded, so an unreachable CDN
// can't hold the server back.
try {
  const { config } = await loadConfig();
  await Promise.race([
    warmIcons(config),
    new Promise((resolve) => setTimeout(resolve, 4000)),
  ]);
} catch {
  // serve anyway
}

const port = Number(Deno.env.get("PORT") ?? 8000);
console.log(`Service dashboard listening on http://localhost:${port}`);
await app.listen({ port });
