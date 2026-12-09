import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {checkLinkForm,formOf,formedLink,normalizeQuote,proposerProblems,quoteHolds,shortLicence,sourceTiers} from '../../../../bonsai/lib/canon-forms.mjs';
import {acceptedLink} from '../../../../bonsai/lib/accepted-links.mjs';
import {buildLocators,canonReady,readingUnits} from '../../../../bonsai/lib/canon-ready.mjs';
import {formContext} from '../../../../bonsai/lib/apply-accepted.mjs';
import {problemText} from './canon-form-view.mjs';

const root=new URL('../../../../',import.meta.url).pathname;
// The places of other works keep their text in the bonsai: their quotations are checked without the corpus.
const ctx=formContext(root,'antiquity',{readPlace:()=>({unchecked:true})});
const base=formContext(root,'antiquity');
ctx.readPlace=(place,language)=>place.loc?base.readPlace(place,language):{unchecked:true};
const seneca={w:'letters',loc:'1.1'},sextus={w:'outlines',loc:'I.8'};
const text=place=>ctx.fragments.places[place.w][place.loc].texts[ctx.fragments.works[place.w].original];
const proposal=(link,statement='Сенека зовёт беречь время; Секст учит удерживаться от суждения: две практики свободы.',extra={})=>({id:'p1',kind:'proposal',
  author:{type:'agent',id:'finder',model:'m1'},grounds:['antiquity:reading:letters-time'],targets:['antiquity:reading:letters-time'],at:'2026-12-09T03:00:00.000Z',
  body:{category:'relation',variant:'missing',change:{statement,link}},...extra});
const quotes={from:text(seneca).slice(0,40),to:text(sextus).slice(5,60)};

describe('the canon form of a link',()=>{
  it('applies to a relation proposal, and names the missing pair of places',()=>{
    expect(formOf(proposal({kind:'contrasts',from:seneca,to:sextus})).form.id).toBe('link');
    expect(formOf({...proposal(null),body:{category:'relation',change:{statement:'x'}}}).missing).toMatch(/no exact pair/);
    expect(formOf({...proposal(null),body:{category:'translation',change:{from:'a',to:'b'}}})).toBeNull();
  });
  it('asks the proposer for the kind, both places, both quotations, the reason, the grounds and the model',()=>{
    const paths=record=>proposerProblems(record).map(item=>item.path);
    expect(paths(proposal({kind:'contrasts',from:seneca,to:sextus,quotes}))).toEqual([]);
    expect(paths(proposal({kind:'influences',from:seneca,to:seneca},'коротко',{grounds:[],author:{type:'agent',id:'x'}})))
      .toEqual(['change.link.kind','change.link.to','change.link.quotes.from','change.link.quotes.to','change.statement','grounds','author.model']);
    expect(paths(proposal({kind:'contrasts',from:seneca,to:sextus,quotes:{from:'кратко',to:'x'.repeat(401)}}))).toEqual(['change.link.quotes.from','change.link.quotes.to']);
  });
  it('compares a quotation word for word, whatever the spaces, the Unicode form or the apostrophe',()=>{
    expect(normalizeQuote(' καθ’  οἱονδήποτε\n τρόπον ')).toBe('καθ\' οἱονδήποτε τρόπον');
    expect(quoteHolds('καθ\' οἱονδήποτε','νοουμένων καθ’ οἱονδήποτε τρόπον')).toBe(true);
    expect(quoteHolds('οἱονδήποτε λόγον','νοουμένων καθ’ οἱονδήποτε τρόπον')).toBe(false);
  });
  it('completes both ends from the bonsai and checks each quotation against the place',()=>{
    const ok=checkLinkForm(proposal({kind:'contrasts',from:seneca,to:sextus,quotes}),ctx);
    expect(ok.problems).toEqual([]);
    expect(ok.card.from).toMatchObject({work:{title:{ru:'Нравственные письма к Луцилию'}},witness:{language:'la',licence:'CC BY-SA 4.0',held:'fragments.json'}});
    expect(ok.card.to.locator).toBeTruthy();
    const wrong=checkLinkForm(proposal({kind:'contrasts',from:seneca,to:sextus,quotes:{...quotes,to:'οὐδὲν τούτων ἀληθές ἐστιν'}}),ctx);
    expect(wrong.problems.map(item=>item.path)).toEqual(['change.link.quotes.to']);
  });
  it('refuses to write a link whose form or review is not filled, and keeps the form in the written link',()=>{
    const decided={proposal:'p1',review:'r1',decision:'accept'},review=reason=>({id:'r1',at:'2026-12-09T03:05:00.000Z',body:{decision:'accept',reason}});
    expect(formedLink(proposal({kind:'contrasts',from:seneca,to:sextus}),decided,review('да'),ctx,acceptedLink).reason).toMatch(/quotes\.from/);
    expect(formedLink(proposal({kind:'contrasts',from:seneca,to:sextus,quotes}),decided,review(' '),ctx,acceptedLink).reason).toMatch(/no reason/);
    const {record}=formedLink(proposal({kind:'contrasts',from:seneca,to:sextus,quotes}),decided,review('обе практики'),ctx,acceptedLink);
    expect(record).toMatchObject({kind:'contrasts',form:'act:p1',quotes:{from:normalizeQuote(quotes.from)},cite:{from:{held:'fragments.json'}},
      proposed:{by:{type:'agent',id:'finder',model:'m1'},at:'2026-12-09T03:00:00.000Z'},accepted:{proposal:'p1',reason:'обе практики'}});
  });
  it('shows a source in three tiers: the essence, the edition, the provenance',()=>{
    const {card}=checkLinkForm(proposal({kind:'contrasts',from:seneca,to:sextus,quotes}),ctx);
    const tiers=sourceTiers(card.to,quotes.to,'ru');
    expect(tiers.essence).toMatchObject({author:'Секст Эмпирик',quote:quotes.to});
    expect(tiers.edition.map(row=>row.key)).toEqual(expect.arrayContaining(['edition','date','language','licence','scan']));
    expect(tiers.provenance.map(row=>row.key)).toEqual(expect.arrayContaining(['coordinates','readings','held']));
  });
  it('reads the full source of a corpus witness from the Tree\'s witnesses',()=>{
    const phaedo=ctx.collection.passages.find(item=>item.id==='phaedo-separation').body.cite[0];
    const {card}=checkLinkForm(proposal({kind:'contrasts',from:phaedo,to:sextus,quotes:{from:'ἀπὸ τοῦ σώματος',to:quotes.to}}),ctx);
    expect(card.from.locator).toEqual({ru:'64c',en:'64c'});
    expect(card.from.witness.custody).toMatchObject({tree:{work:'tos.work.retained-antiquity.phaedo'},publication:{place:'Oxford',publisher:'Clarendon Press',date:'1905'},rights:{status:'licensed'}});
    expect(shortLicence('Creative Commons Attribution-ShareAlike 4.0 International')).toBe('CC BY-SA 4.0');
  });
  it('speaks the checker\'s problems in the person\'s language',()=>{
    expect(problemText('6 characters; at least 20: what each place says and why the kind fits','ru')).toMatch(/^6 знаков; нужно не меньше 20/);
    expect(problemText('something new','ru')).toBe('something new');
  });
});

describe('the bonsai\'s readiness for the canon forms',()=>{
  it('gathers locators only for the units the readings cite, from the corpus',()=>{
    const collection=ctx.collection,units=readingUnits(collection),[unit]=units;
    const work=Object.entries(ctx.alignment.works)[0];
    const read=()=>({versions:[{id:work[1].original.versionId,revision:'r',units:[{id:unit,reference:'57a'},{id:'other',reference:'58'},{id:'x',reference:'Unit 3'}]}]});
    const module=buildLocators({works:{[work[0]]:work[1]}},read,collection);
    expect(module.works[work[0]].units).toEqual({[unit]:'57a'});
  });
  it('reports every place the stand cites, ready or with the gap and how to fill it',()=>{
    const report=canonReady(root,'antiquity');
    expect(report.places).toBeGreaterThan(700);
    expect(report.ready).toBeGreaterThan(650);
    for(const gap of report.gaps)expect(gap.fill).toBeTruthy();
    // The stand's locators module, gathered from the corpus, gives every reading's unit its locator.
    expect(report.gaps.filter(gap=>gap.field==='locator').reduce((sum,gap)=>sum+gap.places,0)).toBeLessThan(10);
    expect(JSON.parse(readFileSync(join(root,'bonsai','antiquity','locators.json'),'utf8')).schema).toBe('tos.bonsai.locators.v1');
  });
});
