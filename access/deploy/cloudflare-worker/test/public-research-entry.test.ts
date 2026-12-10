import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/public-research-entry.ts";
import { localizeHead } from "../src/public-head.ts";

const STANDS = ["antiquity", "zarathustra", "aesthetics", "population"];

function fixture(fetchAsset: (request: Request) => Promise<Response> | Response) {
  const paths: string[] = [];
  const env = { ASSETS: { async fetch(request: Request) {
    // The stands the build published (access/web/tools/world/stands.mjs), read by the Worker to route their addresses.
    if (new URL(request.url).pathname === "/stands.json") return Response.json({ schema: "tos.world.stands.v1", stands: STANDS });
    paths.push(new URL(request.url).pathname);
    return fetchAsset(request);
  } } };
  return { paths, fetch: (request: Request) => worker.fetch(request, env as never, {} as never) };
}

test("public page paths map to their MPA HTML and receive security headers", async () => {
  const app = fixture(request => new Response(new URL(request.url).pathname, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  }));
  for (const [path, expected] of [
    ["/", "/home/"],
    ["/?lang=en", "/home/"],
    ["/zarathustra", "/zarathustra/"],
    ["/zarathustra/", "/zarathustra/"],
    ["/antiquity", "/antiquity/"],
    ["/antiquity/", "/antiquity/"],
    ["/aesthetics", "/aesthetics/"],
    ["/aesthetics/", "/aesthetics/"],
    ["/population", "/population/"],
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
});

test("research bundle and public corpus URLs lose only the public prefix", async () => {
  const app = fixture(request => new Response(new URL(request.url).pathname));
  for (const [path, expected] of [
    ["/__research/assets/reader.js", "/assets/reader.js"],
    ["/__research/wasm/tos_web_rules_bg.wasm", "/wasm/tos_web_rules_bg.wasm"],
    ["/__research/public-corpus/manifest.json", "/public-corpus/manifest.json"],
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
  for (const path of ["/about", "/en/", "/research.html", "/static/index.html", "/static/research.html", "/zarathustra-old", "/index.html"]) {
    const response = await app.fetch(new Request(`https://treeofsophia.com${path}`));
    assert.equal(response.status, 404, path);
    assert.equal(await response.text(), "<html>not in the Tree</html>", path);
    assert.match(response.headers.get("Content-Security-Policy") ?? "", /default-src 'self'/);
  }
  const head = await app.fetch(new Request("https://treeofsophia.com/about", { method: "HEAD" }));
  assert.equal(head.status, 404);
  assert.equal(await head.text(), "");
  assert.equal(originRequests.length, 0);
});

test("icons, crawler files, link cards, the app manifest and the service worker come from the root of the research build", async () => {
  const app = fixture(request => new Response(new URL(request.url).pathname));
  for (const path of ["/favicon.svg", "/favicon.ico", "/apple-touch-icon.png", "/robots.txt", "/sitemap.xml", "/theme.js", "/sw.js", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/icon-512-maskable.png", "/og/zarathustra-en.jpg"]) {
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
