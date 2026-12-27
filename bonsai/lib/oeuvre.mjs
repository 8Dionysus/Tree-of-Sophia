// The oeuvre of one author: the foundation of a core of a thought (bonsai/CORE.md, "A core of a thought").
//
// `oeuvre.json` (tos.bonsai.oeuvre.v1) holds everything one author wrote as a reference edition divides it:
// its contents in the edition's own order and categories, the works, the notebook groups of the papers
// left behind, and the rings the edition keeps apart (letters) or does not hold (early writings), each
// addressed by the edition's own sigla. A siglum is a locator: the module holds no text. Branches group
// the works and the notebook groups; a branch states its basis.
//
// `addresses/<siglum>.json` (tos.bonsai.oeuvre.addresses.v1) lists the units of one work or notebook group
// in their order, with where they were read: a page observed with its digest, or a record of the Tree (a
// structure map of a witness the Tree holds) with its digest, the witness's edition and item, what the list
// covers, the numbers it skips and the record's review. A work or group without such a file has its address space open, and the
// oeuvre says so rather than inventing one.
//
// A work's `witness` says what the Tree holds of it, from the stand's first-edition route (TOS-D-0106):
// `mapped` (a first edition whose structure map gives the addresses), `stand` (a first edition another stand
// keeps whole, chapter by chapter), `held` (a first edition held without a structure map), `later` (only a
// later edition held, which gives no addresses) or `open` (an open witness found and not yet acquired).
// Whether an edition is the first is read from the Tree's claim of the work's first publication. Where that
// claim names the first print in words alone, `title_page` names the edition's own claim of its title-page
// year, by which the stand matched the two.
//
// A work the author joined from books printed apart (Menschliches II) lists them as `parts`, each with a
// siglum of its own (`MA-II-VM`), its Tree work, witness, dating and address file; the whole then has none.
//
// A work that first came out in parts (the lectures in the issues of a journal, the five prefaces one by one)
// lists the editions that printed them as `prints` (TOS-D-0114). A print is named by its year and has its own
// witness, dating and address file (`addresses/<siglum>-<id>.json`). The work then has a dating, the span from the
// first print to the last, and no witness or address file beside its prints.
//
// Parts a later edition printed first (the fifth book, the preface and the songs of Die fröhliche
// Wissenschaft, 1887) are the work's `strata`. A stratum has its own witness, dating and address file
// (`addresses/<siglum>-<id>.json`), and its witness cites the edition's own claim of the parts it printed
// first (TOS-D-0111). A unit has one first print, so it stands in one list only.
//
// `oeuvreIssues` checks the module against itself, its address files, the stand's chronology and the graft
// map: every entry of the edition's contents placed exactly once, every placed entry in the contents,
// every branch, category, dating and Tree work the entries name present.

import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

export const OEUVRE_SCHEMA='tos.bonsai.oeuvre.v1';
export const ADDRESSES_SCHEMA='tos.bonsai.oeuvre.addresses.v1';
/** What a category of the edition holds: works, notebook groups, or a ring the stand keeps apart. */
export const HOLDS=Object.freeze(['works','groups','ring']);
/** A ring is declared (its entries named, not yet planted), a gap (the edition does not hold it) or excluded (with its reason). */
export const RING_STATES=Object.freeze(['declared','gap','excluded']);
/** What the Tree holds of a work, from the first-edition route. */
export const WITNESS_STATES=Object.freeze(['mapped','stand','held','later','open']);
/** What an address file read from a structure map lists: the numbered units only, the units under a printed number or title, or every unit. */
export const COVERS=Object.freeze(['numbered','headed','all']);
const SIGLUM=/^[A-Z][A-Za-z]*(?:-[A-Z][A-Za-z]*)*$/;
const GROUP=/^NF-(\d{4}),(\d{1,2})$/;
const ENTRY=/^[A-Z][A-Za-z]*(?:-[A-Za-z0-9]+)*(?:,\d{1,2})?$/;
const ID=/^[a-z0-9]+(?:[-.][a-z0-9]+)*$/;
/** A print and a stratum are named by the year they came out. */
const YEAR=/^\d{4}[a-z]?$/;
const DATE=/^\d{4}-\d{2}-\d{2}$/;
const SHA256=/^[0-9a-f]{64}$/;
const REVISION=/^[0-9a-f]{40}$/;
const EDITION=/^tos\.edition\.[a-z0-9]+(?:[-.][a-z0-9]+)*$/;
const ITEM=/^tos\.item\.[a-z0-9]+(?:[-.][a-z0-9]+)*$/;
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const text=value=>typeof value==='string'&&value.trim().length>0;
const bilingual=value=>object(value)&&text(value.ru)&&text(value.en);

/** The notebook group a key names: `{year, group}`, or null. */
export function groupOf(key){
  const match=GROUP.exec(key??'');
  return match?{year:Number(match[1]),group:Number(match[2])}:null;
}

/** The fragment number a unit of a notebook group names (`NF-1881,11[141]` → 141), or null for its header. */
export function fragmentNumber(group,unit){
  if(!unit.startsWith(`${group}[`)||!unit.endsWith(']'))return null;
  const inner=unit.slice(group.length+1,-1);
  return /^\d+$/.test(inner)?Number(inner):null;
}

/** Where the edition opens a unit: the locator with its siglum in place. */
export const locate=(oeuvre,siglum)=>oeuvre.edition.locator.replace('{siglum}',siglum);

/** The key of the address file of a print or a stratum: the work's siglum and the year that names it. */
export const yearKey=(siglum,item)=>`${siglum}-${item?.id}`;

/** Problems of one address file; `kind`, `siglum`, `print` and `stratum` say what the oeuvre expects it to list. */
export function addressesIssues(file,{siglum,kind,print,stratum}){
  if(!object(file))return ['not an object'];
  const problems=[];
  if(file.schema!==ADDRESSES_SCHEMA)problems.push('schema');
  if(file.siglum!==siglum)problems.push(`siglum ${file.siglum} is not ${siglum}`);
  if(file.print!==print)problems.push(`print ${file.print} is not ${print}`);
  if(file.stratum!==stratum)problems.push(`stratum ${file.stratum} is not ${stratum}`);
  if(file.kind!==kind)problems.push(`kind ${file.kind} is not ${kind}`);
  const source=file.source;
  const observed=object(source)&&/^https?:\/\//.test(source.url??'')&&DATE.test(source.observed??'')&&SHA256.test(source.sha256??'')&&Number.isInteger(source.bytes);
  const tree=object(source?.tree)?source.tree:null;
  if(!observed&&!tree)problems.push('source: needs url, observed date, sha256 and bytes of the observed page, or the Tree record it is read from');
  if(tree){
    if(!ID.test(tree.record??'')||!tree.record.startsWith('tos.')||!/^ToS\/\S+\.json$/.test(tree.path??'')||!SHA256.test(tree.sha256??'')||!REVISION.test(tree.revision??''))problems.push('source: the Tree record needs its id, path, sha256 and the Tree revision it was read at');
    const witness=file.witness;
    if(!object(witness)||!EDITION.test(witness.edition??'')||!ITEM.test(witness.item??'')||typeof witness.first!=='boolean')problems.push('witness: needs its edition, its item and whether the edition is the first');
    if(!text(witness?.claim)||!witness.claim.startsWith('tos.claim.')||!text(witness.epistemic_status)||!text(witness.review_status))problems.push('witness: needs its first-publication claim and its epistemic and review status');
    if(!COVERS.includes(file.covers))problems.push(`covers ${file.covers}`);
    if(!object(file.review)||!text(file.review.authority)||typeof file.review.human!=='boolean')problems.push('review: needs the authority of the record and whether a person reviewed it');
  }
  if(file.header!==undefined&&!(object(file.header)&&text(file.header.text)&&text(file.header.unit)))problems.push('header: needs its unit and text');
  if(file.title_page!==undefined&&!(object(file.title_page)&&text(file.title_page.text)&&text(file.title_page.unit)))problems.push('title page: needs its unit and text');
  const units=Array.isArray(file.units)?file.units:[];
  if(!units.length)problems.push('units: none');
  const seen=new Set();let last=0;
  for(const unit of units){
    if(!text(unit)){problems.push('units: an empty unit');continue;}
    if(seen.has(unit))problems.push(`units: ${unit} twice`);seen.add(unit);
    if(kind==='work'&&!unit.startsWith(`${siglum}-`))problems.push(`units: ${unit} is not a unit of ${siglum}`);
    if(kind==='group'){
      const number=fragmentNumber(siglum,unit);
      if(number===null)problems.push(`units: ${unit} is not a fragment of ${siglum}`);
      else{if(number<=last)problems.push(`units: ${unit} breaks the edition's order`);last=number;}
    }
  }
  for(const key of ['header','title_page'])if(object(file[key])&&text(file[key].unit)&&seen.has(file[key].unit))problems.push(`${key}: ${file[key].unit} is listed among the units`);
  // A gap in the map does not establish whether the missing label occurs in this item.
  if(file.skipped!==undefined){
    if(!Array.isArray(file.skipped)||!file.skipped.length)problems.push('skipped: a list of units, or absent');
    else for(const unit of file.skipped)if(!text(unit)||!unit.startsWith(`${siglum}-`)||seen.has(unit))problems.push(`skipped: ${unit} is not a unit of ${siglum} left out of the list`);
  }
  return problems;
}

/** Problems of a work's witness; `addresses` is the work's address path and `file` its loaded address file. */
export function witnessIssues(witness,{addresses,file}={}){
  if(!object(witness))return ['not an object'];
  const problems=[],state=witness.state;
  if(!WITNESS_STATES.includes(state))return [`state ${state}`];
  if(state!=='open'){
    if(!EDITION.test(witness.edition??''))problems.push('edition');
    if(typeof witness.first!=='boolean')problems.push('whether the edition is the first');
    if(!text(witness.claim)||!witness.claim.startsWith('tos.claim.'))problems.push('the claim of first publication it is read from');
  }
  if(witness.title_page!==undefined&&(witness.first!==true||!text(witness.title_page)||!witness.title_page.startsWith('tos.claim.edition.')))problems.push('a title page names the claim by which a first edition was matched');
  if(['mapped','held'].includes(state)&&witness.first!==true)problems.push(`a ${state} witness is a first edition`);
  if(state==='later'&&witness.first!==false)problems.push('a later witness is not a first edition');
  if(state==='mapped'){
    if(addresses===undefined)problems.push('a mapped witness gives the addresses');
    else if(file&&file.witness?.edition!==witness.edition)problems.push(`the addresses are read from ${file.witness?.edition}`);
    else if(file&&file.witness?.claim!==witness.claim)problems.push('the addresses cite another first-publication claim');
  }else if(addresses!==undefined)problems.push(`a ${state} witness gives no addresses`);
  if(state==='stand'&&(!ID.test(witness.stand??'')||!text(witness.part)||!Number.isInteger(witness.chapters)||witness.chapters<1))problems.push('a stand witness names its stand, its part and the part’s chapters');
  if(state==='open'&&(!/^https:\/\//.test(witness.url??'')||!text(witness.label)||!text(witness.discovery)))problems.push('an open witness needs its url, its label and the discovery that found it');
  return problems;
}

/**
 * Problems of an oeuvre. `addresses` maps a siglum to its loaded address file, `chronology` is the stand's
 * chronology and `identities` its graft map; each adds the checks that need it where given.
 */
export function oeuvreIssues(module,{addresses={},chronology=null,identities=null}={}){
  if(!object(module))return ['not an object'];
  const problems=[];
  if(module.schema!==OEUVRE_SCHEMA)problems.push('schema');
  if(!ID.test(module.author??''))problems.push('author');
  if(!bilingual(module.posture))problems.push('posture: needs ru and en');
  if(!DATE.test(module.checked??''))problems.push('checked: needs a date');
  if(identities&&!identities.agents?.[module.author])problems.push(`author ${module.author}: not in the graft map`);
  const situations=chronology?.situations??null;
  const dated=(at,key)=>{if(situations&&!situations[key])problems.push(`${at}: dating ${key} is not a situation of the chronology`);};

  const edition=module.edition;
  if(!object(edition)||!ID.test(edition.id??'')||!text(edition.title)||!bilingual(edition.responsibility))problems.push('edition: needs id, title and responsibility');
  if(!/^https:\/\/\S*\{siglum\}/.test(edition?.locator??''))problems.push('edition: locator needs https and {siglum}');
  if(!object(edition?.rights)||!text(edition.rights.ref)||edition.rights.posture!=='locator-only'||!bilingual(edition.rights.note))problems.push('edition: rights need their record, the locator-only posture and a note');
  const contents=edition?.contents;
  if(!object(contents)||!object(contents.source)||!/^https?:\/\//.test(contents.source.url??'')||!DATE.test(contents.source.observed??'')||!SHA256.test(contents.source.sha256??''))problems.push('edition: contents need their observed source');
  const entries=Array.isArray(contents?.entries)?contents.entries:[];
  if(!entries.length)problems.push('edition: contents list no entries');

  const categories=object(module.categories)?module.categories:{};
  for(const [id,category] of Object.entries(categories)){
    if(!ID.test(id))problems.push(`category ${id}: id`);
    if(!bilingual(category?.label))problems.push(`category ${id}: label needs ru and en`);
    if(!HOLDS.includes(category?.holds))problems.push(`category ${id}: holds ${category?.holds}`);
    if(!text(category?.edition_label))problems.push(`category ${id}: the edition's own label`);
  }
  const listed=new Map();
  for(const entry of entries){
    if(!ENTRY.test(entry?.siglum??''))problems.push(`contents: siglum ${entry?.siglum}`);
    if(listed.has(entry?.siglum))problems.push(`contents: ${entry.siglum} twice`);
    if(!categories[entry?.category])problems.push(`contents: ${entry?.siglum} in unknown category ${entry?.category}`);
    if(!text(entry?.label))problems.push(`contents: ${entry?.siglum} has no label`);
    listed.set(entry?.siglum,entry?.category);
  }

  const branches=object(module.branches)?module.branches:{},orders=new Set();
  for(const [id,branch] of Object.entries(branches)){
    if(!ID.test(id))problems.push(`branch ${id}: id`);
    if(!Number.isInteger(branch?.order)||orders.has(branch.order))problems.push(`branch ${id}: order`);orders.add(branch?.order);
    if(!bilingual(branch?.label))problems.push(`branch ${id}: label needs ru and en`);
    if(!bilingual(branch?.basis))problems.push(`branch ${id}: basis needs ru and en`);
    const [from,to]=Array.isArray(branch?.years)?branch.years:[];
    if(!Number.isInteger(from)||!Number.isInteger(to)||from>to)problems.push(`branch ${id}: years`);
  }

  // Every entry of the edition's contents is placed once, as a work, a notebook group or in a ring; nothing else is placed.
  const placed=new Map();
  const place=(siglum,where)=>{
    if(placed.has(siglum))problems.push(`${siglum}: placed as ${placed.get(siglum)} and as ${where}`);placed.set(siglum,where);
    if(!listed.has(siglum))problems.push(`${siglum}: not in the edition's contents`);
  };
  const addressFile=(at,key,path,expected)=>{
    if(path===undefined)return;
    if(path!==`addresses/${key}.json`){problems.push(`${at}: addresses ${path} is not addresses/${key}.json`);return;}
    if(!addresses[key]){problems.push(`${at}: addresses ${path} not loaded`);return;}
    for(const issue of addressesIssues(addresses[key],{siglum:key,...expected}))problems.push(`${at}: addresses: ${issue}`);
  };

  // What the Tree holds of a work, of a part, of a print or of a stratum: its witness, addresses and dating.
  const held=(at,key,item,expected)=>{
    addressFile(at,key,item?.addresses,expected);
    if(item?.witness!==undefined)for(const issue of witnessIssues(item.witness,{addresses:item.addresses,file:addresses[key]}))problems.push(`${at}: witness: ${issue}`);
    // The first-edition route (TOS-D-0106): an address read from a witness of the Tree is read from a first edition.
    const file=addresses[key];
    if(file?.source?.tree&&file.witness?.first!==true)problems.push(`${at}: addresses: ${file.witness?.edition} is not a first edition`);
    if(item?.dating!==undefined)dated(at,item.dating);
  };
  // The prints of a work that first came out in parts, or its strata: each named by its year, with a witness, a dating and
  // units of its own. A unit has one first print, so none is in `printed`, the units listed before, already.
  const pieces=(at,siglum,items,kind,claim,cites,printed)=>{
    const years=new Set();
    for(const item of items){
      const here=`${at}: ${kind} ${item?.id}`,key=yearKey(siglum,item);
      if(!YEAR.test(item?.id??'')||years.has(item.id))problems.push(`${here}: id`);years.add(item?.id);
      if(!bilingual(item?.label))problems.push(`${here}: label needs ru and en`);
      if(!object(item?.witness))problems.push(`${here}: needs its witness`);
      else if(item.witness.claim!==undefined&&!`${item.witness.claim}`.startsWith(claim))problems.push(`${here}: witness: ${cites}`);
      if(!text(item?.dating))problems.push(`${here}: needs its dating`);
      held(here,key,item,{siglum,kind:'work',[kind]:item?.id});
      for(const unit of addresses[key]?.units??[]){if(printed.has(unit))problems.push(`${here}: ${unit} already has a first print`);printed.add(unit);}
    }
  };
  // A work, and a part that is a book of its own, also names its work in the graft map.
  const holding=(at,siglum,item)=>{
    if(!ID.test(item?.work??''))problems.push(`${at}: names no work of the graft map`);
    else if(identities&&!identities.works?.[item.work])problems.push(`${at}: work ${item.work} is not in the graft map`);
    held(at,siglum,item,{kind:'work'});
    if(item?.prints===undefined)return;
    if(!Array.isArray(item.prints)||!item.prints.length)problems.push(`${at}: prints: a list, or absent`);
    else pieces(at,siglum,item.prints,'print','tos.claim.work.','a print cites the claim of the work’s first publication',new Set());
    for(const key of ['witness','addresses'])if(item[key]!==undefined)problems.push(`${at}: ${key} beside prints that have their own`);
    if(!text(item.dating))problems.push(`${at}: needs the dating of its prints together`);
  };

  const works=object(module.works)?module.works:{};
  for(const [siglum,work] of Object.entries(works)){
    const at=`work ${siglum}`;
    if(!SIGLUM.test(siglum))problems.push(`${at}: siglum`);
    place(siglum,'work');
    if(categories[work?.category]?.holds!=='works')problems.push(`${at}: category ${work?.category} holds no works`);
    else if(listed.has(siglum)&&listed.get(siglum)!==work.category)problems.push(`${at}: the edition lists it under ${listed.get(siglum)}`);
    if(!branches[work?.branch])problems.push(`${at}: unknown branch ${work?.branch}`);
    if(!bilingual(work?.title)||!text(work?.title?.de))problems.push(`${at}: title needs de, ru and en`);
    if(!bilingual(work?.placement))problems.push(`${at}: placement needs ru and en`);
    for(const part of work?.parts??[]){
      if(!text(part?.prefix)||!part.prefix.startsWith(`${siglum}-`))problems.push(`${at}: part prefix ${part?.prefix}`);
      if(!bilingual(part?.title)||!text(part?.title?.de))problems.push(`${at}: part ${part?.prefix} title needs de, ru and en`);
      const units=addresses[siglum]?.units;
      if(units&&!units.some(unit=>unit.startsWith(`${part.prefix}-`)))problems.push(`${at}: part ${part.prefix} has no unit`);
      if(part?.work!==undefined)holding(`${at}: part ${part.prefix}`,part.prefix,part);
    }
    // A part that is a book of its own answers for itself, and the whole then holds nothing beside it.
    if((work?.parts??[]).some(part=>part?.work!==undefined))for(const key of ['witness','addresses','dating','prints'])if(work[key]!==undefined)problems.push(`${at}: ${key} beside parts that are books of their own`);
    // A stratum lists no unit that the work's own first edition, one of its prints or another stratum lists.
    const printed=new Set(addressKeys(siglum,{...work,parts:[],strata:[]}).flatMap(key=>addresses[key]?.units??[]));
    pieces(at,siglum,work?.strata??[],'stratum','tos.claim.edition.','a stratum cites its edition\'s claim of the parts it printed first',printed);
    holding(at,siglum,work);
  }

  const groups=object(module.nachlass)?module.nachlass:{};
  for(const [key,group] of Object.entries(groups)){
    const at=`group ${key}`,parsed=groupOf(key);
    if(!parsed){problems.push(`${at}: key`);continue;}
    place(key,'notebook group');
    if(categories[listed.get(key)]?.holds!=='groups')problems.push(`${at}: the edition does not list it among the notebook groups`);
    if(group?.year!==parsed.year||group?.group!==parsed.group)problems.push(`${at}: year and group disagree with the key`);
    const branch=branches[group?.branch];
    if(!branch)problems.push(`${at}: unknown branch ${group?.branch}`);
    else if(Array.isArray(branch.years)&&(parsed.year<branch.years[0]||parsed.year>branch.years[1]))problems.push(`${at}: ${parsed.year} lies outside its branch`);
    if(!text(group?.dating))problems.push(`${at}: needs its dating`);else dated(at,group.dating);
    addressFile(at,key,group?.addresses,{kind:'group'});
  }

  const rings=object(module.rings)?module.rings:{};
  for(const [id,ring] of Object.entries(rings)){
    const at=`ring ${id}`;
    if(!ID.test(id))problems.push(`${at}: id`);
    if(!RING_STATES.includes(ring?.state))problems.push(`${at}: state ${ring?.state}`);
    if(!bilingual(ring?.label)||!bilingual(ring?.note))problems.push(`${at}: label and note need ru and en`);
    if(ring?.category!==undefined&&categories[ring.category]?.holds!=='ring')problems.push(`${at}: category ${ring.category} holds no ring`);
    if(ring?.state!=='declared'&&(ring?.sigla??[]).length)problems.push(`${at}: only a declared ring names sigla`);
    for(const siglum of ring?.sigla??[]){
      place(siglum,`ring ${id}`);
      if(ring.category&&listed.has(siglum)&&listed.get(siglum)!==ring.category)problems.push(`${at}: the edition lists ${siglum} under ${listed.get(siglum)}`);
    }
  }
  for(const siglum of listed.keys())if(!placed.has(siglum))problems.push(`${siglum}: in the edition's contents and placed nowhere`);
  return problems;
}

/** The keys of every address file a work can have: its own, those of its prints and strata, and those of its parts. */
export const addressKeys=(siglum,work)=>[
  siglum,
  ...(work?.prints??[]).map(print=>yearKey(siglum,print)),
  ...(work?.strata??[]).map(stratum=>yearKey(siglum,stratum)),
  ...(work?.parts??[]).flatMap(part=>addressKeys(part?.prefix,part)),
];

/** The address files an oeuvre names, loaded from the bonsai's home; a missing file stays absent and the check reports it. */
export function loadAddresses(home,module){
  const files={};
  const read=(siglum,path)=>{if(typeof path==='string'&&existsSync(join(home,path)))files[siglum]=JSON.parse(readFileSync(join(home,path),'utf8'));};
  const load=(siglum,item)=>{
    read(siglum,item?.addresses);
    for(const piece of [...item?.prints??[],...item?.strata??[]])read(yearKey(siglum,piece),piece?.addresses);
    for(const part of item?.parts??[])load(part?.prefix,part);
  };
  for(const [siglum,work] of Object.entries(module?.works??{}))load(siglum,work);
  for(const [key,group] of Object.entries(module?.nachlass??{}))read(key,group?.addresses);
  return files;
}

/** How much of the oeuvre's address space is observed: works (whole, by their parts or prints and with their strata) and groups with their units listed, and the units. */
export function addressCoverage(module,addresses){
  const count=(entries)=>{
    const all=Object.entries(entries??{}).map(([siglum,entry])=>addressKeys(siglum,entry).filter(key=>addresses[key]));
    return {all:all.length,observed:all.filter(keys=>keys.length).length,units:all.flat().reduce((sum,key)=>sum+addresses[key].units.length,0)};
  };
  return {works:count(module?.works),groups:count(module?.nachlass)};
}
