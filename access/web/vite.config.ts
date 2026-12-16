import { defineConfig, transformWithEsbuild, type Plugin } from "vite";
import { fileURLToPath } from "node:url";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
// The research core's revision is the same digest the history capture records for it.
import { readCore } from "../../bonsai/lib/history.mjs";
// Every light theme of the public site is the night's stylesheets in its own colours, added at build time.
import { themePostcss } from "./src/public-research/themes.mjs";
// The public site's build writes the site's copy of the layers into its output.
import { siteLayers } from "./site-layers.mjs";
// The live interface (TOS-D-0090): `npm run live` lets an agent change the stands' look in place, each change a local
// commit, with the panel «Интерфейс» to go back.
import { interfaceEdits } from "./tools/interface-edits/plugin.mjs";
import { learnPath } from "../app/learn/plugin.mjs";
// The world of the Tree (TOS-D-0100): its stands are the bonsai that serve one, read from the bonsai when the site is built.
import { worldInputs, worldPlugin } from "./tools/world/stands.mjs";
const REPO = fileURLToPath(new URL("../..", import.meta.url));

// What a page would otherwise compute before its first view, known when it is built:
// - the research core's revision, the digest of its canonical form (bonsai/lib/history.mjs);
// - the build's identity, a digest of every file the build writes, which lets a page remember what it derived from
//   exactly this build. A page served from source carries no identity and remembers nothing.
const BUILD_FACTS = "virtual:tos-build-facts";
const IDENTITY_MARK = "tos-build-identity:";
const UNSET_IDENTITY = IDENTITY_MARK + "0".repeat(64);

// These first-paint files are copied from public/ and otherwise bypass Vite's minifier.
// Keep their authored sources readable while delivering the same behavior in fewer bytes.
function minifyPublicEntrance(): Plugin {
  let outDir = "";
  return {
    name: "tos-minify-public-entrance",
    apply: "build",
    configResolved(config) { outDir = resolve(config.root, config.build.outDir); },
    async writeBundle() {
      for (const name of ["cosmos.js", "cosmos.css", "theme.js"]) {
        const path = join(outDir, name);
        const source = readFileSync(path, "utf8");
        const {code} = await transformWithEsbuild(source, path, {minify: true, target: "es2022", loader: name.endsWith(".css") ? "css" : "js"});
        writeFileSync(path, code);
      }
    },
  };
}

// Aesthetics names its source stars from the fragment labels. Open the full witness data only when reading a passage.
function aestheticsPlaceLabels(): Plugin {
  const id = "virtual:tos-aesthetics-place-labels";
  const source = fileURLToPath(new URL("../../bonsai/aesthetics/fragments.json", import.meta.url));
  return {
    name: "tos-aesthetics-place-labels",
    resolveId: candidate => candidate === id ? "\0" + id : null,
    load(candidate) {
      if (candidate !== "\0" + id) return null;
      this.addWatchFile(source);
      const {places}: {places: Record<string, Record<string, {label?: Record<string, string>}>>} =
        JSON.parse(readFileSync(source, "utf8"));
      const labels = Object.fromEntries(Object.entries(places).map(([work, entries]) => [
        work,
        Object.fromEntries(Object.entries(entries).filter(([, place]) => place.label != null)
          .map(([locator, place]) => [locator, place.label])),
      ]));
      return `export default ${JSON.stringify(labels)};`;
    },
  };
}

// The links the person accepted and landed in a stand's bonsai (TOS-D-0089, TOS-D-0099) go into the build: only those
// links, not the whole module, for every stand that keeps any — in its objects module or its accepted module. The
// person's bridge adds what is accepted after the build.
function acceptedLinks(): Plugin {
  const id = "virtual:tos-accepted-links";
  const bonsai = fileURLToPath(new URL("../../bonsai/", import.meta.url));
  return {
    name: "tos-accepted-links",
    resolveId: candidate => candidate === id ? "\0" + id : null,
    load(candidate) {
      if (candidate !== "\0" + id) return null;
      const landed: Record<string, unknown[]> = {};
      for (const stand of readdirSync(bonsai).sort()) {
        if (!existsSync(join(bonsai, stand, "bonsai.json"))) continue;
        for (const name of ["objects.json", "accepted.json"]) {
          const source = join(bonsai, stand, name);
          if (!existsSync(source)) continue;
          this.addWatchFile(source);
          const {links = []}: {links?: Array<{form?: string; accepted?: unknown}>} = JSON.parse(readFileSync(source, "utf8"));
          const accepted = links.filter(link => String(link.form ?? "").startsWith("act:") && link.accepted);
          if (accepted.length) (landed[stand] ??= []).push(...accepted);
        }
      }
      return `export default ${JSON.stringify(landed)};`;
    },
  };
}

function buildFacts(): Plugin {
  const stand = fileURLToPath(new URL("../../bonsai/zarathustra", import.meta.url));
  return {
    name: "tos-build-facts",
    resolveId: id => id === BUILD_FACTS ? "\0" + BUILD_FACTS : null,
    load(id) {
      if (id !== "\0" + BUILD_FACTS) return null;
      const {revision, paths} = readCore(stand);
      for (const path of paths) this.addWatchFile(path);
      return `export const researchRevision=${JSON.stringify(revision)};
const mark=${JSON.stringify(UNSET_IDENTITY)};
export const buildIdentity=/^${IDENTITY_MARK}(?!0{64}$)[0-9a-f]{64}$/.test(mark)?mark.slice(${IDENTITY_MARK.length}):null;`;
    },
    generateBundle(_options, bundle) {
      const hash = createHash("sha256");
      for (const name of Object.keys(bundle).sort()) {
        const item = bundle[name];
        hash.update(name).update("\0").update(item.type === "chunk" ? item.code : item.source).update("\0");
      }
      const identity = IDENTITY_MARK + hash.digest("hex");
      for (const item of Object.values(bundle)) if (item.type === "chunk" && item.code.includes(UNSET_IDENTITY)) item.code = item.code.replaceAll(UNSET_IDENTITY, identity);
    },
  };
}

// The dev server turns a JSON file into a JavaScript module, while a browser that sees `import(json, {with:{type:'json'}})`
// insists on a JSON response and refuses it: under the live interface every reader that loads JSON on demand failed to
// start. The build bundles these imports itself; the dev server takes the attribute off.
function devJsonImports() {
  const ATTRIBUTE = /(import\(\s*(['"])[^'"]+\.json\2)\s*,\s*\{\s*with\s*:\s*\{\s*type\s*:\s*(['"])json\3\s*\}\s*\}\s*\)/g;
  return {
    name: "tos-dev-json-imports",
    apply: "serve" as const,
    enforce: "pre" as const,
    transform(code: string, id: string) {
      if (!/\.(m?js|ts)$/.test(id.split("?")[0]) || !code.includes("type")) return null;
      const out = code.replace(ATTRIBUTE, "$1)");
      return out === code ? null : { code: out, map: null };
    },
  };
}

export default defineConfig(({ mode }) => {
  const publicResearch = mode === "public-research";
  const android = mode === "android";
  const live = process.env.TOS_INTERFACE_LIVE === "1";
  // Under the live interface the person's own bridge keeps the act journal, MCP and the accepted links of the bonsai.
  const bridge = live ? process.env.TOS_BRIDGE : undefined;
  return {
  base: "/__research/",
  plugins: [buildFacts(), minifyPublicEntrance(), worldPlugin({root: REPO}), aestheticsPlaceLabels(), acceptedLinks(), devJsonImports(), ...(publicResearch || android ? [siteLayers()] : []),
    ...(live ? [interfaceEdits({repo: fileURLToPath(new URL("../..", import.meta.url)), bridge}),
      // The path of initiation of the desktop application (access/app): its lessons and the scroll of what was learned.
      learnPath({repo: fileURLToPath(new URL("../..", import.meta.url)), bridge})] : [])],
  css: { postcss: { plugins: [themePostcss()] } },
  server: {
    host: "127.0.0.1",
    fs: {
      // The browser entry imports these sibling source and generated modules.
      allow: [
        fileURLToPath(new URL(".", import.meta.url)),
        fileURLToPath(new URL("../shared", import.meta.url)),
        // The act journal reads its base kinds from the access contracts.
        fileURLToPath(new URL("../contracts", import.meta.url)),
        // The public stands read their bonsai from the repository root.
        fileURLToPath(new URL("../../bonsai", import.meta.url)),
        fileURLToPath(new URL("../deploy/cloudflare-worker/generated", import.meta.url)),
      ],
    },
    proxy: {"/api": process.env.TOS_DEV_API_TARGET ?? "http://127.0.0.1:44258"},
  },
  build: {
    chunkSizeWarningLimit: 900,
    // The build's own list of its files: a stand saved for working offline keeps every file its page may load.
    manifest: "asset-manifest.json",
    outDir: android ? "../android/build/site" : publicResearch ? "../deploy/cloudflare-worker/dist-public-research" : "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: worldInputs(REPO),
      output: {
        // The offline worker keeps /assets/ by URL indefinitely, including the world's entry module.
        entryFileNames: chunk=>`assets/${chunk.name.replaceAll('/','-')}-[hash].js`,
        chunkFileNames: "assets/[name]-[hash].js",
        // Zarathustra's witnesses load a part of the book at a time; group them by part.
        manualChunks: id=>{
          const witness=/bonsai\/zarathustra\/witnesses\/(I|II|III|IV)\.\d+\.json$/.exec(id.replaceAll('\\','/'));
          return witness?`zarathustra-witnesses-${witness[1]}`:undefined;
        },
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
  };
});
