// The core of a thought: one thought of one author through everything the author wrote (bonsai/CORE.md,
// "A core of a thought").
//
// `thought.json` (tos.bonsai.thought.v1) grows on the oeuvre (bonsai/lib/oeuvre.mjs). Its unit is the place: a
// numbered unit of a first edition, a piece the edition leaves unnumbered, or a chapter another stand keeps. A
// conception says what one place makes of the thought, in whose voice, on exact sentences of the original. The
// conceptions stand in the order the places were written, as far as the records reach, and a link leads from a
// later place to an earlier one and says how the thought was moved. The core grows in circles. A circle belongs to
// one concept of the thought and lists every place it set out to read: each has a conception or the reason it has none.
//
// What the oeuvre already says is derived here and checked against the module: the dating of a place, the years
// it was written in, and its position. Claims, verdicts and admissions follow CORE.md, "Statuses".

import {ADMITTED,assessmentIssues} from './field.mjs';
import {yearKey} from './oeuvre.mjs';

export const THOUGHT_SCHEMA='tos.bonsai.thought.v1';
/** How a later place moves an earlier one: the Tree's relation and the verb a card shows. */
export const DEVELOPMENTS=Object.freeze({
  'tos.relation.conception-expands':{ru:'расширяет',en:'expands'},
  'tos.relation.conception-narrows':{ru:'сужает',en:'narrows'},
  'tos.relation.conception-redefines':{ru:'переопределяет',en:'redefines'},
  'tos.relation.conception-inverts':{ru:'переворачивает',en:'inverts'},
  'tos.relation.conception-rejects':{ru:'отвергает',en:'rejects'},
});
/** Whose voice a place speaks in: the author's own, or a figure's the author lets speak. */
export const VOICES=Object.freeze(['author','figure']);
const CONCEPT_TYPE='tos.entity.crosscutting-concept',CONCEPTION_TYPE='tos.entity.conception';
const bilingual=value=>typeof value?.ru==='string'&&!!value.ru.trim()&&typeof value?.en==='string'&&!!value.en.trim();
const line=value=>bilingual(value)&&!/\n/.test(value.ru+value.en);
const ID=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

/** A place's name in the circle: its unit, or the work's siglum with the piece or the chapter. */
export const placeKey=at=>at?.unit??`${at?.siglum} ${at?.piece??at?.chapter}`;

/**
 * What the oeuvre holds of the text a place stands in: `{key, work, item, branch, order}`, where `item` is the work,
 * the part, the print or the stratum, `key` names its address file and `order` is its position in the edition's
 * contents; null when the oeuvre has no such text.
 */
export function textOf(oeuvre,{siglum,stratum,print}={}){
  let order=0;
  for(const [name,work] of Object.entries(oeuvre?.works??{})){
    for(const [prefix,held] of [[name,work],...(work.parts??[]).map(part=>[part.prefix,part])]){
      order++;
      if(prefix!==siglum)continue;
      const item=stratum?held.strata?.find(({id})=>id===stratum):print?held.prints?.find(({id})=>id===print):held;
      return item?{key:item===held?siglum:yearKey(siglum,item),work:held.work,item,branch:work.branch,order}:null;
    }
  }
  return null;
}

/** Every text of the oeuvre by the key of its address file, each with the address that `textOf` reads. */
export const textsOf=oeuvre=>Object.fromEntries(Object.entries(oeuvre.works).flatMap(([name,work])=>[[name,work],...(work.parts??[]).map(part=>[part.prefix,part])].flatMap(([siglum,held])=>[
  [siglum,{siglum}],...(held.strata??[]).map(item=>[yearKey(siglum,item),{siglum,stratum:item.id}]),...(held.prints??[]).map(item=>[yearKey(siglum,item),{siglum,print:item.id}])])));

const printedOn=(chronology,text)=>{const dating=chronology?.situations?.[text?.item?.dating]?.dating;return dating?.value??dating?.interval?.start??null;};

/**
 * The years a place was written in, as far as the records reach: `{from, to}`. Where its first print names the year,
 * that year. Otherwise the years of the work's branch, and no later than the first print. What a later edition added
 * was written after the book it was added to, so a stratum stands on the last branch whose years hold its print.
 */
export function writtenIn(oeuvre,chronology,at,stated=null){
  if(stated)return {from:stated.year,to:stated.year};
  const text=textOf(oeuvre,at),printed=Number.parseInt(printedOn(chronology,text),10),branches=Object.values(oeuvre.branches);
  const {years:[from,to]}=(at.stratum&&branches.findLast(({years})=>years[0]<=printed&&printed<=years[1]))||oeuvre.branches[text.branch];
  return {from,to:Math.min(to,printed)};
}

/**
 * Compares two conceptions by the time their places were written: by the latest year, then the earliest, then the
 * first print, the edition's order of the works and the order inside the text. An unnumbered opening stands first.
 */
export function inTime({oeuvre,chronology,addresses}){
  const position=({at,written})=>{
    const text=textOf(oeuvre,at);
    return [written.to,written.from,printedOn(chronology,text),text.order,at.chapter??addresses[text.key]?.units.indexOf(at.unit)];
  };
  return (one,other)=>{
    const a=position(one),b=position(other),k=a.findIndex((value,i)=>value!==b[i]);
    return k<0?0:a[k]<b[k]?-1:1;
  };
}

/** Every citation the core makes, with the conception that makes it. */
export const thoughtCites=module=>(module?.conceptions??[]).flatMap(({id,formula})=>[].concat(formula?.cite??[]).map(cite=>({conception:id,cite})));

/** Problems of a place's address: a text of the oeuvre, and a unit, piece or chapter that stands in it. */
function addressIssues(at,{oeuvre,addresses}){
  const text=textOf(oeuvre,at);
  if(!text)return [`${at?.siglum} is no text of the oeuvre`];
  if([at.unit,at.piece,at.chapter].filter(Boolean).length!==1)return ['names not one of a unit, a piece and a chapter'];
  if(at.unit&&!addresses[text.key]?.units.includes(at.unit))return [`${at.unit} is not addressed in ${text.key}`];
  if(at.piece&&!addresses[text.key])return [`${text.key} has no witness for the piece ${at.piece}`];
  if(at.chapter&&!(text.item.witness?.state==='stand'&&at.chapter.startsWith(`${text.item.witness.part}.`)))return [`${at.chapter} is no chapter a stand keeps of ${at.siglum}`];
  return [];
}

/** Whether a citation stands inside the place: a chapter's own units, or the place itself and its numbered sentences. */
const inside=(cite,at,work)=>{
  const place=at.unit??at.piece;
  return cite.w===work&&(at.chapter?cite.c===at.chapter:cite.loc===place||/^\/[1-9]$/.test(cite.loc?.replace(place,'')??''));
};

/**
 * Problems of the core of a thought against the oeuvre it grows on, its chronology and addresses, the Tree's
 * registries (`registry`) and the check of one cited place (`placeIssues`), the last two where given.
 */
export function thoughtIssues(module,{oeuvre,chronology,addresses={},registry=null,placeIssues=null}={}){
  const problems=[];
  if(module?.schema!==THOUGHT_SCHEMA)problems.push(`schema is not ${THOUGHT_SCHEMA}`);
  if(!bilingual(module?.posture))problems.push('no posture in both languages');
  if(module?.author!==oeuvre?.author)problems.push(`author ${module?.author}: not the oeuvre's`);
  const concepts=new Set();
  for(const concept of module?.concepts??[]){
    const at=`concept ${concept.id}`;
    if(!ID.test(concept.id??'')||concepts.has(concept.id))problems.push(`${at}: missing or duplicate id`);
    concepts.add(concept.id);
    if(concept.type!==CONCEPT_TYPE)problems.push(`${at}: type is not ${CONCEPT_TYPE}`);
    for(const field of ['title','question','continuity'])if(!bilingual(concept[field]))problems.push(`${at}: no ${field} in both languages`);
    if(!concept.terms?.length)problems.push(`${at}: no terms of the original`);
  }
  if(!concepts.size)problems.push('names no concept');
  for(const type of [CONCEPT_TYPE,CONCEPTION_TYPE])if(registry&&!registry.hasType(type))problems.push(`${type} is not in the Tree's entity registry`);
  const readers=new Set((module?.readers??[]).map(({id})=>id));
  for(const {id,model,date,read,record} of [...module?.makers??[],...module?.readers??[]])if(!ID.test(id??'')||!model||!/^\d{4}-\d{2}-\d{2}$/.test(date??'')||!bilingual(read)||!record)problems.push(`${id}: a maker or reader needs its model, day, what it read and its record`);
  if(!module?.makers?.length)problems.push('names no maker');
  for(const {id} of module?.makers??[])if(readers.has(id))problems.push(`${id}: reads its own claims`);

  // A place belongs to one circle, and the circle to one concept; a conception of the place is a conception of that.
  const circles=new Set(),circled=new Map();
  for(const circle of module?.circles??[]){
    const at=`circle ${circle.id}`;
    if(!ID.test(circle.id??'')||circles.has(circle.id))problems.push(`${at}: missing or duplicate id`);
    circles.add(circle.id);
    if(!concepts.has(circle.of))problems.push(`${at}: ${circle.of} is no concept of the core`);
    if(!bilingual(circle.basis))problems.push(`${at}: no basis in both languages`);
    if(!circle.places?.length)problems.push(`${at}: lists no place`);
    for(const key of circle.places??[]){if(circled.has(key))problems.push(`${at}: ${key} is listed in circle ${circled.get(key).id} already`);else circled.set(key,circle);}
  }

  const conceptions=new Map(),answered=new Map();
  const answer=(at,where)=>{const key=placeKey(at);if(answered.has(key))problems.push(`${where}: ${key} is answered by ${answered.get(key)} already`);answered.set(key,where);};
  let before=null;
  for(const conception of module?.conceptions??[]){
    const at=`conception ${conception.id}`,misplaced=addressIssues(conception.at,{oeuvre,addresses});
    if(!ID.test(conception.id??'')||conceptions.has(conception.id))problems.push(`${at}: missing or duplicate id`);
    conceptions.set(conception.id,conception);answer(conception.at,at);
    if(conception.type!==CONCEPTION_TYPE)problems.push(`${at}: type is not ${CONCEPTION_TYPE}`);
    const circle=circled.get(placeKey(conception.at));
    if(circle&&!same(conception.of,[circle.of]))problems.push(`${at}: is not a conception of ${circle.of}, which its circle belongs to`);
    if(!VOICES.includes(conception.voice?.kind)||!bilingual(conception.voice?.name))problems.push(`${at}: whose voice it is, in both languages`);
    if(!line(conception.thesis))problems.push(`${at}: the thesis is not one line in both languages`);
    problems.push(...assessmentIssues(at,conception,readers));
    problems.push(...misplaced.map(issue=>`${at}: ${issue}`));
    if(misplaced.length)continue;
    const text=textOf(oeuvre,conception.at),stated=conception.written?.basis?{year:conception.written.from}:null;
    if(conception.written?.basis!==undefined&&!bilingual(conception.written.basis))problems.push(`${at}: the basis of its year needs ru and en`);
    if(conception.dating!==text.item.dating)problems.push(`${at}: dated by ${conception.dating}, the oeuvre by ${text.item.dating}`);
    const {from,to}=writtenIn(oeuvre,chronology,conception.at,stated);
    if(conception.written?.from!==from||conception.written?.to!==to)problems.push(`${at}: written in ${conception.written?.from}–${conception.written?.to}, the records say ${from}–${to}`);
    else{
      if(before&&inTime({oeuvre,chronology,addresses})(before,conception)>0)problems.push(`${at}: stands after ${before.id}, which was written later`);
      before=conception;
    }
    const cites=[].concat(conception.formula?.cite??[]);
    if(!cites.length)problems.push(`${at}: rests on no sentence of the place`);
    for(const cite of cites){
      if(!inside(cite,conception.at,text.work))problems.push(`${at}: cites ${cite.w} ${cite.loc??cite.c}, outside its place`);
      if(placeIssues)problems.push(...placeIssues(cite).map(issue=>`${at}: ${issue}`));
    }
  }
  for(const {at,reason} of module?.outside??[]){
    const where=`outside ${placeKey(at)}`;
    answer(at,where);problems.push(...addressIssues(at,{oeuvre,addresses}).map(issue=>`${where}: ${issue}`));
    if(!line(reason))problems.push(`${where}: no reason in both languages`);
  }

  for(const [key,{id}] of circled)if(!answered.has(key))problems.push(`circle ${id}: ${key} has neither a conception nor a reason`);
  for(const [key,where] of answered)if(!circled.has(key))problems.push(`${where}: ${key} is in no circle`);

  const order=[...conceptions.keys()],pairs=new Set();
  for(const link of module?.links??[]){
    const at=`link ${link.id}`,[from,to]=[link.from,link.to].map(id=>conceptions.get(id));
    if(link.id!==`${link.from}:${link.to}`)problems.push(`${at}: the id does not name its ends`);
    if(pairs.has(link.id))problems.push(`${at}: listed twice`);pairs.add(link.id);
    if(!DEVELOPMENTS[link.relation])problems.push(`${at}: ${link.relation} is no development of a thought`);
    else if(!same(link.verb,DEVELOPMENTS[link.relation]))problems.push(`${at}: the verb is not the relation's`);
    // The registry asks every development to say in what respect the two are compared and what became different.
    for(const field of ['dimension','change'])if(!line(link[field]))problems.push(`${at}: no ${field} in both languages`);
    problems.push(...assessmentIssues(at,link,readers));
    if(!from||!to){problems.push(`${at}: an end is no conception of the core`);continue;}
    if(order.indexOf(link.from)<=order.indexOf(link.to))problems.push(`${at}: leads to a place that was not written before`);
    if(link.admission==='map'&&[from,to].some(({admission})=>admission!=='map'))problems.push(`${at}: is on the map while an end is not`);
    const relation=registry?.relation(link.relation);
    if(registry&&!relation)problems.push(`${at}: ${link.relation} is not in the Tree's relation registry`);
    if(relation&&!(registry.within(from.type,relation.domain_type_ids)&&registry.within(to.type,relation.range_type_ids)))problems.push(`${at}: an end is outside the domain or range of ${link.relation}`);
  }
  return problems;
}

/** The admission a verdict gives. */
export const admissionOf=verdict=>Object.keys(ADMITTED).find(admission=>ADMITTED[admission].includes(verdict));
