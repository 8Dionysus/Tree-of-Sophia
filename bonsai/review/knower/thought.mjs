// Grow the Knower's core from its review folder: the maker's claims, the readers' verdicts and the oeuvre.
//
// thought.json holds what the maker read out of each place and how the places move the thought; readings/*.json hold
// what readers who saw the places and the claims, and not the maker's reasons, found. A later reading of a claim
// replaces an earlier one. The circle is the seed's own: every section where a word of the class the circle names
// stands. Datings, years, order and admissions are derived here and never written by hand.

import {readdirSync,readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {admissionOf,DEVELOPMENTS,inTime,placeKey,textOf,THOUGHT_SCHEMA,writtenIn} from '../../lib/thought.mjs';
import {knowerForm} from './forms.mjs';
import {seedPlaces,seedReading} from './seed.mjs';

const HERE=dirname(fileURLToPath(import.meta.url)),RECORDS='bonsai/review/knower';
const read=path=>JSON.parse(readFileSync(path,'utf8'));
export const MADE_SCHEMA='tos.bonsai.review.thought.v1';
export const READ_SCHEMA='tos.bonsai.review.thought-reading.v1';
export const madeThought=()=>read(join(HERE,'thought.json'));
export const thoughtReadings=()=>readdirSync(join(HERE,'readings')).filter(name=>name.endsWith('.json')).sort().map(name=>({...read(join(HERE,'readings',name)),record:`${RECORDS}/readings/${name}`}));

/** The places of a circle and the books read that have none: every section where a word of the class `form` stands. */
export function circleOf(form,oeuvre,{reading=seedReading(),chapters=seedPlaces()}={}){
  const stands=words=>words.some(word=>knowerForm(word)===form),places=new Set(),speaking=new Set();
  for(const place of reading.places)if(place.sense==='knowing'&&stands(place.words)){places.add(placeKey(place));speaking.add(place.siglum);}
  const parts=Object.entries(oeuvre.works).filter(([,work])=>work.witness?.state==='stand');
  for(const {cite,forms} of chapters)if(stands(Object.keys(forms))){
    const [siglum]=parts.find(([,{witness}])=>cite.c.startsWith(`${witness.part}.`));
    places.add(placeKey({siglum,chapter:cite.c}));speaking.add(siglum);
  }
  return {places:[...places],silent:[...Object.keys(reading.witnesses),...parts.map(([siglum])=>siglum)].filter(siglum=>!speaking.has(siglum))};
}

/** The core as `bonsai/knower/thought.json` holds it. */
export function growThought({oeuvre,chronology,addresses,made=madeThought(),readings=thoughtReadings(),circle=circleOf(made.circle.form,oeuvre)}){
  if(made.schema!==MADE_SCHEMA)throw new Error(`thought.json is not ${MADE_SCHEMA}`);
  const verdicts={conceptions:{},links:{}};
  for(const {schema,reader,record,...found} of readings){
    if(schema!==READ_SCHEMA)throw new Error(`${record} is not ${READ_SCHEMA}`);
    for(const kind of ['conceptions','links'])for(const [id,verdict] of Object.entries(found[kind]??{}))verdicts[kind][id]={reader:reader.id,...verdict};
  }
  const claims={conceptions:made.conceptions.map(({id})=>id),links:made.links.map(({from,to})=>`${from}:${to}`)};
  for(const [kind,ids] of Object.entries(claims))for(const id of Object.keys(verdicts[kind]))if(!ids.includes(id))throw new Error(`a reading judges ${id}, which the maker does not claim`);
  // What a reader revised stands in the core; the maker's own version stays in thought.json.
  const judged=(kind,id,claim)=>{
    const {revised,...reading}=verdicts[kind][id]??{verdict:'undecided'};
    if(!revised!==(reading.verdict!=='revise'))throw new Error(`${id}: a claim is revised exactly where the verdict says so`);
    return {...claim,...revised,reading,admission:admissionOf(reading.verdict)};
  };
  const conceptions=made.conceptions.map(({id,at,voice,cite,thesis,status,written})=>{
    const text=textOf(oeuvre,at);
    return judged('conceptions',id,{id,type:'tos.entity.conception',of:[made.concept.id],at,voice,
      dating:text.item.dating,written:{...writtenIn(oeuvre,chronology,at,written),...(written?{basis:written.basis}:{})},
      formula:{cite},thesis,status});
  }).sort(inTime({oeuvre,chronology,addresses}));
  const order=conceptions.map(({id})=>id);
  const links=made.links.map(({from,to,relation,dimension,change,status})=>{
    const link=judged('links',`${from}:${to}`,{id:`${from}:${to}`,from,to,relation,verb:null,dimension,change,status});
    return {...link,verb:DEVELOPMENTS[link.relation]};
  }).sort((a,b)=>order.indexOf(a.from)-order.indexOf(b.from)||order.indexOf(a.to)-order.indexOf(b.to));
  return {
    schema:THOUGHT_SCHEMA,spec:'bonsai/CORE.md',author:oeuvre.author,
    posture:{
      ru:'Предложение стенда: трактовки одной мысли по местам, в порядке, в каком места написаны, и связи от позднего места к раннему. В Древо не записывается.',
      en:'The stand’s proposal: conceptions of one thought place by place, in the order the places were written, and links from a later place to an earlier one. Never written into the Tree.'},
    concept:made.concept,
    circle:{...made.circle,...circle},
    makers:[{...made.maker,record:`${RECORDS}/thought.json`}],
    readers:readings.map(({reader,record})=>({...reader,record})),
    conceptions,links,outside:made.outside,
  };
}
