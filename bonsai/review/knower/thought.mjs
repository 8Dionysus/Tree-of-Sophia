// Grow the Knower's core from its review folder: the maker's claims, the readers' verdicts and the oeuvre.
//
// claims/*.json hold, one file for each circle, what its maker read out of each place and how the places move the
// thought; readings/*.json hold what readers who saw the places and the claims, and not the maker's reasons, found. A
// later reading of a claim replaces an earlier one. A circle is the seed's own: its rule says which words count, how
// many a section needs and how late it may be written. Datings, years, order and admissions are derived here and never
// written by hand.

import {readdirSync,readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {admissionOf,DEVELOPMENTS,inTime,placeKey,textOf,textsOf,THOUGHT_SCHEMA,writtenIn} from '../../lib/thought.mjs';
import {knowerForm} from './forms.mjs';
import {seedPlaces,seedReading} from './seed.mjs';

const HERE=dirname(fileURLToPath(import.meta.url)),RECORDS='bonsai/review/knower';
const read=path=>JSON.parse(readFileSync(path,'utf8'));
export const MADE_SCHEMA='tos.bonsai.review.thought.v1';
export const READ_SCHEMA='tos.bonsai.review.thought-reading.v1';
const records=folder=>readdirSync(join(HERE,folder)).filter(name=>name.endsWith('.json')).sort().map(name=>({...read(join(HERE,folder,name)),record:`${RECORDS}/${folder}/${name}`}));
/** The makers' claims, one file for each circle, in the order the circles were read. */
export const madeThought=()=>records('claims');
export const thoughtReadings=()=>records('readings');

/**
 * The places of a circle and the texts read that have none. The rule names the classes of words (`forms`) that count
 * in the sense of knowing, how many of them a section needs (`least`, one if absent) and the last year it may have
 * been written in (`until`). A place an earlier circle holds (`taken`) is not listed again.
 */
export function circleOf({forms,least=1,until=Infinity},{oeuvre,chronology,taken=new Set(),reading=seedReading(),chapters=seedPlaces()}){
  const texts=textsOf(oeuvre),early=key=>writtenIn(oeuvre,chronology,texts[key]).to<=until,found=new Map();
  const count=(siglum,key,words)=>{
    const many=words.filter(word=>forms.includes(knowerForm(word))).length;
    if(!many||!early(siglum))return;
    const place=found.get(key)??{many:0,sigla:new Set()};
    place.many+=many;place.sigla.add(siglum);found.set(key,place);
  };
  for(const place of reading.places)if(place.sense==='knowing')count(place.siglum,placeKey(place),place.words);
  const parts=Object.entries(oeuvre.works).filter(([,work])=>work.witness?.state==='stand');
  for(const {cite,forms:words} of chapters){
    const [siglum]=parts.find(([,{witness}])=>cite.c.startsWith(`${witness.part}.`));
    count(siglum,placeKey({siglum,chapter:cite.c}),Object.keys(words));
  }
  const places=[...found].filter(([key,{many}])=>many>=least&&!taken.has(key)),speaking=new Set(places.flatMap(([,{sigla}])=>[...sigla]));
  return {places:places.map(([key])=>key),silent:[...Object.keys(reading.witnesses),...parts.map(([siglum])=>siglum)].filter(siglum=>early(siglum)&&!speaking.has(siglum))};
}

/** The core as `bonsai/knower/thought.json` holds it. */
export function growThought({oeuvre,chronology,addresses,made=madeThought(),readings=thoughtReadings()}){
  for(const {schema,record} of made)if(schema!==MADE_SCHEMA)throw new Error(`${record} is not ${MADE_SCHEMA}`);
  const verdicts={conceptions:{},links:{}};
  for(const {schema,reader,record,...found} of readings){
    if(schema!==READ_SCHEMA)throw new Error(`${record} is not ${READ_SCHEMA}`);
    for(const kind of ['conceptions','links'])for(const [id,verdict] of Object.entries(found[kind]??{}))verdicts[kind][id]={reader:reader.id,...verdict};
  }
  const claims={conceptions:made.flatMap(({conceptions})=>conceptions.map(({id})=>id)),links:made.flatMap(({links})=>links.map(({from,to})=>`${from}:${to}`))};
  for(const [kind,ids] of Object.entries(claims))for(const id of Object.keys(verdicts[kind]))if(!ids.includes(id))throw new Error(`a reading judges ${id}, which no maker claims`);
  // What a reader revised stands in the core; the maker's own version stays in its record.
  const judged=(kind,id,claim)=>{
    const {revised,...reading}=verdicts[kind][id]??{verdict:'undecided'};
    if(!revised!==(reading.verdict!=='revise'))throw new Error(`${id}: a claim is revised exactly where the verdict says so`);
    return {...claim,...revised,reading,admission:admissionOf(reading.verdict)};
  };
  const taken=new Set(),circles=made.map(({circle:{id,of,rule,basis}})=>{
    const {places,silent}=circleOf(rule,{oeuvre,chronology,taken});
    places.forEach(key=>taken.add(key));
    return {id,of,rule,basis,places,silent};
  });
  const conceptions=made.flatMap(({circle,conceptions})=>conceptions.map(claim=>({of:circle.of,...claim}))).map(({id,of,at,voice,cite,thesis,status,written})=>{
    const text=textOf(oeuvre,at);
    return judged('conceptions',id,{id,type:'tos.entity.conception',of:[of],at,voice,
      dating:text.item.dating,written:{...writtenIn(oeuvre,chronology,at,written),...(written?{basis:written.basis}:{})},
      formula:{cite},thesis,status});
  }).sort(inTime({oeuvre,chronology,addresses}));
  const order=conceptions.map(({id})=>id);
  const links=made.flatMap(({links})=>links).map(({from,to,relation,dimension,change,status})=>{
    const link=judged('links',`${from}:${to}`,{id:`${from}:${to}`,from,to,relation,verb:null,dimension,change,status});
    return {...link,verb:DEVELOPMENTS[link.relation]};
  }).sort((a,b)=>order.indexOf(a.from)-order.indexOf(b.from)||order.indexOf(a.to)-order.indexOf(b.to));
  return {
    schema:THOUGHT_SCHEMA,spec:'bonsai/CORE.md',author:oeuvre.author,
    posture:{
      ru:'Предложение стенда: трактовки одной мысли по местам, в порядке, в каком места написаны, и связи от позднего места к раннему. В Древо не записывается.',
      en:'The stand’s proposal: conceptions of one thought place by place, in the order the places were written, and links from a later place to an earlier one. Never written into the Tree.'},
    concepts:made.flatMap(({concept})=>concept??[]),
    circles,
    makers:made.map(({maker,record})=>({...maker,record})),
    readers:readings.map(({reader,record})=>({...reader,record})),
    conceptions,links,outside:made.flatMap(({outside})=>outside),
  };
}
