import {readingLocales} from '../../src/corpus-reader/public-links.mjs';
import {loadLocale} from '../../src/public-research/locale.mjs';
// Run after the public Vite build and layer hydration. Output belongs to that
// single Workers version. No connection to the research notebook or editor.
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {readWorld} from '../world/stands.mjs';
import {checked,dataPath,digest,editionPath,json,quotePath,readCorpus,unitPath} from './corpus.mjs';
import {prepareCopies} from './downloads.mjs';
import {standPath,subjects,subjectPath} from './subjects.mjs';
import {home,languages} from './html.mjs';
import {libraryPage,sharedTitles,standPage,subjectPage} from './catalogue.mjs';
import {editionPage,textPage,quotePage} from './texts.mjs';
import {addressIndex,coverage,inventory,publishSitemaps} from './inventory.mjs';
import {writeEntries} from './entries.mjs';
import {validateDiscoveryIndex} from './demand-core.mjs';

const repo=fileURLToPath(new URL('../../../../',import.meta.url));
const out=join(repo,'access/deploy/cloudflare-worker/dist-public-research');
await Promise.all(languages.map(loadLocale));
const {stands}=readWorld(repo),corpus=readCorpus(repo),graph=subjects(repo,corpus);
const ctx={stands,corpus,graph};
const sent=new Set(),seen=new Set(),buckets=new Map();
const entries=writeEntries({repo,out,stands});
const published=new Set(entries);
let biggest=0;
function write(path,data) {
  checked(!sent.has(path),'duplicate output '+path);
  sent.add(path);
  const destination=join(out,path);
  mkdirSync(dirname(destination),{recursive:true});
  writeFileSync(destination,data);
}
function record({path,body,indexed=true}) {
  checked(!seen.has(path),'duplicate public page '+path);
  seen.add(path);
  if(indexed)published.add(path);
  return body;
}
function standalone(row) {
  write(row.path+'index.html',record(row));
}
// Cloudflare's asset count applies to files, not URLs. Generate a bounded group
// at a time, so neither the builder nor the Worker keeps every page in memory.
function pack(path,render) {
  const bucket=digest(path).slice(0,3);
  if(!buckets.has(bucket))buckets.set(bucket,[]);
  buckets.get(bucket).push({path,render});
}

prepareCopies(corpus,graph,json(join(repo,'access/public-corpus/reading-copies.v1.json')),write);
for(const asset of ['reading.css','citation.js'])write('/read/'+asset,readFileSync(new URL(asset,import.meta.url)));
for(const stand of stands) {
  const paths=Object.create(null), prefix=stand.id+':';
  for(const [item,id] of graph.bindings)if(item.startsWith(prefix)) {
    const n=graph.nodes.get(id);
    paths[item.slice(prefix.length)]={path:subjectPath(n,'en').slice(home('en').length),languages:n.languages};
  }
  for(const n of graph.nodes.values())if(n.stand===stand.id&&n.members){
    for(const member of n.members)paths[member.id]={...paths[n.item],anchor:member.legacyId};
  }
  write('/read/index/reference-'+stand.id+'.json',JSON.stringify(paths));
}
for(const l of languages) {
  standalone({path:home(l),body:libraryPage(ctx,l)});
  for(const stand of stands)if(readingLocales(stand.id).includes(l))standalone({path:standPath(stand.id,l),body:standPage(ctx,stand,l)});
  const nodes=[...graph.nodes.values()].filter(n=>n.languages.includes(l));
  const shared=sharedTitles(nodes,l);
  for(const n of nodes){
    if(n.document)standalone(subjectPage(ctx,n,l,shared.has(n)));
    else pack(subjectPath(n,l),()=>subjectPage(ctx,n,l,shared.has(n)));
  }
}
for (const e of corpus.editions.values()) {
  const v=e.version;
  standalone({path:editionPath(v),body:editionPage(e,graph)});
  write(dataPath(v),JSON.stringify(addressIndex(e,graph)));
  for (const part of e.sections) {
    if (part.end-part.start>1)pack(part.path,()=>textPage(e,part,null,graph,corpus));
    for(let i=part.start;i<part.end;i++) {
      const unit=e.units[i];
      pack(unitPath(v,unit),()=>textPage(e,part,unit,graph,corpus));
    }
  }
}
for (const q of graph.ranges.values())pack(quotePath(q),()=>quotePage(q,graph,corpus));
for(const [bucket,items] of buckets) {
  const data=Object.create(null);
  for(const {path,render} of items) {
    const row=render();
    checked(path===row.path,'mismatched address '+path);
    data[path]=record(row);
  }
  const bytes=Buffer.from(JSON.stringify(data));
  biggest=Math.max(biggest,bytes.length);
  write('/_read/'+bucket+'.json',bytes);
}
const index=validateDiscoveryIndex(inventory(ctx,published));
write('/read/discovery.json',JSON.stringify(index));
const report=coverage(ctx,index,{html:seen.size,entries:stands.length+1,localizedEntries:entries.length,indexed:published.size,buckets:buckets.size,largestBucket:biggest});
checked(report.unresolved===0,'unresolved references in the public graph');
write('/read/coverage.json',JSON.stringify(report,null,2)+'\n');
publishSitemaps(published,write);
const {followUp,...summary}=report;
console.log(JSON.stringify(summary));
