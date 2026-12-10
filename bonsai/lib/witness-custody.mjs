// What the Tree's source witnesses say of the edition or translation a stand's place is read in (TOS-D-0091): the
// Tree's identities of its work, expression, edition and item, the printed publication it reproduces, its rights
// record and the records of its provenance — the full source behind a quotation, read from `ToS/source-witnesses/`
// in this checkout. Node only; nothing here is written.

import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {join,relative} from 'node:path';

const json=path=>{try{return JSON.parse(readFileSync(path,'utf8'));}catch{return null;}};
const dirs=path=>existsSync(path)?readdirSync(path,{withFileTypes:true}).filter(entry=>entry.isDirectory()).map(entry=>entry.name).sort():[];
const first=list=>Array.isArray(list)?list.find(value=>typeof value==='string'&&value.trim())??null:null;

/** The item folders of every expression in the witnesses, by the expression folder's name (a stand's version ID). */
function expressionIndex(root){
  const base=join(root,'ToS','source-witnesses','works'),index=new Map();
  for(const author of dirs(base))for(const work of dirs(join(base,author))){
    const expressions=join(base,author,work,'expressions');
    for(const expression of dirs(expressions)){
      const editions=join(expressions,expression,'editions');
      for(const edition of dirs(editions))for(const item of dirs(join(editions,edition,'items'))){
        const home=join(editions,edition,'items',item);
        if(existsSync(join(home,'item.manifest.json'))&&!index.has(expression))index.set(expression,{work:join(base,author,work),expression:join(expressions,expression),home});
      }
    }
  }
  return index;
}

/** The printed publication a witness reproduces, from either shape of its metadata snapshot. */
function publicationOf(snapshot){
  const legacy=snapshot?.legacy_catalog_record?.record?.publication;
  if(legacy)return {title:first(legacy.titles),date:first(legacy.dates),place:first(legacy.places),publisher:first(legacy.publishers),scan:first(legacy.scans)};
  const header=snapshot?.source_header;
  if(header)return {title:first(header.titles),editor:first(header.editors_or_translators),publisher:first(header.publishers),date:first(header.publication_dates),
    description:first(header.source_description)};
  return null;
}
const compact=value=>Object.fromEntries(Object.entries(value).filter(([,item])=>item!==null&&item!==undefined&&item!==''));

/**
 * A reader of the witnesses' custody: `custody(versionId) -> {tree, publication, rights, records, source} | null`.
 * The index is built once, on the first call.
 */
export function custodyReader(root){
  let index=null;const cache=new Map();
  return version=>{
    if(!version)return null;
    if(cache.has(version))return cache.get(version);
    index??=expressionIndex(root);
    const found=index.get(version);let value=null;
    if(found){
      const manifest=json(join(found.home,'item.manifest.json')),rights=json(join(found.home,'rights.json')),
        snapshot=json(join(found.home,'source-metadata-snapshot.json')),expression=json(join(found.expression,'expression.json')),work=json(join(found.work,'work.json'));
      const path=name=>existsSync(join(found.home,name))?relative(root,join(found.home,name)):null;
      value={
        tree:compact({work:work?.record_id??expression?.work_ref??null,expression:expression?.record_id??null,edition:manifest?.embodiment_ref??null,item:manifest?.item_id??null,rights:rights?.rights_id??null}),
        publication:publicationOf(snapshot)&&compact(publicationOf(snapshot)),
        rights:rights?compact({status:rights.assessment_status??null,redistribution:rights.redistribution_posture??null,derivatives:rights.derivative_posture??null,
          conditions:Array.isArray(rights.restrictions)?rights.restrictions:null}):null,
        records:compact({rights:path('rights.json'),provenance:path('provenance.jsonl'),metadata:path('source-metadata-snapshot.json'),manifest:path('item.manifest.json'),fixity:path('fixity.sha256')}),
        source:first(work?.source_refs?.filter(url=>url.includes(version.replace(/^retained-[^-]+-/,'').split('-')[0])))??first(expression?.source_refs)??null,
      };
    }
    cache.set(version,value);
    return value;
  };
}
