#!/usr/bin/env node
// Gather the seed of the Knower's core: the places where the thought's words stand.
//
//   node bonsai/review/knower/seed.mjs [--json]
//
// Two kinds of witness give places. The Zarathustra stand keeps the text of its first editions
// (bonsai/zarathustra/witnesses/), so every unit where a word belongs to a class of form that forms.mjs
// names is listed anew, as a citation the stands already resolve ({w, c, u}). The first editions the
// Tree maps are scans whose bytes stay outside Git, so their places were gathered once and read on the
// page; seed-reading.json keeps that reading, and `readingIssues` holds it to the criterion, to the
// addresses and to the structure maps. The seed is a reading list, not the core: each place is opened
// and read before anything is drawn from it. It writes nothing.
//
// A word is read as the witness writes it, old spelling kept ("Erkenntniss"); a word broken across a
// line ("Er¬\nkennenden") is joined first, and a hyphenated compound ("Rein-Erkennenden") stays one word.

import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {FORM_CLASSES,knowerForm} from './forms.mjs';

const HERE=dirname(fileURLToPath(import.meta.url));
const ROOT=join(HERE,'..','..','..');
const KNOWER=join(ROOT,'bonsai','knower');
const ZARATHUSTRA=join(ROOT,'bonsai','zarathustra');
const read=path=>JSON.parse(readFileSync(path,'utf8'));

/** The words of a unit's text, line breaks inside a word joined, hyphenated compounds kept whole. */
export const wordsOf=text=>text.replace(/¬\s*/g,'').match(/\p{L}+(?:-\p{L}+)*/gu)??[];

/** Every place of the Zarathustra witnesses whose words `classify` assigns a class: `{cite, forms: {form: class}}`. */
export function seedPlaces(classify=knowerForm){
  const witnesses=read(join(ZARATHUSTRA,'witnesses.json')),places=[];
  for(const {key} of witnesses.chapters){
    const chapter=read(join(ZARATHUSTRA,'witnesses',`${key}.json`));
    for(const [unit,,text] of chapter.units[witnesses.pivot]){
      const forms={};
      for(const word of wordsOf(text)){const kind=classify(word);if(kind)forms[word]=kind;}
      if(Object.keys(forms).length)places.push({cite:{w:'also-sprach-zarathustra',c:key,u:[unit]},forms});
    }
  }
  return places;
}

export const READING_SCHEMA='tos.bonsai.review.seed-reading.v1';
export const seedReading=()=>read(join(HERE,'seed-reading.json'));

/**
 * The Tree's structure map behind an address file, named by a work's siglum or the key of a print or a stratum
 * (`BA-1894`, `FW-1887`): the scan it reads, the page each unit of the edition starts on, in order, with the last page
 * of its series where the map gives one, and the units the file addresses. A stratum's edition has more units than
 * the stratum, and the next unit of the edition still ends the one before. Where a series comes in instalments, a unit
 * stands once for every run that carries it, and a unit begun in an earlier volume counts as addressed: the address is there.
 * A scan is one file, named by its SHA-256, or a set of page images, named by the SHA-256 of their inventory.
 */
export function mappedStarts(key){
  const {siglum,source,units}=read(join(KNOWER,'addresses',`${key}.json`)),map=read(join(ROOT,source.tree.path));
  const resumed=[];
  const starts=map.unit_starts?map.unit_starts.map(unit=>[`${siglum}-${unit.unit_key}`,unit.pdf_page])
    :map.series.flatMap(series=>{
      const key=unit=>[siglum,...(series.series_key==='main'?[]:[series.series_key]),unit].join('-'),runs=series.instalments??[series];
      return runs.flatMap(run=>{
        const inside=series.unit_starts.filter(unit=>!series.instalments||(unit.source_page>=run.start_page&&unit.source_page<=run.end_page)).map(unit=>[key(unit.unit_key),unit.source_page,run.end_page]);
        if(!run.resumes_unit_key)return inside;
        resumed.push(key(run.resumes_unit_key));
        return [[key(run.resumes_unit_key),run.start_page,run.end_page],...inside];
      });
    });
  const witness=map.scan_file??map.address_witness??map.witness;
  return {scan:witness.file_sha256??witness.file_ref?.replace('tos.file.sha256.','')??witness.inventory.sha256,starts,addressed:new Set([...units,...resumed])};
}

/**
 * Problems of the reading. A place names a word the criterion gathers, inside the pages that were read (one
 * range or several), and a unit that is addressed and can stand on that page: it starts there or before, and
 * the next one does not start earlier. A piece the edition leaves unnumbered has no unit and is named by its heading. The same word
 * on the same page is a second place only in another voice or quotation. `starts` gives a siglum's map, `sigla`
 * the works a quotation may come from.
 */
export function readingIssues(reading,{starts=mappedStarts,sigla=Object.keys(read(join(KNOWER,'oeuvre.json')).works)}={}){
  const problems=[],maps={},seen=new Set();
  if(reading?.schema!==READING_SCHEMA)problems.push(`schema is not ${READING_SCHEMA}`);
  for(const [siglum,witness] of Object.entries(reading?.witnesses??{})){
    maps[siglum]=starts(siglum);
    if(maps[siglum].scan!==(witness.scan_sha256??witness.inventory_sha256))problems.push(`${siglum}: read from another scan than the structure map's`);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(witness.read_on??''))problems.push(`${siglum}: the day of its reading is not named`);
  }
  for(const [index,place] of (reading?.places??[]).entries()){
    const at=`place ${index+1} (${place.unit??`${place.siglum} ${place.piece}`}, page ${place.page})`,witness=reading.witnesses?.[place.siglum];
    if(!witness){problems.push(`${at}: ${place.siglum} has no witness`);continue;}
    if(!pagesRead(witness).some(([from,to])=>place.page>=from&&place.page<=to))problems.push(`${at}: outside the pages read`);
    if(!place.words?.length)problems.push(`${at}: names no word`);
    for(const word of place.words??[])if(!knowerForm(word))problems.push(`${at}: ${word} is not gathered by the criterion`);
    if(!reading.senses?.[place.sense])problems.push(`${at}: sense ${place.sense}`);
    if(place.quotes&&!sigla.includes(place.quotes))problems.push(`${at}: quotes the unknown work ${place.quotes}`);
    if(place.voice&&!(place.voice.ru&&place.voice.en))problems.push(`${at}: the voice is not named in both languages`);
    const key=[place.unit??place.piece,place.page,place.sense,place.voice?.en,place.quotes,...place.words??[]].join('|');
    if(seen.has(key))problems.push(`${at}: listed twice`);
    seen.add(key);
    if(!place.unit===!place.piece){problems.push(`${at}: needs either a unit or the heading of an unnumbered piece`);continue;}
    if(place.piece)continue;
    const order=maps[place.siglum].starts,stands=([unit,from,to=Infinity],k)=>unit===place.unit&&from<=place.page&&place.page<=to&&!(order[k+1]?.[1]<place.page);
    if(!order.some(([unit])=>unit===place.unit)||maps[place.siglum].addressed?.has(place.unit)===false)problems.push(`${at}: the unit is not addressed`);
    else if(!order.some(stands))problems.push(`${at}: the unit does not stand on this page`);
  }
  return problems;
}

/** The ranges of pages a witness was read in. */
const pagesRead=({pages})=>typeof pages[0]==='number'?[pages]:pages;

/** How often each class of form stands in the places read of every work, by sense: `{siglum: {sense: {class: count}}}`. */
export function readingCounts(reading){
  const counts=Object.fromEntries(Object.keys(reading.witnesses).map(siglum=>[siglum,{}]));
  for(const {siglum,sense,words} of reading.places)for(const word of words){const row=(counts[siglum][sense]??={}),kind=knowerForm(word);row[kind]=(row[kind]??0)+1;}
  return counts;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const places=seedPlaces(),reading=seedReading();
  if(process.argv.includes('--json')){process.stdout.write(`${JSON.stringify({stands:places,read:reading.places},null,1)}\n`);process.exit(0);}
  console.log('Also sprach Zarathustra, from the text the stand keeps');
  const counts={};
  for(const place of places)for(const [form,kind] of Object.entries(place.forms))((counts[kind]??={})[form]??=0,counts[kind][form]++);
  for(const [kind,label] of Object.entries(FORM_CLASSES)){
    const forms=Object.entries(counts[kind]??{}).sort(([,a],[,b])=>b-a);
    console.log(`${label.en}: ${forms.length?forms.map(([form,count])=>`${form} ×${count}`).join(', '):'—'}`);
  }
  const chapters=[...new Set(places.map(place=>place.cite.c))];
  console.log(`${places.length} places in ${chapters.length} chapters${chapters.length?`: ${chapters.join(' ')}`:''}`);
  console.log('First editions the Tree maps, as read (seed-reading.json)');
  for(const [siglum,senses] of Object.entries(readingCounts(reading)))console.log(`${siglum}: ${Object.entries(senses).map(([sense,row])=>`${sense} ${Object.entries(row).map(([kind,count])=>`${kind} ${count}`).join(', ')}`).join('; ')||'none of the words'}`);
  const problems=readingIssues(reading);
  for(const problem of problems)console.log(`problem: ${problem}`);
  process.exit(problems.length?1:0);
}
