import {BONSAI_LOCALES,resolveLocale} from '../../../../bonsai/lib/locale-tag.mjs';

// The two reading stands also have translated catalogues. Stands without
// translated articles keep their source-language catalogues.
export const readingLocales=stand=>!stand||stand==='antiquity'||stand==='zarathustra'?BONSAI_LOCALES:['en','ru'];
export const libraryLocale=(stand,lang)=>readingLocales(stand).includes(lang)?lang:'en';

// Only the public site carries a library. Fetch by public stand or version ID alone.
// Resolve all selections and offsets locally. Never send a notebook, passage or query.
const component=/^[a-z0-9][a-z0-9._-]*$/i;
export function editionHref(version,unit) {
  if(!version || version.retainedSnapshot || !component.test(version.id??''))return null;
  if(unit&&!component.test(unit.id??''))return null;
  return '/read/text/'+version.id+'/'+(unit?unit.id+'/':'');
}
export function catalogueHref(url) {
  if(/^(www\.)?gutenberg\.org$/i.test(url.hostname)){
    const id=/^\/(?:ebooks|cache\/epub|files)\/(\d+)(?=[./]|$)/.exec(url.pathname)?.[1];
    if(id)return 'https://www.gutenberg.org/ebooks/'+id;
  }
  return url.href;
}
const loaded=new Map();
export async function articleHref(stand,id,lang) {
  if(!stand||!component.test(stand))return null;
  try {
    if(!loaded.has(stand))loaded.set(stand,fetch('/read/index/reference-'+stand+'.json')
      .then(response=>response.ok?response.json():Promise.reject()));
    const addresses=await loaded.get(stand);
    const entry=Object.hasOwn(addresses,id)?addresses[id]:null;
    const path=entry?.path;
    if(typeof path!=='string'||!path.endsWith('/')||!path.slice(0,-1).split('/').every(s=>component.test(s)))return null;
    if(entry.anchor&&!component.test(entry.anchor))return null;
    const language=entry.languages?.includes(resolveLocale(lang))?resolveLocale(lang):'en';
    return '/read/'+language+'/'+path+(entry.anchor?'#'+entry.anchor:'');
  } catch {
    loaded.delete(stand);
    return null;
  }
}

// A complete source range is known even when the agent reads it in windows.
// Only advertise an exact quotation if the public inventory still names it.
export async function publicRange(range) {
  const version={id:range.versionId},base=editionHref(version);
  if(!base)return null;
  try {
    const response=await fetch('/read/index/'+version.id+'.json');
    if(!response.ok)return null;
    const index=await response.json();
    if(index.schema!=='tos.discovery.edition.v1'||index.revision!==range.revision||
      index.versionId!==version.id||index.workId!==range.documentId)return null;
    const first=range.selections[0],last=range.selections.at(-1);
    const unit=index.units.find(u=>u.id===first.unitId);
    if(!unit)return null;
    const cite=unit.quotes?.find(q=>q.start===first.start&&q.last===last.unitId&&q.end===last.end);
    const path=cite?.path;
    return {version,quote:path?.startsWith(base+'quote/')&&/^[a-f0-9]{64}\/$/.test(path.slice(base.length+6))?path:null};
  } catch {return null;}
}