// Build only from the public snapshot. Read its metadata and the selected rights records
// for verification. In particular, never discover a local payload root or read a notebook.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {sourceOffset} from '../../src/public-research/source-offset.mjs';
import {encodeReadingRoute} from '../../src/corpus-reader/route.mjs';
import {ZARATHUSTRA_DOCUMENT_ID} from '../../src/public-research/zarathustra-ground-targets.mjs';

export const digest = data => createHash('sha256').update(data).digest('hex');
export const json = path => JSON.parse(readFileSync(path, 'utf8'));
export function checked(condition, message) {
  if (!condition) throw new Error(`Public reading: ${message}`);
}
export function key(id) {
  checked(typeof id === 'string' && /^[a-z0-9][a-z0-9._-]*$/i.test(id), `invalid address component ${id}`);
  return id;
}
function bound(root, {path, sha256, bytes}) {
  checked(path.split('/').every(x => /^[\w.-]+$/.test(x) && x !== '.' && x !== '..'), 'non-local data path');
  const body = readFileSync(join(root, path));
  checked((bytes === undefined || body.length === bytes) && digest(body) === sha256, `digest mismatch at ${path}`);
  return JSON.parse(body);
}
export const workPath = (doc, lang) => `/read/${lang}/work/${key(doc.id.replace(/^tos\.work\./, ''))}/`;
export const editionPath = v => `/read/text/${key(v.id)}/`;
export const unitPath = (v, u) => editionPath(v) + key(u.id) + '/';
export const quotePath = q => editionPath(q.edition.version)+'quote/'+key(q.hash)+'/';
export const dataPath = v => `/read/index/${key(v.id)}.json`;
export const standOf = doc => doc.id === ZARATHUSTRA_DOCUMENT_ID ? 'zarathustra' : 'antiquity';
export function reader(edition, unit, lang) {
  const {document, version, snapshotRevision} = edition;
  return `/${standOf(document)}/?lang=${lang}` + encodeReadingRoute({
    documentId:document.id, versionId:version.id, unitId:unit.id, revision:version.revision, snapshotRevision,
  });
}

// Some electronic editions have front matter outside the first heading. A structural
// heading is a locator, not a promise that the source calls this a chapter.
export function sectionsOf(version, units) {
  const byId = new Map(units.map((u, i) => [u.id,i]));
  const rows = version.structure.map(item => ({...item, start:byId.get(item.unitId)}));
  if (rows[0]?.start !== 0) rows.unshift({id:'opening', label:'', unitId:units[0].id, start:0});
  return rows.map((row, i) => {
    const end = rows[i+1]?.start ?? units.length;
    checked(Number.isInteger(row.start) && row.start < end && !row.parentId,
      `unsupported structure at ${version.id}/${row.id}`);
    const path = end === row.start + 1 ? unitPath(version, units[row.start])
      : editionPath(version) + 'section/' + key(row.id) + '/';
    return {...row, end, path};
  });
}

function readEdition(repo, root, document, version, selected, snapshotRevision) {
  const {id, revision} = version;
  const rights = bound(repo, {path:selected.rightsRef,sha256:selected.rightsSha256});
  const packet = bound(repo, {path:selected.packetRef,sha256:selected.packetSha256});
  const visibility = packet.rights_and_visibility;
  checked(packet.source_scope.work_ref === document.id && version.source.workId === document.id &&
    packet.source_layer.text_layer_sha256 === revision && version.source.textLayerSha256 === revision &&
    packet.source_layer.publication_authorized === true && visibility.publication_authorized === true &&
    visibility.effective_visibility === 'public' && visibility.private_source_used === false &&
    visibility.rights_record_refs.includes(selected.rightsRef) && rights.visibility === 'public_payload' &&
    selected.label === version.label && selected.role === version.role && selected.language === version.language &&
    selected.attribution === version.attribution &&
    selected.sourceUrl === version.sourceUrl && selected.license.url === version.license.url &&
    rights.license_uri === version.license.url, `inconsistent public selection for ${id}`);
  const units = version.pages.flatMap(page => {
    const data = bound(root,page);
    checked(data.documentId === document.id && data.versionId === id && data.revision === revision &&
      data.units.length === page.count, `wrong page for ${id}`);
    return data.units;
  });
  checked(units.length && units.length === version.unitCount && units.length === version.units.length &&
    units.every((u,i) => u.id === version.units[i].id && u.ordinal === i+1 && typeof u.text === 'string') &&
    digest(units.map(u => u.text).join('')) === revision, `text or order mismatch for ${id}`);
  return {document,version,selected,rights,units,sections:sectionsOf(version,units),snapshotRevision};
}

export function readCorpus(repo, root=join(repo,'access/web/public/public-corpus')) {
  const manifest = json(join(root,'manifest.json'));
  const selection = json(join(repo,'access/public-corpus/selection.v1.json'));
  const acquisitions=new Map(json(join(repo,'access/public-corpus/acquisition-index.v1.json')).sources.map(a=>[a.version,a]));
  const documents = new Map(), editions = new Map(), locations = new Map();
  checked(selection.documents.length === manifest.documents.length, 'selection and snapshot differ');
  for (const descriptor of manifest.documents) {
    const doc = bound(root,descriptor.manifest);
    const item = selection.documents.find(s => s.id === doc.id);
    checked(!documents.has(doc.id) && descriptor.id === doc.id && item && item.versions.length === doc.versions.length,
      `unexpected document ${descriptor.id}`);
    documents.set(doc.id,doc);
    for (const version of doc.versions) {
      const selected = item.versions.find(v => v.id === version.id);
      checked(selected && !editions.has(version.id), `unselected or repeated version ${version.id}`);
      const edition = readEdition(repo,root,doc,version,selected,manifest.revision);
      const acquired=acquisitions.get(version.id);
      if(acquired?.packet===selected.packetRef&&acquired.textLayerSha256===version.revision)
        edition.upstreamDigest=acquired.legacyRawSourceSha256??acquired.sourceSha256;
      editions.set(version.id,edition);
      for (const section of edition.sections) {
        for (let i=section.start; i<section.end; i++) {
          const unit = edition.units[i];
          checked(!locations.has(unit.id), `ambiguous unit ${unit.id}`);
          locations.set(unit.id,{edition,unit,section});
        }
      }
    }
  }
  return {revision:manifest.revision,documents,editions,locations};
}

// Citation offsets count Unicode code points, with the end excluded. Never stretch
// a broken anchor into a whole quotation or search for a similar fragment.
export function passage(locations, cite) {
  if (!cite?.u?.length) return null;
  const first = locations.get(cite.u[0]), last = locations.get(cite.u.at(-1));
  if (!first || !last || first.edition !== last.edition || first.unit.ordinal > last.unit.ordinal) return null;
  const {edition,unit,section} = first;
  if ((cite.revision && cite.revision !== edition.version.revision) ||
    (cite.versionId && cite.versionId!==edition.version.id) || (cite.documentId && cite.documentId!==edition.document.id)) return null;
  const legacy=edition.document.id===ZARATHUSTRA_DOCUMENT_ID&&Boolean(cite.c);
  const start = cite.s===undefined ? 0 : sourceOffset(unit.text,cite.s,legacy);
  const end = cite.e===undefined ? [...last.unit.text].length : sourceOffset(last.unit.text,cite.e,legacy);
  if (!Number.isInteger(start) || start < 0 || start >= [...unit.text].length ||
    !Number.isInteger(end) || end < 0 || end > [...last.unit.text].length ||
    (first === last && end <= start)) return null;
  const span = edition.units.slice(unit.ordinal-1, last.unit.ordinal).map(u => {
    const chars = [...u.text];
    return chars.slice(u === unit ? start : 0, u === last.unit ? end : chars.length).join('');
  }).join('\n');
  return {edition,unit,section,last:last.unit,start,end,span};
}
