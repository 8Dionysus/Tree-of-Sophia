#!/usr/bin/env node
// Plant the foundation of the Knower bonsai from its review folder.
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
//                     branch with what the Tree holds of it, a notebook group under the branch of its
//                     numbering run, or a ring
//   chronology.json   Nietzsche's lifetime, the notes of every notebook group, dated by the year the edition
//                     labels the group with, and the first publication of every work the Tree has a claim for
//   identities.json   the graft map: the Tree work each entry stands for, resolved or to mint
//   addresses/<siglum>.json  the units of a work whose first edition the Tree has mapped
//
// The branches are the numbering runs of the notebook groups: the edition numbers the groups from 1 and
// starts again at 1 several times, and each run is a branch. Nothing about the branches is authored but
// the works' placement on them.
// --check compares the stored modules with what the review folder gives and fails on any difference.

import {createHash} from 'node:crypto';
import {mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {basename,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ADDRESSES_SCHEMA,groupOf,OEUVRE_SCHEMA} from '../../lib/oeuvre.mjs';

const HERE=dirname(fileURLToPath(import.meta.url));
const ROOT=join(HERE,'..','..','..');
const STAND='knower';
const HOME=join(ROOT,'bonsai',STAND);
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const AGENT='friedrich-nietzsche';
const LIFETIME=`tos.biographical-phase.${AGENT}.lifetime`;
const REPOSITORY='https://github.com/8Dionysus/Tree-of-Sophia/blob';
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');

/** The Tree's edition records under ToS/source-witnesses/, by id: the expressions each embodies. */
export function treeEditions(root=join(ROOT,'ToS','source-witnesses')){
  const editions={};
  for(const path of readdirSync(root,{recursive:true})){
    if(basename(path)!=='edition.json')continue;
    const record=read(join(root,path));
    if(record.record_type==='edition')editions[record.record_id]={expressions:record.embodies_expression_refs??[]};
  }
  return editions;
}

/** The claims of a JSONL claim file, by id. */
const readClaims=path=>Object.fromEntries(readFileSync(join(ROOT,path),'utf8').split('\n').filter(Boolean).map(line=>JSON.parse(line)).map(claim=>[claim.claim_id,claim]));
const readStand=id=>read(join(ROOT,'bonsai',id,'witnesses.json'));

/**
 * The series of a structure map, each with its unit starts: a flat map is one series; a hierarchical map
 * (chapters numbered each from 1) has its own, in their order. A series named `main` is the work itself.
 */
const MAP_SERIES={
  tos_numbered_unit_page_map_v1:map=>[{name:'main',starts:map.unit_starts}],
  tos_hierarchical_source_numbered_unit_page_map_v1:map=>[...map.series].sort((a,b)=>a.series_sequence-b.series_sequence).map(series=>({name:series.series_key,starts:series.unit_starts})),
};
const mapItem=map=>map.item_ref??map.address_witness?.item_ref;

/** The units of a map in order, `<siglum>[-<series>]-<unit>`, and the numbers a series skips between two of its units. */
export function mapUnits(siglum,series){
  const key=(name,unit)=>name==='main'?`${siglum}-${unit}`:`${siglum}-${name}-${unit}`;
  const units=[],skipped=[];
  for(const {name,starts} of series){
    let last=null;
    for(const start of [...starts].sort((a,b)=>a.sequence-b.sequence)){
      const number=Number.parseInt(start.unit_key,10);
      if(last!==null&&number>last+1)for(let gap=last+1;gap<number;gap++)skipped.push(key(name,gap));
      if(Number.isInteger(number))last=Math.max(last??number,number);
      units.push(key(name,start.unit_key));
    }
  }
  return {units,skipped};
}

/**
 * What the Tree holds of one work on the first-edition route, from the catalogue's `route` for it: the
 * witness, the address file a mapped first edition gives, and the claim and stage that date it.
 * An edition is first when the work's claim of first publication names it as its stage.
 */
export function witnessOf(siglum,work,route,{claims,editions,revision,readMap=path=>readFileSync(join(ROOT,path)),stand=readStand}){
  if(route.open)return {witness:{state:'open',...route.open}};
  const claim=claims[route.claim];
  if(!claim)throw new Error(`${siglum}: the Tree has no claim ${route.claim}`);
  if(claim.subject_ref!==`tos.work.${AGENT}.${work.work}`)throw new Error(`${siglum}: ${route.claim} is a claim about ${claim.subject_ref}`);
  if(!editions[route.edition])throw new Error(`${siglum}: the Tree holds no edition ${route.edition}`);
  const stages=claim.object?.stages??[],stage=route.stage?stages.find(item=>item.stage===route.stage):null;
  if(route.stage&&!stage)throw new Error(`${siglum}: ${route.claim} has no stage ${route.stage}`);
  const first=stage?stage.edition_ref===route.edition:stages.some(item=>item.edition_ref===route.edition);
  const witness={edition:route.edition,first,claim:route.claim,...(route.stage?{stage:route.stage}:{})};
  const dating={claim,stage};
  if(route.stand){
    const witnesses=stand(route.stand),chapters=witnesses.chapters.filter(chapter=>chapter.key.startsWith(`${route.part}.`)).length;
    if(!chapters)throw new Error(`${siglum}: the ${route.stand} stand has no chapters of part ${route.part}`);
    if(!editions[route.edition].expressions.some(ref=>witnesses.witnesses?.[witnesses.pivot]?.tree?.includes(ref)))throw new Error(`${siglum}: the ${route.stand} stand does not keep ${route.edition}`);
    return {witness:{state:'stand',...witness,stand:route.stand,part:route.part,chapters},dating};
  }
  if(route.map){
    if(!first)throw new Error(`${siglum}: ${route.edition} is no first edition, and a later edition gives no addresses (TOS-D-0106)`);
    const bytes=readMap(route.map),map=JSON.parse(bytes),series=MAP_SERIES[map.schema_version]?.(map);
    if(!series)throw new Error(`${siglum}: ${route.map} is no numbered-unit page map`);
    if(map.edition_ref!==route.edition)throw new Error(`${siglum}: ${route.map} maps ${map.edition_ref}`);
    const {units,skipped}=mapUnits(siglum,series);
    const file={
      schema:ADDRESSES_SCHEMA,siglum,kind:'work',
      source:{tree:{record:map.map_id,path:route.map,sha256:sha256(bytes),revision}},
      witness:{...witness,item:mapItem(map),epistemic_status:claim.epistemic_status,review_status:claim.review_status},
      covers:'numbered',
      review:{authority:map.map_authority,human:map.summary?.human_review_performed===true},
      units,
      ...(skipped.length?{skipped}:{}),
    };
    return {witness:{state:'mapped',...witness},addresses:file,dating};
  }
  return {witness:{state:first?'held':'later',...witness},dating};
}

/** The situation of a work's first publication, as the Tree's claim (and the stage for the work's part) states it. */
function firstPublication(siglum,work,{claim,stage},{warning,source}){
  const value=stage?stage.date:claim.object.interval.start===claim.object.interval.end?claim.object.interval.start:null;
  if(!value)throw new Error(`${siglum}: ${claim.claim_id} dates a sequence, and no stage is named for this part`);
  const private_=stage?.availability==='private';
  return {
    type:'historical-event',
    label:{ru:`Первая публикация: ${work.title.ru}`,en:`First publication: ${work.title.en}`},
    dating:{kind:'date-assertion',role:'historical-time',calendar:null,year_numbering:'astronomical',certainty:'exact',value,source_wording:{text:value,language:null}},
    statement:{
      ru:`Утверждение Древа ${claim.claim_id}${stage?`, этап ${stage.stage}`:''}: ${value}${private_?', частная печать':''}. Утверждение не проверено человеком.`,
      en:`The Tree's claim ${claim.claim_id}${stage?`, stage ${stage.stage}`:''}: ${value}${private_?', a private print':''}. No person has reviewed the claim.`},
    note:{ru:warning,en:claim.object.ordering_warning},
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

/** The three modules the review folder gives. */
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
  const claims=readClaims(route.claims),editions=treeEditions(),SOURCE='tree-first-publication';
  for(const siglum of Object.keys(route.works))if(!catalogue.works[siglum])throw new Error(`${siglum}: the first-edition route names a work the catalogue does not`);
  const works={},nachlass={},groupSituations={},workSituations={},addressFiles={};
  for(const entry of entries){
    if(holds(entry.category)==='works'){
      const authored=catalogue.works[entry.siglum];
      if(!authored)throw new Error(`${entry.siglum}: the edition lists it among the works and the catalogue does not name it`);
      if(!branches[authored.branch])throw new Error(`${entry.siglum}: branch ${authored.branch} is no numbering run`);
      const work={category:entry.category,branch:authored.branch,title:{de:entry.label,ru:authored.title.ru,en:authored.title.en},work:authored.work,placement:authored.placement};
      const held=route.works[entry.siglum]?witnessOf(entry.siglum,work,route.works[entry.siglum],{claims,editions,revision}):{};
      if(held.witness)work.witness=held.witness;
      if(held.addresses){work.addresses=`addresses/${entry.siglum}.json`;addressFiles[`addresses/${entry.siglum}`]=held.addresses;}
      if(held.dating){
        const key=`tos.historical-event.${AGENT}.first-publication-${entry.siglum.toLowerCase()}`;
        workSituations[key]=firstPublication(entry.siglum,work,held.dating,{warning:route.warnings_ru[authored.work],source:SOURCE});
        work.dating=key;
      }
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
      ru:'Основа бонсая «Познающий»: всё, что написал Ницше, так, как его делит справочное издание, — произведения по категориям издания, группы посмертных записей, письма и то, чего издание не держит, — каждое со своей сиглой. Сигла — локатор: модуль не держит текста. Ветви — серии нумерации групп записей; место произведения на ветви — предложение стенда. У произведения указано, что держит Древо: первое издание с картой его разделов, первое издание, которое целиком держит другой стенд, первое издание без карты, только позднее издание или найденный открытый свидетель. Адреса единиц читаются только по картам первых изданий; остальные адреса и адреса групп записей открыты.',
      en:'The foundation of the Knower bonsai: everything Nietzsche wrote, as the reference edition divides it — works by the edition’s categories, the notebook groups of the papers he left, the letters and what the edition does not hold — each with its siglum. A siglum is a locator: the module holds no text. The branches are the numbering runs of the notebook groups; a work’s place on a branch is the stand’s proposal. A work says what the Tree holds of it: a first edition with a map of its sections, a first edition another stand keeps whole, a first edition without a map, only a later edition, or an open witness found. Addresses of units are read only from the maps of first editions; the other addresses and those of the notebook groups stay open.'},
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
      [SOURCE]:{short:'ToS',title:'Tree of Sophia: claims of the first publication of Nietzsche’s works',url:`${REPOSITORY}/${revision}/${route.claims}`},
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

  const resolved=new Set(catalogue.resolved);
  const identities={
    schema:'tos.bonsai.identities.v1',bonsai:STAND,
    checked:{tree_revision:manifest.graft.tree_revision,date:checked,basis:{
      ru:'Произведения, которые Древо держит в ToS/source-witnesses/works/friedrich-nietzsche/, отмечены как разрешённые; прочие предлагаются к созданию под тем же шаблоном идентичности.',
      en:'Works the Tree holds under ToS/source-witnesses/works/friedrich-nietzsche/ are marked resolved; the others are proposed for minting under the same identity pattern.'}},
    works:Object.fromEntries([...new Set(Object.values(works).map(work=>work.work))].sort().map(slug=>[slug,{tree:`tos.work.${AGENT}.${slug}`,status:resolved.has(slug)?'resolved':'to-mint'}])),
    agents:{[AGENT]:{tree:`tos.agent.${AGENT}`,status:'resolved'}},
    places:{},situations:{},
  };
  return {oeuvre,chronology,identities,...addressFiles};
}

const stored=name=>{try{return readFileSync(join(HOME,`${name}.json`),'utf8');}catch{return '';}};
const format=module=>`${JSON.stringify(module,null,1)}\n`;

/** The modules whose stored bytes differ from what the review folder gives; empty when the bonsai is planted from it. */
export function plantedDifferences(planted=plant()){
  return Object.entries(planted).filter(([name,module])=>stored(name)!==format(module)).map(([name])=>`${name}.json`);
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const check=process.argv.includes('--check'),planted=plant();
  const differs=check?plantedDifferences(planted):[];
  for(const name of differs)console.log(`${name} differs from what the review folder gives`);
  if(!check)for(const [name,module] of Object.entries(planted)){mkdirSync(dirname(join(HOME,name)),{recursive:true});writeFileSync(join(HOME,`${name}.json`),format(module));}
  const {oeuvre}=planted,states={};
  for(const work of Object.values(oeuvre.works))if(work.witness)states[work.witness.state]=(states[work.witness.state]??0)+1;
  const units=Object.entries(planted).filter(([name])=>name.startsWith('addresses/')).reduce((sum,[,file])=>sum+file.units.length,0);
  console.log(`${Object.keys(oeuvre.works).length} works, ${Object.keys(oeuvre.nachlass).length} notebook groups, ${Object.keys(oeuvre.branches).length} branches, ${Object.values(oeuvre.rings).reduce((sum,ring)=>sum+(ring.sigla?.length??0),0)} sigla in declared rings`);
  console.log(`witnesses: ${Object.entries(states).map(([state,count])=>`${state} ${count}`).join(', ')}; ${units} units addressed; ${Object.values(oeuvre.works).filter(work=>work.dating).length} works dated by first publication`);
  process.exit(differs.length?1:0);
}
