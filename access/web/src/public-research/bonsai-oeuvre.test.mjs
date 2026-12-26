import {describe,expect,it} from 'vitest';
import {loadBonsai} from '../../../../bonsai/lib/graft.mjs';
import {ADDRESSES_SCHEMA,addressCoverage,addressesIssues,fragmentNumber,groupOf,loadAddresses,locate,OEUVRE_SCHEMA,oeuvreIssues,witnessIssues} from '../../../../bonsai/lib/oeuvre.mjs';
import {FORM_CLASSES,knowerForm} from '../../../../bonsai/review/knower/forms.mjs';
import {readContents} from '../../../../bonsai/review/knower/observe.mjs';
import {mappedStarts,readingCounts,readingIssues,seedPlaces,seedReading,wordsOf} from '../../../../bonsai/review/knower/seed.mjs';
import manifest from '../../../../bonsai/knower/bonsai.json' with {type:'json'};
import {mapUnits,numberingRuns,plantedDifferences,printsOf,stratumOf,witnessOf} from '../../../../bonsai/review/knower/plant.mjs';

const root=new URL('../../../../',import.meta.url).pathname;
const {modules}=loadBonsai(root,'knower'),{oeuvre,chronology,identities}=modules;
const planted=loadAddresses(`${root}bonsai/knower`,oeuvre);
const issues=(module,addresses=planted)=>oeuvreIssues(module,{addresses,chronology,identities});
const changed=(change,addresses=planted)=>{const copy=structuredClone(oeuvre);change(copy);return issues(copy,addresses);};
const source={url:'https://example.org/page',observed:'2026-12-07',sha256:'0'.repeat(64),bytes:1};

describe('the Knower bonsai\'s oeuvre',()=>{
  it('places every entry of the edition\'s contents once, against its chronology and graft map',()=>{
    expect(oeuvre.schema).toBe(OEUVRE_SCHEMA);
    expect(issues(oeuvre)).toEqual([]);
    expect(Object.keys(oeuvre.works)).toHaveLength(33);
    expect(Object.keys(oeuvre.nachlass)).toHaveLength(176);
    expect(oeuvre.rings.letters.sigla).toHaveLength(41);
    expect(oeuvre.edition.contents.entries).toHaveLength(33+176+41);
  });
  it('is planted from its review folder and stays equal to it',()=>{
    expect(plantedDifferences()).toEqual([]);
  });
  it('holds sigla, categories, labels and unit names, and no text',()=>{
    for(const entry of oeuvre.edition.contents.entries)expect(Object.keys(entry).sort()).toEqual(['category','label','siglum']);
    expect(Object.entries(oeuvre.works).filter(([,work])=>work.addresses).map(([siglum])=>siglum).sort()).toEqual(['AC','DS','EH','FW','GD','GM','GT','HL','IM','JGB','M','MA-I','NW','PHG','SE','WA','WB','WL']);
    expect(Object.keys(planted.JGB).sort()).toEqual(['covers','kind','review','schema','siglum','source','units','witness']);
    for(const unit of planted.JGB.units)expect(unit).toMatch(/^JGB-\d+a?$/);
    expect(locate(oeuvre,'GM')).toBe('https://www.nietzschesource.org/#eKGWB/GM');
  });
  it('grows its branches from the numbering runs of the notebook groups',()=>{
    expect(Object.values(oeuvre.branches).map(branch=>branch.years)).toEqual([[1869,1874],[1875,1879],[1880,1882],[1882,1885],[1885,1888]]);
    // The edition orders groups by number, not by the year it labels them with: 1877,22 stands before 1876,23.
    expect(numberingRuns(['NF-1869,1','NF-1870,2','NF-1875,1','NF-1877,22','NF-1876,23']).map(run=>[run.id,run.groups.length,run.years])).toEqual([['run-1869',2,[1869,1870]],['run-1875',3,[1875,1877]]]);
    expect(oeuvre.nachlass['NF-1881,11']).toMatchObject({year:1881,group:11,branch:'run-1880'});
    expect(chronology.situations[oeuvre.nachlass['NF-1881,11'].dating].dating).toMatchObject({value:'1881',certainty:'approximate',source_wording:{text:'NF 1881, Gruppe 11',language:'de'}});
  });
  it('maps Zarathustra\'s four parts to the one work the Tree holds, and proposes the works it lacks',()=>{
    for(const siglum of ['Za-I','Za-II','Za-III','Za-IV'])expect(oeuvre.works[siglum].work).toBe('also-sprach-zarathustra');
    expect(identities.works['also-sprach-zarathustra']).toEqual({tree:'tos.work.friedrich-nietzsche.also-sprach-zarathustra',status:'resolved'});
    expect(identities.works['dionysos-dithyramben'].status).toBe('to-mint');
  });
  it('names what is wrong with an oeuvre',()=>{
    expect(oeuvreIssues(null)).toEqual(['not an object']);
    expect(changed(copy=>{delete copy.works.FW;})).toContain('FW: in the edition\'s contents and placed nowhere');
    expect(changed(copy=>{copy.rings.letters.sigla.push('GT');})).toContain('GT: placed as work and as ring letters');
    expect(changed(copy=>{copy.nachlass['NF-1881,11'].branch='run-1869';})).toContain('group NF-1881,11: 1881 lies outside its branch');
    expect(changed(copy=>{copy.works.GT.category='nachlass';})).toContain('work GT: category nachlass holds no works');
    expect(changed(copy=>{copy.works.GT.work='not-in-the-map';})).toContain('work GT: work not-in-the-map is not in the graft map');
    expect(changed(copy=>{copy.works.XY={...copy.works.GT};})).toContain('XY: not in the edition\'s contents');
    expect(changed(copy=>{copy.nachlass['NF-1881,11'].dating='tos.historical-process.x.y';})).toContain('group NF-1881,11: dating tos.historical-process.x.y is not a situation of the chronology');
    expect(changed(copy=>{copy.rings.early.sigla=['BVN-1850'];})).toContain('ring early: only a declared ring names sigla');
    expect(changed(copy=>{copy.edition.rights.posture='text';})).toContain('edition: rights need their record, the locator-only posture and a note');
  });
  it('checks an address file a work or a notebook group names',()=>{
    const work={schema:ADDRESSES_SCHEMA,siglum:'DD',kind:'work',source,title_page:{unit:'DD-[Titel]',text:'Dionysos-Dithyramben.'},units:['DD-Vorrede-1','DD-1']};
    expect(addressesIssues(work,{siglum:'DD',kind:'work'})).toEqual([]);
    expect(addressesIssues({...work,units:['DD-1','JGB-1','DD-1']},{siglum:'DD',kind:'work'})).toEqual(['units: JGB-1 is not a unit of DD','units: DD-1 twice']);
    expect(addressesIssues({...work,source:{url:'x'}},{siglum:'DD',kind:'work'})).toContain('source: needs url, observed date, sha256 and bytes of the observed page, or the Tree record it is read from');
    const group={schema:ADDRESSES_SCHEMA,siglum:'NF-1881,11',kind:'group',source,header:{unit:'NF-1881,11[Gruppe]',text:'[11 = M III 1.]'},units:['NF-1881,11[1]','NF-1881,11[3]','NF-1881,11[2]']};
    expect(addressesIssues(group,{siglum:'NF-1881,11',kind:'group'})).toEqual(['units: NF-1881,11[2] breaks the edition\'s order']);
    expect(changed(copy=>{copy.works['DD'].addresses='addresses/DD.json';})).toContain('work DD: addresses addresses/DD.json not loaded');
    expect(issues({...oeuvre,works:{...oeuvre.works,'DD':{...oeuvre.works['DD'],addresses:'addresses/DD.json'}}},{...planted,'DD':work})).toEqual([]);
    expect(groupOf('NF-1881,11')).toEqual({year:1881,group:11});
    expect(fragmentNumber('NF-1881,11','NF-1881,11[141]')).toBe(141);
    expect(fragmentNumber('NF-1881,11','NF-1881,11[Gruppe]')).toBeNull();
  });
});

describe('the first-edition route of the addresses (TOS-D-0106)',()=>{
  const states=()=>Object.fromEntries(Object.entries(oeuvre.works).filter(([,work])=>work.witness).map(([siglum,work])=>[siglum,work.witness.state]));
  it('says what the Tree holds of each work it has a witness for',()=>{
    expect(states()).toEqual({GT:'mapped',DS:'mapped',HL:'mapped',SE:'mapped',WB:'mapped',NJ:'held','MA-I':'mapped',IM:'mapped',M:'mapped',FW:'mapped','Za-I':'stand','Za-II':'stand','Za-III':'stand','Za-IV':'stand',JGB:'mapped',GM:'mapped',WA:'mapped',GD:'mapped',SGT:'held',NW:'mapped',AC:'mapped',EH:'mapped',PHG:'mapped',WL:'mapped'});
    // A work that came out in parts says it print by print, and has no witness of its own.
    expect(Object.entries(oeuvre.works).filter(([,work])=>work.prints).map(([siglum,work])=>[siglum,work.witness,...work.prints.map(print=>print.witness.state)])).toEqual([
      ['BA',undefined,'mapped','mapped'],['CV',undefined,'mapped','mapped','mapped']]);
    expect(oeuvre.works['Za-I'].witness).toMatchObject({stand:'zarathustra',part:'I',chapters:23,first:true});
  });
  it('reads whether an edition is the first from the Tree\'s claim of first publication',()=>{
    for(const siglum of ['Za-I','Za-II','Za-III','JGB','WA','GD','EH'])expect(oeuvre.works[siglum].witness.first).toBe(true);
    // The first print of part IV was private (1885); the stand keeps the first public edition of 1891.
    expect(oeuvre.works['Za-IV'].witness).toMatchObject({first:false,stage:'part_iv_private_print',edition:'tos.edition.friedrich-nietzsche.also-sprach-zarathustra.leipzig-naumann-1891-part-4'});
  });
  it('matches the first print of the Genealogie, which the claim names in words alone, by the year on the title page',()=>{
    expect(oeuvre.works.GM.witness).toMatchObject({first:true,stage:'naumann_first_print_e40',title_page:'tos.claim.edition.zur-genealogie-der-moral.leipzig-c-g-naumann-1887.title-page-year'});
    expect(Object.values(oeuvre.works).filter(work=>work.witness?.title_page).map(work=>work.work)).toEqual(['zur-genealogie-der-moral']);
    const claim='tos.claim.work.x.first-publication-chronology',own='tos.claim.edition.x.a.title-page-year',edition='tos.edition.a';
    const route={claim,stage:'first',edition,title_page:own},editions={[edition]:{expressions:[],home:'a'}};
    const claimed=stage=>({[claim]:{claim_id:claim,subject_ref:'tos.work.friedrich-nietzsche.x',object:{stages:[{stage:'first',date:'1887',...stage}]}}});
    const titled=change=>()=>({[own]:{subject_ref:edition,predicate:'title_page_year',object:'1887',...change}});
    const witness=(stage,change)=>witnessOf('X',{work:'x'},route,{claims:claimed(stage),editions,revision:'0'.repeat(40),editionClaims:titled(change)}).witness;
    expect(witness({},{})).toEqual({state:'held',edition,first:true,claim,stage:'first',title_page:own});
    expect(()=>witness({},{object:'1892'})).toThrow('X: the title page of tos.edition.a gives 1892, the stage first 1887');
    expect(()=>witness({edition_ref:'tos.edition.b'},{})).toThrow(/only for a named stage without an edition record/);
    expect(()=>witness({},{subject_ref:'tos.edition.b'})).toThrow(/is no claim of the title-page year of tos.edition.a/);
    expect(witnessIssues({state:'held',edition,first:true,claim,title_page:claim})).toEqual(['a title page names the claim by which a first edition was matched']);
  });
  it('lets each book Menschliches II was joined from answer for itself',()=>{
    const {parts,...whole}=oeuvre.works['MA-II'];
    expect(parts.map(part=>[part.prefix,part.work,part.witness.state,chronology.situations[part.dating].dating.value,planted[part.prefix].units.length])).toEqual([
      ['MA-II-VM','vermischte-meinungen-und-sprueche','mapped','1879',408],['MA-II-WS','der-wanderer-und-sein-schatten','mapped','1880',350]]);
    expect(planted['MA-II-WS'].units.at(-1)).toBe('MA-II-WS-350');
    for(const key of ['witness','addresses','dating'])expect(whole[key]).toBeUndefined();
    for(const part of parts)expect(identities.works[part.work].status).toBe('resolved');
    expect(changed(copy=>{copy.works['MA-II'].dating=parts[0].dating;})).toEqual(['work MA-II: dating beside parts that are books of their own']);
    expect(changed(copy=>{delete copy.works['MA-II'].parts[1].addresses;})).toEqual(['work MA-II: part MA-II-WS: witness: a mapped witness gives the addresses']);
    expect(changed(copy=>{copy.works['MA-II'].parts[0].work='not-in-the-map';})).toEqual(['work MA-II: part MA-II-VM: work not-in-the-map is not in the graft map']);
    const later={...planted['MA-II-VM'],witness:{...planted['MA-II-VM'].witness,first:false}};
    expect(changed(()=>{},{...planted,'MA-II-VM':later})).toContain('work MA-II: part MA-II-VM: addresses: tos.edition.friedrich-nietzsche.vermischte-meinungen-und-sprueche.chemnitz-schmeitzner-1879 is not a first edition');
    // A work with its parts counts once, and the units of its parts are its units.
    expect(addressCoverage(oeuvre,planted).works).toEqual({all:33,observed:21,units:3246});
  });
  it('addresses the first editions read on page images, series by series, and lists the numbers a map leaves open',()=>{
    expect(Object.fromEntries(['GT','DS','HL','SE'].map(siglum=>[siglum,planted[siglum].units.length]))).toEqual({GT:25,DS:12,HL:10,SE:8});
    expect(planted.GM.units).toHaveLength(8+17+25+28);
    expect([planted.GM.units[0],planted.GM.units[8],planted.GM.units.at(-1)]).toEqual(['GM-preface-1','GM-essay-1-1','GM-essay-3-28']);
    expect(planted.M.units).toHaveLength(572);
    expect(planted.M.skipped).toEqual(['M-306','M-307','M-308']);
    // The 1882 book numbers its prelude and its four books apart; what was first printed in 1887 is a stratum of its own.
    expect([planted.WB.units.length,planted.FW.units.length]).toEqual([11,63+342]);
    expect([planted.FW.units[0],planted.FW.units[62],planted.FW.units[63],planted.FW.units.at(-1)]).toEqual(['FW-vorspiel-1','FW-vorspiel-63','FW-1','FW-342']);
    for(const siglum of ['GT','DS','HL','SE','WB','GM','M','FW'])expect(planted[siglum]).toMatchObject({covers:'numbered',review:{human:false},witness:{edition:oeuvre.works[siglum].witness.edition,first:true}});
  });
  it('addresses Beyond Good and Evil by the Tree\'s map of its first edition, numbered units only',()=>{
    expect(planted.JGB.units).toHaveLength(299);
    expect(planted.JGB.units.filter(unit=>/a$/.test(unit))).toEqual(['JGB-65a','JGB-73a','JGB-237a']);
    expect(planted.JGB).toMatchObject({covers:'numbered',review:{human:false},witness:{edition:oeuvre.works.JGB.witness.edition,first:true}});
    expect(planted.JGB.source.tree.revision).toBe(manifest.graft.tree_revision);
  });
  it('addresses Der Fall Wagner, Götzen-Dämmerung and Ecce homo by the Tree\'s hierarchical maps, series by series',()=>{
    expect(planted.WA.units).toEqual(Array.from({length:12},(_,index)=>`WA-${index+1}`));
    expect(planted.GD.units).toHaveLength(139);
    expect(planted.GD.units.filter(unit=>unit.startsWith('GD-streifzuege-eines-unzeitgemaessen-'))).toHaveLength(51);
    // Sprüche und Pfeile 26–36 stand on an inserted leaf of another setting; the map leaves them out and the addresses say so.
    for(const id of ['JGB','WA','GD','EH']){
      expect(planted[id].witness).toMatchObject({claim:oeuvre.works[id].witness.claim,epistemic_status:'reported',review_status:'unreviewed'});
    }
    expect(planted.GD.skipped).toEqual(Array.from({length:11},(_,index)=>`GD-sprueche-und-pfeile-${26+index}`));
    expect(planted.EH.units.slice(0,5)).toEqual(['EH-preface-1','EH-preface-2','EH-preface-3','EH-preface-4','EH-warum-ich-so-weise-bin-1']);
    expect(planted.EH.units).toHaveLength(73);
    for(const siglum of ['WA','GD','EH'])expect(planted[siglum]).toMatchObject({covers:'numbered',review:{human:false},witness:{edition:oeuvre.works[siglum].witness.edition,first:true}});
    expect(Object.values(planted).reduce((sum,file)=>sum+file.units.length,0)).toBe(3246);
    expect(mapUnits('X',[{name:'main',starts:[{sequence:2,unit_key:'2'},{sequence:1,unit_key:'1'},{sequence:3,unit_key:'2a'},{sequence:4,unit_key:'5'}]},{name:'b',starts:[{sequence:1,unit_key:'1'}]}]))
      .toEqual({units:['X-1','X-2','X-2a','X-5','X-b-1'],skipped:['X-3','X-4']});
    // A series that goes on from another print counts on from its last unit.
    expect(mapUnits('X',[{name:'main',after:1,starts:[{sequence:1,unit_key:'2'},{sequence:2,unit_key:'3'}]}])).toEqual({units:['X-2','X-3'],skipped:[]});
    expect(mapUnits('X',[{name:'main',after:1,starts:[{sequence:1,unit_key:'4'}]}]).skipped).toEqual(['X-2','X-3']);
    expect(addressesIssues({...planted.GD,skipped:['GD-sprueche-und-pfeile-25']},{siglum:'GD',kind:'work'})).toEqual(['skipped: GD-sprueche-und-pfeile-25 is not a unit of GD left out of the list']);
  });
  it('dates a work by its first publication where the Tree claims one, a part by its stage',()=>{
    const value=siglum=>chronology.situations[oeuvre.works[siglum].dating].dating.value;
    expect(Object.values(oeuvre.works).flatMap(work=>[work,...(work.parts??[])]).filter(item=>item.dating)).toHaveLength(28);
    expect([value('Za-I'),value('Za-III'),value('Za-IV'),value('WA'),value('GD'),value('GM'),value('AC')]).toEqual(['1883','1884','1885','1888-09-22','1889-01','1887','1895']);
    expect(chronology.situations[oeuvre.works.SGT.dating].statement.en).toMatch(/1871, a private print/);
    expect([value('WB'),value('MA-I'),value('IM'),value('FW'),value('NW'),value('PHG'),value('WL')]).toEqual(['1876','1878','1882','1882','1895','1896','1896']);
    expect(oeuvre.works.DD.dating).toBeUndefined();
    // Every batch of claims is a source of its own.
    expect(new Set(Object.values(oeuvre.works).filter(work=>work.dating).map(work=>chronology.situations[work.dating].sources[0])))
      .toEqual(new Set(['tree-first-publication','tree-first-publication-2026-12-24','tree-first-publication-2026-12-24-munich','tree-first-publication-2026-12-25','tree-first-publication-2026-12-25-human-all-too-human','tree-first-publication-2026-12-25-vienna','tree-first-publication-2026-12-25-antichrist-correction','tree-first-publication-2026-12-26-vienna','tree-first-publication-2026-12-26-in-parts']));
    expect(chronology.situations[oeuvre.works.GM.dating].note.en).toMatch(/1892 second-edition/);
  });
  it('addresses two works one volume printed first, each from its own map, and a chapter without numbers as one unit (TOS-D-0112)',()=>{
    expect(planted.AC.witness.item).toBe(planted.NW.witness.item);
    expect(planted.AC.source.tree.path).not.toBe(planted.NW.source.tree.path);
    expect(planted.AC.units).toEqual(['AC-vorwort-1',...Array.from({length:62},(_,index)=>`AC-${index+1}`)]);
    expect(planted.NW.units).toHaveLength(18);
    expect(planted.NW.units.filter(unit=>/apostel|antipoden/.test(unit))).toEqual(['NW-wir-antipoden-1','NW-wagner-als-apostel-der-keuschheit-1','NW-wagner-als-apostel-der-keuschheit-2','NW-wagner-als-apostel-der-keuschheit-3']);
    expect(planted.IM.units).toEqual(Array.from({length:8},(_,index)=>`IM-${index+1}`));
    expect(planted.PHG.witness.item).toBe(planted.WL.witness.item);
    expect(planted.PHG.units).toEqual(['PHG-vorwort-1','PHG-spaetere-fassung-des-vorworts-1',...Array.from({length:19},(_,index)=>`PHG-${index+1}`)]);
    expect(planted.WL.units).toEqual(['WL-1','WL-2','WL-3']);
  });
  it('quotes the warning of the claim that stands, and refuses a claim another corrects (TOS-D-0113)',()=>{
    const {statement,note}=chronology.situations[oeuvre.works.AC.dating];
    expect(note.en).toMatch(/Nietzsche was alive but ill .* critical text\.$/);
    expect(statement.en).toMatch(/It corrects the claim tos\.claim\.work\.der-antichrist\.first-publication-chronology\. No person/);
    expect(Object.values(chronology.situations).filter(item=>/It corrects/.test(item.statement?.en))).toHaveLength(1);
    const claim=(claim_id,more)=>({[claim_id]:{claim_id,subject_ref:'tos.work.friedrich-nietzsche.x',object:{stages:[{stage:'first',date:'1895',edition_ref:'tos.edition.a'}]},...more}});
    const claims={...claim('one'),...claim('two',{supersedes_claim_ref:'one'})},editions={'tos.edition.a':{expressions:[],home:'a'}};
    const witness=name=>witnessOf('X',{work:'x'},{claim:name,stage:'first',edition:'tos.edition.a'},{claims,editions,revision:'0'.repeat(40)}).witness;
    expect(witness('two')).toMatchObject({first:true,claim:'two'});
    expect(()=>witness('one')).toThrow('X: two corrects one; name the claim that stands');
  });
  it('addresses a work that first came out in parts print by print, each with its own date (TOS-D-0114)',()=>{
    const dating=item=>{const {value,interval}=chronology.situations[item.dating].dating;return value??[interval.start,interval.end];};
    const listed=siglum=>oeuvre.works[siglum].prints.map(print=>[print.id,dating(print),planted[`${siglum}-${print.id}`].units]);
    // The first lecture stands in two volumes of the journal; its address is the print it began in.
    expect(listed('BA')).toEqual([['1893','1893-12-30',['BA-1']],['1894',['1894-01-06','1894-05-12'],['BA-2','BA-3','BA-4','BA-5','BA-vorrede-1']]]);
    expect(listed('CV')).toEqual([['1895','1895-03-30',['CV-der-griechische-staat-1']],
      ['1896','1896',['CV-homers-wettkampf-1','CV-zukunft-unserer-bildungsanstalten-1','CV-schopenhauerische-philosophie-1']],['1921','1921',['CV-pathos-der-wahrheit-1']]]);
    // The work's own dating runs from the first print to the last; what was added later is a stratum beside it.
    expect([dating(oeuvre.works.BA),dating(oeuvre.works.CV)]).toEqual([['1893-12-30','1894-05-12'],['1895-03-30','1921']]);
    expect(oeuvre.works.BA.strata.map(stratum=>[stratum.id,dating(stratum),planted['BA-1903'].units])).toEqual([['1903','1903',['BA-einleitung-1']]]);
    for(const siglum of ['BA','CV'])for(const key of ['witness','addresses'])expect(oeuvre.works[siglum][key]).toBeUndefined();
    expect(planted['BA-1894']).toMatchObject({siglum:'BA',print:'1894',covers:'headed',review:{authority:'proposed_unreviewed',human:false},witness:{first:true}});
    expect(planted['BA-1894'].skipped).toBeUndefined();
  });
  it('names what is wrong with a print: its year, claim, dating, units, and a witness beside it',()=>{
    const file=planted['BA-1894'];
    expect(changed(()=>{},{...planted,'BA-1894':{...file,units:['BA-1',...file.units]}})).toEqual(['work BA: print 1894: BA-1 already has a first print']);
    expect(changed(()=>{},{...planted,'BA-1903':{...planted['BA-1903'],units:['BA-5']}})).toEqual(['work BA: stratum 1903: BA-5 already has a first print']);
    expect(changed(()=>{},{...planted,'BA-1894':{...file,print:'1895'}})).toEqual(['work BA: print 1894: addresses: print 1895 is not 1894']);
    expect(changed(copy=>{delete copy.works.BA.prints[0].dating;})).toEqual(['work BA: print 1893: needs its dating']);
    expect(changed(copy=>{copy.works.BA.prints.push(copy.works.BA.prints[1]);})).toContain('work BA: print 1894: id');
    expect(changed(copy=>{copy.works.BA.prints[0].witness.claim=copy.works.BA.strata[0].witness.claim;})).toContain('work BA: print 1893: witness: a print cites the claim of the work’s first publication');
    expect(changed(copy=>{copy.works.CV.witness=copy.works.CV.prints[0].witness;})).toContain('work CV: witness beside prints that have their own');
    expect(changed(copy=>{copy.works.CV.prints=[];})).toContain('work CV: prints: a list, or absent');
  });
  it('plants the prints a claim names, all of them, in its order, and lets a series go on only from a print before it',()=>{
    const unit=(unit_key,index)=>({unit_key,unit_sequence:index+1,sequence:index+1,source_page:index+1});
    const mapped=(name,keys,run={})=>({schema_version:'tos_source_unit_page_map_v1',map_id:`tos.map.${name}`,work_ref:'tos.work.friedrich-nietzsche.x',edition_ref:`tos.edition.${name}`,witness:{item_ref:`tos.item.${name}`},status:'proposed',review_status:'unreviewed',method:{human_repeat_performed:false},
      series:[{series_key:'main',series_sequence:1,label_kind:'printed_title',unit_starts:keys.map(unit),...run}]});
    const maps={'a.json':mapped('a',['1']),'b.json':mapped('b',['2','3'],{continues_map_ref:'tos.map.a'})};
    const stages=[{stage:'begins',date:'1893-12-30',edition_ref:'tos.edition.a'},{stage:'goes_on',date:'1894-01-06',edition_ref:'tos.edition.b'},{stage:'ends',date:'1894-05-12',edition_ref:'tos.edition.b'}];
    const prints=[{id:'1893',edition:'tos.edition.a',map:'a.json'},{id:'1894',edition:'tos.edition.b',map:'b.json'}],editions={'tos.edition.a':{home:'a'},'tos.edition.b':{home:'b'}};
    const plantIt=({route=prints,claimed=stages,read=maps}={})=>printsOf('X',{work:'x'},{claim:'c',prints:route},{claims:{c:{claim_id:'c',subject_ref:'tos.work.friedrich-nietzsche.x',object:{stages:claimed}}},editions,revision:'0'.repeat(40),readMap:path=>JSON.stringify(read[path])});
    expect(plantIt().prints.map(print=>[print.id,print.witness.stages,print.addresses.units,print.addresses.skipped])).toEqual([['1893',['begins'],['X-1'],undefined],['1894',['goes_on','ends'],['X-2','X-3'],undefined]]);
    expect(()=>plantIt({route:prints.slice(0,1)})).toThrow('X: the stages of c name tos.edition.a, tos.edition.b, the route tos.edition.a');
    expect(()=>plantIt({route:[...prints].reverse()})).toThrow('the route tos.edition.b, tos.edition.a');
    expect(()=>plantIt({route:[prints[0],{...prints[1],id:'1895'}]})).toThrow('X, 1895: the stages of tos.edition.b are dated 1894-01-06, 1894-05-12');
    expect(()=>plantIt({read:{...maps,'b.json':mapped('b',['2'],{continues_map_ref:'tos.map.z'})}})).toThrow('goes on from tos.map.z, and the route names no such map before it');
    expect(()=>plantIt({read:{...maps,'b.json':{...maps['b.json'],work_ref:'tos.work.friedrich-nietzsche.y'}}})).toThrow('b.json maps tos.work.friedrich-nietzsche.y');
  });
  it('addresses the parts a later edition printed first from that edition, and dates them by its own claim (TOS-D-0111)',()=>{
    const [stratum,...rest]=oeuvre.works.FW.strata,file=planted['FW-1887'];
    expect(rest).toEqual([]);
    expect(stratum).toMatchObject({id:'1887',addresses:'addresses/FW-1887.json',witness:{state:'mapped',first:true,edition:'tos.edition.friedrich-nietzsche.die-froehliche-wissenschaft.leipzig-e-w-fritzsch-1887'}});
    expect(chronology.situations[stratum.dating].dating.value).toBe('1887');
    // The songs carry titles and no numbers: a song's unit is its place in the series.
    expect(file).toMatchObject({siglum:'FW',stratum:'1887',covers:'headed',review:{authority:'proposed_unreviewed',human:false}});
    const run=(name,from,to)=>Array.from({length:to-from+1},(_,index)=>`FW-${name}${from+index}`);
    expect(file.units).toEqual([...run('vorrede-',1,4),...run('',343,383),...run('lieder-',1,14)]);
    expect(file.skipped).toBeUndefined();
    // A unit has one first print, a stratum names its edition's claim, and a stratum's list is no other work's.
    expect(changed(()=>{},{...planted,'FW-1887':{...file,units:['FW-342',...file.units]}})).toEqual(['work FW: stratum 1887: FW-342 already has a first print']);
    expect(changed(copy=>{copy.works.FW.strata[0].witness.claim=copy.works.FW.witness.claim;})).toContain("work FW: stratum 1887: witness: a stratum cites its edition's claim of the parts it printed first");
    expect(changed(copy=>{delete copy.works.FW.strata[0].dating;})).toEqual(['work FW: stratum 1887: needs its dating']);
    expect(changed(copy=>{copy.works.FW.strata.push(copy.works.FW.strata[0]);})).toContain('work FW: stratum 1887: id');
    expect(changed(()=>{},{...planted,'FW-1887':{...file,stratum:'1888'}})).toEqual(['work FW: stratum 1887: addresses: stratum 1888 is not 1887']);
    expect(changed(()=>{},{...planted,FW:{...planted.FW,stratum:'1887'}})).toEqual(['work FW: addresses: stratum 1887 is not undefined']);
  });
  it('gives the later prefaces of GT, MA-I and M their own prints, and keeps the warning about each year',()=>{
    const later=(siglum,id)=>[oeuvre.works[siglum].strata,planted[`${siglum}-${id}`],chronology.situations[oeuvre.works[siglum].strata[0].dating]];
    const [gt,versuch,printed]=later('GT','1886'),[m,vorrede,titled]=later('M','1887');
    const [ma,framed,added]=later('MA-I','1886');
    expect([gt.length,ma.length,m.length]).toEqual([1,1,1]);
    expect(versuch.units).toEqual(Array.from({length:7},(_,index)=>`GT-versuch-einer-selbstkritik-${index+1}`));
    expect(vorrede.units).toEqual(Array.from({length:5},(_,index)=>`M-vorrede-${index+1}`));
    // The book of 1886 repeats the 638 sections; the stand addresses them once, in the print of 1878.
    expect(framed.units).toEqual([...Array.from({length:8},(_,index)=>`MA-I-vorrede-${index+1}`),'MA-I-nachspiel-1','MA-I-nachspiel-2']);
    expect(planted['MA-I'].units).toEqual(Array.from({length:638},(_,index)=>`MA-I-${index+1}`));
    expect([printed.dating.value,added.dating.value,titled.dating.value]).toEqual(['1886','1886','1887']);
    // The title page of 1886 prints no year; the note carries the Tree's warning to the reader.
    expect(printed.note.en).toMatch(/the title page prints none/);
    expect(titled.note.en).toMatch(/year on the title page/);
  });
  it('takes from a later edition only the parts its claim names against the first edition',()=>{
    const units=(...keys)=>keys.map((unit_key,index)=>({sequence:index+1,unit_key,source_page:index+1}));
    const map={schema_version:'tos_source_unit_page_map_v1',map_id:'tos.map.b',work_ref:'tos.work.friedrich-nietzsche.x',edition_ref:'tos.edition.b',witness:{item_ref:'tos.item.b'},status:'proposed',review_status:'unreviewed',method:{human_repeat_performed:false},
      series:[{series_key:'main',series_sequence:1,label_kind:'printed_number',unit_starts:units('1','2','3','5')}]};
    const claim=(object={})=>({claim_id:'c',subject_ref:'tos.edition.b',predicate:'first_publication_of_parts',evidence_refs:['map.json'],object:{date:'1887',earlier_edition_refs:['tos.edition.a'],parts:[{series_key:'main',first_unit_key:'2',last_unit_key:'5'}],...object}});
    const route={id:'1887',edition:'tos.edition.b',claim:'c',map:'map.json'},editions={'tos.edition.b':{home:'b'}};
    const plantIt=(given=claim(),first='tos.edition.a',read=map)=>stratumOf('X',{work:'x'},route,{first,editions,revision:'0'.repeat(40),readMap:()=>JSON.stringify(read),editionClaims:()=>({c:given})});
    expect(plantIt().addresses).toMatchObject({siglum:'X',stratum:'1887',covers:'numbered',units:['X-2','X-3','X-5'],skipped:['X-4']});
    expect(()=>plantIt(claim(),'tos.edition.other')).toThrow('X, 1887: c does not set the parts against tos.edition.other');
    expect(()=>plantIt({...claim(),predicate:'title_page_year'})).toThrow('is no claim of the parts tos.edition.b printed first');
    expect(()=>plantIt({...claim(),evidence_refs:[]})).toThrow('does not cite map.json');
    expect(()=>plantIt(claim({parts:[{series_key:'main',first_unit_key:'4',last_unit_key:'5'}]}))).toThrow('map.json has no units main 4–5');
    expect(()=>plantIt(claim(),'tos.edition.a',{...map,work_ref:'tos.work.friedrich-nietzsche.y'})).toThrow('map.json maps tos.work.friedrich-nietzsche.y');
  });
  it('refuses addresses from an edition that is not the first',()=>{
    const claim='tos.claim.work.x.first-publication-chronology',revision='0'.repeat(40);
    const claims={[claim]:{claim_id:claim,subject_ref:'tos.work.friedrich-nietzsche.x',object:{interval:{start:'1887',end:'1887'},stages:[{stage:'first',edition_ref:'tos.edition.a'}]}}};
    const editions={'tos.edition.a':{expressions:[]},'tos.edition.b':{expressions:[]}};
    const read=()=>{throw new Error('the map is not read');};
    expect(()=>witnessOf('X',{work:'x'},{claim,edition:'tos.edition.b',map:'map.json'},{claims,editions,revision,readMap:read})).toThrow(/TOS-D-0106/);
    expect(witnessOf('X',{work:'x'},{claim,edition:'tos.edition.b'},{claims,editions,revision}).witness).toMatchObject({state:'later',first:false});
    expect(witnessOf('X',{work:'x'},{claim,edition:'tos.edition.a'},{claims,editions,revision}).witness).toMatchObject({state:'held',first:true});
    expect(()=>witnessOf('X',{work:'y'},{claim,edition:'tos.edition.a'},{claims,editions,revision})).toThrow('X: tos.claim.work.x.first-publication-chronology is a claim about tos.work.friedrich-nietzsche.x');
    const later={...planted.JGB,witness:{...planted.JGB.witness,first:false}};
    expect(changed(()=>{},{...planted,JGB:later})).toContain('work JGB: addresses: tos.edition.friedrich-nietzsche.jenseits-von-gut-und-boese.leipzig-c-g-naumann-1886 is not a first edition');
    expect(changed(copy=>{Object.assign(copy.works.AC.witness,{state:'later',first:false});})).toContain('work AC: witness: a later witness gives no addresses');
    expect(witnessIssues({state:'mapped',edition:'tos.edition.a',first:true,claim})).toEqual(['a mapped witness gives the addresses']);
    expect(witnessIssues({state:'open',url:'http://x'})).toEqual(['an open witness needs its url, its label and the discovery that found it']);
    expect(addressesIssues({...planted.JGB,source:{tree:{record:'tos.x.y'}},witness:{},covers:'some'},{siglum:'JGB',kind:'work'})).toEqual([
      'source: the Tree record needs its id, path, sha256 and the Tree revision it was read at',
      'witness: needs its edition, its item and whether the edition is the first',
      'witness: needs its first-publication claim and its epistemic and review status',
      'covers some',
    ]);
  });
});

describe('the lexical criterion of the Knower\'s seed',()=>{
  const classes=words=>Object.fromEntries(words.map(word=>[word,knowerForm(word)]));
  it('keeps the knower as a figure apart from knowledge and from the act, whatever the capital letter',()=>{
    expect(classes(['Erkennende','erkennenden','Erkennender','Rein-Erkennenden','Reinerkennenden','Erkenner'])).toEqual(
      {Erkennende:'figure',erkennenden:'figure',Erkennender:'figure','Rein-Erkennenden':'figure',Reinerkennenden:'figure',Erkenner:'figure'});
    expect(classes(['Erkenntniss','Erkenntnis','Erkenntniß','Erkenntniſs','Selbsterkenntniss','Erkenntniss-Trieb'])).toEqual(
      {Erkenntniss:'knowledge',Erkenntnis:'knowledge',Erkenntniß:'knowledge',Erkenntniſs:'knowledge',Selbsterkenntniss:'knowledge','Erkenntniss-Trieb':'knowledge'});
    expect(classes(['erkenne','Erkennen','Erkennens','Erkennen-Wollen','erkennt','erkennend','erkannt','Erkannt','erkanntest','erkannten'])).toEqual(
      {erkenne:'act',Erkennen:'act',Erkennens:'act','Erkennen-Wollen':'act',erkennt:'act',erkennend:'act',erkannt:'act',Erkannt:'act',erkanntest:'act',erkannten:'act'});
  });
  it('leaves other verbs, the unknown and the stem\'s other words ungathered',()=>{
    for(const word of ['verkennen','verkannten','anerkennen','Anerkenntniss','aberkennen','zuerkennen','wiedererkennen','unerkannt','Unerkanntesten','erkenntlich','erkennbar','Erkennung','kennen','Kenner'])expect(knowerForm(word),word).toBeNull();
  });
  it('gathers the places of Zarathustra where the thought\'s words stand, as citations of the stand',()=>{
    expect(wordsOf('der Er¬ kennenden, der Rein-Erkennenden')).toEqual(['der','Erkennenden','der','Rein-Erkennenden']);
    const places=seedPlaces();
    expect(places).toHaveLength(60);
    for(const place of places){
      expect(place.cite).toMatchObject({w:'also-sprach-zarathustra'});
      for(const kind of Object.values(place.forms))expect(Object.keys(FORM_CLASSES)).toContain(kind);
    }
    expect(places.filter(place=>Object.values(place.forms).includes('figure'))).toHaveLength(16);
  });
});

describe('the reading of the seed in the first editions the Tree maps',()=>{
  const reading=seedReading(),change=(index,patch)=>({...reading,places:reading.places.map((place,at)=>at===index?{...place,...patch}:place)});
  const first=unit=>reading.places.findIndex(place=>place.unit===unit);
  it('keeps to the criterion, the addresses and the structure maps',()=>{
    expect(readingIssues(reading)).toEqual([]);
    expect(Object.keys(reading.witnesses)).toEqual(['GT','BA-1893','BA-1894','BA-1903','CV-1895','CV-1896','CV-1921','PHG','WL','DS','HL','SE','WB','MA-I','MA-II-VM','MA-II-WS','M','IM','FW','JGB','MA-I-1886','GT-1886','M-1887','FW-1887','GM','WA','GD','AC','EH','NW']);
  });
  it('reads every work whose units the stand addresses from the Tree, in the order they were written',()=>{
    const mapped=Object.entries(oeuvre.works).flatMap(([siglum,work])=>work.parts?.map(part=>[part.prefix,part])??[[siglum,work],...[...(work.prints??[]),...(work.strata??[])].map(piece=>[`${siglum}-${piece.id}`,piece])])
      .filter(([,work])=>work.witness?.state==='mapped').map(([siglum])=>siglum);
    expect([...Object.keys(reading.witnesses)].sort()).toEqual([...mapped].sort());
    const order=Object.keys(reading.witnesses);
    expect(reading.places.map(place=>order.indexOf(place.siglum))).toEqual(reading.places.map(place=>order.indexOf(place.siglum)).sort((a,b)=>a-b));
  });
  it('counts where the word stands as a participle or an agent noun, and where it only recognises',()=>{
    const counts=readingCounts(reading);
    expect(Object.fromEntries(Object.entries(counts).map(([siglum,senses])=>[siglum,senses.knowing?.figure??0])))
      .toEqual({GT:0,'BA-1893':0,'BA-1894':0,'BA-1903':0,'CV-1895':0,'CV-1896':0,'CV-1921':1,PHG:0,WL:0,DS:0,HL:1,SE:0,WB:2,'MA-I':7,'MA-II-VM':2,'MA-II-WS':1,M:3,IM:0,FW:14,JGB:6,'MA-I-1886':0,'GT-1886':0,'M-1887':0,'FW-1887':6,GM:6,WA:0,GD:2,AC:2,EH:0,NW:0});
    expect(counts.JGB.recognising).toEqual({act:5});
  });
  it('refuses a unit that cannot stand on the page, an unknown unit, an ungathered word and another scan',()=>{
    const at=first('JGB-71');
    expect(mappedStarts('JGB').starts.find(([unit])=>unit==='JGB-71')).toEqual(['JGB-71',93]);
    expect(readingIssues(change(at,{page:92})).join()).toMatch(/JGB-71.*does not stand on this page/);
    expect(readingIssues(change(at,{page:120})).join()).toMatch(/JGB-71.*does not stand on this page/);
    expect(readingIssues(change(at,{unit:'JGB-999'})).join()).toMatch(/JGB-999.*is not addressed/);
    expect(readingIssues(change(at,{words:['anerkennen']})).join()).toMatch(/anerkennen is not gathered/);
    expect(readingIssues(change(at,{page:271})).join()).toMatch(/outside the pages read/);
    const witness=(siglum,patch)=>({...reading,witnesses:{...reading.witnesses,[siglum]:{...reading.witnesses[siglum],...patch}}});
    expect(readingIssues(witness('JGB',{scan_sha256:'0'})).join()).toMatch(/JGB: read from another scan/);
    expect(mappedStarts('GT').scan).toBe(reading.witnesses.GT.inventory_sha256);
    expect(readingIssues(witness('GT',{inventory_sha256:'0'})).join()).toMatch(/GT: read from another scan/);
    expect(readingIssues(witness('GT',{read_on:undefined})).join()).toMatch(/GT: the day of its reading is not named/);
  });
  it('reads a stratum against the whole map of its edition, and keeps to the stratum\'s units',()=>{
    const at=first('FW-358'),{starts,addressed}=mappedStarts('FW-1887');
    expect([starts.length,addressed.size]).toEqual([464,59]);
    expect(reading.places[at]).toMatchObject({siglum:'FW-1887',page:307});
    expect(readingIssues(change(at,{unit:'FW-342',page:270})).join()).toMatch(/FW-342.*is not addressed/);
    // The pages of books I–IV, printed before, were not read again in this edition.
    expect(readingIssues(change(at,{page:100})).join()).toMatch(/outside the pages read/);
  });
  it('reads a unit printed in instalments on the pages of each, and never on the pages between them',()=>{
    const {starts,addressed}=mappedStarts('BA-1894'),at=unit=>starts.filter(([name])=>name===unit).map(([,from,to])=>[from,to]);
    // The first lecture began in the volume before and is addressed there; this volume holds its end.
    expect([at('BA-1'),at('BA-2'),at('BA-4')]).toEqual([[[12,17]],[[15,17],[35,36],[44,46]],[[92,94],[145,149]]]);
    expect([planted['BA-1894'].units.includes('BA-1'),addressed.has('BA-1')]).toEqual([false,true]);
    const place=first('BA-4');
    expect(reading.places[place]).toMatchObject({siglum:'BA-1894',page:93});
    expect(readingIssues(change(place,{page:62})).join()).toMatch(/BA-4.*does not stand on this page/);
    expect(readingIssues(change(place,{page:100})).join()).toMatch(/outside the pages read/);
    expect(readingIssues(change(first('BA-1'),{page:16})).join()).toMatch(/BA-1, page 16.*does not stand on this page/);
    // The one place of the figure in these two works: the animal that knows, in the first preface.
    expect(reading.places.filter(item=>/^(BA|CV)/.test(item.siglum)&&item.words.some(word=>knowerForm(word)==='figure'))).toEqual([{siglum:'CV-1921',unit:'CV-pathos-der-wahrheit-1',page:160,words:['erkennendes'],sense:'knowing'}]);
  });
  it('names an unnumbered piece by its heading, and never a place with neither unit nor piece',()=>{
    expect([...new Set(reading.places.filter(place=>place.piece).map(place=>`${place.siglum}: ${place.piece}`))]).toEqual([
      'GT: Vorwort an Richard Wagner','HL: Vorwort','MA-II-WS: [Gespräch zu Beginn]','MA-II-WS: [Gespräch am Schluss]','WA: Nachschrift','WA: Epilog']);
    expect(readingIssues(change(first('JGB-71'),{unit:undefined})).join()).toMatch(/needs either a unit or the heading/);
    expect(readingIssues({...reading,places:[...reading.places,reading.places[0]]}).join()).toMatch(/listed twice/);
    const voiced=reading.places.findIndex(place=>place.unit==='DS-7'&&place.voice);
    expect(readingIssues(change(voiced,{voice:undefined})).join()).toMatch(/DS-7.*listed twice/);
  });
});

describe('the observation of the edition\'s contents',()=>{
  it('reads each entry under its category heading, once',()=>{
    const html=`<ul class="category"><li id="li_published_work" class="category opened">
      <a href="javascript:;">Published Works</a><ul><li><a href="/texts/eKGWB/GT" class="nlink">Die Geburt der Trag&#246;die</a></li></ul></li>
      <li id="li_posthumous_fragment" class="category opened"><a href="javascript:;">Posthumous Fragments</a>
      <ul><li><a href="/texts/eKGWB/NF-1881,11">NF 1881, Gruppe 11</a></li><li><a href="/texts/eKGWB/GT">again</a></li></ul></li></ul>`;
    expect(readContents(html)).toEqual([
      {siglum:'GT',category:'Published Works',label:'Die Geburt der Tragödie'},
      {siglum:'NF-1881,11',category:'Posthumous Fragments',label:'NF 1881, Gruppe 11'},
    ]);
  });
});
