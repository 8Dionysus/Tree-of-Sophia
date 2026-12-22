// The world of the Tree (TOS-D-0100): which bonsai grow on it and how far each is grafted, read from the bonsai
// themselves when the site is built. A stand is any bonsai whose manifest names a stand path and whose page the site
// has (access/web/<id>/index.html); a new bonsai with its page joins the world, the stands' bars and the build with no
// list to edit. Node only: the browser receives the result as `virtual:tos-world`.
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const LANGUAGES = ['ru', 'en', 'es', 'de', 'zh-Hans'];

/**
 * The words of a manifest in every interface language: its own Russian and English, and the display catalogs'
 * (bonsai/locales) Spanish, German and Chinese for its English form where they have it.
 */
function wordsIn(root) {
  const catalogs = {};
  for (const language of LANGUAGES.slice(2)) { const path = join(root, 'bonsai', 'locales', `${language}.json`); catalogs[language] = existsSync(path) ? json(path) : {}; }
  return value => {
    const out = {};
    for (const language of LANGUAGES) {
      const own = value?.[language] ?? (typeof value?.en === 'string' && Object.hasOwn(catalogs[language] ?? {}, value.en) ? catalogs[language][value.en] : undefined);
      if (typeof own === 'string') out[language] = own;
    }
    return out;
  };
}

/**
 * How far a bonsai is grafted onto the Tree, ring by ring: for each kind of identity in its graft map (works, agents,
 * places…), how many the Tree already holds (resolved) and how many its source owner's route would have to mint.
 */
export function graftRings(identities) {
  const rings = [];
  for (const [kind, value] of Object.entries(identities ?? {})) {
    if (!value || typeof value !== 'object' || ['checked'].includes(kind)) continue;
    const items = Array.isArray(value) ? value : Object.values(value);
    if (!items.length || typeof items[0] !== 'object' || !('status' in items[0])) continue;
    let resolved = 0, toMint = 0;
    for (const item of items) item?.status === 'resolved' ? resolved++ : toMint++;
    rings.push({kind, resolved, toMint});
  }
  return rings;
}

/** One stand of the world from its bonsai's home; null when the bonsai serves no stand of this site. */
export function standOf(root, id, words = wordsIn(root)) {
  const home = join(root, 'bonsai', id), manifestPath = join(home, 'bonsai.json');
  if (!existsSync(manifestPath)) return null;
  const manifest = json(manifestPath);
  if (manifest.schema !== 'tos.bonsai.v1' || manifest.id !== id || typeof manifest.stand?.path !== 'string') return null;
  if (!existsSync(join(root, 'access', 'web', id, 'index.html'))) return null;
  const graft = manifest.modules?.find(module => module.format === 'tos.bonsai.identities.v1' && !module.borrowed);
  const identities = graft && existsSync(join(home, graft.path)) ? json(join(home, graft.path)) : null;
  const rings = graftRings(identities);
  return {
    id,
    path: manifest.stand.path,
    title: words(manifest.title),
    summary: words(manifest.summary),
    grafted: manifest.graft?.grafted ?? null,
    checked: identities?.checked?.date ?? null,
    rings,
    resolved: rings.reduce((sum, ring) => sum + ring.resolved, 0),
    total: rings.reduce((sum, ring) => sum + ring.resolved + ring.toMint, 0),
  };
}

/**
 * Every stand of the world, in the order the Tree grew them: by the day each bonsai was grafted, then by its id. The
 * earliest branch is the lowest on the trunk.
 */
export function readWorld(root) {
  const ids = readdirSync(join(root, 'bonsai'), {withFileTypes: true}).filter(entry => entry.isDirectory()).map(entry => entry.name);
  const words = wordsIn(root), stands = ids.map(id => standOf(root, id, words)).filter(Boolean)
    .sort((a, b) => String(a.grafted ?? '9999').localeCompare(String(b.grafted ?? '9999')) || a.id.localeCompare(b.id));
  return {schema: 'tos.world.v1', stands};
}

/** The build's pages: one for each stand of the world, and the site's own. */
export function worldInputs(root) {
  const web = join(root, 'access', 'web');
  const pages = [...readWorld(root).stands.map(stand => stand.id), 'not-found', 'home'];
  return Object.fromEntries(pages.map(page => [`${page}/index`, join(web, page, 'index.html')]));
}

/** `virtual:tos-world`: the world as the browser reads it, rebuilt when a manifest or graft map changes. */
export function worldPlugin({root}) {
  const id = 'virtual:tos-world';
  let build = false;
  return {
    name: 'tos-world',
    configResolved(config) { build = config.command === 'build'; },
    resolveId: candidate => candidate === id ? '\0' + id : null,
    async load(candidate) {
      if (candidate !== '\0' + id) return null;
      const world = readWorld(root);
      for (const language of LANGUAGES.slice(2)) this.addWatchFile(join(root, 'bonsai', 'locales', `${language}.json`));
      for (const stand of world.stands) {
        this.addWatchFile(join(root, 'bonsai', stand.id, 'bonsai.json'));
        const manifest = json(join(root, 'bonsai', stand.id, 'bonsai.json'));
        const graft = manifest.modules?.find(module => module.format === 'tos.bonsai.identities.v1');
        if (graft) this.addWatchFile(join(root, 'bonsai', stand.id, graft.path));
      }
      // A small card should not expand thousands of SVG instances on the last
      // frame of growth. Keep the full illustration for the lens and flight.
      const cards = [];
      if (build) {
        const {default: sharp} = await import('sharp');
        for (const {id} of world.stands) {
          const tree = join(root, 'access/web/public/trees', `${id}.svg`);
          if (!existsSync(tree)) continue;
          this.addWatchFile(tree);
          const sizes = [];
          for (const density of [2, 3]) {
            // The largest card is 82 CSS pixels across (home.css).
            const source = await sharp(tree).resize(82 * density).webp({lossless: true}).toBuffer();
            const ref = this.emitFile({type: 'asset', name: `${id}-card-${density}x.webp`, source});
            sizes.push(`import.meta.ROLLUP_FILE_URL_${ref}`);
          }
          cards.push(`${JSON.stringify(id)}:[${sizes.join(',')}]`);
        }
      }
      return `export const cards={${cards.join(',')}};export default ${JSON.stringify(world)};`;
    },
    // The published site routes stand addresses by the same list (access/deploy/cloudflare-worker), so a new bonsai
    // with its page is reachable at its address with no route to add by hand.
    generateBundle() {
      const stands = readWorld(root).stands.map(stand => stand.id);
      this.emitFile({type: 'asset', fileName: 'stands.json', source: `${JSON.stringify({schema: 'tos.world.stands.v1', stands})}\n`});
    },
  };
}
