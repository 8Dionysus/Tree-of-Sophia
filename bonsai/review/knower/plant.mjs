#!/usr/bin/env node
// Plant the Knower bonsai from its review folder: the foundation and the core that grows on it.
//
//   node bonsai/review/knower/plant.mjs [--check]
//
// Reads edition-contents.json (the observed contents of the reference edition, written by observe.mjs),
// catalogue.json (the stand's authored layer), the bonsai's manifest for its graft, and the Tree records the
// catalogue's first-edition route names (TOS-D-0106): the edition records under ToS/source-witnesses/, the
// claims of first publication, the structure maps of first editions, and the witnesses of other stands. It
// writes bonsai/knower/:
//
//   oeuvre.json       every entry of the edition's contents placed once: a work under its category and
//                     branch with what the Tree holds of it (or of each book it was joined from), a
//                     notebook group under the branch of its numbering run, or a ring
//   chronology.json   Nietzsche's lifetime, the notes of every notebook group, dated by the year the edition
//                     labels the group with, and the first publication of every work the Tree has a claim for
//   identities.json   the graft map: the Tree work each entry stands for, resolved or to mint
//   addresses/<siglum>.json  the units of a work, or of a book a work was joined from, whose first
//                     edition the Tree has mapped
//   addresses/<siglum>-<year>.json  the units of one print of a work that first came out in parts (TOS-D-0114),
//                     or the units a later edition of the work printed first (TOS-D-0111)
//   thought.json      the core of the thought, grown by thought.mjs from its claims and readings (TOS-D-0115)
//
// The branches are the numbering runs of the notebook groups: the edition numbers the groups from 1 and
// starts again at 1 several times, and each run is a branch. Nothing about the branches is authored but
// the works' placement on them.
// --check compares the stored modules with what the review folder gives and fails on any difference.

import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {basename,dirname,join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ADDRESSES_SCHEMA,groupOf,OEUVRE_SCHEMA,yearKey} from '../../lib/oeuvre.mjs';
import {growThought} from './thought.mjs';

const HERE=dirname(fileURLToPath(import.meta.url));
const ROOT=join(HERE,'..','..','..');
const STAND='knower';
const HOME=join(ROOT,'bonsai',STAND);
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const AGENT='friedrich-nietzsche';
const LIFETIME=`tos.biographical-phase.${AGENT}.lifetime`;
const REPOSITORY='https://github.com/8Dionysus/Tree-of-Sophia/blob';
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');

/** The Tree's edition records under ToS/source-witnesses/, by id: the expressions each embodies and its folder. */
export function treeEditions(root=join(ROOT,'ToS','source-witnesses')){
  const editions={};
  for(const path of readdirSync(root,{recursive:true})){
    if(basename(path)!=='edition.json')continue;
    const record=read(join(root,path));
    if(record.record_type==='edition')editions[record.record_id]={expressions:record.embodies_expression_refs??[],home:relative(ROOT,dirname(join(root,path)))};
  }
  return editions;
}

/** The claims of a JSONL claim file, by id. */
const readClaims=path=>Object.fromEntries(readFileSync(join(ROOT,path),'utf8').split('\n').filter(Boolean).map(line=>JSON.parse(line)).map(claim=>[claim.claim_id,claim]));
/** The claims an edition record keeps beside it (`publication-claims.jsonl`), by id. */
const readEditionClaims=home=>readClaims(join(home,'publication-claims.jsonl'));
/** Whether the Tree holds a work record under this slug. */
const treeHolds=slug=>{
  const path=join(ROOT,'ToS','source-witnesses','works',AGENT,slug,'work.json');
  return existsSync(path)&&read(path).record_id===`tos.work.${AGENT}.${slug}`;
};
const readStand=id=>read(join(ROOT,'bonsai',id,'witnesses.json'));

/**
 * The series of a structure map, each with its unit starts: a flat map is one series; a hierarchical map
 * (chapters numbered each from 1) has its own, in their order. A series named `main` is the work itself.
 * `continues` names the map of an earlier volume from which a series goes on (TOS-D-0114).
 */
const seriesInOrder=map=>[...map.series].sort((a,b)=>a.series_sequence-b.series_sequence).map(series=>({name:series.series_key,starts:series.unit_starts,titled:series.label_kind==='printed_title',...(series.continues_map_ref?{continues:series.continues_map_ref}:{})}));
const MAP_SERIES={
  tos_numbered_unit_page_map_v1:map=>[{name:'main',starts:map.unit_starts}],
  tos_hierarchical_source_numbered_unit_page_map_v1:seriesInOrder,
  tos_page_image_numbered_unit_page_map_v1:seriesInOrder,
  tos_source_unit_page_map_v1:seriesInOrder,
};
const mapItem=map=>map.item_ref??map.address_witness?.item_ref??map.witness?.item_ref;
/** The authority a map states for itself, and whether a person repeated its reading. */
const mapReview=map=>({authority:map.map_authority??`${map.status}_${map.review_status}`,human:(map.summary?.human_review_performed??map.method?.human_repeat_performed)===true});

/** A structure map the route names: its bytes' digest, its record and its series; it must map the edition the route names. */
function mapOf(siglum,route,readMap){
  const bytes=readMap(route.map),map=JSON.parse(bytes),series=MAP_SERIES[map.schema_version]?.(map);
  if(!series)throw new Error(`${siglum}: ${route.map} is no unit page map`);
  if(map.edition_ref!==route.edition)throw new Error(`${siglum}: ${route.map} maps ${map.edition_ref}`);
  return {digest:sha256(bytes),map,series};
}

/**
 * The address file read from a map: where it was read, by which witness and claim, and its units. `begun` holds the
 * last unit of every series in the maps read before, by map; a series that goes on from one of them is counted on from there.
 */
function addressesOf({siglum,print,stratum,route,revision,digest,map,series,witness,claim,begun={}}){
  const {units,skipped}=mapUnits(siglum,series.map(item=>{
    if(!item.continues)return item;
    const after=begun[item.continues]?.[item.name];
    if(after===undefined)throw new Error(`${siglum}: series ${item.name} of ${route.map} goes on from ${item.continues}, and the route names no such map before it`);
    return {...item,after};
  }));
  return {
    schema:ADDRESSES_SCHEMA,siglum,...(print?{print}:{}),...(stratum?{stratum}:{}),kind:'work',
    source:{tree:{record:map.map_id,path:route.map,sha256:digest,revision}},
    witness:{...witness,item:mapItem(map),epistemic_status:claim.epistemic_status,review_status:claim.review_status},
    covers:series.some(item=>item.titled)?'headed':'numbered',
    review:mapReview(map),
    units,
    ...(skipped.length?{skipped}:{}),
  };
}

/** The units of a map in order, `<siglum>[-<series>]-<unit>`, and the numbers a series skips between two of its units, or after the unit it goes on from. */
export function mapUnits(siglum,series){
  const key=(name,unit)=>name==='main'?`${siglum}-${unit}`:`${siglum}-${name}-${unit}`;
  const units=[],skipped=[];
  for(const {name,starts,after=null} of series){
    let last=after;
    for(const start of [...starts].sort((a,b)=>a.sequence-b.sequence)){
      const number=Number.parseInt(start.unit_key,10);
      if(last!==null&&number>last+1)for(let gap=last+1;gap<number;gap++)skipped.push(key(name,gap));
      if(Number.isInteger(number))last=Math.max(last??number,number);
      units.push(key(name,start.unit_key));
    }
  }
  return {units,skipped};
}

/** The claim of first publication a route names: about this work, and corrected by no other. */
function claimOf(siglum,work,route,claims){
  const claim=claims[route.claim];
  if(!claim)throw new Error(`${siglum}: the Tree has no claim ${route.claim}`);
  // A corrected claim stays in the Tree as recorded, so the stand has to take the one that stands (TOS-D-0113).
  const correction=Object.values(claims).find(item=>item.supersedes_claim_ref===route.claim);
  if(correction)throw new Error(`${siglum}: ${correction.claim_id} corrects ${route.claim}; name the claim that stands`);
  if(claim.subject_ref!==`tos.work.${AGENT}.${work.work}`)throw new Error(`${siglum}: ${route.claim} is a claim about ${claim.subject_ref}`);
  return claim;
}

/**
 * What the Tree holds of one work on the first-edition route, from the catalogue's `route` for it: the
 * witness, the address file a mapped first edition gives, and the claim and stage that date it.
 * An edition is first when the work's claim of first publication names it as its stage. A claim may name
 * the first print in words alone, with no edition record; the route then gives `title_page`, the edition's
 * own claim of the year on its title page, and the edition is first when that year is the stage's. The
 * witness keeps `title_page`, so the inference stays visible.
 */
export function witnessOf(siglum,work,route,{claims,editions,revision,readMap=path=>readFileSync(join(ROOT,path)),stand=readStand,editionClaims=readEditionClaims}){
  if(route.open)return {witness:{state:'open',...route.open}};
  const claim=claimOf(siglum,work,route,claims);
  if(!editions[route.edition])throw new Error(`${siglum}: the Tree holds no edition ${route.edition}`);
  const stages=claim.object?.stages??[],stage=route.stage?stages.find(item=>item.stage===route.stage):null;
  if(route.stage&&!stage)throw new Error(`${siglum}: ${route.claim} has no stage ${route.stage}`);
  if(route.title_page){
    if(!stage||stage.edition_ref)throw new Error(`${siglum}: a title page stands in only for a named stage without an edition record`);
    const own=editionClaims(editions[route.edition].home)[route.title_page];
    if(own?.subject_ref!==route.edition||own.predicate!=='title_page_year')throw new Error(`${siglum}: ${route.title_page} is no claim of the title-page year of ${route.edition}`);
    if(own.object!==stage.date)throw new Error(`${siglum}: the title page of ${route.edition} gives ${own.object}, the stage ${stage.stage} ${stage.date}`);
  }
  const first=route.title_page?true:stage?stage.edition_ref===route.edition:stages.some(item=>item.edition_ref===route.edition);
  const witness={edition:route.edition,first,claim:route.claim,...(route.stage?{stage:route.stage}:{}),...(route.title_page?{title_page:route.title_page}:{})};
  const dating={claim,stage};
  if(route.stand){
    const witnesses=stand(route.stand),chapters=witnesses.chapters.filter(chapter=>chapter.key.startsWith(`${route.part}.`)).length;
    if(!chapters)throw new Error(`${siglum}: the ${route.stand} stand has no chapters of part ${route.part}`);
    if(!editions[route.edition].expressions.some(ref=>witnesses.witnesses?.[witnesses.pivot]?.tree?.includes(ref)))throw new Error(`${siglum}: the ${route.stand} stand does not keep ${route.edition}`);
    return {witness:{state:'stand',...witness,stand:route.stand,part:route.part,chapters},dating};
  }
  if(route.map){
    if(!first)throw new Error(`${siglum}: ${route.edition} is no first edition, and a later edition gives no addresses (TOS-D-0106)`);
    return {witness:{state:'mapped',...witness},addresses:addressesOf({siglum,route,revision,...mapOf(siglum,route,readMap),witness,claim}),dating};
  }
  return {witness:{state:first?'held':'later',...witness},dating};
}

/**
 * What the Tree holds of a work that first came out in parts (TOS-D-0114). Its claim dates a sequence, and every
 * stage names an edition; the route's `prints` name each of these editions once, in the order of the stages, with its
 * map and the year of the print. A print is a first edition of the parts its stages name.
 */
export function printsOf(siglum,work,route,{claims,editions,revision,readMap=path=>readFileSync(join(ROOT,path))}){
  const claim=claimOf(siglum,work,route,claims),stages=claim.object?.stages??[];
  const staged=[...new Set(stages.map(stage=>stage.edition_ref))],named=route.prints.map(print=>print.edition);
  if(staged.join()!==named.join())throw new Error(`${siglum}: the stages of ${route.claim} name ${staged.join(', ')}, the route ${named.join(', ')}`);
  const begun={};
  const prints=route.prints.map(print=>{
    const at=`${siglum}, ${print.id}`,own=stages.filter(stage=>stage.edition_ref===print.edition);
    if(!editions[print.edition])throw new Error(`${at}: the Tree holds no edition ${print.edition}`);
    if(!own.every(stage=>stage.date.startsWith(print.id.slice(0,4))))throw new Error(`${at}: the stages of ${print.edition} are dated ${own.map(stage=>stage.date).join(', ')}`);
    const {digest,map,series}=mapOf(at,print,readMap);
    if(map.work_ref!==claim.subject_ref)throw new Error(`${at}: ${print.map} maps ${map.work_ref}`);
    const witness={edition:print.edition,first:true,claim:route.claim,stages:own.map(stage=>stage.stage)};
    const addresses=addressesOf({siglum,print:print.id,route:print,revision,digest,map,series,witness,claim,begun});
    begun[map.map_id]=Object.fromEntries(series.map(item=>[item.name,Math.max(...item.starts.map(start=>Number.parseInt(start.unit_key,10)))]));
    return {id:print.id,label:print.label,witness:{state:'mapped',...witness},addresses,stages:own};
  });
  return {claim,prints};
}

/**
 * What the Tree holds of the parts a later edition of a work printed first (TOS-D-0111). The edition states
 * them in its own claim, as ranges of units in its map, and names the earlier editions without them; the
 * work's first edition, or every edition of its prints, must be among these. The stratum lists those units and no other.
 */
export function stratumOf(siglum,work,route,{first,editions,revision,readMap=path=>readFileSync(join(ROOT,path)),editionClaims=readEditionClaims}){
  const at=`${siglum}, ${route.id}`,edition=editions[route.edition];
  if(!edition)throw new Error(`${at}: the Tree holds no edition ${route.edition}`);
  const claim=editionClaims(edition.home)[route.claim];
  if(claim?.subject_ref!==route.edition||claim.predicate!=='first_publication_of_parts')throw new Error(`${at}: ${route.claim} is no claim of the parts ${route.edition} printed first`);
  for(const edition of [first].flat())if(!claim.object.earlier_edition_refs.includes(edition))throw new Error(`${at}: ${route.claim} does not set the parts against ${edition}`);
  if(!claim.evidence_refs.includes(route.map))throw new Error(`${at}: ${route.claim} does not cite ${route.map}`);
  const {digest,map,series}=mapOf(at,route,readMap);
  if(map.work_ref!==`tos.work.${AGENT}.${work.work}`)throw new Error(`${at}: ${route.map} maps ${map.work_ref}`);
  const parts=claim.object.parts.map(part=>{
    const found=series.find(item=>item.name===part.series_key),starts=[...found?.starts??[]].sort((a,b)=>a.sequence-b.sequence);
    const from=starts.findIndex(start=>start.unit_key===part.first_unit_key),to=starts.findIndex(start=>start.unit_key===part.last_unit_key);
    if(from<0||to<from)throw new Error(`${at}: ${route.map} has no units ${part.series_key} ${part.first_unit_key}–${part.last_unit_key}`);
    return {...found,starts:starts.slice(from,to+1)};
  });
  const witness={edition:route.edition,first:true,claim:route.claim};
  return {witness:{state:'mapped',...witness},addresses:addressesOf({siglum,stratum:route.id,route,revision,digest,map,series:parts,witness,claim}),claim};
}

/** A date, or the span between two: `{text, dating}`. */
function when(start,end=start){
  const one=start===end,text=one?start:`${start} – ${end}`;
  return {text,dating:{kind:one?'date-assertion':'interval-assertion',role:'historical-time',calendar:null,year_numbering:'astronomical',certainty:'exact',...(one?{value:start}:{interval:{start,end}}),source_wording:{text,language:null}}};
}

/** The situation of the first publication of a work that came out in parts: from its first print to its last. */
function printsPublication(work,claim,{warning,source}){
  const {start,end}=claim.object.interval,{text,dating}=when(start,end);
  return {
    type:'historical-event',
    label:{ru:`Первая публикация: ${work.title.ru}`,en:`First publication: ${work.title.en}`},
    dating,
    statement:{
      ru:`Утверждение Древа ${claim.claim_id}: по частям, ${text}. Утверждение не проверено человеком.`,
      en:`The Tree's claim ${claim.claim_id}: in parts, ${text}. No person has reviewed the claim.`},
    note:{ru:warning,en:claim.object.ordering_warning},
    sources:[source],footing:'medium',epistemic:'reported',
  };
}

/** The situation of one print of such a work, as the stages of the claim that name its edition date it. */
function printPublication(work,{label,stages},claim,source){
  const {text,dating}=when(stages[0].date,stages.at(-1).date),names=stages.map(stage=>stage.stage).join(', ');
  return {
    type:'historical-event',
    label:{ru:`Первая публикация: ${work.title.ru} (${label.ru})`,en:`First publication: ${work.title.en} (${label.en})`},
    dating,
    statement:{
      ru:`Утверждение Древа ${claim.claim_id}, ${stages.length>1?'этапы':'этап'} ${names}: ${text}. Утверждение не проверено человеком.`,
      en:`The Tree's claim ${claim.claim_id}, ${stages.length>1?'stages':'stage'} ${names}: ${text}. No person has reviewed the claim.`},
    note:{
      ru:'Дата относится к этой печати. Произведение вышло по частям, и его собственная дата идёт от первой печати до последней.',
      en:'The date is that of this print. The work came out in parts, and its own dating runs from the first print to the last.'},
    sources:[source],footing:'medium',epistemic:'reported',
  };
}

/** The situation of a work's first publication, as the Tree's claim (and the stage for the work's part) states it. */
function firstPublication(siglum,work,{claim,stage},{warning,source}){
  const value=stage?stage.date:claim.object.interval.start===claim.object.interval.end?claim.object.interval.start:null;
  if(!value)throw new Error(`${siglum}: ${claim.claim_id} dates a sequence, and no stage is named for this part`);
  const private_=stage?.availability==='private',corrects=claim.supersedes_claim_ref;
  return {
    type:'historical-event',
    label:{ru:`Первая публикация: ${work.title.ru}`,en:`First publication: ${work.title.en}`},
    dating:{kind:'date-assertion',role:'historical-time',calendar:null,year_numbering:'astronomical',certainty:'exact',value,source_wording:{text:value,language:null}},
    statement:{
      ru:`Утверждение Древа ${claim.claim_id}${stage?`, этап ${stage.stage}`:''}: ${value}${private_?', частная печать':''}. ${corrects?`Оно исправляет утверждение ${corrects}. `:''}Утверждение не проверено человеком.`,
      en:`The Tree's claim ${claim.claim_id}${stage?`, stage ${stage.stage}`:''}: ${value}${private_?', a private print':''}. ${corrects?`It corrects the claim ${corrects}. `:''}No person has reviewed the claim.`},
    note:{ru:warning,en:claim.object.ordering_warning},
    sources:[source],footing:'medium',epistemic:'reported',
  };
}

/** The situation of the parts an edition printed first, as its own claim states it. */
function partsPublication(work,stratum,claim,source){
  const value=claim.object.date;
  return {
    type:'historical-event',
    label:{ru:`Первая публикация частей: ${work.title.ru} (${stratum.label.ru})`,en:`First publication of parts: ${work.title.en} (${stratum.label.en})`},
    dating:{kind:'date-assertion',role:'historical-time',calendar:null,year_numbering:'astronomical',certainty:'exact',value,source_wording:{text:value,language:null}},
    statement:{
      ru:`Утверждение Древа ${claim.claim_id}: ${value}. Утверждение не проверено человеком.`,
      en:`The Tree's claim ${claim.claim_id}: ${value}. No person has reviewed the claim.`},
    note:{ru:stratum.warning_ru,en:claim.object.ordering_warning},
    sources:[source],footing:'medium',epistemic:'reported',
  };
}

/** The numbering runs of the notebook groups, in the edition's order: each starts where a group number falls back. */
export function numberingRuns(groups){
  const runs=[];let last=Infinity;
  for(const key of groups){
    const {year,group}=groupOf(key);
    if(group<last)runs.push({id:`run-${year}`,groups:[]});
    runs.at(-1).groups.push({key,year,group});last=group;
  }
  return runs.map(run=>({...run,years:[Math.min(...run.groups.map(item=>item.year)),Math.max(...run.groups.map(item=>item.year))]}));
}

const span=([from,to])=>from===to?`${from}`:`${from}–${to}`;
const situationOf=key=>`tos.historical-process.${AGENT}.notes-${key.toLowerCase().replace(/[^a-z0-9]+/g,'-')}`;

/** The foundation the review folder gives: the oeuvre, its chronology, the graft map and the address files. */
export function plant({contents=read(join(HERE,'edition-contents.json')),catalogue=read(join(HERE,'catalogue.json')),manifest=read(join(HOME,'bonsai.json'))}={}){
  const checked=contents.source.observed;
  const categoryOf=Object.fromEntries(Object.entries(catalogue.categories).map(([id,category])=>[category.edition_label,id]));
  const entries=contents.entries.map(entry=>{
    const category=categoryOf[entry.category];
    if(!category)throw new Error(`${entry.siglum}: the catalogue names no category for “${entry.category}”`);
    return {siglum:entry.siglum,category,label:entry.label};
  });
  const holds=id=>catalogue.categories[id].holds;
  const groupKeys=entries.filter(entry=>holds(entry.category)==='groups').map(entry=>entry.siglum);
  const runs=numberingRuns(groupKeys),starts=runs.map(run=>run.years[0]);
  const branches={};
  runs.forEach((run,index)=>{
    const first=run.groups[0].group,last=run.groups.at(-1).group;
    branches[run.id]={order:index+1,label:{ru:`${span(run.years)}`,en:`${span(run.years)}`},years:run.years,
      basis:{
        ru:`Серия нумерации групп записей в оглавлении издания: номера групп начинаются с 1 в ${starts.join(', ')} гг. Эта серия — группы ${first}–${last}, ${span(run.years)} гг. Произведения стоят на ветви по предложению стенда.`,
        en:`A numbering run of the notebook groups in the edition's contents: the group numbers start at 1 in ${starts.join(', ')}. This run holds groups ${first}–${last}, ${span(run.years)}. Works stand on a branch by the stand's proposal.`}};
  });
  const branchOfGroup=new Map(runs.flatMap(run=>run.groups.map(item=>[item.key,run.id])));

  const route=catalogue.first_editions,revision=manifest.graft.tree_revision;
  const editions=treeEditions(),claims={},claimSources={},claimSource={};
  // Each batch of first-publication claims is a source of its own; the first lies in the folder itself, a later one in a dated subfolder.
  for(const path of route.claims){
    const batch=basename(dirname(path)),key=batch==='first-publication'?'tree-first-publication':`tree-first-publication-${batch}`;
    claimSources[key]={short:'ToS',title:`Tree of Sophia: claims of the first publication of Nietzsche’s works${batch==='first-publication'?'':` (${batch})`}`,url:`${REPOSITORY}/${revision}/${path}`};
    for(const [id,claim] of Object.entries(readClaims(path))){
      if(claims[id])throw new Error(`${id}: two claim files give it`);
      claims[id]=claim;claimSource[id]=key;
    }
  }
  const routed=new Set(Object.entries(catalogue.works).flatMap(([siglum,work])=>[siglum,...(work.parts??[]).map(part=>part.prefix)]));
  for(const siglum of [...Object.keys(route.works),...Object.keys(route.strata??{})])if(!routed.has(siglum))throw new Error(`${siglum}: the first-edition route names a work the catalogue does not`);
  const works={},nachlass={},groupSituations={},workSituations={},addressFiles={};
  for(const entry of entries){
    if(holds(entry.category)==='works'){
      const authored=catalogue.works[entry.siglum];
      if(!authored)throw new Error(`${entry.siglum}: the edition lists it among the works and the catalogue does not name it`);
      if(!branches[authored.branch])throw new Error(`${entry.siglum}: branch ${authored.branch} is no numbering run`);
      const work={category:entry.category,branch:authored.branch,title:{de:entry.label,ru:authored.title.ru,en:authored.title.en},work:authored.work,placement:authored.placement};
      // What the Tree holds of a work, or of one of the books it was joined from: each has a siglum of its own.
      const situation=siglum=>`tos.historical-event.${AGENT}.first-publication-${siglum.toLowerCase()}`;
      const warningOf=(siglum,item)=>{
        const warning=route.warnings_ru[item.work];
        if(!warning)throw new Error(`${siglum}: the claim's warning has no Russian wording`);
        return warning;
      };
      const hold=(siglum,item)=>{
        if(route.works[siglum]?.prints){
          const {claim,prints}=printsOf(siglum,item,route.works[siglum],{claims,editions,revision}),source=claimSource[claim.claim_id];
          workSituations[situation(siglum)]=printsPublication(item,claim,{warning:warningOf(siglum,item),source});
          item.prints=prints.map(({id,label,witness,addresses,stages})=>{
            const key=yearKey(siglum,{id});
            addressFiles[`addresses/${key}`]=addresses;
            workSituations[situation(key)]=printPublication(item,{label,stages},claim,source);
            return {id,label,witness,addresses:`addresses/${key}.json`,dating:situation(key)};
          });
          item.dating=situation(siglum);
          return item;
        }
        const held=route.works[siglum]?witnessOf(siglum,item,route.works[siglum],{claims,editions,revision}):{};
        if(held.witness)item.witness=held.witness;
        if(held.addresses){item.addresses=`addresses/${siglum}.json`;addressFiles[`addresses/${siglum}`]=held.addresses;}
        if(held.dating){
          const key=situation(siglum);
          workSituations[key]=firstPublication(siglum,item,held.dating,{warning:warningOf(siglum,item),source:claimSource[held.dating.claim.claim_id]});
          item.dating=key;
        }
        return item;
      };
      hold(entry.siglum,work);
      // Parts a later edition printed first keep their own witness, dating and addresses (TOS-D-0111).
      for(const stratum of route.strata?.[entry.siglum]??[]){
        const held=stratumOf(entry.siglum,work,stratum,{first:work.prints?.map(print=>print.witness.edition)??work.witness?.edition,editions,revision}),key=yearKey(entry.siglum,stratum);
        const source=`tree-first-publication-parts-${key.toLowerCase()}`,dating=`tos.historical-event.${AGENT}.first-publication-parts-${key.toLowerCase()}`;
        claimSources[source]={short:'ToS',title:`Tree of Sophia: claims of the edition that first printed the parts of ${key}`,url:`${REPOSITORY}/${revision}/${editions[stratum.edition].home}/publication-claims.jsonl`};
        workSituations[dating]=partsPublication(work,stratum,held.claim,source);
        addressFiles[`addresses/${key}`]=held.addresses;
        (work.strata??=[]).push({id:stratum.id,label:stratum.label,witness:held.witness,addresses:`addresses/${key}.json`,dating});
      }
      if(authored.parts)work.parts=authored.parts.map(part=>hold(part.prefix,{prefix:part.prefix,title:part.title,work:part.work}));
      works[entry.siglum]=work;
    }else if(holds(entry.category)==='groups'){
      const {year,group}=groupOf(entry.siglum),dating=situationOf(entry.siglum);
      nachlass[entry.siglum]={year,group,branch:branchOfGroup.get(entry.siglum),dating};
      groupSituations[dating]={
        type:'historical-process',
        label:{ru:`Записи группы ${entry.siglum}`,en:`Notes of group ${entry.siglum}`},
        dating:{kind:'date-assertion',role:'historical-time',calendar:null,year_numbering:'astronomical',certainty:'approximate',value:`${year}`,source_wording:{text:entry.label,language:'de'}},
        statement:{ru:`Оглавление eKGWB помечает группу записей ${group} годом ${year}.`,en:`The eKGWB contents label notebook group ${group} with the year ${year}.`},
        note:{ru:'Год метки — год группы в издании; записи группы могут начинаться годом раньше или кончаться годом позже.',en:'The label’s year is the group’s year in the edition; the notes of a group may begin in the year before or end in the year after.'},
        sources:['ekgwb-contents'],footing:'medium',epistemic:'reported',
      };
    }
  }
  for(const siglum of Object.keys(catalogue.works))if(!works[siglum])throw new Error(`${siglum}: the catalogue names a work the edition's contents do not list`);

  const rings={};
  for(const [id,ring] of Object.entries(catalogue.rings)){
    const sigla=ring.state==='declared'?entries.filter(entry=>entry.category===ring.category).map(entry=>entry.siglum):undefined;
    rings[id]={state:ring.state,...(ring.category?{category:ring.category}:{}),label:ring.label,note:ring.note,...(sigla?{sigla}:{})};
  }

  const oeuvre={
    schema:OEUVRE_SCHEMA,bonsai:STAND,author:catalogue.author,checked,
    posture:{
      ru:'Основа бонсая «Познающий»: всё, что написал Ницше, так, как его делит справочное издание, — произведения по категориям издания, группы посмертных записей, письма и то, чего издание не держит, — каждое со своей сиглой. Сигла — локатор: модуль не держит текста. Ветви — серии нумерации групп записей; место произведения на ветви — предложение стенда. У произведения указано, что держит Древо: первое издание с картой его разделов, первое издание, которое целиком держит другой стенд, первое издание без карты, только позднее издание или найденный открытый свидетель. Если произведение составлено из книг, вышедших порознь, это указано у каждой книги; если оно впервые вышло частями — у каждой печати. Адреса единиц читаются только по картам первых изданий; остальные адреса и адреса групп записей открыты.',
      en:'The foundation of the Knower bonsai: everything Nietzsche wrote, as the reference edition divides it — works by the edition’s categories, the notebook groups of the papers he left, the letters and what the edition does not hold — each with its siglum. A siglum is a locator: the module holds no text. The branches are the numbering runs of the notebook groups; a work’s place on a branch is the stand’s proposal. A work says what the Tree holds of it: a first edition with a map of its sections, a first edition another stand keeps whole, a first edition without a map, only a later edition, or an open witness found. Where a work was joined from books that came out apart, each book says this for itself; where it first came out in parts, each print does. Addresses of units are read only from the maps of first editions; the other addresses and those of the notebook groups stay open.'},
    first_edition_route:route.posture,
    edition:{...catalogue.edition,contents:{source:contents.source,entries}},
    placement_posture:catalogue.placement_posture,
    categories:catalogue.categories,branches,works,nachlass,rings,
  };

  const chronology={
    schema:'tos.bonsai.chronology.v1',bonsai:STAND,checked,
    posture:{
      ru:'Хронология стенда «Познающий»: годы жизни Ницше, записи каждой группы посмертных фрагментов, датированные годом, которым издание помечает группу, и первая публикация каждого произведения, о которой у Древа есть утверждение. Первая публикация — одна грань времени произведения: она не дата написания, завершения или критического текста.',
      en:'The Knower stand’s chronology: Nietzsche’s lifetime, the notes of every group of posthumous fragments, dated by the year the edition labels the group with, and the first publication of every work the Tree has a claim for. First publication is one facet of a work’s time: it is not the date of writing, completion or the critical text.'},
    numbering:{year_numbering:'astronomical',calendar:null,note:{ru:'Годы — как их дают источники; все годы здесь — нашей эры.',en:'Years as the sources give them; every year here is CE.'}},
    sources:{
      'wikidata-friedrich-nietzsche':{short:'Wikidata',title:'Friedrich Nietzsche (Q9358)',url:'https://www.wikidata.org/wiki/Q9358'},
      'ekgwb-contents':{short:'eKGWB',title:`Nietzsche Source, eKGWB: contents (observed ${checked})`,url:contents.source.url},
      ...claimSources,
    },
    lives:{[AGENT]:LIFETIME},
    compositions:{works:{}},
    situations:{
      [LIFETIME]:{type:'biographical-phase',subject:AGENT,label:{ru:'Фридрих Ницше: годы жизни',en:'Friedrich Nietzsche: lifetime'},
        dating:{kind:'interval-assertion',role:'historical-time',calendar:null,year_numbering:'astronomical',certainty:'exact',interval:{start:'1844',end:'1900'},source_wording:{text:'1844–1900',language:'en'}},
        statement:{ru:'Викиданные: Фридрих Ницше, 1844–1900.',en:'Wikidata: Friedrich Nietzsche, 1844–1900.'},sources:['wikidata-friedrich-nietzsche'],footing:'medium',epistemic:'reported'},
      ...workSituations,
      ...groupSituations,
    },
  };

  const placed=Object.values(works).flatMap(work=>[work,...(work.parts??[])]);
  const identities={
    schema:'tos.bonsai.identities.v1',bonsai:STAND,
    checked:{tree_revision:manifest.graft.tree_revision,date:manifest.graft.grafted,basis:{
      ru:'Произведения, которые Древо держит в ToS/source-witnesses/works/friedrich-nietzsche/, отмечены как разрешённые; прочие предлагаются к созданию под тем же шаблоном идентичности.',
      en:'Works the Tree holds under ToS/source-witnesses/works/friedrich-nietzsche/ are marked resolved; the others are proposed for minting under the same identity pattern.'}},
    works:Object.fromEntries([...new Set(placed.map(item=>item.work))].sort().map(slug=>[slug,{tree:`tos.work.${AGENT}.${slug}`,status:treeHolds(slug)?'resolved':'to-mint'}])),
    agents:{[AGENT]:{tree:`tos.agent.${AGENT}`,status:'resolved'}},
    places:{},situations:{},
  };
  return {oeuvre,chronology,identities,...addressFiles};
}

const stored=name=>{try{return readFileSync(join(HOME,`${name}.json`),'utf8');}catch{return '';}};
const format=module=>`${JSON.stringify(module,null,1)}\n`;

/** The whole bonsai: the foundation and the core of the thought that stands on it. */
export function plantAll(foundation=plant()){
  const {oeuvre,chronology}=foundation,addresses=Object.fromEntries(Object.entries(foundation).filter(([name])=>name.startsWith('addresses/')).map(([name,file])=>[name.slice('addresses/'.length),file]));
  return {...foundation,thought:growThought({oeuvre,chronology,addresses})};
}

/** The modules whose stored bytes differ from what the review folder gives; empty when the bonsai is planted from it. */
export function plantedDifferences(planted=plantAll()){
  return Object.entries(planted).filter(([name,module])=>stored(name)!==format(module)).map(([name])=>`${name}.json`);
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const check=process.argv.includes('--check'),planted=plantAll();
  const differs=check?plantedDifferences(planted):[];
  for(const name of differs)console.log(`${name} differs from what the review folder gives`);
  if(!check)for(const [name,module] of Object.entries(planted)){mkdirSync(dirname(join(HOME,name)),{recursive:true});writeFileSync(join(HOME,`${name}.json`),format(module));}
  const {oeuvre,thought}=planted,states={};
  const items=Object.values(oeuvre.works).flatMap(work=>[work,...(work.parts??[])].flatMap(item=>[item,...(item.prints??[]),...(item.strata??[])]));
  for(const {witness} of items)if(witness)states[witness.state]=(states[witness.state]??0)+1;
  const units=Object.entries(planted).filter(([name])=>name.startsWith('addresses/')).reduce((sum,[,file])=>sum+file.units.length,0);
  console.log(`${Object.keys(oeuvre.works).length} works, ${Object.keys(oeuvre.nachlass).length} notebook groups, ${Object.keys(oeuvre.branches).length} branches, ${Object.values(oeuvre.rings).reduce((sum,ring)=>sum+(ring.sigla?.length??0),0)} sigla in declared rings`);
  console.log(`witnesses: ${Object.entries(states).map(([state,count])=>`${state} ${count}`).join(', ')}; ${units} units addressed; ${items.filter(item=>item.dating).length} works, parts, prints and strata dated by first publication`);
  const admitted=claims=>Object.entries(Object.groupBy(claims,({admission})=>admission)).map(([admission,list])=>`${admission} ${list.length}`).join(', ');
  console.log(`thought: ${thought.circles.map(({id,places})=>`circle ${id} ${places.length} places`).join(', ')}; ${thought.conceptions.length} conceptions (${admitted(thought.conceptions)}), ${thought.links.length} links (${admitted(thought.links)})`);
  process.exit(differs.length?1:0);
}
