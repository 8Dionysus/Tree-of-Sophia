// Navigation only. Entries name records in their own collection. A shared paragraph
// or a shared topic never creates an edge between statements in the stand.
import {citationId} from './research-index.mjs';
import {rangeOf,WORK} from './bench/place.mjs';
import {loadChapter,compareChapters} from './bench/witnesses.mjs';
import {citeIssues} from '../../../../bonsai/lib/witnesses.mjs';

const requireValue=ok=>{if(!ok)throw new Error('Invalid reading package');};
const named=x=>typeof x==='string'&&x.trim().length>0;
function byId(rows){
  const map=new Map();
  for(const row of rows){
    requireValue(named(row.id)&&!map.has(row.id));
    map.set(row.id,row);
  }
  return map;
}

export function readingIndex({routes,topics=[],questions=[],entries=[],units=[],revision='',sourceHash=''}){
  const paths=byId(routes),subjects=byId(topics),places=byId(units),starts=byId(entries);
  const questionsById=byId(questions),byChapter=new Map(),byTopic=new Map();
  const counts={steps:0,cites:0},families=new Map();
  for(const place of units)for(const term of place.terms){
    requireValue(named(term.id)&&named(term.title)&&named(term.form));
    if(!families.has(term.id))families.set(term.id,{id:term.id,title:term.title,places:new Map(),forms:new Set()});
    const family=families.get(term.id);
    family.places.set(place.id,place);
    family.forms.add(term.form);
  }
  for(const topic of [...topics,...questions]){
    requireValue(named(topic.title)&&Array.isArray(topic.routes)&&topic.routes.every(id=>paths.has(id)));
  }
  for(const topic of topics)for(const id of new Set(topic.routes)){
    if(!byTopic.has(id))byTopic.set(id,[]);
    byTopic.get(id).push(topic);
  }
  for(const path of routes){
    requireValue(named(path.title)&&path.steps?.length);
    for(const [i,step] of path.steps.entries()){
      counts.steps++;
      for(const [j,cite] of step.cites.entries()){
        if(!byChapter.has(cite.c))byChapter.set(cite.c,[]);
        byChapter.get(cite.c).push({id:path.id,i,j,cite});
        counts.cites++;
      }
    }
  }
  const startsByRoute=new Map();
  for(const item of entries){
    requireValue(named(item.title)&&Number.isInteger(item.i)&&Number.isInteger(item.j)&&paths.get(item.route)?.steps[item.i]?.cites[item.j]);
    requireValue(!startsByRoute.has(item.route));
    startsByRoute.set(item.route,item);
  }
  return {paths,subjects,places,starts,startsByRoute,families,questions:questionsById,byChapter,byTopic,revision,sourceHash,counts};
}

async function digest(input){
  const hash=await crypto.subtle.digest('SHA-256',typeof input==='string'?new TextEncoder().encode(input):input);
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}

// Validate in isolation, including the source text, before swapping the active reading.
// The input never supplies a URL, an HTML template, an alias for a Tree ID or an admission.
export async function readStudy(file,current){
  // File names and modification times are not identities. A byte-for-byte
  // match can reuse the already validated index of this mounted stand.
  const bytes=await file.arrayBuffer();
  const fingerprint=digest(bytes);
  if(current&&await fingerprint===current.fileHash)return current;
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  requireValue(data.schema==='tos.reading.v1'&&data.work===WORK&&named(data.revision)&&/^[a-f0-9]{64}$/.test(data.sourceHash));
  requireValue(Array.isArray(data.units)&&data.units.length&&Array.isArray(data.routes)&&data.routes.length);
  for(const entry of data.entries??[]){
    requireValue(!entry.names||Array.isArray(entry.names)&&entry.names.every(named));
    requireValue(!entry.changes||Array.isArray(entry.changes)&&entry.changes.every(x=>named(x.reading)));
  }
  const places=byId(data.units),sources=[];
  const keys=[...new Set(data.units.map(u=>u.c))];
  const chapters=new Map(await Promise.all(keys.map(async key=>[key,await loadChapter(key)])));
  for(const unit of data.units){
    const chapter=chapters.get(unit.c),text=chapter.units.de[chapter.index.de.get(unit.id)]?.raw;
    requireValue(named(text));
    sources.push([unit.id,text]);
    unit.title=chapter.key+':'+(chapter.index.de.get(unit.id)+1);
    unit.text=text.replace(/\s+/g,' ').trim();
    requireValue(Array.isArray(unit.notes)&&unit.notes.every(x=>named(x.reading))&&Array.isArray(unit.terms));
    requireValue(!unit.alignment||Array.isArray(unit.alignment)&&unit.alignment.every(named));
  }
  requireValue(await digest(JSON.stringify(sources))===data.witnessHash);
  let slice=performance.now();
  for(const route of data.routes){
    if(performance.now()-slice>12){
      if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
      else await new Promise(resolve=>setTimeout(resolve,0));
      slice=performance.now();
    }
    requireValue(Array.isArray(route.steps)&&(!route.prior_routes||Array.isArray(route.prior_routes)));
    for(const step of route.steps){
      requireValue(named(step.reading)&&Array.isArray(step.cites)&&step.cites.length);
      step.cites=step.cites.map(({unit,s,e,q})=>{
        const c=places.get(unit)?.c,book=chapters.get(c);
        requireValue(book&&Number.isInteger(s)&&Number.isInteger(e)&&s>=0&&e>s&&named(q));
        const cite={w:WORK,c,u:[unit,unit],s,e,q};
        const text=book.units.de[book.index.de.get(unit)].raw;
        requireValue(!citeIssues(cite,book).length&&e<=text.length&&text.slice(s,e)===q);
        return cite;
      });
    }
  }
  const index=readingIndex(data);
  index.fileHash=await fingerprint;
  return index;
}

export function bookSteps(route,chapters){
  const all=[];
  route.steps.forEach((step,i)=>step.cites.forEach((cite,j)=>{
    all.push({i,j,cite,...rangeOf(cite,chapters.get(cite.c))});
  }));
  return all.sort((x,y)=>compareChapters(x.cite.c,y.cite.c)||x.a-y.a||x.s-y.s||x.b-y.b||x.e-y.e||x.i-y.i);
}

// Index only chapters the reader visits. Multi-paragraph grounds are filed
// against every covered unit, then deduplicated when the selection spans units.
const unitIndexes=new WeakMap();
function atUnits(index,chapter,focus){
  if(!unitIndexes.has(index))unitIndexes.set(index,new WeakMap());
  const chapterIndex=unitIndexes.get(index);
  if(!chapterIndex.has(chapter)){
    const units=new Map();
    for(const hit of index.byChapter.get(chapter.key)??[]){
      const loc=rangeOf(hit.cite,chapter);
      if(!loc)continue;
      const item={hit,loc};
      for(let i=loc.a;i<=loc.b;i++){
        if(!units.has(i))units.set(i,[]);
        units.get(i).push(item);
      }
    }
    chapterIndex.set(chapter,units);
  }
  const units=chapterIndex.get(chapter);
  if(focus.a===focus.b)return units.get(focus.a)??[];
  const found=new Set();
  for(let i=focus.a;i<=focus.b;i++)for(const item of units.get(i)??[])found.add(item);
  return found;
}

// Each route is shown once, ranked by its nearest occurrence. Keep every return,
// including repeated use of the same words at two distinct steps of a route.
export function returnsAt(index,chapter,cite){
  const focus=rangeOf(cite,chapter),groups=new Map(),ranges=new Map();
  if(!focus)return {rows:[],ranges:[]};
  for(const {hit,loc} of atUnits(index,chapter,focus)){
    const exact=['a','s','b','e'].every(k=>focus[k]===loc[k]);
    const overlaps=!(loc.b===focus.a&&loc.e<=focus.s||loc.a===focus.b&&loc.s>=focus.e);
    const rank=exact?0:overlaps?1:2;
    const key=citationId(hit.cite);
    if(!ranges.has(key))ranges.set(key,{...loc,cite:hit.cite,ids:new Set()});
    ranges.get(key).ids.add(hit.id);
    if(!groups.has(hit.id))groups.set(hit.id,{id:hit.id,hits:[]});
    groups.get(hit.id).hits.push({...hit,rank});
  }
  const rows=[...groups.values()];
  for(const row of rows)row.hits.sort((x,y)=>x.rank-y.rank);
  rows.sort((a,b)=>a.hits[0].rank-b.hits[0].rank);
  return {rows,ranges:[...ranges.values()].sort((x,y)=>x.a-y.a||x.s-y.s||x.b-y.b||x.e-y.e)};
}

export function standReading(core,tr){
  const routes=[],subjects=new Map();
  for(const chain of core.chains??[]){
    if(chain.admission!=='map'||!chain.steps?.length)continue;
    routes.push({id:chain.id,title:tr(chain.title),question:tr(chain.question),conclusion:tr(chain.sense),
      steps:chain.steps.map(step=>({id:step.id,title:tr(step.verb),reading:tr(step.sense),cites:[step.cite],
        from:tr(core.records[step.from]?.title),to:tr(core.records[step.to]?.title)}))});
    for(const key of new Set(chain.steps.flatMap(s=>[s.from,s.to]))){
      const record=core.records[key];if(!record)continue;
      if(!subjects.has(key))subjects.set(key,{id:key,title:tr(record.title),scope:tr(record.conception?.thesis??record.essence?.who??record.reading?.reading),routes:[]});
      subjects.get(key).routes.push(chain.id);
    }
  }
  return readingIndex({routes,topics:[...subjects.values()]});
}

// Keep search off the opening path. Each match carries the exact step and
// quotation that supplied the words, even when the route has a different title.
const searchText=new WeakMap();
const fold=s=>s.toLowerCase().replace(/\s+/gu,' ').trim();
function searchable(record){
  if(!searchText.has(record)){
    const lines=[];
    const put=(value,i,j=0)=>{
      if(named(value))lines.push({value,key:fold(value),i,j});
    };
    for(const value of [record.title,record.text,record.scope,record.question,record.conclusion,
      record.limit,record.counterreading,record.alternative,record.id])put(value);
    // Only word families have a Set of forms, built here from validated terms.
    // Extra fields in a reading file must not turn a topic into a family or route.
    if(record.forms instanceof Set)for(const form of record.forms)put(form);
    if(Array.isArray(record.steps))for(const [i,step] of record.steps.entries()){
      if(!Array.isArray(step?.cites))continue;
      put(step.title,i);put(step.reading,i);
      step.cites.forEach((cite,j)=>put(cite?.q,i,j));
    }
    searchText.set(record,lines);
  }
  return searchText.get(record);
}

export function searchReadings(items,query){
  const needle=fold(query),hits=[];
  for(const record of items){
    if(!needle){hits.push({record});continue;}
    const line=searchable(record).find(x=>x.key.includes(needle));
    if(!line)continue;
    const at=line.key.indexOf(needle),start=Math.max(0,at-43),end=at+needle.length+60;
    const text=line.value.replace(/\s+/gu,' ').trim();
    hits.push({record,i:line.i,j:line.j,
      sample:line.value===record.title?'':(start?'…':'')+text.slice(start,end)+(end<text.length?'…':'')});
  }
  return hits;
}
