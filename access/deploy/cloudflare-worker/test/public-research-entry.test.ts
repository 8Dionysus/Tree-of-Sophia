import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/public-research-entry.ts";
import { localizeHead } from "../src/public-head.ts";

const STANDS = ["antiquity", "zarathustra", "aesthetics", "population"];

function fixture(fetchAsset: (request: Request) => Promise<Response> | Response, localizedEntries: readonly string[] = []) {
  const paths: string[] = [];
  const env = { ASSETS: { async fetch(request: Request) {
    // The stands the build published (access/web/tools/world/stands.mjs), read by the Worker to route their addresses.
    if (new URL(request.url).pathname === "/stands.json") return Response.json({ schema: "tos.world.stands.v1", stands: STANDS });
    const pathname = new URL(request.url).pathname;
    paths.push(pathname);
    if (pathname.startsWith("/_entry/") && !localizedEntries.includes(pathname)) return new Response("missing", { status: 404 });
    return fetchAsset(request);
  } } };
  return { paths, fetch: (request: Request) => worker.fetch(request, env as never, {} as never) };
}

test("entry logs distinguish browser reports from asset failures and discard private fields", async t => {
  const warn = t.mock.method(console, "warn", () => {});
  const origin = "https://treeofsophia.com";
  const app = fixture(() => new Response("private body", {headers: {"Content-Type":"text/html"}}));
  const record = {id:"123456789abc", stage:"data-retry", stand:"zarathustra", entry:"app-DohYv2nx.js",
    asset:"core-HBJGV-pl.js", status:503, mime:"html", ms:212, online:true, controlled:true, error:"TypeError"};
  const post = (data: object, from = origin) => app.fetch(new Request(origin + "/__diagnostics/entry", {
    method:"POST", headers:{Origin:from, "Sec-Fetch-Site":"same-origin", "X-ToS-Entry":JSON.stringify(data)}
  }));
  assert.equal((await post(record,"https://other.invalid")).status,403);
  assert.equal((await post({...record, asset:"core.js?private"})).status,400);
  assert.equal((await post({...record, error:"private error"})).status,400);
  assert.equal(warn.mock.callCount(),0);
  assert.equal((await post({...record, stack:"private stack"})).status,204);
  assert.deepEqual(warn.mock.calls[0].arguments,[{message:"tos.entry",source:"browser",...record}]);
  const response = await app.fetch(new Request(origin + "/__research/assets/core-HBJGV-pl.js?tos-retry=1&item=private"));
  assert.equal(response.status,200);
  assert.deepEqual(warn.mock.calls[1].arguments,[{message:"tos.entry",source:"worker",stage:"asset",
    asset:record.asset,retry:true,status:200,mime:"html"}]);
});

test("a failed HTML origin returns a localized, uncached 503 without reflecting the request or replacing assets", async t => {
  const log = t.mock.method(console, "error", () => {});
  const app = fixture(request => {
    if (new URL(request.url).pathname === "/home/") throw new Error("private origin details");
    return new Response("upstream error", { status: 502 });
  });
  for (const path of ["/?lang=ru", "/zarathustra/?lang=ru", "/read/ru/", "/read/ru/work/plato.meno/"]) {
    const request = new Request("https://treeofsophia.com" + path + (path.includes("?") ? "&" : "?") + "item=private");
    const response = await app.fetch(request);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(response.headers.get("X-Robots-Tag"), "noindex");
    const html = await response.text();
    assert.match(html, /Технические неполадки/);
    const id = html.match(/class="problem-code">#([0-9a-f]{12})</)?.[1];
    assert.ok(id);
    assert.equal(log.mock.calls.at(-1).arguments[0].id,id);
    assert.match(html, /href="">Повторить/);
    assert.doesNotMatch(html, /private|upstream error/);
    assert.equal(await (await app.fetch(new Request(request, { method: "HEAD" }))).text(), "");
  }
  const asset = await app.fetch(new Request("https://treeofsophia.com/__research/assets/app-test.js"));
  assert.equal(asset.status, 502);
  assert.equal(await asset.text(), "upstream error");
});

test("public page paths map to their MPA HTML and receive security headers", async () => {
  const app = fixture(request => new Response(new URL(request.url).pathname, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  }));
  for (const [path, expected] of [
    ["/", "/home/"],
    ["/?lang=en", "/home/"],
    ["/zarathustra/", "/zarathustra/"],
    ["/antiquity/", "/antiquity/"],
    ["/aesthetics/", "/aesthetics/"],
    ["/population/", "/population/"],
  ]) {
    const response = await app.fetch(new Request(`https://treeofsophia.com${path}`));
    assert.equal(app.paths.at(-1), expected);
    assert.equal(await response.text(), expected);
    assert.match(response.headers.get("Content-Security-Policy") ?? "", /default-src 'self'/);
    assert.match(response.headers.get("Content-Security-Policy") ?? "", /'wasm-unsafe-eval'/);
    // A card loads its images and their IIIF descriptions from the media hosts the bonsai name, and from no other host.
    assert.match(response.headers.get("Content-Security-Policy") ?? "", /img-src 'self' data: https:\/\/iiif\.micr\.io https:\/\/api\.nga\.gov;/);
    assert.match(response.headers.get("Content-Security-Policy") ?? "", /connect-src 'self' https:\/\/iiif\.micr\.io https:\/\/api\.nga\.gov https:\/\/cloudflareinsights\.com;/);
    assert.doesNotMatch(response.headers.get("Content-Security-Policy") ?? "", /(?:^|\s)'unsafe-eval'(?:\s|;|$)/);
  }
  const noSlash = await app.fetch(new Request("https://treeofsophia.com/zarathustra?x=1", { redirect: "manual" }));
  assert.equal(noSlash.status, 308);
  assert.equal(noSlash.headers.get("Location"), "https://treeofsophia.com/zarathustra/?x=1");
});

test("permanent reading pages and bounded data routes resolve only published paths", async () => {
  const app = fixture(request => new Response(new URL(request.url).pathname, { headers: { "Content-Type": "text/html" } }));
  for (const path of ["/read/en/", "/read/ru/", "/read/en/zarathustra/", "/read/text/version-1/"]) {
    const response = await app.fetch(new Request(`https://treeofsophia.com${path}`));
    assert.equal(response.status, 200, path);
    assert.equal(await response.text(), path);
    assert.match(response.headers.get("Content-Security-Policy") ?? "", /default-src 'self'/);
  }
  for (const path of ["/read/reading.css", "/read/discovery.json", "/read/coverage.json", "/read/index/version-1.json"]) {
    const response = await app.fetch(new Request(`https://treeofsophia.com${path}`));
    assert.equal(response.status, 200, path);
    assert.equal(await response.text(), path);
  }
  const old = await app.fetch(new Request("https://treeofsophia.com/__research/read/en/zarathustra/?q=a", { redirect: "manual" }));
  assert.equal(old.status, 308);
  assert.equal(old.headers.get("Location"), "https://treeofsophia.com/read/en/zarathustra/?q=a");
  const normalized = await app.fetch(new Request("https://treeofsophia.com/__research/read/en/zarathustra?q=a", { redirect: "manual" }));
  assert.equal(normalized.status, 308);
  assert.equal(normalized.headers.get("Location"), "https://treeofsophia.com/read/en/zarathustra/?q=a");
  const root = await app.fetch(new Request("https://treeofsophia.com/read/?q=a", { redirect: "manual" }));
  assert.equal(root.status, 308);
  assert.equal(root.headers.get("Location"), "https://treeofsophia.com/read/en/?q=a");
  for (const path of ["/read/fr/page/", "/read/en/%2e%2e/private/", "/read/text/a/b/c/", "/read/index/a/b.json"]) {
    assert.equal((await app.fetch(new Request(`https://treeofsophia.com${path}`))).status, 404, path);
  }
});

test("unit, section, and quote pages use SHA buckets and exact pathname keys", async () => {
  const unitPath = "/read/text/version-1/unit-1/";
  const sectionPath = "/read/text/version-1/section/chapter-1/";
  const quotePath = `/read/text/version-1/quote/${"b".repeat(64)}/`;
  const bucket = async (pathname: string) => {
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pathname));
    return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("").slice(0, 3);
  };
  const unitHtml = "<!doctype html><html><title>Unit</title></html>";
  const sectionHtml = "<!doctype html><html><title>Section</title></html>";
  const quoteHtml = "<!doctype html><html><title>Quote</title></html>";
  const pagesByBucket = new Map<string, Record<string, string>>();
  for (const [path, html] of [[unitPath, unitHtml], [sectionPath, sectionHtml], [quotePath, quoteHtml]] as const) {
    const key = await bucket(path);
    pagesByBucket.set(key, { ...pagesByBucket.get(key), [path]: html });
  }
  const app = fixture(request => {
    const path = new URL(request.url).pathname;
    const bucketName = /^\/_read\/([a-f0-9]{3})\.json$/.exec(path)?.[1];
    if (bucketName && pagesByBucket.has(bucketName)) {
      const pageMap = pagesByBucket.get(bucketName)!;
      if (request.headers.has("If-None-Match")) return new Response(null, {
        status: 304,
        headers: { "Content-Type": "application/json", ETag: "\"bucket-etag\"" },
      });
      if (request.headers.has("Range")) return new Response(JSON.stringify(pageMap), {
        status: 206,
        headers: { "Content-Type": "application/json", "Content-Encoding": "gzip", "Content-Range": "bytes 0-10/20", ETag: "\"bucket-etag\"" },
      });
      return new Response(JSON.stringify(pageMap), {
        headers: { "Content-Type": "application/json", "Content-Encoding": "gzip", ETag: "\"bucket-etag\"" },
      });
    }
    return new Response(path, { status: path.startsWith("/_read/") ? 200 : 404 });
  });
  const unit = await app.fetch(new Request(`https://treeofsophia.com${unitPath}`));
  assert.equal(await unit.text(), unitHtml);
  assert.match(unit.headers.get("Content-Type") ?? "", /text\/html/);
  const section = await app.fetch(new Request(`https://treeofsophia.com${sectionPath}`));
  assert.equal(await section.text(), sectionHtml);
  const quote = await app.fetch(new Request(`https://treeofsophia.com${quotePath}`, {
    headers: { Range: "bytes=0-10", "If-None-Match": "\"bucket-etag\"" },
  }));
  assert.equal(quote.status, 200);
  assert.equal(await quote.text(), quoteHtml);
  assert.match(quote.headers.get("Content-Type") ?? "", /text\/html/);
  assert.equal(quote.headers.get("Content-Encoding"), null);
  assert.equal(quote.headers.get("Content-Range"), null);
  assert.equal(quote.headers.get("ETag"), null);
  const head = await app.fetch(new Request(`https://treeofsophia.com${unitPath}`, { method: "HEAD" }));
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  for (const path of ["/_read/000.json", "/__research/_read/000.json", "/__research/%5Fread/000.json", "/_downloads/000/file.epub", "/__research/%5fdownloads/000/file.epub", "/_entry/home/ru/"]) {
    assert.equal((await app.fetch(new Request(`https://treeofsophia.com${path}`))).status, 404, path);
  }
  assert.equal((await app.fetch(new Request(`https://treeofsophia.com/read/text/version-1/quote/${"B".repeat(64)}/`))).status, 404);
  assert.equal((await app.fetch(new Request(`https://treeofsophia.com/read/text/version-1/quote/${"b".repeat(63)}/`))).status, 404);
});

test("a territorial file requires the actual edge country and its exact storage scope", async () => {
  const tail = `${"b".repeat(64)}/reading.txt`;
  const app = fixture(request => new URL(request.url).pathname === `/_downloads/RU-US/${tail}`
    ? new Response("text") : new Response(null, { status: 404 }));
  const base = "https://treeofsophia.com/read/download/";
  const address = base + "RU-US/" + tail;
  for (const method of ["GET", "HEAD"]) {
    const refused = await app.fetch(new Request(address, { method, headers: { "CF-IPCountry": "US" } }));
    assert.equal(refused.status, 403);
    assert.equal(refused.headers.get("Cache-Control"), "private, no-store");
    if (method === "HEAD") assert.equal(await refused.text(), "");
  }
  const request = (url: string, country: string) => Object.assign(new Request(url), { cf: { country } });
  assert.equal((await app.fetch(request(address, "FR"))).status, 403);
  assert.equal((await app.fetch(request(base + tail, "FR"))).status, 404);
  assert.equal((await app.fetch(request(base + "FR/" + tail, "FR"))).status, 404);
  for (const country of ["RU", "US"]) {
    const allowed = await app.fetch(request(address, country));
    assert.equal(await allowed.text(), "text");
    assert.equal(allowed.headers.get("Cache-Control"), "private, no-store");
  }
});

test("version downloads are digest-pinned, attachments, and cannot bypass the public route", async () => {
  const digest = "a".repeat(64);
  const route = `/read/download/${digest}/version-1.epub`;
  const internal = `/_downloads/${digest}/version-1.epub`;
  const app = fixture(request => new URL(request.url).pathname === internal
    ? new Response(request.method === "HEAD" ? null : "epub bytes", { headers: { "Content-Length": "10", ETag: "asset" } })
    : new Response("missing", { status: 404 }));
  const response = await app.fetch(new Request(`https://treeofsophia.com${route}`));
  assert.equal(app.paths.at(-1), internal);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Content-Type"), "application/epub+zip");
  assert.equal(response.headers.get("Content-Disposition"), 'attachment; filename="version-1.epub"');
  assert.equal(response.headers.get("X-Robots-Tag"), "noindex");
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("ETag"), `"sha256-${digest}"`);
  assert.equal(await response.text(), "epub bytes");
  const head = await app.fetch(new Request(`https://treeofsophia.com${route}`, { method: "HEAD" }));
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
  for (const path of [internal, `/__research${internal}`, `/__research${route}`, `/read/download/${digest.toUpperCase()}/version-1.epub`, `/read/download/${digest}/../version-1.epub`, `/read/download/${digest}/version-1.pdf`]) {
    const result = await app.fetch(new Request(`https://treeofsophia.com${path}`));
    assert.notEqual(result.status, 200, path);
  }
});

test("localized entry pages are selected when available and old item routes receive noindex", async () => {
  const entry = "<!doctype html><html lang=\"ru\"><title>Русская главная</title></html>";
  const localized = fixture(request => new URL(request.url).pathname === "/_entry/home/ru/"
    ? new Response(entry)
    : new Response(new URL(request.url).pathname), ["/_entry/home/ru/"]);
  const response = await localized.fetch(new Request("https://treeofsophia.com/?lang=ru"));
  assert.equal(localized.paths.at(-1), "/_entry/home/ru/");
  assert.equal(await response.text(), entry);

  const legacy = fixture(request => new URL(request.url).pathname === "/zarathustra/"
    ? new Response(STAND)
    : new Response("missing", { status: 404 }));
  const url = "https://treeofsophia.com/zarathustra/?lang=en&experience=reference&item=child";
  const old = await legacy.fetch(new Request(url));
  assert.equal(old.status, 200);
  assert.equal(await old.text(), localizeHead(STAND, "zarathustra", "en"));
  assert.equal(old.headers.get("X-Robots-Tag"), "noindex, follow");
  assert.equal(legacy.paths.at(-1), "/zarathustra/");
  const noSlash = await legacy.fetch(new Request("https://treeofsophia.com/zarathustra?lang=en&experience=reference&item=child", { redirect: "manual" }));
  assert.equal(noSlash.status, 200);
  assert.equal(noSlash.headers.get("Location"), null);
  assert.equal(await noSlash.text(), localizeHead(STAND, "zarathustra", "en"));
  assert.equal(noSlash.headers.get("X-Robots-Tag"), "noindex, follow");
  const oldAlias = await legacy.fetch(new Request("https://treeofsophia.com/__research/zarathustra/?lang=ru&experience=reference&item=child", { redirect: "manual" }));
  assert.equal(oldAlias.status, 200);
  assert.equal(oldAlias.headers.get("Location"), null);
  assert.equal(await oldAlias.text(), localizeHead(STAND, "zarathustra", "ru"));
  assert.equal(oldAlias.headers.get("X-Robots-Tag"), "noindex, follow");
  const ru = fixture(() => new Response('<main lang="ru">Заратустра</main>'), ["/_entry/zarathustra/ru/"]);
  for (const path of ["/zarathustra/", "/__research/zarathustra/index.html"]) {
    const fallback = await ru.fetch(new Request(`https://treeofsophia.com${path}?lang=ru&experience=reference&item=child`));
    assert.equal(ru.paths.at(-1), "/_entry/zarathustra/ru/");
    assert.match(await fallback.text(), /<main lang="ru">Заратустра/);
    assert.equal(fallback.headers.get("X-Robots-Tag"), "noindex, follow");
  }
  const current = await legacy.fetch(new Request("https://treeofsophia.com/zarathustra/?lang=en"));
  assert.equal(current.headers.get("X-Robots-Tag"), null);
});

test("research bundle and public corpus URLs lose only the public prefix", async () => {
  const app = fixture(request => new Response(new URL(request.url).pathname));
  for (const [path, expected] of [
    ["/__research/assets/reader.js", "/assets/reader.js"],
    ["/__research/wasm/tos_web_rules_bg.wasm", "/wasm/tos_web_rules_bg.wasm"],
    ["/__research/public-corpus/manifest.json", "/public-corpus/manifest.json"],
    ["/__research/favicon.svg", "/favicon.svg"],
    ["/__research/theme.js", "/theme.js"],
    ["/__research/tree-mark-noon.svg", "/tree-mark-noon.svg"],
  ]) {
    const response = await app.fetch(new Request(`https://treeofsophia.com${path}`));
    assert.equal(app.paths.at(-1), expected);
    assert.equal(await response.text(), expected);
  }
});

test("retired routes return 404 without forwarding and www redirects preserve paths", async (t) => {
  const originRequests: Request[] = [];
  t.mock.method(globalThis, "fetch", async (request: Request) => { originRequests.push(request); return new Response("origin"); });
  const app = fixture(request => new URL(request.url).pathname === "/not-found/"
    ? new Response("not found") : new Response("missing", { status: 404 }));
  for (const path of ["/health", "/api/health", "/__edge/data.json", "/static/reader.js"]) {
    for (const method of ["GET", "HEAD", "POST"]) {
      for (const hostname of ["treeofsophia.com", "www.treeofsophia.com"]) {
        const response = await app.fetch(new Request(`https://${hostname}${path}`, { method }));
        assert.equal(response.status, 404, `${method} ${hostname}${path}`);
        assert.match(response.headers.get("Content-Security-Policy") ?? "", /default-src 'self'/);
        if (method === "HEAD") assert.equal(await response.text(), "");
      }
    }
  }
  assert.equal(originRequests.length, 0);
  for (const path of ["/antiquity/?lang=en", "/?lang=ru"]) {
    const response = await app.fetch(new Request(`https://www.treeofsophia.com${path}`));
    assert.equal(response.status, 308);
    assert.equal(response.headers.get("Location"), `https://treeofsophia.com${path}`);
  }
  assert.equal((await app.fetch(new Request("https://treeofsophia.com/__research/missing.json"))).status, 404);
});

test("HEAD is preserved and writes are rejected", async () => {
  let seenMethod = "";
  const app = fixture(request => { seenMethod = request.method; return new Response("ok"); });
  const head = await app.fetch(new Request("https://treeofsophia.com/__research/public-corpus/manifest.json", { method: "HEAD" }));
  assert.equal(seenMethod, "HEAD");
  assert.equal(head.status, 200);
  assert.equal((await app.fetch(new Request("https://treeofsophia.com/zarathustra", { method: "POST" }))).status, 405);
});

test("an address the site does not hold gets the Tree's own page with status 404, never the older atlas", async (t) => {
  const originRequests: Request[] = [];
  t.mock.method(globalThis, "fetch", async (request: Request) => { originRequests.push(request); return new Response("origin"); });
  const app = fixture(request => new URL(request.url).pathname === "/not-found/"
    ? new Response("<html>not in the Tree</html>", { headers: { "Content-Type": "text/html; charset=utf-8" } })
    : new Response("unexpected"));
  for (const path of ["/about", "/en/", "/research.html", "/static/index.html", "/static/research.html", "/zarathustra-old"]) {
    const response = await app.fetch(new Request(`https://treeofsophia.com${path}`));
    assert.equal(response.status, 404, path);
    assert.equal(await response.text(), "<html>not in the Tree</html>", path);
    assert.match(response.headers.get("Content-Security-Policy") ?? "", /default-src 'self'/);
  }
  const canonical = await app.fetch(new Request("https://treeofsophia.com/index.html", { redirect: "manual" }));
  assert.equal(canonical.status, 308);
  assert.equal(canonical.headers.get("Location"), "https://treeofsophia.com/");
  const head = await app.fetch(new Request("https://treeofsophia.com/about", { method: "HEAD" }));
  assert.equal(head.status, 404);
  assert.equal(await head.text(), "");
  assert.equal(originRequests.length, 0);
});

test("icons, crawler files, link cards, the app manifest and the service worker come from the root of the research build", async () => {
  const app = fixture(request => new Response(new URL(request.url).pathname));
  for (const path of ["/favicon.svg", "/favicon.ico", "/apple-touch-icon.png", "/robots.txt", "/sitemap.xml", "/theme.js", "/sw.js", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon-512-maskable.png", "/cosmos.css", "/cosmos.js", "/tree-mark.svg", "/tree-mark-2x.svg", "/tree-mark-noon.svg", "/trees/zarathustra.svg", "/cosmos/atlas.webp", "/og/zarathustra-en.jpg"]) {
    const response = await app.fetch(new Request(`https://treeofsophia.com${path}`));
    assert.equal(app.paths.at(-1), path);
    assert.equal(await response.text(), path);
  }
});

const STAND = `<!doctype html>
<html lang="en">
  <head>
    <title>Zarathustra · Tree of Sophia</title>
    <meta name="description" content="Thus Spoke Zarathustra in the Tree of Sophia" />
    <meta property="og:site_name" content="Tree of Sophia" />
    <meta property="og:title" content="Thus Spoke Zarathustra · Tree of Sophia" />
    <meta property="og:description" content="Thus Spoke Zarathustra in the Tree of Sophia" />
    <meta property="og:image" content="https://treeofsophia.com/og/zarathustra-en.jpg" />
    <meta property="og:locale" content="en_US" />
  </head>
</html>`;

test("a stand's page names itself in English unless its link asks for Russian", async () => {
  const russian = localizeHead(STAND, "zarathustra", "ru");
  assert.match(russian, /<html lang="ru"/);
  assert.match(russian, /<title>Заратустра · Древо Софии<\/title>/);
  assert.match(russian, /<meta property="og:title" content="Так говорил Заратустра · Древо Софии"/);
  assert.match(russian, /<meta name="description" content="«Так говорил Заратустра» Фридриха Ницше в Древе Софии\./);
  assert.match(russian, /<meta property="og:site_name" content="Древо Софии"/);
  assert.match(russian, /og\/zarathustra-ru\.jpg/);
  assert.match(russian, /content="ru_RU"/);
  assert.equal(localizeHead(STAND, "zarathustra", null), STAND);
  assert.equal(localizeHead(STAND, "zarathustra", "xx"), STAND);
  const english = localizeHead(STAND, "zarathustra", "en");
  assert.match(english, /<title>Zarathustra · Tree of Sophia<\/title>/);
  assert.match(english, /<meta name="description" content="Thus Spoke Zarathustra by Friedrich Nietzsche in the Tree of Sophia\./);
  const chinese = localizeHead(STAND, "zarathustra", "zh-Hans");
  assert.match(chinese, /<html lang="zh-Hans"/);
  assert.match(chinese, /<title>Zarathustra · Tree of Sophia<\/title>/);
  assert.doesNotMatch(localizeHead(STAND, "antiquity", "es"), /[А-Яа-яЁё]/);
  const app = fixture(() => new Response(STAND, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Length": "999", ETag: "x" } }));
  const response = await app.fetch(new Request("https://treeofsophia.com/zarathustra/?lang=ru"));
  assert.equal(app.paths.at(-1), "/zarathustra/");
  assert.match(await response.text(), /Так говорил Заратустра · Древо Софии/);
  assert.equal(response.headers.get("ETag"), null);
  const plain = await app.fetch(new Request("https://treeofsophia.com/zarathustra/"));
  assert.equal(await plain.text(), STAND);
});

test("the site's own address greets in the language its link asks for", async () => {
  const page = `<!doctype html>\n<html lang="en">\n  <head>\n    <title>Tree of Sophia</title>\n    <meta name="description" content="Thought grown from the sources." />\n    <meta property="og:site_name" content="Tree of Sophia" />\n    <meta property="og:title" content="Tree of Sophia" />\n  </head>\n</html>`;
  const app = fixture(() => new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
  const russian = await (await app.fetch(new Request("https://treeofsophia.com/?lang=ru"))).text();
  assert.equal(app.paths.at(-1), "/home/");
  assert.match(russian, /<html lang="ru"/);
  assert.match(russian, /<title>Древо Софии<\/title>/);
  assert.match(russian, /content="Мысль, выращенная из источников\./);
  const english = await (await app.fetch(new Request("https://treeofsophia.com/"))).text();
  assert.equal(english, page);
});

test("the server reads a language tag as the page does, aliases included", async () => {
  const app = fixture(() => new Response(STAND, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
  const page = async (lang: string) => (await app.fetch(new Request(`https://treeofsophia.com/zarathustra/?lang=${encodeURIComponent(lang)}`))).text();
  for (const alias of ["zh-CN", "zh_Hans", "zh-SG", "zh-Hans-CN", "ZH-cn", "zh"]) {
    const html = await page(alias);
    assert.match(html, /<html lang="zh-Hans"/, alias);
    assert.match(html, /<title>Zarathustra · Tree of Sophia<\/title>/, alias);
  }
  for (const alias of ["ru-RU", "RU", "ru_RU"]) {
    const html = await page(alias);
    assert.match(html, /<html lang="ru"/, alias);
    assert.match(html, /<title>Заратустра · Древо Софии<\/title>/, alias);
    assert.match(html, /content="ru_RU"/, alias);
  }
  assert.match(await page("es-MX"), /<html lang="es"/);
  assert.match(await page("de-AT"), /<html lang="de"/);
  for (const unknown of ["fr", "zh-TW", "xx-YY"]) assert.equal(await page(unknown), STAND, unknown);
});

test("the Aesthetics stand has localized public metadata", async () => {
  const page = `<!doctype html>
<html lang="en">
  <head>
    <title>Aesthetics · Tree of Sophia</title>
    <meta name="description" content="Aesthetics in the Tree of Sophia." />
    <meta property="og:site_name" content="Tree of Sophia" />
    <meta property="og:title" content="Aesthetics · Tree of Sophia" />
    <meta property="og:description" content="Aesthetics in the Tree of Sophia." />
    <meta property="og:locale" content="en_US" />
  </head>
</html>`;
  const app = fixture(() => new Response(page, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
  const response = await app.fetch(new Request("https://treeofsophia.com/aesthetics/?lang=ru"));
  assert.equal(app.paths.at(-1), "/aesthetics/");
  const russian = await response.text();
  assert.match(russian, /<html lang="ru"/);
  assert.match(russian, /<title>Эстетика · Древо Софии<\/title>/);
  assert.match(russian, /<meta property="og:title" content="Эстетика · Древо Софии"/);
  assert.match(russian, /<meta name="description" content="Философия прекрасного, искусства и чувственного опыта в Древе Софии\."/);
  assert.match(russian, /content="ru_RU"/);
});

test("a conditional page or edition request keeps its public validator", async () => {
  const app = fixture(() => new Response(null, { status: 304, headers: { ETag: '"current"' } }), ["/_entry/home/ru/"]);
  for (const path of ["/read/ru/", "/read/index/version-1.json", "/?lang=ru"]) {
    const response = await app.fetch(new Request(`https://treeofsophia.com${path}`, { headers: { "If-None-Match": '"current"' } }));
    assert.equal(response.status, 304);
    assert.equal(response.headers.get("ETag"), '"current"');
  }
  assert.equal(app.paths.at(-1), "/_entry/home/ru/");
  const download = fixture(() => new Response("bytes"));
  const digest = "f".repeat(64);
  const response = await download.fetch(new Request(`https://treeofsophia.com/read/download/${digest}/book.epub`,
    { headers: { "If-None-Match": `"sha256-${digest}"` } }));
  assert.equal(response.status, 304);
  assert.equal(await response.text(), "");
});
