// Navigation only. Entries name records in their own collection. A shared paragraph
// or a shared topic never creates an edge between statements in the stand.
import {citationId,createReadingSearch} from './research-index.mjs';
import {citeOfSelection,rangeOf,rawOffset,wordsOf,WORK} from './bench/place.mjs';
import {loadChapter,compareChapters} from './bench/witnesses.mjs';
import {citeIssues,fragmentOf} from '../../../../bonsai/lib/witnesses.mjs';

const requireValue=ok=>{if(!ok)throw new Error('Invalid reading package');};
const named=x=>typeof x==='string'&&x.trim().length>0;
// Edition 23 encoded the two directions in a single comparison string.
// Restrict that compatibility route to its known IDs and complete format.
function directionsOf({id,revision,kind,reading,directions}){
  if(directions!==undefined){
    requireValue(kind==='comparison'&&directions&&typeof directions==='object'&&!Array.isArray(directions));
    requireValue(named(directions.forward)&&named(directions.backward));
    for(const key of ['title','relation','limit'])requireValue(directions[key]===undefined||named(directions[key]));
    requireValue(directions.evidence===undefined||Array.isArray(directions.evidence)&&directions.evidence.every(c=>
      c&&c.w===WORK&&named(c.c)&&Array.isArray(c.u)&&c.u.length===2&&c.u.every(named)&&Number.isInteger(c.s)&&Number.isInteger(c.e)&&named(c.q)));
    return {forward:directions.forward,backward:directions.backward,title:directions.title,
      relation:directions.relation,limit:directions.limit,evidence:directions.evidence};
  }
  if(kind!=='comparison'||revision!=='23'||!/^between-\d{2}-\d{2}$/.test(id))return;
  const match=/^(Условие|Возврат|Пересечение|Предел аналогии) · ([^　]+?) · \d{2} → \d{2}　([^　]+)　↩ ([^　]+)$/s.exec(reading);
  if(match)return {relation:match[1],title:match[2],forward:match[3],backward:match[4]};
}

// Preserve authored direction independently of the current order of sides.
export function reverseCrossing(crossing){
  return {...crossing,a:crossing.b,b:crossing.a,reversed:!crossing.reversed};
}
function byId(rows){
  const map=new Map();
  for(const row of rows){
    requireValue(named(row.id)&&!map.has(row.id));
    map.set(row.id,row);
  }
  return map;
}

export function readingIndex({routes,topics=[],questions=[],entries=[],units=[],crossings=[],revision='',sourceHash=''}){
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
  // Interpretations belong to this edition only. Never infer one from a
  // repeated citation, an opposing reading of one route, or a common topic.
  requireValue(Array.isArray(crossings));
  const point=ref=>{
    const path=paths.get(ref.id);
    requireValue(ref.step===undefined||named(ref.step)&&ref.i===undefined);
    const i=ref.step===undefined?ref.i:path?.steps.findIndex(s=>s.id===ref.step);
    const j=ref.j??0;
    requireValue(Number.isInteger(i)&&Number.isInteger(j)&&path?.steps[i]?.cites[j]);
    return {id:path.id,i,j,cite:path.steps[i].cites[j]};
  };
  const readings=[...byId(crossings).values()].map(({id,a,b,kind,reading,directions})=>{
    requireValue(a.id!==b.id&&named(reading)&&['convergence','divergence','contradiction','comparison'].includes(kind));
    const authored=directionsOf({id,revision,kind,reading,directions});
    return {id,a:point(a),b:point(b),kind,reading,...authored&&{directions:authored}};
  });
  return {paths,subjects,places,starts,startsByRoute,families,questions:questionsById,byChapter,byTopic,revision,sourceHash,counts,crossings:readings};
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
  const studyCite=({unit,s,e,q})=>{
    const c=places.get(unit)?.c,book=chapters.get(c);
    requireValue(book&&Number.isInteger(s)&&Number.isInteger(e)&&s>=0&&e>s&&named(q));
    const cite={w:WORK,c,u:[unit,unit],s,e,q};
    const text=book.units.de[book.index.de.get(unit)].raw;
    requireValue(!citeIssues(cite,book).length&&e<=text.length&&text.slice(s,e)===q);
    return cite;
  };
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
      step.cites=step.cites.map(studyCite);
    }
  }
  for(const crossing of data.crossings??[]){
    const evidence=crossing.directions?.evidence;
    if(evidence!==undefined){
      requireValue(Array.isArray(evidence));
      crossing.directions.evidence=evidence.map(studyCite);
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

// A whole paragraph may be addressed either implicitly or by explicit
// offsets. Compare its extent in the chapter without changing the stored ID.
export function sameExtent(a,b){
  return !!a&&!!b&&a.a===b.a&&a.b===b.b&&a.s===b.s&&a.e===b.e;
}

function returnRank(focus,loc){
  if(sameExtent(focus,loc))return 0;
  return loc.b===focus.a&&loc.e<=focus.s||loc.a===focus.b&&loc.s>=focus.e?2:1;
}

// Each route is shown once, ranked by its nearest occurrence. Keep every return,
// including repeated use of the same words at two distinct steps of a route.
export function returnsAt(index,chapter,cite){
  const focus=rangeOf(cite,chapter),groups=new Map(),ranges=new Map();
  if(!focus)return {rows:[],ranges:[]};
  for(const {hit,loc} of atUnits(index,chapter,focus)){
    const rank=returnRank(focus,loc);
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

// One route can quote the selection at one step and its neighbour at another.
// Within a filter, promote the first matching step and keep its siblings.
export function matchingReturns(rows,rank){
  if(rank===-1)return rows;
  const result=[];
  for(const {id,hits} of rows){
    const matches=hits.filter(hit=>hit.rank===rank);
    if(matches.length)result.push({id,hits:matches});
  }
  return result;
}

// The author's wider grounds stay on the step. A quotation within them
// is useful for comparison only if its exact location can be recovered.
export function comparisonPoint(point,books){
  const {cite}=point;
  if(!cite.q||Number.isInteger(cite.s)&&Number.isInteger(cite.e))return point;
  const exact=locateQuotation(cite,books.get(cite.c));
  return exact?{...point,cite:exact}:{...point,ambiguous:true};
}

// Only expand the chosen route. The book may contain many thousands of
// overlaps. Keep distinct occurrences, including two uses in the same step.
export function routeCrossings(index,at,books){
  const route=index.paths.get(at.id);
  const groups=new Map();
  const priority=p=>p.i===at.i?(p.j===at.j?0:1):2;
  const readings=[];
  for(const x of index.crossings){
    if(x.a.id===at.id)readings.push(x);
    else if(x.b.id===at.id)readings.push(reverseCrossing(x));
  }
  readings.sort((x,y)=>priority(x.a)-priority(y.a));
  for(const [i,s] of route.steps.entries())for(const [j,cite] of s.cites.entries()){
    const a=comparisonPoint({id:at.id,i,j,cite},books),chapter=books.get(cite.c);
    const focus=rangeOf(a.cite,chapter);
    if(!focus||a.ambiguous)continue;
    for(const {hit,loc} of atUnits(index,chapter,focus)){
      if(hit.id===at.id)continue;
      const b=comparisonPoint(hit,books);
      const span=b===hit?loc:rangeOf(b.cite,chapter);
      if(b.ambiguous||!span||span.a>focus.b||span.b<focus.a)continue;
      const rank=returnRank(focus,span);
      const kind=rank===2?'near':'shared';
      const key=kind+':'+hit.id;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push({a,b:{...b,rank},kind});
    }
  }
  const score=p=>priority(p.a)*3+p.b.rank;
  const matches=Array.from(groups.values(),points=>{
    points.sort((a,b)=>score(a)-score(b));
    return {...points[0],points};
  });
  return readings.concat(matches.sort((x,y)=>score(x)-score(y)));
}

// A public card may cite a passage that is in no chain. Index only the
// stand's own materials. A study file cannot supply a star ID or a link.
export function cardCitations(core,material){
  const byChapter=new Map();
  for(const [id,key] of Object.entries(core.materialIds??{})){
    const seen=new Set();
    for(const cite of material(key)?.coreCitations??[]){
      if(cite.w!==WORK||!cite.u)continue;
      const ref=citationId(cite);
      if(seen.has(ref))continue;
      seen.add(ref);
      if(!byChapter.has(cite.c))byChapter.set(cite.c,[]);
      byChapter.get(cite.c).push({id,cite});
    }
  }
  return {byChapter};
}

// A replacement may reorder or split steps. Carry a visit through only
// when its route and exact witness range still identify one occurrence.
// Drop search results, filters and transient node positions of the old file.
export function transferVisits(before,after,saved,books){
  if(!saved)return null;
  // The new file can cover less of the book. A previously validated
  // passage is still readable in the stand's own German witness.
  const valid=c=>c?.w===WORK&&c.u.every(id=>after.places.get(id)?.c===c.c||books?.get(c.c)?.index.de.has(id));
  const history=[];
  let cursor=-1;
  for(const [n,at] of saved.history.entries()){
    const old=at.detached?null:before.paths.get(at.id)?.steps[at.i];
    const source=old?.cites[at.j],cite=at.inspect??source;
    if(!valid(cite)){
      if(n===saved.cursor)return null;
      continue;
    }
    const next=source&&after.paths.get(at.id),matches=[],continuations=[];
    next?.steps.forEach((step,i)=>{
      if(old.id&&step.id!==old.id)return;
      const continues=old.id||old.reading===step.reading||old.reading===step.previous;
      // A single step can quote the very same words twice. Preserve the
      // ordinal only inside a verified, unchanged sequence of citations.
      if(continues&&step.cites.length===old.cites.length&&
          step.cites.every((c,j)=>citationId(c)===citationId(old.cites[j]))){
        const point={i,j:at.j,inspect:at.inspect};
        continuations.push(point);
        matches.push(point);
        return;
      }
      step.cites.forEach((c,j)=>{
        // Validated study citations are all single-unit German ranges.
        if(c.c!==source.c||c.u[0]!==source.u[0]||c.s>source.s||c.e<source.e)return;
        const exact=c.s===source.s&&c.e===source.e;
        const point={i,j,inspect:at.inspect??(exact?null:source)};
        if(exact)matches.push(point);
        if(continues)continuations.push(point);
      });
    });
    const visit={order:at.order,side:at.side,pane:at.pane,filter:-1};
    const exact=continuations.length?matches.filter(m=>continuations.includes(m)):matches;
    const match=continuations.length===1?continuations[0]:exact.length===1?exact[0]:null;
    if(match)Object.assign(visit,match,{id:at.id,panel:at.panel});
    else Object.assign(visit,{detached:true,inspect:cite,pane:'text'});
    if(n===saved.cursor)cursor=history.length;
    history.push(visit);
  }
  return cursor<0?null:{history,cursor,pinned:valid(saved.pinned)?saved.pinned:null,lang:saved.lang};
}

// Both fragments use displayed offsets in the same German units. A repeated
// word elsewhere in a line must not be mistaken for the selected occurrence.
export function splitQuote(units,selection){
  let text='',start,end;
  for(const u of units){
    const target=selection[u.index-selection[0].index];
    if(text)text+=' ';
    if(target&&target.to>u.from&&target.from<u.to){
      start??=text.length+Math.max(0,target.from-u.from);
      end=text.length+Math.min(u.to,target.to)-u.from;
    }
    text+=u.text.slice(u.from,u.to);
  }
  if(start==null)return [text,'',''];
  return [text.slice(0,start),text.slice(start,end),text.slice(end)];
}

export function standReading(core,tr,proposals=[]){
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
  const admitted=new Set(routes.map(r=>r.id));
  const crossings=proposals.filter(x=>admitted.has(x.a.id)&&admitted.has(x.b.id))
    .map(x=>({...x,reading:tr(x.reading)}));
  return readingIndex({routes,topics:[...subjects.values()],crossings});
}

// A quotation can be shorter than the cited grounds. Resolve it for navigation
// only, within those grounds. Keep the original address if the text repeats.
export function locateQuotation(cite,chapter){
  if(Number.isInteger(cite.s)&&Number.isInteger(cite.e))return cite;
  const phrase=cite.q?.replace(/\s+/g,' ').trim();
  if(!phrase)return null;
  const units=fragmentOf(cite,chapter,'de')?.units;
  if(!units)return null;
  // displayText keeps verse breaks as a single newline. Preserve its offsets.
  const text=units.map(u=>u.text.slice(u.from,u.to)).join(' ').replace(/\n/g,' ');
  if(text===phrase)return cite;
  const at=text.indexOf(phrase);
  if(at<0||at!==text.lastIndexOf(phrase))return null;
  function point(pos){
    for(const {index,from,to} of units){
      if(pos<=to-from)return {index,offset:rawOffset(chapter.units.de[index],from+pos)};
      pos-=to-from+1;
    }
  }
  const found=citeOfSelection(chapter,'de',point(at),point(at+phrase.length)).cite;
  return wordsOf(found,chapter)===phrase?found:null;
}

// Give the original words precedence over commentary at equal match quality.
// tos-query owns matching, normalization and excerpt boundaries.
function readingFields(record){
  const quotes=[],lines=[];
  const put=(value,i)=>{
    if(named(value))lines.push({value,i});
  };
  for(const value of [record.title,record.text,record.scope,record.question,record.conclusion,
    record.limit,record.counterreading,record.alternative,record.id])put(value);
  if(record.forms instanceof Set)for(const form of record.forms)put(form);
  if(Array.isArray(record.steps))for(const [i,step] of record.steps.entries()){
    if(!Array.isArray(step?.cites))continue;
    put(step.title,i);put(step.reading,i);
    step.cites.forEach((cite,j)=>{
      if(!named(cite?.q))return;
      // A stand can quote a few words while addressing a whole paragraph.
      // Only a bounded fragment can be opened as those exact words.
      quotes.push({value:cite.q,i,j,bounded:Number.isInteger(cite.s)&&Number.isInteger(cite.e)});
    });
  }
  return quotes.concat(lines);
}

const searches=new WeakMap();
function catalogue(items){
  if(!searches.has(items))searches.set(items,{records:[...items.values()],batches:[],offset:0});
  return searches.get(items);
}

// A single WASM transfer of the 943-route reading blocked the first key for
// about 100 ms. Prepare the open catalogue between browser tasks. A query
// arriving early consumes the remainder in order, never a partial result.
function prepareBatch(state){
  const start=state.offset;
  const fields=state.records.slice(start,start+64).map(readingFields);
  // A JSON escape can contain a lone UTF-16 surrogate. Send only Unicode
  // scalars to the UTF-8 binding, preserving the original record for display.
  const native=createReadingSearch(fields.map(lines=>lines.map(line=>line.value.toWellFormed())));
  state.batches.push({native,fields,start});
  state.offset+=fields.length;
}

export async function prepareReadingSearch(items){
  if(searches.has(items))return;
  const state=catalogue(items);
  while(state.offset<state.records.length){
    if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
    else await new Promise(resolve=>setTimeout(resolve,0));
    if(searches.get(items)!==state||state.offset===state.records.length)return;
    prepareBatch(state);
  }
}

export function searchReadings(items,query){
  if(!query)return Array.from(items.values(),record=>({record}));
  const state=catalogue(items);
  while(state.offset<state.records.length)prepareBatch(state);
  const hits=[];
  for(const {native,fields,start} of state.batches){
    for(const [row,column,sample,whole=[]] of native.search(query)){
      const record=state.records[start+row];
      if(column===null){hits.push({record});continue;}
      const {value,i,j,bounded}=fields[row][column];
      const matches=whole.map(k=>fields[row][k]);
      const occurrences=matches.filter(hit=>hit.bounded);
      // The chapter may not be loaded yet. Do not count unverified ranges.
      const locate=bounded===false?matches:undefined;
      hits.push({record,i,j:j??0,occurrences,locate,toSource:j!==undefined,sample:i===undefined&&value===record.title?'':sample});
    }
  }
  return hits;
}

export function releaseReadingSearch(index){
  if(!index)return;
  for(const items of [index.paths,index.subjects,index.questions,index.places,index.families]){
    for(const {native} of searches.get(items)?.batches??[])native.free();
    searches.delete(items);
  }
}
