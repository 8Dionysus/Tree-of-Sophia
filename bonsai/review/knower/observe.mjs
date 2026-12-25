#!/usr/bin/env node
// Observe the contents of the reference edition the Knower bonsai addresses Nietzsche by.
//
//   node bonsai/review/knower/observe.mjs contents <saved-page.html> --url <url> --observed <YYYY-MM-DD>
//
// Reads a saved copy of the eKGWB contents page (https://www.nietzschesource.org/eKGWB/index, which the
// site's robots.txt leaves open) and writes bonsai/review/knower/edition-contents.json: every entry the
// page lists, in its order, with the edition's own category and label, and the page's URL, date, digest
// and size. Only sigla, categories and labels are kept; the page carries no text of the works.
//
// The pages under /texts/ hold the texts and the robots.txt of the site closes them to automated
// readers; this script reads none of them. A unit's address space comes from another route (see
// README.md in this folder).

import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE=dirname(fileURLToPath(import.meta.url));
export const CONTENTS_PATH=join(HERE,'edition-contents.json');
export const CONTENTS_SCHEMA='tos.bonsai.knower.edition-contents.v1';

const ENTITIES={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
const unescape=value=>value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(whole,name)=>name[0]==='#'
  ?String.fromCodePoint(name[1].toLowerCase()==='x'?parseInt(name.slice(2),16):Number(name.slice(1)))
  :ENTITIES[name.toLowerCase()]??whole);
const plain=html=>unescape(html.replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();

/**
 * The entries of the contents page in order: `{siglum, category, label}`, the category being the label of
 * the nearest category heading before the entry. A siglum the page lists twice is kept once, where it first stands.
 */
export function readContents(html){
  // A category heading is an <li class="category"> whose first link, going nowhere, carries its label.
  const marks=[...html.matchAll(/<li[^>]*class="category[^"]*"[^>]*>\s*<a href="javascript:;">([^<]+)<\/a>/g)].map(match=>({at:match.index,label:plain(match[1])}));
  const entries=[],seen=new Set();
  for(const match of html.matchAll(/<a[^>]*href="\/texts\/eKGWB\/([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)){
    const siglum=decodeURIComponent(match[1]);
    if(seen.has(siglum))continue;seen.add(siglum);
    const category=marks.filter(mark=>mark.at<match.index).at(-1)?.label??null;
    entries.push({siglum,category,label:plain(match[2])});
  }
  return entries;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [command,file,...rest]=process.argv.slice(2);
  const option=name=>{const index=rest.indexOf(name);return index>=0?rest[index+1]:null;};
  if(command!=='contents'||!file||!option('--url')||!/^\d{4}-\d{2}-\d{2}$/.test(option('--observed')??'')){
    console.error('usage: observe.mjs contents <saved-page.html> --url <url> --observed <YYYY-MM-DD>');process.exit(2);
  }
  const bytes=readFileSync(file),entries=readContents(bytes.toString('utf8'));
  if(!entries.length||entries.some(entry=>!entry.category)){console.error('the page lists no entries, or an entry under no category');process.exit(1);}
  const out={schema:CONTENTS_SCHEMA,source:{url:option('--url'),observed:option('--observed'),sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length},entries};
  writeFileSync(CONTENTS_PATH,`${JSON.stringify(out,null,1)}\n`);
  const counts=Object.entries(Object.groupBy(entries,entry=>entry.category)).map(([category,list])=>`${category} ${list.length}`).join(', ');
  console.log(`${entries.length} entries: ${counts}`);
}
