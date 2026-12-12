import { BONSAI_LOCALES } from "../../../../bonsai/lib/locale-tag.mjs";
import { withSecurity } from "./common.ts";
import { MEDIA_HOSTS } from "../../../../bonsai/lib/media-hosts.mjs";

/** The public prototype HTML is emitted by the Vite multi-page build; its stands are the ones the build found
 *  (access/web/tools/world/stands.mjs writes them to stands.json), so no stand is named here. */
export function publicPrototypeAsset(pathname: string, stands: readonly string[]): string | null {
  // ASSETS canonicalizes /index.html to its directory. Fetch the directory
  // directly so a rewrite cannot redirect the public URL back to itself.
  const id = /^\/([a-z0-9][a-z0-9-]*)\/?$/.exec(pathname)?.[1];
  return id && stands.includes(id) ? `/${id}/` : null;
}

/** A canonical public reading page, either an authored locale route or one of the exact text-entry routes. */
export function publicReadingPage(pathname: string): string | null {
  if (pathname === "/read/") return pathname;
  const parts = pathname.split("/");
  if (parts[0] !== "" || parts.at(-1) !== "") return null;
  const segments = parts.slice(1, -1);
  if (segments.length === 2 && segments[0] === "read" && BONSAI_LOCALES.some(lang => lang === segments[1])) return pathname;
  if (segments.length > 2 && segments[0] === "read" && BONSAI_LOCALES.some(lang => lang === segments[1])
    && segments.slice(2).every(isSafeSegment)) return pathname;
  if (segments[0] !== "read" || segments[1] !== "text") return null;
  if (segments.length === 3 && isSafeSegment(segments[2]!)) return pathname;
  if (segments.length === 4 && isSafeSegment(segments[2]!) && isSafeSegment(segments[3]!)) return pathname;
  if (segments.length === 5 && isSafeSegment(segments[2]!) && segments[3] === "section" && isSafeSegment(segments[4]!)) return pathname;
  if (segments.length === 5 && isSafeSegment(segments[2]!) && segments[3] === "quote" && /^[a-f0-9]{64}$/.test(segments[4]!)) return pathname;
  return null;
}

/** URL path segments for authored IDs and page slugs have a deliberately small alphabet. */
export function isSafeSegment(value: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value);
}

/** Internal build products are available only through their validated public routes. */
export function isPrivateReadAsset(pathname: string): boolean {
  let decoded: string;
  try { decoded = decodeURIComponent(pathname); } catch { return true; }
  return decoded.split("/").some(segment => segment === "_read" || segment === "_downloads" || segment === "_entry");
}

/** Known static research data files. Larger discovery indexes are never fetched implicitly. */
export function publicReadDataAsset(pathname: string): string | null {
  if (["/read/reading.css", "/read/citation.js", "/read/discovery.json", "/read/coverage.json"].includes(pathname)) return pathname;
  const match = /^\/read\/index\/([A-Za-z0-9][A-Za-z0-9._-]*)\.json$/.exec(pathname);
  return match ? pathname : null;
}

// An optional country list is part of the stored path. Dropping or changing
// it cannot select the same asset. No country is derived from a request header.
export function publicDownloadAsset(pathname: string) {
  const match = /^\/read\/download\/(?:([A-Z]{2}(?:-[A-Z]{2})*)\/)?([a-f0-9]{64})\/([A-Za-z0-9][A-Za-z0-9._-]*)\.(epub|txt)$/.exec(pathname);
  if (!match) return null;
  return {
    assetPath: pathname.replace("/read/download/", "/_downloads/"),
    countries: match[1]?.split("-"), digest: match[2]!, version: match[3]!,
    filename: `${match[3]!}.${match[4]!}`, extension: match[4]!,
  };
}

/** The stand ids the build published, read once per isolate; an unreadable list routes no stand and is asked again. */
export function standList(read: () => Promise<Response>): () => Promise<readonly string[]> {
  let list: Promise<readonly string[]> | null = null;
  const fail = (): readonly string[] => { list = null; return []; };
  return () => list ??= read()
    .then(response => response.ok ? response.json() as Promise<{ schema?: string; stands?: unknown }> : null)
    .then(value =>
      value?.schema === "tos.world.stands.v1" && Array.isArray(value.stands)
        ? value.stands.filter((id): id is string => typeof id === "string")
        : fail())
    .catch(fail);
}

// A card shows images of works from the image services the bonsai media modules name: the page loads
// their images and, for the full view, their IIIF descriptions. Each host is admitted by name.
const MEDIA_SOURCES = MEDIA_HOSTS.map((host: string) => `https://${host}`).join(" ");

export function withReaderSecurity(response: Response): Response {
  const secured = withSecurity(response);
  // The reader compiles its bundled Rust WASM. JavaScript eval and inline
  // scripts stay disallowed; only WASM compilation is admitted on this Worker.
  secured.headers.set("Content-Security-Policy", secured.headers.get("Content-Security-Policy")!
    .replace("script-src 'self'", "script-src 'self' 'wasm-unsafe-eval'")
    .replace("img-src 'self' data:", `img-src 'self' data: ${MEDIA_SOURCES}`)
    .replace("connect-src 'self'", `connect-src 'self' ${MEDIA_SOURCES}`));
  return secured;
}

