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

