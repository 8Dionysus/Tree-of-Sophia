// Whether a stand's bonsai is ready for the canon forms (TOS-D-0090): «канон начинается с канона». Every field the
// bonsai completes for a proposal — the work and its author, the witness with its licence and text revision, the
// human locator of a place, the original's text — must already stand in the bonsai or be made by one command. This
// report lists each gap with the command or the file that fills it; `locators` builds the one module a stand needs
// from the public corpus it already reads.
//
//   node bonsai/lib/cli.mjs canon-ready <stand> [--json]
//   node bonsai/lib/cli.mjs locators <stand> [--write] [--corpus <dir>]

import {join} from 'node:path';
import {citeEnd} from './canon-forms.mjs';
import {corpusReader} from './corpus-align.mjs';
import {formContext} from './apply-accepted.mjs';
import {corpusOnDisk,loadBonsai} from './graft.mjs';

export const LOCATORS_SCHEMA='tos.bonsai.locators.v1';
// "Unit 59" numbers an edition's chunk, not a place of the work (corpus-align.mjs): it is no locator.
const textual=reference=>typeof reference==='string'&&reference.trim()!==''&&!/^Unit \d+$/.test(reference);

/** The corpus units a stand's readings cite: a link's end lies in one of them (accepted-links.mjs), so only they need a locator. */
export function readingUnits(collection){
  const units=new Set();
  for(const passage of collection?.passages??[])
    for(const cite of [...(passage.body?.cite??[]),...(passage.readingSteps??[]).flatMap(step=>step.body?.cite??[])])
      if(Array.isArray(cite.u))for(const unit of cite.u)units.add(unit);
  return units;
}

/**
 * The human locators of the units the stand's readings cite in each work's original, from the corpus:
 * `{w: {version, revision, units: {unit: reference}}}`. A unit without a textual reference is left out; its places
 * stay without a locator until a reading names one.
 */
export function buildLocators(alignment,read,collection){
  const works={},cited=readingUnits(collection);
  for(const [w,work] of Object.entries(alignment?.works??{}).sort(([a],[b])=>a.localeCompare(b))){
    const version=read(work.documentId)?.versions.find(item=>item.id===work.original?.versionId);
    if(!version)continue;
    const units=Object.fromEntries(version.units.filter(unit=>cited.has(unit.id)&&textual(unit.reference)).map(unit=>[unit.id,unit.reference.trim()]));
    if(Object.keys(units).length)works[w]={version:version.id,revision:version.revision??work.original.revision??null,units};
  }
  return {schema:LOCATORS_SCHEMA,posture:{
    ru:'Человеческие локаторы мест подлинника (страница Стефана, Беккера, книга и строки, параграф) для единиц корпуса, которые цитируют чтения стенда: конец связи лежит в одной из них. Собраны из публичного корпуса командой `node bonsai/lib/cli.mjs locators <стенд> --write`; канонические формы предложений берут отсюда локатор места, которого нет в подписи чтения.',
    en:'The human locators of the original\'s places (a Stephanus or Bekker number, a book and lines, a section) for the corpus units the stand\'s readings cite: a link\'s end lies in one of them. Gathered from the public corpus by `node bonsai/lib/cli.mjs locators <stand> --write`; the canon forms of proposals take a place\'s locator from here where no reading\'s label gives it.'},works};
}

/** A locators module in one stable layout: one work a line. */
export function formatLocators(module){
  const works=Object.entries(module.works).map(([w,value])=>`  ${JSON.stringify(w)}: ${JSON.stringify(value)}`);
  return `{\n "schema": ${JSON.stringify(module.schema)},\n "posture": ${JSON.stringify(module.posture)},\n "works": {\n${works.join(',\n')}\n }\n}\n`;
}

/**
 * The readiness of a stand for the link form: each work the stand cites, and each link it holds, with every field
 * the bonsai cannot complete. `{works, links, corpus, gaps}`; a gap names its field, what is wrong and how to fill it.
 */
export function canonReady(root,stand){
  const ctx=formContext(root,stand),{manifest}=loadBonsai(root,stand);
  const corpus=ctx.alignment?corpusOnDisk(root):'not needed';
  const gaps=[],works=new Map();
  const fill={
    work:'name the work and its author in collection.json entities (kind "work", its author an entity of kind "author")',
    witness:'give the work\'s original witness with its label, licence and revision in alignment.json (align-corpus) or in fragments.json works',
    locator:manifest.modules?.some(item=>item.id==='locators')?'run `node bonsai/lib/cli.mjs locators '+stand+' --write` with the corpus at hand':'add the locators module: `node bonsai/lib/cli.mjs locators '+stand+' --write`',
    readings:'cite the place from a reading of collection.json',
    text:'fetch the corpus: `node bonsai/lib/layers.mjs fetch access/public-corpus`',
  };
  // Every place the stand already links is a place an agent may propose from: each must be citable.
  const places=new Map();
  const objects=loadBonsai(root,stand).modules.objects;
  for(const link of objects?.links??[])for(const place of [link.from,link.to])places.set(JSON.stringify(place),place);
  for(const passage of ctx.collection?.passages??[])for(const place of passage.body?.cite??[])places.set(JSON.stringify(place),place);
  const textless=new Set();
  for(const place of places.values()){
    const {missing}=citeEnd(place,ctx);
    const work=works.get(place.w)??{work:place.w,places:0,ready:0,missing:{}};works.set(place.w,work);
    work.places++;
    const real=missing.filter(item=>!(item.field==='text'&&corpus!=='present'));
    if(corpus!=='present'&&place.loc===undefined)textless.add(place.w);
    if(!real.length)work.ready++;
    for(const item of real)work.missing[item.field]=(work.missing[item.field]??0)+1;
  }
  for(const work of works.values())for(const [field,count] of Object.entries(work.missing))
    gaps.push({work:work.work,field,places:count,fill:fill[field]});
  if(textless.size)gaps.push({work:'*',field:'text',places:null,works:textless.size,fill:`${fill.text} (the quotations of ${textless.size} works of the corpus cannot be checked without it)`});
  const list=[...works.values()].sort((a,b)=>a.work.localeCompare(b.work));
  return {stand,corpus,places:places.size,ready:list.reduce((sum,work)=>sum+work.ready,0),works:list,gaps};
}

/** The readiness as lines for a person. */
export function readyLines(report){
  const lines=[`${report.stand}: ${report.ready} of ${report.places} places are ready for the link form; corpus: ${report.corpus}`];
  if(!report.gaps.length)lines.push('  no gaps');
  for(const gap of report.gaps)lines.push(`  ${gap.work} · ${gap.field}${gap.places?`: ${gap.places} place${gap.places===1?'':'s'}`:''} — ${gap.fill}`);
  return lines;
}

export const readerOf=(root,dir='access/web/public/public-corpus')=>corpusReader(join(root,dir));
