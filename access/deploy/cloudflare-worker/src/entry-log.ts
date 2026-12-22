// Browser reports are untrusted hints. Never copy a request, stack, query or
// exception message into a log. Only accept fields of the entry protocol.
const script = /^[\w-]{1,80}-[\w-]{8,16}\.js$/;
const stages = new Set(["entry-fetch", "entry-eval", "reader", "stalled", "data-retry", "data-failed", "data-recovered", "probe"]);
const errors = new Set(["TypeError", "SyntaxError", "RangeError", "ReferenceError", "AbortError", "Error", "none"]);
const types = new Set(["javascript", "html", "other", "unknown"]);

export function entryReport(request: Request, url: URL): Response {
  const reply = (status: number) => new Response(null, {status, headers: {"Cache-Control": "no-store"}});
  if (request.method !== "POST") return reply(405);
  if (url.search || request.headers.get("Origin") !== url.origin ||
      request.headers.get("Sec-Fetch-Site") !== "same-origin") return reply(403);
  // One small header, no body. Cross-origin clients cannot preflight this route.
  const raw = request.headers.get("X-ToS-Entry");
  if (!raw || raw.length > 512 || Number(request.headers.get("Content-Length")) !== 0) return reply(400);
  let record;
  try { record = JSON.parse(raw); } catch { return reply(400); }
  if (!record || typeof record !== "object" || Array.isArray(record)) return reply(400);
  const {id, stage, stand, entry, asset, error, status, mime, ms, online, controlled} = record;
  if (typeof id !== "string" || !/^[a-f0-9]{12}$/.test(id) || !stages.has(stage) ||
      !["home", "zarathustra", "antiquity", "aesthetics", "population"].includes(stand) ||
      typeof entry !== "string" || !/^(?:app|home-index)-[\w-]{8}\.js$/.test(entry) ||
      typeof asset !== "string" || (asset !== "" && !script.test(asset)) ||
      !errors.has(error) || !types.has(mime) || !Number.isInteger(status) ||
      !(status === 0 || (status >= 100 && status <= 599)) ||
      !Number.isSafeInteger(ms) || ms < 0 || typeof online !== "boolean" || typeof controlled !== "boolean") return reply(400);
  const event = {message: "tos.entry", source: "browser", id, stage, stand, entry, asset, error, status, mime, ms, online, controlled};
  if (stage === "probe" || stage === "data-recovered") console.info(event);
  else console.warn(event);
  return reply(204);
}

export function logAsset(url: URL, response: Response | null) {
  const asset = url.pathname.slice("/assets/".length);
  if (!url.pathname.startsWith("/assets/") || !script.test(asset) || response?.status === 304) return;
  const type = response?.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase();
  const mime = !type ? "unknown" : type === "text/html" ? "html"
    : /^(?:application|text)\/(?:java|ecma)script$/.test(type) ? "javascript" : "other";
  if (response?.status === 200 && mime === "javascript") return;
  console.warn({message: "tos.entry", source: "worker", stage: "asset", asset,
    retry: url.searchParams.get("tos-retry") === "1", status: response?.status ?? 0, mime});
}
