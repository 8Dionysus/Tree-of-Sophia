// Links between places of texts that the person accepted at the act desk (TOS-D-0089).
//
// A proposal of the category `relation` may carry, besides its words (`change.statement`), the exact link it makes:
// `change.link = {kind, from, to, readings?}` — the kind of link from LINK_KINDS, both places in the shape a stand's
// collection cites them ({w, u, s?, e?} or {w, loc}), and, where a place is cited by more than one reading, the two
// readings it belongs to. When the person accepts such a proposal in their own local checkout, the applier writes
// the link into the stand's `objects.json` links, beside the links the stand's own structure gives:
//
//   {kind, from, to, form: 'act:<proposal>', words, accepted: {proposal, review, decision, at}}
//
// `form` names where the link's words stand: the proposal in the person's journal, its words kept with the link.
// The link stays the stand's proposal like every other link of the module: nothing here is admitted to the Tree.
// This module is pure (no Node imports): the stand reads the same resolution of places into readings.

import {LINK_KINDS} from './objects-kinds.mjs';
// The two modules import each other; each calls the other only inside functions.
import {anchorsOfPlace as anchorIds,anchorPair as pairOf} from './stand-profile.mjs';

export const ACCEPTED_FORM_PREFIX='act:';
const DECISIONS=new Set(['accept','accept-with-edit']);

export const isPlace=place=>place&&typeof place==='object'&&typeof place.w==='string'&&place.w!==''
  &&(typeof place.loc==='string'&&place.loc!==''
    ||Array.isArray(place.u)&&place.u.length===2&&place.u.every(unit=>typeof unit==='string'&&unit!=='')
      &&['s','e'].every(key=>place[key]===undefined||Number.isInteger(place[key])&&place[key]>=0));
/** A place as the module keeps it: only the fields of a citation, in their order. */
export const placeOf=place=>place.loc!==undefined?{w:place.w,loc:place.loc}
  :{w:place.w,...(typeof place.c==='string'&&place.c?{c:place.c}:{}),u:[...place.u],...(place.s!==undefined?{s:place.s}:{}),...(place.e!==undefined?{e:place.e}:{})};
export const samePlace=(a,b)=>JSON.stringify(placeOf(a))===JSON.stringify(placeOf(b));
/** Whether a citation covers a place: the same work and units, and characters that overlap. */
export function covers(cite,place){
  if(!cite||cite.w!==place.w)return false;
  if(place.loc!==undefined)return cite.loc===place.loc;
  if(!Array.isArray(cite.u)||cite.u[0]!==place.u[0]||cite.u[1]!==place.u[1])return false;
  const [a,b]=[cite.s??0,cite.e??Infinity],[c,d]=[place.s??0,place.e??Infinity];
  return a<d&&c<b||a===c;
}
const citesOf=passage=>[...(passage.body?.cite??[]),...(passage.readingSteps??[]).flatMap(step=>step.body?.cite??[])];

/**
 * The readings of a collection that cite a place, the exact citations first. With `hint` (a reading's ID) only that
 * reading, and only when it cites the place.
 */
export function readingsOfPlace(collection,place,hint=null){
  // A stand's map (stand-profile.mjs, TOS-D-0099) answers for any stand by its anchors; a collection by its readings.
  if(Array.isArray(collection?.anchors))return anchorIds(collection,place,hint);
  const passages=(collection?.passages??[]).filter(passage=>!hint||passage.id===hint);
  const exact=[],near=[];
  for(const passage of passages){
    const cites=citesOf(passage);
    if(cites.some(cite=>samePlace(cite,place)))exact.push(passage.id);
    else if(cites.some(cite=>covers(cite,place)))near.push(passage.id);
  }
  return [...exact,...near];
}

/**
 * The two readings a link joins: each end's reading cites its place, and the two differ. Where a place is cited by
 * several readings and the link names none, the first that cites it exactly (else the first that covers it) wins.
 */
export function readingPair(collection,link){
  if(Array.isArray(collection?.anchors))return pairOf(collection,link);
  const from=readingsOfPlace(collection,link.from,link.readings?.[0]),to=readingsOfPlace(collection,link.to,link.readings?.[1]);
  for(const [name,list,hint,place] of [['from',from,link.readings?.[0],link.from],['to',to,link.readings?.[1],link.to]])
    if(!list.length)return {reason:`${name} ${JSON.stringify(place)} is not cited by ${hint?`the reading ${hint}`:'any reading of the stand'}`};
  for(const a of from)for(const b of to)if(a!==b)return {from:a,to:b};
  return {reason:'both places belong to one reading only'};
}

/**
 * Whether a proposal's link is for a stand: the stand its link names (`change.link.stand`), or else a stand its
 * targets or grounds are addressed in (`<stand>:…`). The journal is shared by every stand the bridge serves.
 */
export function proposalForStand(record,stand){
  const named=record?.body?.change?.link?.stand;
  if(typeof named==='string'&&named)return named===stand;
  return [...(record?.targets??[]),...(record?.grounds??[])].some(address=>String(address).startsWith(`${stand}:`));
}

/** The link a missing-link proposal record makes, or the reason it makes none that can be written. */
export function proposedLink(record){
  const body=record?.body??{},change=body.change??{},link=change.link;
  if(record?.kind!=='proposal')return {reason:'not a proposal'};
  if(body.category!=='relation')return {reason:'not a relation proposal'};
  // Only a missing link is added; a corrected verb, grounds or a superfluous link stays with the change packet.
  if(body.variant!=='missing')return {reason:`a ${body.variant??'relation'} proposal is not a missing link`};
  if(!link||typeof link!=='object')return {reason:'names no exact link (change.link)'};
  if(!LINK_KINDS.includes(link.kind))return {reason:`unknown kind of link ${link.kind}`};
  if(!isPlace(link.from)||!isPlace(link.to))return {reason:'an end is not an exact place'};
  if(samePlace(link.from,link.to))return {reason:'both ends are one place'};
  const readings=link.readings;
  if(readings!==undefined&&!(Array.isArray(readings)&&readings.length===2&&readings.every(id=>typeof id==='string'&&id)))return {reason:'readings must name two readings'};
  const words=String(change.statement??'').trim();
  if(!words)return {reason:'the link has no words (change.statement)'};
  return {link:{kind:link.kind,from:placeOf(link.from),to:placeOf(link.to),...(readings?{readings:[...readings]}:{})},words};
}

/**
 * The record to write for an accepted proposal, or the reason it is refused. `decided` is {proposal, review,
 * decision}; `review` is the review record (its edit and time).
 */
export function acceptedLink(proposal,decided,review,collection){
  if(!DECISIONS.has(decided?.decision))return {reason:`decision ${decided?.decision} does not accept`};
  const made=proposedLink(proposal);
  if(!made.link)return {reason:made.reason};
  const {link,words}=made;
  const pair=readingPair(collection,link);
  if(pair.reason)return {reason:pair.reason};
  // The words are kept whole as the person accepted them; the journal's own rules already bound a record's size.
  const edit=decided.decision==='accept-with-edit'?String(review?.body?.edit??'').trim():'';
  return {record:{kind:link.kind,from:link.from,to:link.to,form:`${ACCEPTED_FORM_PREFIX}${proposal.id}`,
    words:edit||words,...(edit?{proposed_words:words}:{}),...(link.readings?{readings:link.readings}:{}),
    // On a stand's map the link names the two entries it joins, so any stand's page can draw it.
    ...(Array.isArray(collection?.anchors)?{anchors:{from:pair.from,to:pair.to}}:{}),
    accepted:{proposal:proposal.id,review:decided.review,decision:decided.decision,at:review?.at??null}}};
}

/** Links of a module written from accepted proposals. */
export const acceptedLinksOf=module=>(module?.links??[]).filter(link=>String(link.form??'').startsWith(ACCEPTED_FORM_PREFIX)&&link.accepted);
/**
 * The links a stand accepted, wherever it keeps them: its objects module, or the accepted module of a stand without
 * one (TOS-D-0099). `modules` are the bonsai's modules by ID.
 */
export const acceptedLinksOfStand=modules=>acceptedLinksOf(modules?.objects??modules?.accepted);

/**
 * Add accepted links to a module (a copy). A proposal already written, or a link of the same kind between the same
 * places, is not written twice. `check(module)` returns the module's problems; a link that adds problems is refused.
 */
export function addAcceptedLinks(module,records,check=()=>[]){
  const links=[...(module.links??[])],added=[],refused=[],before=new Set(check(module));
  for(const record of records){
    if(links.some(link=>link.accepted?.proposal===record.accepted.proposal)){refused.push({record,reason:'already written'});continue;}
    if(links.some(link=>link.kind===record.kind&&samePlace(link.from,record.from)&&samePlace(link.to,record.to))){refused.push({record,reason:'the stand already holds this link'});continue;}
    const trial={...module,links:[...links,record]},fresh=check(trial).filter(issue=>!before.has(issue));
    if(fresh.length){refused.push({record,reason:fresh.join('; ')});continue;}
    links.push(record);added.push(record);
  }
  return {module:{...module,links},added,refused};
}

/**
 * The edges a stand draws for its accepted links: between the readings that cite both places. A link whose places
 * no reading cites is left out.
 */
export function acceptedEdges(collection,module){
  const edges=[];
  for(const link of acceptedLinksOf(module)){
    const {from,to}=readingPair(collection,link);
    if(!from)continue;
    edges.push({id:`accepted:${link.accepted.proposal}`,kind:link.kind,fromReading:from,toReading:to,words:link.words,link});
  }
  return edges;
}

/** A module in the layout its builder writes: top-level lists one compact item a line, other values indented by one. */
export function formatObjects(module){
  const keys=Object.keys(module),out=['{'];
  keys.forEach((key,index)=>{
    const comma=index<keys.length-1?',':'',value=module[key];
    if(Array.isArray(value)){
      out.push(` ${JSON.stringify(key)}: [`);
      value.forEach((item,at)=>out.push(`  ${JSON.stringify(item)}${at<value.length-1?',':''}`));
      out.push(` ]${comma}`);
    }else out.push(` ${JSON.stringify(key)}: ${JSON.stringify(value,null,1).replaceAll('\n','\n ')}${comma}`);
  });
  return `${out.join('\n')}\n}\n`;
}

/**
 * A module's text with links added at the end of its `links` list, each on a line of its own, the rest of the file
 * left byte for byte as it was (TOS-D-0099): a stand whose module was written by hand or by another builder still
 * takes an accepted link as a diff of one line. Null when the text keeps no list of links one item a line.
 */
export function appendLinksText(text,records){
  const start=text.search(/^ "links": \[$/m);
  if(start<0){
    const empty=text.search(/^ "links": \[\]/m);
    if(empty<0||!records.length)return records.length?null:text;
    const at=text.indexOf('[]',empty);
    return check(text,`${text.slice(0,at)}[\n${records.map(record=>`  ${JSON.stringify(record)}`).join(',\n')}\n ]${text.slice(at+2)}`,records);
  }
  const close=text.indexOf('\n ]',start);
  if(close<0)return null;
  const body=text.slice(text.indexOf('\n',start)+1,close),lines=records.map(record=>`  ${JSON.stringify(record)}`).join(',\n');
  if(!records.length)return text;
  return check(text,`${text.slice(0,close)}${body.trim()?',':''}\n${lines}${text.slice(close)}`,records);
}
function check(before,after,records){
  try{
    const old=JSON.parse(before),next=JSON.parse(after);
    return JSON.stringify(next)===JSON.stringify({...old,links:[...(old.links??[]),...records]})?after:null;
  }catch{return null;}
}
