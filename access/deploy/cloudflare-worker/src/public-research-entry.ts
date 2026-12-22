import { isPrivateReadAsset, publicDownloadAsset, publicPrototypeAsset, publicReadDataAsset, publicReadingPage, standList, withReaderSecurity } from "./public-prototypes.ts";
import { localizeHead, HEADS } from "./public-head.ts";
import { entryReport, logAsset } from "./entry-log.ts";
import { resolveLocale } from "../../../../bonsai/lib/locale-tag.mjs";
import { entryProblem } from "../../../web/src/entry-problem.mjs";


interface Env {
  ASSETS: Fetcher;
}

function textResponse(message: string, status: number, method: string): Response {
  return withReaderSecurity(new Response(method === "HEAD" ? null : message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  }));
}

// Icons, the crawler files and the link cards live at the root of the research build.
// The theme script sets the reader's theme before a page paints (web/public/theme.js).
// The service worker stands at the root so that its scope covers the stands' pages (web/public/sw.js).
// The web app manifest and its icons let a phone install the site as an app (web/public/manifest.webmanifest).
const ROOT_FILES = new Set([
  "/favicon.svg", "/favicon.ico", "/apple-touch-icon.png", "/robots.txt", "/sitemap.xml", "/theme.js", "/sw.js",
  "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon-512-maskable.png",
  "/cosmos.css", "/cosmos.js", "/tree-mark.svg", "/tree-mark-2x.svg", "/tree-mark-noon.svg",
]);
const rootFile = (pathname: string) => ROOT_FILES.has(pathname)
  || /^\/sitemap-[1-9]\d*\.xml$/.test(pathname)
  || /^\/og\/[a-z-]+\.jpg$/.test(pathname)
  || /^\/trees\/[a-z0-9-]+\.svg$/.test(pathname)
  || /^\/cosmos\/[a-z-]+\.webp$/.test(pathname);

// Only HTML documents get a recovery page. Scripts, JSON and downloads retain their own HTTP contract.
async function documentResponse(request: Request, load: () => Promise<Response>): Promise<Response> {
  const response = await load().catch(() => null);
  if (response && response.status < 500) return response;
  if (response) await response.body?.cancel().catch(() => {});
  const url = new URL(request.url);
  const id = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
  console.error({message: "tos.entry", source: "worker", stage: "document", id,
    stand: url.pathname.match(/^\/(antiquity|aesthetics|population|zarathustra)\//)?.[1]
      ?? (url.pathname.startsWith("/read/") ? "library" : "home"),
    status: response?.status ?? 0, served: 503});
  const locale = resolveLocale(url.searchParams.get("lang"), null)
    ?? resolveLocale(url.pathname.match(/^\/read\/([^/]+)\//)?.[1], null)
    ?? resolveLocale(request.headers.get("Accept-Language")?.split(",")[0]?.split(";")[0]);
  const { lang, title, site, content } = entryProblem(locale, undefined, id);
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} · ${site}</title><link rel="stylesheet" href="/__research/entry-status.css">
    <script src="/theme.js"></script></head><body>${content}</body></html>`;
  return withReaderSecurity(new Response(request.method === "HEAD" ? null : html, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  }));
}

function standPage(env: Env, request: Request, page: string): Promise<Response> {
  return documentResponse(request, () => standAsset(env, request, page));
}

async function standAsset(env: Env, request: Request, page: string): Promise<Response> {
  const url = new URL(request.url);
  const requestedLocale = url.searchParams.get("lang");
  const locale = resolveLocale(requestedLocale, null);
  const stand = page === "/home/" ? "home" : page.replaceAll("/", "");
  if (requestedLocale && locale) {
    const localized = await env.ASSETS.fetch(new Request(new URL(`/_entry/${stand}/${locale}/`, request.url), request));
    if (localized.ok || localized.status === 304 || localized.status >= 500) return withReaderSecurity(localized);
  }
  const response = await env.ASSETS.fetch(new Request(new URL(page, request.url), request));
  if (!response.ok || request.method === "HEAD" || !HEADS[stand] || !locale) return withReaderSecurity(response);
  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  headers.delete("ETag");
  return withReaderSecurity(new Response(localizeHead(await response.text(), stand, requestedLocale), { status: response.status, headers }));
}

function localeEntryNoIndex(url: URL): boolean {
  return url.searchParams.get("experience") === "reference" && Boolean(url.searchParams.get("item"));
}

function withLegacyNoIndex(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, follow");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function redirectPath(url: URL, pathname: string): Response {
  const target = new URL(url);
  target.pathname = pathname;
  return withReaderSecurity(Response.redirect(target.toString(), 308));
}

async function hashedPage(env: Env, request: Request, pathname: string): Promise<Response | null> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pathname));
  const bucket = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("").slice(0, 3);
  // Conditions and ranges describe the public HTML path, not this implementation JSON.
  const index = await env.ASSETS.fetch(new Request(new URL(`/_read/${bucket}.json`, request.url)));
  if (index.status >= 500) return index;
  if (!index.ok) return null;
  let pages: unknown;
  try { pages = JSON.parse(await index.text()); } catch { return null; }
  if (!pages || typeof pages !== "object" || Array.isArray(pages)) return null;
  const html = (pages as Record<string, unknown>)[pathname];
  if (typeof html !== "string" || !html.startsWith("<!doctype html>")) return null;
  const headers = new Headers(index.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.delete("Content-Length");
  headers.delete("Content-Encoding");
  headers.delete("Content-Range");
  headers.delete("Accept-Ranges");
  headers.delete("Content-MD5");
  headers.delete("ETag");
  return withReaderSecurity(new Response(request.method === "HEAD" ? null : html, { status: 200, headers }));
}

async function download(env: Env, request: Request, asset: NonNullable<ReturnType<typeof publicDownloadAsset>>): Promise<Response> {
  const country = request.cf?.country;
  if (asset.countries && (typeof country !== "string" || !asset.countries.includes(country))) {
    const countries = asset.countries.join(", ");
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Download availability · Tree of Sophia</title><link rel="stylesheet" href="/read/reading.css"></head>
      <body><main class="bound"><h1>Download availability</h1>
      <p>This file is available in ${countries}. <a href="/read/text/${asset.version}/#edition">Open the edition and its sources</a>.</p>
      <p lang="ru">Этот файл доступен в следующих странах — ${countries}.
      <a href="/read/text/${asset.version}/#edition">Открыть издание и источники</a>.</p></main></body></html>`;
    return withReaderSecurity(new Response(request.method === "HEAD" ? null : html, {
      status: 403, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
    }));
  }
  const response = await env.ASSETS.fetch(new Request(new URL(asset.assetPath, request.url), request));
  if (!response.ok && response.status !== 304) return textResponse("not found", 404, request.method);
  const headers = new Headers(response.headers);
  headers.set("Content-Type", asset.extension === "epub" ? "application/epub+zip" : "text/plain; charset=utf-8");
  if (asset.countries) headers.set("Cache-Control", "private, no-store");
  headers.set("Content-Disposition", `attachment; filename="${asset.filename}"`);
  headers.set("X-Robots-Tag", "noindex");
  const etag = `"sha256-${asset.digest}"`;
  headers.set("ETag", etag);
  if (request.headers.get("If-None-Match")?.split(",").some(value => value.trim().replace(/^W\//, "") === etag)) {
    await response.body?.cancel();
    headers.delete("Content-Length");
    return withReaderSecurity(new Response(null, { status: 304, headers }));
  }
  return withReaderSecurity(new Response(request.method === "HEAD" ? null : response.body, { status: response.status, statusText: response.statusText, headers }));
}

function canonicalReadAlias(tail: string): string | null {
  if (tail === "read" || tail === "read/" || tail === "read/index.html") return "/read/en/";
  const pathname = `/${tail}`;
  if (pathname.endsWith("/index.html")) {
    const target = pathname.slice(0, -"index.html".length);
    return publicReadingPage(target) ? target : null;
  }
  if (publicReadingPage(pathname) || publicReadDataAsset(pathname) || publicDownloadAsset(pathname)) return pathname;
  if (!pathname.endsWith("/") && publicReadingPage(`${pathname}/`)) return `${pathname}/`;
  return null;
}

async function readRoute(env: Env, request: Request, pathname: string): Promise<Response> {
  if (publicReadingPage(pathname)) return documentResponse(request, async () => {
    const subject = /^\/read\/[^/]+\/[^/]+\/[^/]+\/[^/]+\/$/.test(pathname);
    if (subject || /^\/read\/text\/[^/]+\/(?:[^/]+|section\/[^/]+|quote\/[a-f0-9]{64})\/$/.test(pathname)) {
      return (await hashedPage(env, request, pathname)) ?? await notFound(env, request);
    }
    const response = await env.ASSETS.fetch(new Request(new URL(pathname, request.url), request));
    return response.ok || response.status === 304 || response.status >= 500 ? withReaderSecurity(response) : await notFound(env, request);
  });
  const dataAsset = publicReadDataAsset(pathname);
  if (dataAsset) {
    const response = await env.ASSETS.fetch(new Request(new URL(dataAsset, request.url), request));
    return response.ok || response.status === 304 ? withReaderSecurity(response) : await notFound(env, request);
  }
  const downloadAsset = publicDownloadAsset(pathname);
  return downloadAsset ? download(env, request, downloadAsset) : await notFound(env, request);
}

/** The page for an address the site does not hold, with the status that says so. */
async function notFound(env: Env, request: Request): Promise<Response> {
  const page = await env.ASSETS.fetch(new Request(new URL("/not-found/", request.url)));
  if (!page.ok) return textResponse("not found", 404, request.method);
  const headers = new Headers(page.headers);
  headers.set("Cache-Control", "no-store");
  return withReaderSecurity(new Response(request.method === "HEAD" ? null : page.body, { status: 404, headers }));
}

// The stand list is read once per assets binding (one per isolate in production).
const standLists = new WeakMap<Fetcher, () => Promise<readonly string[]>>();

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/__diagnostics/entry") return entryReport(request, url);
    if (url.pathname === "/health" || ["/api/", "/__edge/", "/static/"].some(prefix => url.pathname.startsWith(prefix))) {
      return notFound(env, request);
    }
    if (url.hostname.toLowerCase() === "www.treeofsophia.com") {
      url.hostname = "treeofsophia.com";
      return withReaderSecurity(Response.redirect(url.toString(), 308));
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return textResponse("method not allowed", 405, request.method);
    }

    // Search Console rechecks this exact public file. A static .html asset
    // would be redirected to its extensionless path by the assets binding.
    const verification = "googleb493a002a43d67a0.html";
    if (url.hostname === "treeofsophia.com" && url.pathname === "/" + verification) {
      return withReaderSecurity(new Response(request.method === "HEAD" ? null : "google-site-verification: " + verification, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
      }));
    }

    // Internal generated maps and files are reachable only through validated routes below.
    if (isPrivateReadAsset(url.pathname)) return notFound(env, request);

    if (!standLists.has(env.ASSETS)) standLists.set(env.ASSETS, standList(() => env.ASSETS.fetch(new Request(new URL("/stands.json", request.url)))));
    const stands = await standLists.get(env.ASSETS)!();
    const legacy = localeEntryNoIndex(url);

    // Preserve the application's item selection and localized fallback.
    // Search results should point at the corresponding article in the library.
    if (legacy) {
      const path = url.pathname.replace(/^\/__research\//, "/");
      if (["/", "/index.html", "/home", "/home/", "/home/index.html"].includes(path)) {
        return withLegacyNoIndex(await standPage(env, request, "/home/"));
      }
      if (path === "/read" || path.startsWith("/read/")) {
        const target = canonicalReadAlias(path.slice(1));
        return withLegacyNoIndex(target ? await readRoute(env, request, target) : await notFound(env, request));
      }
      const page = publicPrototypeAsset(path.replace(/\/index\.html$/, "/"), stands);
      if (page) return withLegacyNoIndex(await standPage(env, request, page));
    }

    // Stable public paths replace implementation paths while preserving the full query string.
    if (url.pathname === "/index.html" || url.pathname === "/home" || url.pathname === "/home/" || url.pathname === "/home/index.html") {
      return redirectPath(url, "/");
    }
    if (url.pathname === "/read/" || url.pathname === "/read") {
      return redirectPath(url, "/read/en/");
    }
    if (url.pathname.startsWith("/__research/")) {
      const tail = url.pathname.slice("/__research/".length);
      if (isPrivateReadAsset(`/${tail}`)) return notFound(env, request);
      if (tail === "home/" || tail === "home" || tail === "home/index.html") {
        return redirectPath(url, "/");
      }
      if (tail === "read" || tail.startsWith("read/")) {
        const target = canonicalReadAlias(tail);
        return target ? redirectPath(url, target) : await notFound(env, request);
      }
      const oldStand = /^([a-z0-9][a-z0-9-]*)(?:\/(?:index\.html)?)?$/.exec(tail)?.[1];
      if (oldStand && stands.includes(oldStand)) {
        return redirectPath(url, `/${oldStand}/`);
      }
      url.pathname = `/${tail}`;
      let response: Response;
      try { response = await env.ASSETS.fetch(new Request(url, request)); }
      catch (error) { logAsset(url, null); throw error; }
      logAsset(url, response);
      return withReaderSecurity(response);
    }

    const indexedPage = /^\/([a-z0-9][a-z0-9-]*)\/index\.html$/.exec(url.pathname)?.[1];
    if (indexedPage && stands.includes(indexedPage)) {
      return redirectPath(url, `/${indexedPage}/`);
    }
    const stand = publicPrototypeAsset(url.pathname, stands);
    if (stand && url.pathname !== stand) return redirectPath(url, stand);
    const page = url.pathname === "/" ? "/home/" : stand;
    if (page) return standPage(env, request, page);

    if (url.pathname.startsWith("/read/")) {
      const target = canonicalReadAlias(url.pathname.slice(1));
      if (target) return target === url.pathname ? readRoute(env, request, target) : redirectPath(url, target);
    }
    if (url.pathname.endsWith("/index.html")) return redirectPath(url, url.pathname.slice(0, -"index.html".length));

    if (rootFile(url.pathname)) return withReaderSecurity(await env.ASSETS.fetch(new Request(url, request)));

    return notFound(env, request);
  },
} satisfies ExportedHandler<Env>;
