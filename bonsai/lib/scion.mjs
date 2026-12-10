// The scion (TOS-D-0101): what the person accepted in any stand, handed to the Tree as unreviewed candidates.
//
// A bonsai is grown from the Tree; a scion is the cut that goes back. This is a mechanic of the project, not of one
// stand: it walks every bonsai (`bonsaiIds`), takes the links the person accepted there (bonsai/lib/accepted-links.mjs,
// each with the canon form of TOS-D-0091), and writes one intake pass under `ToS/candidate-intake/stand-scions/`:
//
//   occurrences.v1.jsonl  the text places both ends stand at, as occurrence identities the Tree would have to mint
//   claims.v1.jsonl       one `tos_semantic_relation_claim_v1` per link whose kind the Tree's relation registry
//                         names (`text_place_<kind>`), unreviewed, with both quotations and full provenance
//   decisions.v1.jsonl    the person's decision in the stand that made each candidate: a stand admission, never a
//                         Tree assessment
//   residue.v1.jsonl      accepted links the registry has no relation for: they stay the stand's proposal
//   manifest.v1.json      inputs by digest, counts and the posture of the pass
//
// Nothing here is reviewed, admitted or canonical. The pass enters `ToS/canon/` only through the Tree's own review:
// a dated assessment in `ToS/review-ledger/` and the canon formation route (mechanics/canon-formation). The words a
// stand shows (titles, image words, fragments; TOS-D-0097) are the stand's presentation, not meaning the Tree owns,
// and do not travel. The pass is a pure function of the accepted links and the registry, so `--check` can hold the
// stored pass to the stands, as `align-corpus` holds an alignment.

import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,readdirSync,renameSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {acceptedLinksOfStand,placeOf} from './accepted-links.mjs';
import {LINK_KINDS} from './objects-kinds.mjs';

export const SCION_SCHEMA='tos.scion.v1';
export const SCION_DIR='ToS/candidate-intake/stand-scions';
export const SCION_FILES=Object.freeze(['manifest.v1.json','occurrences.v1.jsonl','claims.v1.jsonl','decisions.v1.jsonl','residue.v1.jsonl']);
const CLAIM_SCHEMA='tos_semantic_relation_claim_v1';
const PREFIX='text_place_';

/** Canonical JSON (sorted keys, no whitespace), the form the Tree digests records in. */
export function canonical(value){
  if(Array.isArray(value))return `[${value.map(canonical).join(',')}]`;
  if(value&&typeof value==='object')return `{${Object.keys(value).sort().map(key=>`${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}
const sha=text=>createHash('sha256').update(text,'utf8').digest('hex');
const sid=value=>`sid-${sha(typeof value==='string'?value:canonical(value)).slice(0,32)}`;

/**
 * The occurrence identity a place stands for, whatever stand cites it: one place, one candidate, so two stands that
 * accept links at the same words meet at one occurrence.
 */
export const occurrenceOf=(place,work)=>`tos.occurrence.candidate.${sid(identityPlace(place,work))}`;
/**
 * What identifies a place: its work as the Tree knows it, then its units with characters or its locator; a chapter
 * label is not part of it. `work` is the Tree's work identity, or, where the stand's graft map gives none, the stand's
 * own work ID qualified by the stand (`<stand>:<id>`), since a bonsai's IDs are its own.
 */
const identityPlace=(place,work)=>place.loc!==undefined?{w:work,loc:place.loc}
  :{w:work,u:[...place.u],...(place.s!==undefined?{s:place.s}:{}),...(place.e!==undefined?{e:place.e}:{})};
/** The accepted links a stand keeps: in its objects module, or, for a stand without one, in its accepted module (TOS-D-0099). */
export const acceptedOfStand=modules=>acceptedLinksOfStand(modules??{});

/**
 * The relations the Tree's registry gives for links between text places, by the stand's kind of link:
 * `text_place_<kind>` mapped as a claim predicate of the source-claims graph. A kind the registry lacks is absent.
 */
export function textPlaceRelations(relations){
  const found=new Map();
  for(const relation of relations??[])for(const mapping of relation.source_mappings??[]){
    if(mapping.source_graph!=='source-claims'||mapping.scope!=='claim-predicate'||!String(mapping.source_predicate_id).startsWith(PREFIX))continue;
    const kind=mapping.source_predicate_id.slice(PREFIX.length);
    if(!LINK_KINDS.includes(kind))continue;
    const profile=relation.source_claim_profile;
    if(!(profile?.schemas??[]).some(schema=>schema.schema_version===CLAIM_SCHEMA))continue;
    found.set(kind,{relation:relation.relation_type_id,predicate:mapping.source_predicate_id,
      layer:(profile.assertion_layers??[]).includes('semantic_interpretation')?'semantic_interpretation':profile.assertion_layers?.[0]??null,
      definition:relation.definition??null});
  }
  return found;
}

const script=text=>/\p{Script=Cyrillic}/u.test(text)?{language:'ru',script:'Cyrl'}:/\p{Script=Greek}/u.test(text)?{language:'und',script:'Grek'}:/\p{Script=Latin}/u.test(text)?{language:'und',script:'Latn'}:{language:'und',script:null};
const makerOf=by=>by?.type==='human'?{maker_type:'human',agent_ref:`agent:${by.id??'person'}`}
  :{maker_type:'model',agent_ref:`agent:${by?.id??'unnamed'}${by?.model?`@${by.model}`:''}`};

/** One end of a link as the Tree would know it: the occurrence, its place, its words and the source behind them. */
const ROMAN={I:0,II:1,III:2,IV:3,V:4,VI:5,VII:6,VIII:7,IX:8,X:9};
/**
 * The Tree's identities of a witness the stand holds itself (its witnesses module, as the canon form reads it): the
 * version `<work>:<language>:<chapter>` names the witness by language and the part of the book by the chapter.
 */
function heldWitnessTree(witnesses,version){
  const [,language,chapter]=String(version??'').split(':');
  const witness=witnesses?.witnesses?.[language];if(!witness)return null;
  const index=ROMAN[String(chapter??'').split('.')[0]],expression=Number.isInteger(index)?(witness.tree??[])[index]??null:null;
  return {...(witnesses.work?.tree?{work:witnesses.work.tree}:{}),...(expression?{expression}:{})};
}

function endOf(stand,link,end,{custody,works,witnesses}){
  const place=placeOf(link[end]),cite=link.cite?.[end]??{},quote=link.quotes?.[end]??null;
  const tree=(cite.version&&custody?custody(cite.version)?.tree??null:null)??(cite.held==='witnesses'?heldWitnessTree(witnesses,cite.version):null);
  const work=tree?.work??works?.[place.w]??null,occurrence=occurrenceOf(place,work??`${stand}:${place.w}`);
  // A place in a public corpus work is addressed by the Tree's own text units; a place of another work is held by
  // the stand only, and the Tree has no unit for it yet.
  const anchor=place.u?place.u[0]:null;
  // The witness the place was read in when the link was accepted: each claim keeps its own, and an occurrence keeps
  // every witness revision its claims were read in, so a later revision never stands for an earlier reading.
  const witness={...(cite.version?{version:cite.version}:{}),...(cite.revision?{revision:cite.revision}:{}),...(cite.held?{held:`bonsai/${stand}/${cite.held}`}:{})};
  return {witness,
    occurrence,place,quote,
    record:{schema:'tos.scion.occurrence.v1',occurrence,status:'to-mint',place,
      ...(anchor?{text_units:[...new Set(place.u)],...(place.s!==undefined||place.e!==undefined?{characters:{start:place.s??0,end:place.e??null}}:{})}:{}),
      ...(cite.locator?{locator:cite.locator}:{}),
      witnesses:[witness],
      tree:{...(work?{work}:{}),...(tree?.expression?{expression:tree.expression}:{}),...(tree?.edition?{edition:tree.edition}:{}),...(tree?.item?{item:tree.item}:{}),...(tree?.rights?{rights:tree.rights}:{})},
      blocker:anchor?'awaiting the exact native text binding of the occurrence (tos_native_text_unit_binding_v1)'
        :'the place is held by the stand only; the Tree has no text unit for it until its witness is admitted to the corpus',
      quotes:quote?[quote]:[],stands:[stand]},
    evidence:[...(cite.version?[`witness:${cite.version}`]:[]),...(work?[work]:[]),...(tree?.expression?[tree.expression]:[]),...(tree?.edition?[tree.edition]:[])],
    // A quotation is bound to a text unit only where the place is one unit; over several units it is bound to the
    // occurrence, which keeps the whole range, since the canon form checks the words over the range, not per unit.
    anchor:anchor&&place.u[0]===place.u[1]?anchor:occurrence,
  };
}

/**
 * The scion of the given stands: `[{id, modules, custody?}]`, `modules` a stand's modules by ID (objects or accepted,
 * identities).
 * `relations` is the Tree registry's relation list. The result is the pass, sorted and stable.
 */
export function scionOf({stands,relations}){
  const known=textPlaceRelations(relations),occurrences=new Map(),claims=[],decisions=[],residue=[],inputs=[];
  for(const stand of [...stands].sort((a,b)=>a.id.localeCompare(b.id))){
    const links=acceptedOfStand(stand.modules),module=stand.modules?.objects?'objects.json':'accepted.json';
    // A stand that has accepted nothing yet adds nothing, so a new stand or module leaves the pass as it is.
    if(!links.length)continue;
    // What the links resolved to (each end's occurrence and Tree identities) is digested beside the links: a corrected
    // graft map, witnesses module or Tree witness record changes the candidates and so changes the recorded input.
    const resolved=[];
    const input={stand:stand.id,module:`bonsai/${stand.id}/${module}`,accepted:links.length,digest:`sha256:${sha(canonical(links))}`,
      resolution:{sources:[`bonsai/${stand.id}/identities.json`,...(stand.modules?.witnesses?[`bonsai/${stand.id}/witnesses.json`]:[]),'ToS/source-witnesses'],digest:null}};
    inputs.push(input);
    const works=Object.fromEntries(Object.entries(stand.modules?.identities?.works??{}).filter(([,entry])=>typeof entry?.tree==='string').map(([key,entry])=>[key,entry.tree]));
    for(const link of links){
      const proposal=link.accepted.proposal,where={stand:stand.id,proposal,form:link.form,kind:link.kind};
      const mapped=known.get(link.kind);
      if(!mapped){
        residue.push({schema:'tos.scion.residue.v1',...where,words:link.words,from:placeOf(link.from),to:placeOf(link.to),
          reason:`the Tree's relation registry names no relation ${PREFIX}${link.kind}; the link stays the stand's proposal until the registry gains one through its own review`});
        continue;
      }
      if(!link.quotes?.from||!link.quotes?.to){
        residue.push({schema:'tos.scion.residue.v1',...where,words:link.words,from:placeOf(link.from),to:placeOf(link.to),
          reason:'the link was written without its canon form (TOS-D-0091): no quotation of both places'});
        continue;
      }
      const context={custody:stand.custody,works,witnesses:stand.modules?.witnesses??null};
      const ends={from:endOf(stand.id,link,'from',context),to:endOf(stand.id,link,'to',context)};
      for(const end of Object.values(ends))resolved.push([end.occurrence,end.record.tree]);
      for(const end of Object.values(ends)){
        const seen=occurrences.get(end.occurrence);
        if(!seen){occurrences.set(end.occurrence,end.record);continue;}
        for(const quote of end.record.quotes)if(!seen.quotes.includes(quote))seen.quotes.push(quote);
        if(!seen.witnesses.some(item=>canonical(item)===canonical(end.witness)))seen.witnesses.push(end.witness);
        if(!seen.stands.includes(stand.id))seen.stands.push(stand.id);
      }
      const claimId=`tos.claim.scion.${sid(`${stand.id}\n${proposal}`)}`,event=`tos.event.scion.${sid(`${proposal}\n${link.accepted.review}`)}`;
      const words=String(link.words??'').trim(),tag=script(words);
      claims.push({
        schema_version:CLAIM_SCHEMA,claim_id:claimId,claim_type:'relation',assertion_layer:mapped.layer,
        subject_ref:ends.from.occurrence,predicate:mapped.predicate,object:ends.to.occurrence,
        evidence_refs:[...new Set([`bonsai/${stand.id}/${module}`,`act:${proposal}`,`act:${link.accepted.review}`,...ends.from.evidence,...ends.to.evidence])],
        supporting_quotes:[{anchor_ref:ends.from.anchor,exact:link.quotes.from,translation_posture:'source'},{anchor_ref:ends.to.anchor,exact:link.quotes.to,translation_posture:'source'}],
        maker:makerOf(link.proposed?.by),provenance_event_ref:event,epistemic_status:'interpreted',review_status:'unreviewed',claim_version:1,
        visibility:'public_metadata_only',
        qualifiers:{statement:words,statement_language:tag.language,statement_script:tag.script,
          relation_basis:`Both places are quoted word for word from the original and checked against its text by the canon form of TOS-D-0091; the person accepted the link in the stand ${stand.id} with the reason: ${String(link.accepted.reason??'').trim()||'none given'}`,
          direction:`The subject is the link's first place: it ${link.kind} the second (the stand's “from ${link.kind} to”).`,
          witness_bindings:{subject:ends.from.witness,object:ends.to.witness},
          scope_note:'Two exact text places and the relation the registry defines between them; no influence, identity or doctrine is asserted beyond the statement.',
          stand_link:{stand:stand.id,kind:link.kind,form:link.form,...(link.readings?{readings:[...link.readings]}:{}),...(link.anchors?{anchors:structuredClone(link.anchors)}:{})}},
      });
      decisions.push({schema:'tos.scion.stand-decision.v1',claim_id:claimId,...where,review:link.accepted.review,decision:link.accepted.decision,
        at:link.accepted.at??null,reason:link.accepted.reason??null,proposed:link.proposed??null,
        ...(link.proposed_words?{proposed_words:link.proposed_words,accepted_words:words}:{}),
        posture:'The person admitted the link into the stand. It is not an assessment of the Tree: no grant, competence or policy is bound to it.'});
    }
    input.resolution.digest=`sha256:${sha(canonical(resolved))}`;
  }
  const byId=(a,b)=>String(a.claim_id??a.occurrence??a.proposal).localeCompare(String(b.claim_id??b.occurrence??b.proposal));
  const records=[...occurrences.values()].map(record=>({...record,quotes:[...record.quotes].sort(),stands:[...record.stands].sort(),
    witnesses:[...record.witnesses].sort((a,b)=>canonical(a).localeCompare(canonical(b)))})).sort(byId);
  const registry=[...known.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([kind,value])=>({kind,relation:value.relation,predicate:value.predicate}));
  return {
    manifest:{schema:SCION_SCHEMA,pass:'stand-scions',decision:'TOS-D-0101',
      posture:'Unreviewed candidates from links the person accepted in the stands. Nothing here is reviewed, admitted or canonical; occurrences marked to-mint do not exist in the Tree.',
      canon_effect:false,review_status:'unreviewed',inputs,
      registry:{source:'ToS/doctrine/semantic-interchange/relation-types.v1.json',text_place_relations:registry,digest:`sha256:${sha(canonical(registry))}`},
      unmapped_kinds:LINK_KINDS.filter(kind=>!known.has(kind)),
      counts:{accepted:inputs.reduce((sum,item)=>sum+item.accepted,0),claims:claims.length,occurrences:records.length,residue:residue.length},
      route:['ToS/candidate-intake/stand-scions (this pass)','ToS/review-ledger (a dated, source-visible assessment of each claim)','mechanics/canon-formation (promotion gate)','ToS/canon/relations']},
    occurrences:records,claims:claims.sort(byId),decisions:decisions.sort(byId),residue:residue.sort(byId),
  };
}

/** The pass as the files it is stored in. */
export function scionFiles(pass){
  const lines=rows=>rows.map(row=>`${JSON.stringify(row)}\n`).join('');
  return {'manifest.v1.json':`${JSON.stringify(pass.manifest,null,2)}\n`,'occurrences.v1.jsonl':lines(pass.occurrences),
    'claims.v1.jsonl':lines(pass.claims),'decisions.v1.jsonl':lines(pass.decisions),'residue.v1.jsonl':lines(pass.residue)};
}

/** Read every stand of the checkout and build its scion (Node only). */
export async function readScion(root){
  const {bonsaiIds,loadBonsai}=await import('./graft.mjs');
  const {custodyReader}=await import('./witness-custody.mjs');
  const {semanticRegistry}=await import('./objects.mjs');
  const custody=custodyReader(root),stands=[];
  for(const id of bonsaiIds(root)){
    const {modules}=loadBonsai(root,id);
    if(!modules.objects&&!modules.accepted)continue;
    stands.push({id,modules,custody});
  }
  return scionOf({stands,relations:semanticRegistry(root).relations});
}

/** Where the stored pass differs from the one the stands give: the names of the files that differ. */
export function scionDrift(root,pass){
  const dir=join(root,SCION_DIR),files=scionFiles(pass);
  return Object.entries(files).filter(([name,text])=>!existsSync(join(dir,name))||readFileSync(join(dir,name),'utf8')!==text).map(([name])=>name)
    .concat(existsSync(dir)?readdirSync(dir).filter(name=>name.endsWith('.jsonl')&&!Object.hasOwn(files,name)):[]);
}

/** Write the pass, each file whole or not at all; the pass README is authored and left as it is. */
export function writeScion(root,pass){
  const dir=join(root,SCION_DIR);mkdirSync(dir,{recursive:true});
  const changed=[];
  for(const [name,text] of Object.entries(scionFiles(pass))){
    const path=join(dir,name);
    if(existsSync(path)&&readFileSync(path,'utf8')===text)continue;
    writeFileSync(`${path}.tmp`,text);renameSync(`${path}.tmp`,path);changed.push(name);
  }
  return changed;
}
