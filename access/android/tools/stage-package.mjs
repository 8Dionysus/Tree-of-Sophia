import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {
  constants, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync,
  readFileSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import {dirname, extname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {layerHomes, readLayers} from '../../../bonsai/lib/layers.mjs';
import previewSizes from '../../shared/iiif-preview-sizes.json' with {type: 'json'};

const repo = fileURLToPath(new URL('../../..', import.meta.url));
const [distArg, iiifArg, speechArg, targetArg] = process.argv.slice(2);
if (!targetArg) throw new Error('Usage: stage-package.mjs SITE_DIST IIIF_DIR AUDIO_DIR OUTPUT_DIR');
const [dist, iiif, speech, target] = [distArg, iiifArg, speechArg, targetArg].map(path => resolve(path));
if (existsSync(target)) throw new Error(`Output directory already exists: ${target}`);
mkdirSync(dirname(target), {recursive: true});

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const sha256 = data => createHash('sha256').update(data).digest('hex');
const validPath = path => typeof path === 'string' && path.split('/').every(part => /^[A-Za-z0-9_.-]{1,255}$/.test(part) && !part.startsWith('.'));
const assert = (test, message) => { if (!test) throw new Error(message); };
const copy = (from, to) => {
  mkdirSync(dirname(to), {recursive: true});
  copyFileSync(from, to, constants.COPYFILE_FICLONE);
};
function members(directory) {
  return readdirSync(directory, {recursive: true, withFileTypes: true}).flatMap(entry => {
    assert(!entry.isSymbolicLink(), `A package member is a symbolic link: ${entry.name}`);
    if (!entry.isFile()) return [];
    const name = relative(directory, join(entry.parentPath, entry.name));
    assert(validPath(name), `Invalid package member: ${name}`);
    return name;
  }).sort();
}

const mimeByExtension = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.json': 'application/json',
  '.jsonl': 'application/x-ndjson',
};

const aliases = {}, layerTypes = {};
const layerBytes = new Map();
for (const home of layerHomes(repo)) {
  for (const item of readLayers(home).entries) {
    const {sha256: hash, bytes, path} = item;
    assert(/^[a-f0-9]{64}$/.test(hash) && validPath(path), `Invalid layer descriptor: ${path}`);
    const key = `layers/sha256/${hash}`, mime = mimeByExtension[extname(path)] ?? 'application/octet-stream';
    if (!layerBytes.has(hash)) {
      const data = readFileSync(join(dist, key));
      assert(data.length === bytes && sha256(data) === hash, `Layer differs from its source: ${path}`);
      layerBytes.set(hash, bytes);
      layerTypes[hash] = mime;
    } else assert(layerBytes.get(hash) === bytes && layerTypes[hash] === mime, `Conflicting layer metadata: ${path}`);

    if (relative(repo, home) === 'access/public-corpus') aliases[`public-corpus/${path}`] = key;
  }
}
assert(layerBytes.size > 0 && Object.keys(aliases).length > 0, 'The public site has no packaged corpus.');

const corpusPath = path => {
  assert(validPath(path), `Invalid public corpus path: ${path}`);
  const name = `public-corpus/${path}`;
  return join(dist, aliases[name] ?? name);
};
const checked = new Set();
function verifyDescriptor({path, bytes, sha256: hash}) {
  const name = corpusPath(path);
  if (!checked.has(`${name}:${hash}:${bytes}`)) {
    const content = readFileSync(name);
    assert(content.length === bytes && sha256(content) === hash, `Corpus member differs: ${path}`);
    checked.add(`${name}:${hash}:${bytes}`);
  }
  return name;
}
function verifyDescendants(value) {
  if (!value || typeof value !== 'object') return;
  if (typeof value.path === 'string' && Number.isInteger(value.bytes) && typeof value.sha256 === 'string') {
    verifyDescriptor(value);
    return;
  }
  for (const child of Object.values(value)) verifyDescendants(child);
}
const active = readJson(corpusPath('manifest.json'));
const retained = readJson(corpusPath('retained.json')).manifests;
const publications = [active, ...retained.map(descriptor => readJson(verifyDescriptor(descriptor)))];
let versions = 0;
for (const [index, snapshot] of publications.entries()) {
  assert(snapshot.documents?.length, 'A public corpus revision is empty.');
  for (const {manifest} of snapshot.documents) {
    const document = readJson(verifyDescriptor(manifest));
    assert(document.versions?.length, `No public versions for ${document.id}`);
    verifyDescendants(document);
    if (index === 0) versions += document.versions.length;
  }
  verifyDescendants(snapshot);
}

const entries = ['home', 'antiquity', 'zarathustra', 'aesthetics', 'population', 'not-found'];
for (const page of entries) assert(existsSync(join(dist, page, 'index.html')), `The build omits ${page}.`);
for (const item of Object.values(readJson(join(dist, 'asset-manifest.json')))) {
  for (const file of [item.file, ...(item.assets ?? []), ...(item.css ?? [])]) {
    assert(validPath(file) && existsSync(join(dist, file)), `Vite asset missing: ${file}`);
  }
}

const iiifSources = new Map();
for (const item of readdirSync(join(repo, 'bonsai'), {withFileTypes: true})) {
  if (!item.isDirectory()) continue;
  const path = join(repo, 'bonsai', item.name, 'media.json');
  if (!existsSync(path)) continue;
  for (const image of Object.values(readJson(path).images)) {
    if (image.api !== 'file') iiifSources.set(image.service, image);
  }
}

const temporary = mkdtempSync(join(dirname(target), '.tos-assets-'));
try {
  const site = join(temporary, 'site');
  for (const file of members(dist)) {
    if (!(file in aliases)) copy(join(dist, file), join(site, file));
  }
  for (const [service, image] of iiifSources) {
    const address = new URL(service), name = address.host + address.pathname;
    assert(validPath(name), `Invalid IIIF service address: ${service}`);
    const receiptFile = join(iiif, name, 'receipt.json');
    const receipt = readJson(receiptFile);
    assert(receipt.service === service && receipt.api === image.api && receipt.dimensions.join('×') === `${image.width}×${image.height}`,
      `Offline image metadata differs: ${service}`);
    const expected = ['image.dzi', ...previewSizes.map(box => `preview-${box}.webp`)];
    const maxLevel = Math.ceil(Math.log2(Math.max(image.width, image.height)));
    const format = readFileSync(join(iiif, name, 'image.dzi'), 'utf8').match(/Format="(jpg|webp)"/)?.[1];
    assert(format, `Unsupported Deep Zoom format: ${service}`);
    for (let level = 0; level <= maxLevel; level++) {
      const span = 1024 * 2 ** (maxLevel - level);
      for (let row = 0; row < Math.ceil(image.height / span); row++) {
        for (let col = 0; col < Math.ceil(image.width / span); col++) {
          expected.push(`image_files/${level}/${col}_${row}.${format}`);
        }
      }
    }
    assert(expected.length === Object.keys(receipt.members).length, `Image pyramid members differ: ${service}`);
    for (const file of expected) {
      const path = join(iiif, name, file);
      assert(receipt.members[file] > 0 && lstatSync(path).size === receipt.members[file], `Image tile missing: ${path}`);
      copy(path, join(site, 'iiif', name, file));
    }
    copy(receiptFile, join(site, 'iiif', name, 'receipt.json'));
  }
  const speechReceipt = readJson(join(speech, 'receipt.json'));
  const phrases = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('chapter-phrases.mjs', import.meta.url))]));
  const voiceModel = join(speech, 'thorsten.onnx'), modelSha = '9df1c43c61149ef9b39e618e2b861fbe41e1fcea9390b2dac62e8761573ea4f1';
  assert(speechReceipt.keys === Object.keys(phrases).length && speechReceipt.modelSha256 === modelSha &&
    sha256(readFileSync(voiceModel)) === modelSha, 'Incomplete German narration.');
  const available = new Set();
  for (const member of members(join(speech, 'keys'))) {
    const values = readJson(join(speech, 'keys', member));
    for (const [key, parts] of Object.entries(values)) {
      assert(key in phrases && member === `${key.slice(0, 2)}.json` && !available.has(key) &&
        Array.isArray(parts) && parts.every(part => Array.isArray(part) &&
          part.length > 0 && part.every(value => Number.isInteger(value) && value >= 0 && value <= 255)),
      `Invalid German phoneme entry: ${key}`);
      available.add(key);
    }
    copy(join(speech, 'keys', member), join(temporary, 'voice', 'keys', member));
  }
  assert(available.size === speechReceipt.keys, 'German narration has missing phrases.');
  for (const name of ['receipt.json', 'thorsten.onnx', 'MODEL_CARD.txt']) {
    copy(join(speech, name), join(temporary, 'voice', name));
  }
  copy(join(repo, 'LICENSE'), join(site, 'LICENSE.txt'));
  writeFileSync(join(site, 'android-layer-index.json'), JSON.stringify({aliases, layerTypes}));
  const summary = {
    schema: 'tos_android_package_v1',
    sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], {cwd: repo, encoding: 'utf8'}).trim(),
    corpusRevision: active.revision, documents: active.documents.length, editions: versions, retainedSnapshots: retained.length,
    pages: entries.filter(name => name !== 'not-found'), layers: layerBytes.size, iiifImages: iiifSources.size,
    voicedPhrases: available.size,
  };
  writeFileSync(join(site, 'android-package.json'), JSON.stringify(summary, null, 2) + '\n');
  renameSync(temporary, target);
  console.log(summary);
} catch (error) {
  rmSync(temporary, {recursive: true, force: true});
  throw error;
}
