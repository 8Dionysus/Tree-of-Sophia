#!/usr/bin/env node
// Gather the seed of the Knower's core: the places where the thought's words stand.
//
//   node bonsai/review/knower/seed.mjs [--json]
//
// Reads the German witnesses the bonsai stands already keep (for now the Zarathustra stand's first
// editions, bonsai/zarathustra/witnesses/) and lists every unit where a word belongs to a class of form
// that forms.mjs names, as a citation the stands already resolve ({w, c, u}). The seed is a reading list,
// not the core: each place is opened and read before anything is drawn from it. It writes nothing.
//
// A word is read as the witness writes it, old spelling kept ("Erkenntniss"); a word broken across a
// line ("Er¬\nkennenden") is joined first, and a hyphenated compound ("Rein-Erkennenden") stays one word.

import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {FORM_CLASSES,knowerForm} from './forms.mjs';

const HERE=dirname(fileURLToPath(import.meta.url));
const ZARATHUSTRA=join(HERE,'..','..','zarathustra');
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

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const places=seedPlaces();
  if(process.argv.includes('--json')){process.stdout.write(`${JSON.stringify(places,null,1)}\n`);process.exit(0);}
  const counts={};
  for(const place of places)for(const [form,kind] of Object.entries(place.forms))((counts[kind]??={})[form]??=0,counts[kind][form]++);
  for(const [kind,label] of Object.entries(FORM_CLASSES)){
    const forms=Object.entries(counts[kind]??{}).sort(([,a],[,b])=>b-a);
    console.log(`${label.en}: ${forms.length?forms.map(([form,count])=>`${form} ×${count}`).join(', '):'—'}`);
  }
  const chapters=[...new Set(places.map(place=>place.cite.c))];
  console.log(`${places.length} places in ${chapters.length} chapters${chapters.length?`: ${chapters.join(' ')}`:''}`);
}
