// The places of works a stand cites beyond its own witnesses, and the alignment
// of the corpus works it cites.
//
// `fragments.json` (tos.bonsai.fragments.v1) holds the exact text of each
// cited place of a work that is neither one of the stand's witnesses nor in the
// public corpus: an aphorism, a proposition, a section, a fragment of a lost
// work. Every witness of such a work names its edition, the URL its text was
// taken from, its licence and attribution, and the basis on which the stand may
// show it: public domain, public domain with a licence of the digital copy, or a
// short quotation under the quotation right of a protected work. A protected
// work the stand cannot quote exactly is cited by its locator only.
//
// `alignment.json` (tos.bonsai.corpus-alignment.v1) holds, for each cited unit
// of an original in the public corpus, its counterparts in the corpus
// translations and the sentence pairs inside them, made by align.mjs: unit ids
// and offsets only, never text.

export const FRAGMENTS_SCHEMA='tos.bonsai.fragments.v1';
export const CORPUS_ALIGNMENT_SCHEMA='tos.bonsai.corpus-alignment.v1';
export const TRANSLATION_SCOPES_SCHEMA='tos.bonsai.translation-scopes.v1';
const httpsPage=value=>{
  if(typeof value!=='string'||value!==value.trim())return false;
  try{const url=new URL(value);return url.protocol==='https:'&&!!url.hostname;}catch{return false;}
};
/** Optional evidence for refining a local reference by sentences. */
export function validLocalSentenceOptions(pair){
  const {sentenceAnchors,precedingTranslationSentences,sourceClauseStarts,targetClauseStarts,verifiedTargetSentenceBreaks}=pair;
  if(precedingTranslationSentences!==undefined&&
    (!Number.isInteger(precedingTranslationSentences)||precedingTranslationSentences<1||precedingTranslationSentences>3||!sentenceAnchors))return false;
  const keywords=words=>Array.isArray(words)&&words.length>=1&&words.length<=8&&
    words.every(word=>typeof word==='string'&&word.length<=64&&/^\p{L}[\p{L}\p{M}]*$/u.test(word));
  for(const starts of [sourceClauseStarts,targetClauseStarts]){
    if(starts!==undefined&&(!sentenceAnchors||!Array.isArray(starts)||!starts.length||starts.length>8||!starts.every(keywords)))return false;
  }
  if(verifiedTargetSentenceBreaks!==undefined&&(!sentenceAnchors||precedingTranslationSentences!==undefined||pair.includeFollowingContinuation||!Array.isArray(verifiedTargetSentenceBreaks)||
    !verifiedTargetSentenceBreaks.length||verifiedTargetSentenceBreaks.length>8||verifiedTargetSentenceBreaks.some(boundary=>
      !boundary||typeof boundary.before!=='string'||!boundary.before.trim()||boundary.before!==boundary.before.trim()||boundary.before.length>200||
      typeof boundary.after!=='string'||!boundary.after.trim()||boundary.after!==boundary.after.trim()||boundary.after.length>200||!httpsPage(boundary.source))))return false;
  if(sentenceAnchors===undefined)return true;
  return Array.isArray(sentenceAnchors)&&sentenceAnchors.length>=1&&sentenceAnchors.length<=32&&
    sentenceAnchors.every(anchor=>anchor&&keywords(anchor.source)&&keywords(anchor.target));
}
/** Shape of explicit original ranges for partial translations. */
export function translationScopesIssues(module){
  const issues=[];
  if(module?.schema!==TRANSLATION_SCOPES_SCHEMA)issues.push('schema');
  if(!Array.isArray(module?.scopes))return [...issues,'scopes'];
  const seen=new Set();
  for(const scope of module.scopes){
    if(!scope||typeof scope!=='object'){issues.push('scope');continue;}
    for(const field of ['work','translationVersionId','originalVersionId','firstUnitId','lastUnitId','basis'])if(typeof scope[field]!=='string'||!scope[field].trim())issues.push(`${field} missing`);
    for(const field of ['originalRevision','translationRevision'])if(!/^[a-f0-9]{64}$/.test(scope[field]??''))issues.push(field);
    if(scope.maxSourceSentences!==undefined&&(!Number.isInteger(scope.maxSourceSentences)||scope.maxSourceSentences<4||scope.maxSourceSentences>6))issues.push('maxSourceSentences');
    if(scope.translationStart!==undefined&&(typeof scope.translationStart?.unitId!=='string'||!scope.translationStart.unitId.trim()||!Number.isInteger(scope.translationStart?.offset)||scope.translationStart.offset<1))issues.push('translationStart');
    if(scope.handoverUnitIds!==undefined&&(!Array.isArray(scope.handoverUnitIds)||!scope.handoverUnitIds.length||scope.handoverUnitIds.some(id=>typeof id!=='string'||!id.trim())||new Set(scope.handoverUnitIds).size!==scope.handoverUnitIds.length))issues.push('handoverUnitIds');
    if(scope.localReferencePairs!==undefined&&(!Array.isArray(scope.localReferencePairs)||!scope.localReferencePairs.length||scope.localReferencePairs.some(pair=>!pair||typeof pair.originalUnitId!=='string'||!pair.originalUnitId.trim()||typeof pair.translationUnitId!=='string'||!pair.translationUnitId.trim()||(pair.includeFollowingContinuation!==undefined&&pair.includeFollowingContinuation!==true)||!validLocalSentenceOptions(pair))||new Set(scope.localReferencePairs.map(pair=>pair?.originalUnitId)).size!==scope.localReferencePairs.length||new Set(scope.localReferencePairs.map(pair=>pair?.translationUnitId)).size!==scope.localReferencePairs.length))issues.push('localReferencePairs');
    if(scope.completePreviousUnitIds!==undefined&&(!Array.isArray(scope.completePreviousUnitIds)||!scope.completePreviousUnitIds.length||!Array.isArray(scope.handoverUnitIds)||new Set(scope.completePreviousUnitIds).size!==scope.completePreviousUnitIds.length||scope.completePreviousUnitIds.some(id=>typeof id!=='string'||(!scope.handoverUnitIds.includes(id)||(Array.isArray(scope.localReferencePairs)&&scope.localReferencePairs.some(pair=>pair?.originalUnitId===id))))))issues.push('completePreviousUnitIds');
    if(scope.withheld!==undefined&&scope.withheld!==true)issues.push('withheld');
    if(scope.withheld&&(scope.maxSourceSentences!==undefined||scope.translationStart!==undefined||scope.handoverUnitIds!==undefined||scope.localReferencePairs!==undefined||scope.completePreviousUnitIds!==undefined))issues.push('withheld options');
    if(!/^https:\/\//.test(scope.source??''))issues.push('source');
    const key=`${scope.work}:${scope.translationVersionId}`;if(seen.has(key))issues.push(`duplicate ${key}`);seen.add(key);
  }
  return issues;
}
const BASES=['public-domain','public-domain+licence','licensed','short-quotation','locator-only'];
const JURISDICTIONS=['russia','usa','eu'];
// Legacy witnesses predate territorial records; newer records must be complete.
export function rightsBases(rights){
  const entries=JURISDICTIONS.map(country=>rights?.[country]);
  if(!entries.some(entry=>entry&&typeof entry==='object')&&BASES.includes(rights?.basis))return [rights.basis];
  if(entries.some(entry=>!BASES.includes(entry?.basis)||typeof entry?.law!=='string'||!entry.law.trim()))return [];
  return entries.map(entry=>entry.basis);
}
// A licence is specific to the edition and to the source that states it.
const licensedEvidence=witness=>{
  const proof=witness?.licence_evidence,source=proof?.source;
  return proof?.edition===witness?.edition && /^https:\/\//.test(proof?.licence_url??'') &&
    /^https:\/\//.test(source?.url??'') && /^[a-f0-9]{64}$/.test(source?.sha256??'') &&
    typeof source?.file==='string' && !!source.file && String(proof?.explanation??'').trim().length>=40;
};
// Without a jurisdiction signal use the intersection of the three permissions.
export function fragmentMayShow(witness){
  const bases=rightsBases(witness?.rights);
  return bases.length>0&&!bases.includes('locator-only')&&(!bases.includes('licensed')||licensedEvidence(witness));
}
// Sentence boundaries are shared by the original-place builder and its tests.
export function wholeExternalSentence(text,language){
  const start=String(text??'').trim().replace(/^[\s"“„«‚‘「『'([—–¿¡-]+/u,'');
  const first=Array.from(start)[0]??'';
  // Editions of Greek verse can start a speaker's sentence in lower case.
  // The source and page review still determine the actual sentence boundary.
  const greek=/^\p{Script=Greek}$/u.test(first);
  // A Latin edition opens a sentence in lower case after a printed full stop; the kit checks the boundary in the source.
  const latin=language==='la'&&/^\p{Script=Latin}$/u.test(first);
  const sentenceInitial=/^\p{L}$/u.test(first)&&(greek||latin||first.toLowerCase()===first.toUpperCase()||first===first.toUpperCase());
  const end=String(text??'').trimEnd();
  return sentenceInitial&&(/[.!?…。！？؟।॥][”»’」』"')\]]*$/u.test(end)||(greek&&/;[”»’」』"')\]]*$/u.test(end)));
}
// What a link opens: the whole work, the page a quotation is taken from, or where a book can be found.
const OPENS=['work','quotation','book'];
const bilingual=value=>typeof value?.ru==='string'&&value.ru.trim()&&typeof value?.en==='string'&&value.en.trim();

/** Problems of a stand's places of other works. */
export function externalPlacesIssues(module){
  const problems=[];
  if(module?.schema!==FRAGMENTS_SCHEMA)problems.push(`schema is not ${FRAGMENTS_SCHEMA}`);
  const works=module?.works??{},places=module?.places??{};
  for(const [id,work] of Object.entries(works)){
    if(!bilingual(work.title))problems.push(`work ${id} has no title in both languages`);
    if(typeof work.original!=='string'||!work.original)problems.push(`work ${id} names no original language`);
    for(const [language,witness] of Object.entries(work.witnesses??{})){
      for(const field of ['edition','attribution'])if(!witness?.[field])problems.push(`work ${id} ${language} witness has no ${field}`);
      const bases=rightsBases(witness?.rights);
      if(!bases.length)problems.push(`work ${id} ${language} witness has no rights basis`);
      if(bases.includes('licensed')&&!licensedEvidence(witness))problems.push(`work ${id} ${language} witness lacks licence evidence for this edition`);
      if(bases.some(basis=>basis!=='locator-only')&&!/^https:\/\//.test(witness?.url??''))problems.push(`work ${id} ${language} witness has no source URL`);
      if(witness?.opens!==undefined&&!OPENS.includes(witness.opens))problems.push(`work ${id} ${language} witness opens ${witness.opens}`);
    }
  }
  for(const [id,list] of Object.entries(places)){
    const work=works[id];
    if(!work){problems.push(`places of unknown work ${id}`);continue;}
    for(const [loc,place] of Object.entries(list)){
      if(!bilingual(place.label))problems.push(`${id} ${loc} has no label in both languages`);
      // A place may link its own page in a witness, or a page for the place as a whole (where a cited-only work can be found).
      // A place may give a language from another witness of the work: place.witness maps the language to it.
      const witnessOf=language=>work.witnesses?.[place.witness?.[language]??language];
      for(const [language,name] of Object.entries(place.witness??{}))if(!work.witnesses?.[name])problems.push(`${id} ${loc} names an unknown ${language} witness ${name}`);
      for(const [language,url] of Object.entries(place.links??{}))if(!witnessOf(language)||!/^https:\/\//.test(url??''))problems.push(`${id} ${loc} links ${language} without a witness or a https URL`);
      const validAddress=address=>['section','chapter','paragraph','folio','leaf','verse','manuscript'].includes(address?.kind)&&typeof address?.value==='string'&&address.value.trim()&&/^https:\/\//.test(address?.url??'');
      if(place.address!==undefined&&(!validAddress(place.address)||place.links?.[work.original]!==place.address.url))problems.push(`${id} ${loc} has an invalid original source address`);
      for(const [language,address] of Object.entries(place.addresses??{}))if(!witnessOf(language)||!validAddress(address)||place.links?.[language]!==address.url)problems.push(`${id} ${loc} has an invalid ${language} source address`);
      for(const [language,notes] of Object.entries(place.source_notes??{})){
        const text=place.texts?.[language];
        if(language!==work.original||typeof text!=='string'||!Array.isArray(notes)||!notes.length||new Set(notes.map(note=>note?.marker)).size!==notes.length||notes.some(note=>!note||!bilingual(note.label)||!/^https:\/\//.test(note.url??'')||!note.url.endsWith(`#page=${note.leaf}`)||typeof note.after!=='string'||!note.after||note.after.includes('\n')||note.after.length>80||text.indexOf(note.after)!==text.lastIndexOf(note.after)||!text.includes(note.after)||!/^([0-9A-Za-z]{1,12})$/.test(note.marker??'')||!Number.isInteger(note.leaf)||note.leaf<1||typeof note.printed!=='string'||!note.printed.trim()||note.printed.length>30||!['ru','en'].every(lang=>note.label[lang].length<=160&&!note.label[lang].includes('\n')&&note.label[lang].includes(note.marker)&&note.label[lang].includes(note.printed))||!/^([a-f0-9]{64})$/.test(note.source_sha256??'')))problems.push(`${id} ${loc} has invalid source-note context`);
      }
      for(const [language,marks] of Object.entries(place.emphasis??{})){
        const text=place.texts?.[language];
        if(typeof text!=='string'||!Array.isArray(marks)||!marks.length||marks.some(mark=>typeof mark!=='string'||!mark.trim()||mark.includes('\n')||text.indexOf(mark)<0||text.indexOf(mark)!==text.lastIndexOf(mark)))problems.push(`${id} ${loc} has invalid ${language} emphasis`);
        else {const ranges=marks.map(mark=>[text.indexOf(mark),text.indexOf(mark)+mark.length]).sort((a,b)=>a[0]-b[0]);if(ranges.some((range,i)=>i&&range[0]<ranges[i-1][1]))problems.push(`${id} ${loc} has overlapping ${language} emphasis`);}
      }
      if(place.url!==undefined&&!/^https:\/\//.test(place.url))problems.push(`${id} ${loc} has a URL that is not https`);
      if(place.opens!==undefined&&!OPENS.includes(place.opens))problems.push(`${id} ${loc} opens ${place.opens}`);
      for(const [language,text] of Object.entries(place.texts??{})){
        if(text===null)continue;
        if(typeof text!=='string'||!text.trim())problems.push(`${id} ${loc} ${language} text is empty`);
        const bases=rightsBases(witnessOf(language)?.rights);
        if(!bases.length)problems.push(`${id} ${loc} has ${language} text without a witness`);
        if(bases.includes('locator-only'))problems.push(`${id} ${loc} shows ${language} text of a work cited by locator only`);
        const territorial=['russia','usa','eu'].some(country=>typeof witnessOf(language)?.rights?.[country]==='object');
        const tooLong=Array.from(text).length>900||(territorial&&(text.match(/(?:[.!?…]+[”»’」』"')\]]*(?=\s|$)|[。！？؟]+[”»’」』"')\]]*)/gu)??[]).length>3);
        if(bases.includes('short-quotation')&&tooLong&&(!territorial||String(place.quotation_justification?.[language]??'').trim().length<30))problems.push(`${id} ${loc} ${language} quotation is longer than a short quotation`);
      }
    }
  }
  return problems;
}

/** Problems of a stand's alignment of corpus works: known works, counterparts and well-formed sentence pairs. */
export function corpusAlignmentIssues(module){
  const problems=[];
  if(module?.schema!==CORPUS_ALIGNMENT_SCHEMA)problems.push(`schema is not ${CORPUS_ALIGNMENT_SCHEMA}`);
  const works=module?.works??{};
  for(const [id,work] of Object.entries(works)){
    if(!/^tos\.work\./.test(work.documentId??''))problems.push(`work ${id} has no corpus document`);
    if(!work.original?.versionId||!work.original?.language)problems.push(`work ${id} has no original version`);
    for(const item of work.translations??[])if(!item.versionId||!item.language)problems.push(`work ${id} has a translation without version or language`);
  }
  for(const [unit,entry] of Object.entries(module?.units??{})){
    const work=works[entry.w];
    if(!work){problems.push(`unit ${unit} of unknown work ${entry.w}`);continue;}
    const versions=new Set((work.translations??[]).map(item=>item.versionId));
    for(const [version,target] of Object.entries(entry.t??{})){
      if(!versions.has(version))problems.push(`unit ${unit}: ${version} is not a translation of ${entry.w}`);
      if(!Array.isArray(target.u)||!target.u.length)problems.push(`unit ${unit} ${version}: no counterpart`);
      for(const [source,translation] of target.pairs??[]){
        for(const [s,e] of source??[])if(!(Number.isInteger(s)&&Number.isInteger(e)&&0<=s&&s<e))problems.push(`unit ${unit} ${version}: bad span ${s}-${e}`);
        for(const [i,s,e] of translation??[])if(!(Number.isInteger(i)&&i>=0&&i<(target.u?.length??0)&&Number.isInteger(s)&&Number.isInteger(e)&&0<=s&&s<e))problems.push(`unit ${unit} ${version}: bad counterpart ${i} ${s}-${e}`);
      }
    }
  }
  return problems;
}
