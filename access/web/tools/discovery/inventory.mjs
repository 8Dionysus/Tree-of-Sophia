import {readingLocales} from '../../src/corpus-reader/public-links.mjs';
// Compact per-edition inventories keep every source address discoverable without
// loading the full text or shipping the corpus to the interactive home page.
import {dataPath,digest,editionPath,quotePath,reader,unitPath} from './corpus.mjs';
import {sourceLink} from './downloads.mjs';
import {home,html,languages,library,origin,select} from './html.mjs';
import {standPath,subjectPath} from './subjects.mjs';
import {uiFor} from './texts.mjs';

export function addressIndex(e,graph) {
  const {document,version:v,rights,selected,sections,units,snapshotRevision}=e;
  return {
    schema:'tos.discovery.edition.v1',workId:document.id,versionId:v.id,language:v.language,role:v.role,
    revision:v.revision,snapshotRevision,path:editionPath(v),label:v.label,attribution:v.attribution,
    sources:e.sources,scans:e.scans.length?e.scans:undefined,articles:e.articles.length?e.articles:undefined,tei:e.tei,license:v.license,coverage:selected.coverageStatus,extent:selected.coverageLimit,
    proofreading:selected.proofreadingStatus,quality:e.witness?.quality,omissions:e.witness?.omits,
    rights:{id:rights.rights_id,recordDigest:selected.rightsSha256,review:rights.review_status,
      jurisdictions:rights.jurisdictions_reviewed,mode:e.mode},files:e.files,
    reader:reader(e,units[0],uiFor(v)),offsets:'Unicode code points, zero-based, end exclusive',
    sections:sections.map(({id,label,start,end,path})=>({id,label,first:units[start].id,last:units[end-1].id,path})),
    units:units.map(u=>({
      id:u.id,ordinal:u.ordinal,reference:u.reference,path:unitPath(v,u),source:sourceLink(u.sourceUrl)??undefined,
      ...(graph.paired.has(u.id)?{aligned:graph.paired.get(u.id).filter(id=>id!==u.id)}:{}),
      ...(graph.voices.has(u.id)?{voices:graph.voices.get(u.id).map(({speaker,layer,mode})=>({
        speaker:graph.nodes.has(speaker)?speaker:undefined,layer,mode,
      }))}:{}),
      ...(graph.byUnit.has(u.id)?{quotes:graph.byUnit.get(u.id).map(q=>({
        path:quotePath(q),start:q.start,last:q.last.id,end:q.end,subjects:[...q.refs],
      }))}:{}),
    })),
  };
}
export function inventory({graph,corpus,stands},published) {
  const pages=[];
  for(const stand of [null,...stands]){
    const id='library:'+(stand?.id??'home');
    for(const lang of readingLocales(stand?.id)){
      const path=stand?standPath(stand.id,lang):home(lang);
      pages.push({id,kind:'directory',stand:stand?.id,lang,path,title:stand?select(stand.title,lang):library(lang),
        aliases:[],related:[],indexed:published.has(path)});
    }
  }
  for(const n of graph.nodes.values()) {
    const related=[...n.links],aliases=[...new Set([...(n.aliases??[]),...Object.values(n.title)])].filter(s=>typeof s==='string'&&s.trim());
    for(const lang of n.languages) {
      const path=subjectPath(n,lang);
      pages.push({id:n.id,kind:n.kind,lang,path,title:select(n.title,lang),aliases,related,
        stand:n.stand,alsoIn:n.alsoIn?[...n.alsoIn]:undefined,reference:n.item??undefined,referenceStand:n.itemStand,indexed:published.has(path),directed:n.directed,
        author:n.author?.id,editions:n.document?.versions.map(v=>v.id),citations:n.quotes.length?n.quotes.map(q=>quotePath(q)):undefined,
        dates:n.history?.map(e=>e.id),glossaryOnly:n.glossaryOnly,
        entries:n.members?.map(m=>({id:m.id,label:select(m.title,lang),anchor:m.legacyId}))});
    }
  }
  for(const e of corpus.editions.values()) {
    const v=e.version,base=editionPath(v);
    // Exact child addresses let a search landing URL resolve to its edition.
    // An invented unit or a quote from a different revision must not match.
    const addresses=[
      ...e.sections.filter(p=>p.end-p.start>1).map(p=>p.path.slice(base.length)),
      ...e.units.flatMap(u=>[unitPath(v,u).slice(base.length),...(graph.byUnit.get(u.id)??[]).map(q=>quotePath(q).slice(base.length))]),
    ];
    pages.push({id:v.id,kind:'edition',lang:v.language,path:base,title:v.label,addresses,
      aliases:[],related:[e.document.id],index:dataPath(v),revision:v.revision,download:e.mode,files:e.files});
  }
  return {schema:'tos.discovery.v1',origin,revision:digest(JSON.stringify(pages)),snapshotRevision:corpus.revision,
    coverage:'/read/coverage.json',pages};
}

const countBy=(seq,fn)=>Object.fromEntries(Object.entries(Object.groupBy(seq,fn)).map(([key,items])=>[key,items.length]));
export function coverage({corpus,graph,stands},index,stats) {
  const editions=[...corpus.editions.values()], subjects=[...graph.nodes.values()];
  const links=subjects.flatMap(n=>n.pointers);
  return {schema:'tos.discovery.coverage.v1',revision:index.revision,snapshotRevision:corpus.revision,
    stands:stands.map(s=>s.id),languages,works:corpus.documents.size,versions:editions.length,
    sections:editions.reduce((s,e)=>s+e.version.structure.length,0),
    openingSections:editions.reduce((s,e)=>s+e.sections.length-e.version.structure.length,0),
    units:corpus.locations.size,voiceUnits:graph.voices.size,alignedUnits:[...graph.paired].filter(([id,ids])=>ids.some(other=>other!==id)).length,
    quotes:graph.ranges.size,citationReferences:subjects.reduce((s,n)=>s+n.quotes.length,0),
    fragmentReferences:links.length,unresolved:links.filter(p=>!p.id).length,
    subjects:countBy(subjects,n=>n.kind),subjectLanguages:countBy(index.pages.filter(p=>p.kind!=='directory'&&!p.index),p=>p.lang),registerNames:subjects.reduce((s,n)=>s+(n.members?.length??0),0),
    glossaryEntries:graph.glossary.length,chronology:[...graph.timeline.values()].flat().length,
    withheld:countBy(graph.omitted,x=>x.reason),downloads:countBy(editions,e=>e.mode),
    fileDelivery:countBy(editions.filter(e=>e.files.length),e=>e.files[0].countries?.join('-')??'open'),
    files:editions.reduce((s,e)=>s+e.files.length,0),
    followUp:editions.filter(e=>e.mode==='needs-review'||e.files[0]?.countries).map(e=>({
      action:e.files.length?'check-additional-territories':'check-edition-rights',versionId:e.version.id,path:editionPath(e.version),source:sourceLink(e.version.sourceUrl),
      revision:e.version.revision,rightsRecord:e.rights.rights_id,rightsDigest:e.selected.rightsSha256,tei:e.tei,
    })),...stats};
}

// One sitemap until the protocol's per-file URL limit. The site's short paths
// also fit the static asset binding's per-file byte limit at that count.
export function publishSitemaps(addresses,write) {
  const urls=[...addresses].sort(),maps=[];
  const xml=(tag,entry,paths)=>`<?xml version="1.0" encoding="UTF-8"?>
<${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(path=>`  <${entry}><loc>${html(origin+path)}</loc></${entry}>`).join('\n')}
</${tag}>
`;
  const limit=50000;
  for(let i=0;i<urls.length;i+=limit){
    const path=urls.length<=limit?'/sitemap.xml':`/sitemap-${maps.length+1}.xml`;
    write(path,xml('urlset','url',urls.slice(i,i+limit)));
    maps.push(path);
  }
  if(maps.length>1)write('/sitemap.xml',xml('sitemapindex','sitemap',maps));
}
