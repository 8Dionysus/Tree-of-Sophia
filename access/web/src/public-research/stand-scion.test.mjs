import {describe,expect,it} from 'vitest';
import {acceptedLink} from '../../../../bonsai/lib/accepted-links.mjs';
import {formedLink} from '../../../../bonsai/lib/canon-forms.mjs';
import {formContext} from '../../../../bonsai/lib/apply-accepted.mjs';
import {loadBonsai,treeContracts,treeRelations} from '../../../../bonsai/lib/graft.mjs';
import {semanticRegistry} from '../../../../bonsai/lib/objects.mjs';
import {occurrenceOf,readScion,scionDrift,scionFiles,scionOf,textPlaceRelations} from '../../../../bonsai/lib/scion.mjs';

const root=new URL('../../../../',import.meta.url).pathname;
const ctx=formContext(root,'antiquity',{readPlace:()=>({unchecked:true})});
const base=formContext(root,'antiquity');
ctx.readPlace=(place,language)=>place.loc?base.readPlace(place,language):{unchecked:true};
const seneca={w:'letters',loc:'1.1'},sextus={w:'outlines',loc:'I.8'};
const text=place=>ctx.fragments.places[place.w][place.loc].texts[ctx.fragments.works[place.w].original];
const quotes={from:text(seneca).slice(0,40),to:text(sextus).slice(5,60)};
const registry=semanticRegistry(root);

/** A link as the applier writes it after the person accepts it: through its whole canon form. */
function written(id,kind,{decision='accept',edit}={}){
  const proposal={id,kind:'proposal',author:{type:'agent',id:'finder',model:'m1'},grounds:['antiquity:reading:letters-time'],targets:['antiquity:reading:letters-time'],
    at:'2026-12-09T03:00:00.000Z',body:{category:'relation',variant:'missing',change:{statement:'Сенека зовёт беречь время; Секст учит удерживаться от суждения: две практики свободы.',
      link:{kind,from:seneca,to:sextus,quotes}}}};
  const review={id:`r-${id}`,at:'2026-12-09T03:05:00.000Z',body:{decision,reason:'обе практики названы в самих местах',...(edit?{edit}:{})}};
  const {record,reason}=formedLink(proposal,{proposal:id,review:review.id,decision},review,ctx,acceptedLink);
  if(!record)throw new Error(reason);
  return record;
}
const stand=(id,links)=>{const {modules}=loadBonsai(root,'antiquity');return {id,modules:{...modules,objects:{...modules.objects,links:[...modules.objects.links,...links]}}};};

describe('the scion of the stands (TOS-D-0101)',()=>{
  it('reads the kinds of link the Tree can take from its relation registry, not from a list of its own',()=>{
    expect([...textPlaceRelations(registry.relations).keys()].sort()).toEqual(['answers','contrasts','echoes','repeats','varies']);
  });
  it('makes one unreviewed claim per accepted link, valid under the Tree\'s contracts and its relation registry',()=>{
    const pass=scionOf({stands:[stand('antiquity',[written('p1','contrasts')])],relations:registry.relations});
    expect(pass.manifest).toMatchObject({canon_effect:false,review_status:'unreviewed',counts:{accepted:1,claims:1,occurrences:2,residue:0}});
    const [claim]=pass.claims;
    expect(claim).toMatchObject({schema_version:'tos_semantic_relation_claim_v1',predicate:'text_place_contrasts',review_status:'unreviewed',
      assertion_layer:'semantic_interpretation',
      maker:{maker_type:'model',agent_ref:'agent:finder@m1'},qualifiers:{statement_language:'ru',statement_script:'Cyrl'}});
    const at=place=>pass.occurrences.find(item=>JSON.stringify(item.place)===JSON.stringify(place)).occurrence;
    expect([claim.subject_ref,claim.object]).toEqual([at(seneca),at(sextus)]);
    expect(claim.subject_ref).not.toBe(claim.object);
    expect(claim.supporting_quotes.map(quote=>quote.exact)).toEqual([quotes.from.trim(),quotes.to.trim()].map(value=>value.replace(/\s+/g,' ')));
    expect(claim.evidence_refs).toEqual(expect.arrayContaining(['bonsai/antiquity/objects.json','act:p1','act:r-p1']));
    const validator=treeContracts(root),contract='https://tree-of-sophia.local/ToS/contracts/semantic-relation-claim.schema.json';
    expect(validator.validate(contract,claim)).toEqual([]);
    expect(treeRelations(root).issues(claim,()=>'occurrence')).toEqual([]);
    expect(pass.decisions[0]).toMatchObject({claim_id:claim.claim_id,stand:'antiquity',decision:'accept',reason:'обе практики названы в самих местах'});
    expect(pass.occurrences.every(item=>item.status==='to-mint'&&item.blocker)).toBe(true);
  });
  it('keeps a kind the registry lacks with the stand, and keeps the words the person edited',()=>{
    const pass=scionOf({stands:[stand('antiquity',[written('p2','develops'),written('p3','echoes',{decision:'accept-with-edit',edit:'Обе практики учат свободе от того, что не в нашей власти.'})])],relations:registry.relations});
    expect(pass.residue).toEqual([expect.objectContaining({proposal:'p2',kind:'develops',reason:expect.stringMatching(/text_place_develops/)})]);
    expect(pass.claims[0].qualifiers.statement).toBe('Обе практики учат свободе от того, что не в нашей власти.');
    expect(pass.decisions[0]).toMatchObject({decision:'accept-with-edit',proposed_words:expect.stringMatching(/^Сенека/)});
  });
  it('joins two stands at one occurrence when they accept links at the same place, and is stable',()=>{
    const stands=[stand('beta',[written('p5','varies')]),stand('alpha',[written('p4','contrasts')])];
    const pass=scionOf({stands,relations:registry.relations});
    expect(pass.claims).toHaveLength(2);
    expect(pass.occurrences).toHaveLength(2);
    expect(pass.occurrences[0].stands).toEqual(['alpha','beta']);
    expect(scionFiles(scionOf({stands:[...stands].reverse(),relations:registry.relations}))).toEqual(scionFiles(pass));
  });
  it('keeps apart places of different works that two stands name by the same local ID',()=>{
    const other=stand('beta',[written('p8','contrasts')]);
    other.modules={...other.modules,identities:{...other.modules.identities,works:{...other.modules.identities?.works,letters:{tree:'tos.work.someone-else.letters',status:'resolved'}}}};
    const pass=scionOf({stands:[stand('alpha',[written('p9','contrasts')]),other],relations:registry.relations});
    const ids=pass.occurrences.filter(item=>item.place.loc===seneca.loc);
    expect(ids).toHaveLength(2);
    expect(pass.manifest.inputs.find(item=>item.stand==='beta').resolution.digest).not.toBe(pass.manifest.inputs.find(item=>item.stand==='alpha').resolution.digest);
    expect(occurrenceOf(seneca,'tos.work.someone-else.letters')).toBe(ids.find(item=>item.tree.work==='tos.work.someone-else.letters').occurrence);
  });
  it('names the Tree\'s expression of a witness the stand holds itself',()=>{
    const {modules}=loadBonsai(root,'zarathustra');
    const place={w:'za',c:'III.04',u:['tos.text-unit.sid-a','tos.text-unit.sid-a']},other={w:'za',c:'I.02',u:['tos.text-unit.sid-b','tos.text-unit.sid-b']};
    const link={kind:'echoes',from:place,to:other,form:'act:pz',words:'Благословение отзывается святым словом утверждения у дитяти.',quotes:{from:'segnendes Ja-sagen',to:'heiliges Ja-sagen'},
      cite:{from:{version:'za:de:III.04',held:'witnesses'},to:{version:'za:de:I.02',held:'witnesses'}},proposed:{by:{type:'human',id:'person'}},
      accepted:{proposal:'pz',review:'rz',decision:'accept',at:'2026-12-10T00:00:00Z',reason:'обе формулы в самих местах'}};
    const pass=scionOf({stands:[{id:'zarathustra',modules:{...modules,objects:{...(modules.objects??{}),links:[link]}}}],relations:registry.relations});
    const tree=item=>pass.occurrences.find(occ=>occ.place.c===item.c).tree;
    expect(tree(place)).toEqual({work:'tos.work.friedrich-nietzsche.also-sprach-zarathustra',expression:'tos.expression.friedrich-nietzsche.also-sprach-zarathustra.de-schmeitzner-1884-part-3'});
    expect(tree(other).expression).toBe('tos.expression.friedrich-nietzsche.also-sprach-zarathustra.de-schmeitzner-1883-part-1');
    expect(pass.claims[0].evidence_refs).toEqual(expect.arrayContaining(['tos.expression.friedrich-nietzsche.also-sprach-zarathustra.de-schmeitzner-1884-part-3']));
    expect(pass.claims[0].supporting_quotes[0].anchor_ref).toBe('tos.text-unit.sid-a');
    const wide=scionOf({stands:[{id:'zarathustra',modules:{...modules,objects:{...(modules.objects??{}),links:[{...link,from:{...place,u:['tos.text-unit.sid-a','tos.text-unit.sid-z']}}]}}}],relations:registry.relations});
    expect(wide.claims[0].supporting_quotes[0].anchor_ref).toBe(wide.claims[0].subject_ref);
  });
  it('keeps every witness revision a place was read in, and each claim its own',()=>{
    const later=written('p7','varies');later.cite={...later.cite,from:{...later.cite.from,revision:'r-later'}};
    const pass=scionOf({stands:[stand('antiquity',[written('p6','contrasts'),later])],relations:registry.relations});
    const from=pass.occurrences.find(item=>item.place.loc===seneca.loc);
    expect(from.witnesses.map(item=>item.revision??null)).toEqual(expect.arrayContaining([null,'r-later']));
    const claim=pass.claims.find(item=>item.predicate==='text_place_varies');
    expect(claim.qualifiers.witness_bindings.subject.revision).toBe('r-later');
  });
  it('is stored as the stands give it',async()=>{
    expect(scionDrift(root,await readScion(root))).toEqual([]);
  });
});
