import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {checkBonsai,loadBonsai} from '../../../../bonsai/lib/graft.mjs';
import {semanticRegistry} from '../../../../bonsai/lib/objects.mjs';
import {loadAddresses} from '../../../../bonsai/lib/oeuvre.mjs';
import {placeKey,textOf,thoughtCites,thoughtIssues,writtenIn} from '../../../../bonsai/lib/thought.mjs';
import {knowerForm} from '../../../../bonsai/review/knower/forms.mjs';
import {seedReading,wordsOf} from '../../../../bonsai/review/knower/seed.mjs';
import {circleOf,growThought,madeThought,thoughtReadings} from '../../../../bonsai/review/knower/thought.mjs';

const root=new URL('../../../../',import.meta.url).pathname;
const {home,modules}=loadBonsai(root,'knower'),{thought,oeuvre,chronology,fragments}=modules;
const addresses=loadAddresses(home,oeuvre),registry=semanticRegistry(root),ground={oeuvre,chronology,addresses};
const issues=module=>thoughtIssues(module,{...ground,registry});
const changed=change=>{const copy=structuredClone(thought);change(copy);return issues(copy);};
const conception=(module,id)=>module.conceptions.find(item=>item.id===id);
const link=(module,id)=>module.links.find(item=>item.id===id);
const chapters=new Map(),chapter=key=>{if(!chapters.has(key))chapters.set(key,JSON.parse(readFileSync(`${root}bonsai/zarathustra/witnesses/${key}.json`,'utf8')).units.de);return chapters.get(key);};
const textAt=cite=>{
  if(cite.loc)return fragments.places[cite.w][cite.loc].texts.de;
  const units=chapter(cite.c),at=id=>units.findIndex(([unit])=>unit===id);
  return units.slice(at(cite.u[0]),at(cite.u[1])+1).map(([,,text])=>text).join('\n');
};

describe('the core of the thought in the Knower bonsai',()=>{
  it('stands on the oeuvre, the first editions\' sentences and the Tree\'s registries',()=>{
    expect(checkBonsai(root,'knower').problems.filter(issue=>/^(thought|fragments)/.test(issue))).toEqual([]);
  });
  it('is what the maker\'s claims and the readers\' verdicts give',()=>{
    expect(growThought(ground)).toEqual(thought);
  });
  it('rests every conception on a sentence with a word its circle asks for',()=>{
    const asks=({at})=>thought.circles.find(({places})=>places.includes(placeKey(at))).rule.forms;
    const words=Object.groupBy(thoughtCites(thought),item=>item.conception);
    expect(thought.conceptions.filter(item=>!words[item.id].some(({cite})=>wordsOf(textAt(cite)).some(word=>asks(item).includes(knowerForm(word))))).map(({id})=>id)).toEqual([]);
  });
  it('reads its phrases on the pages where the seed found the word',()=>{
    const pages={};for(const place of seedReading().places)(pages[placeKey(place)]??=[]).push(place.page);
    for(const {id,at,formula} of thought.conceptions.filter(({at})=>!at.chapter)){
      const images=formula.cite.flatMap(({w,loc})=>fragments.places[w][loc].images);
      expect(images.some(image=>pages[placeKey(at)].includes(image)),id).toBe(true);
    }
  });
  it('orders the places by when they were written, not by when they were printed',()=>{
    const order=thought.conceptions.map(({id})=>id);
    // The first preface was written in 1872 and first printed in 1921; the fifth book of FW came five years after the first four.
    expect(order[0]).toBe('gt-1');
    expect(order.indexOf('cv-1')).toBeLessThan(order.indexOf('hl-1'));
    expect(chronology.situations[conception(thought,'cv-1').dating].dating.value).toBe('1921');
    expect(order.indexOf('fw-343')).toBeGreaterThan(order.indexOf('jgb-230'));
    expect(order.indexOf('fw-324')).toBeLessThan(order.indexOf('za-i-04'));
    expect(order.at(-1)).toBe('ac-38');
  });
});

describe('the years a place was written in',()=>{
  it('come from the branch and end with the first print',()=>{
    expect(writtenIn(oeuvre,chronology,{siglum:'FW'})).toEqual({from:1880,to:1882});
    expect(writtenIn(oeuvre,chronology,{siglum:'JGB'})).toEqual({from:1885,to:1886});
    // The Antichrist came out years after it was written: its branch closes the interval.
    expect(writtenIn(oeuvre,chronology,{siglum:'AC'})).toEqual({from:1885,to:1888});
  });
  it('follow what a later edition added, and the year a print itself names',()=>{
    expect(writtenIn(oeuvre,chronology,{siglum:'FW',stratum:'1887'})).toEqual({from:1885,to:1887});
    expect(writtenIn(oeuvre,chronology,{siglum:'CV',print:'1921'},{year:1872})).toEqual({from:1872,to:1872});
  });
});

describe('the circle of the core',()=>{
  it('is every section of the books read where the figure is named',()=>{
    const {places,silent}=circleOf({forms:['figure']},ground);
    expect(thought.circles[0]).toMatchObject({id:'figure',places,silent});
    expect(places).toEqual(expect.arrayContaining(['FW-344','MA-II-WS [Gespräch zu Beginn]','Za-II II.15']));
    expect(silent).toEqual(expect.arrayContaining(['GT','WA']));
  });
  it('is, for knowledge, every early section with two words of knowing that does not name the knower',()=>{
    const [figure,knowledge]=thought.circles;
    expect(knowledge).toMatchObject({id:'knowledge-until-1876',of:'erkenntniss',...circleOf(knowledge.rule,{...ground,taken:new Set(figure.places)})});
    expect(thought.conceptions.filter(({of})=>of.includes('erkenntniss')&&of.includes('der-erkennende'))).toEqual([]);
  });
  it('counts the words the rule names, up to the year it names, and leaves out what an earlier circle holds',()=>{
    const rule={forms:['knowledge','act'],least:2,until:1876},taken=new Set(circleOf({forms:['figure']},ground).places),{places,silent}=circleOf(rule,{...ground,taken});
    const words=key=>seedReading().places.filter(place=>placeKey(place)===key&&place.sense==='knowing').flatMap(place=>place.words);
    expect(places).toEqual(expect.arrayContaining(['GT-15','PHG-3','WL-1','WB-9']));
    expect(places.filter(key=>taken.has(key)||words(key).length<2)).toEqual([]);
    // HL-1 names the knower, GT-3 has one word, and Menschliches came out after 1876.
    expect(places.filter(key=>['HL-1','GT-3'].includes(key)||/^(?:MA|M|FW|JGB)-/.test(key))).toEqual([]);
    expect(silent).not.toContain('MA-I');
    expect(circleOf({...rule,least:1},{...ground,taken}).places.length).toBeGreaterThan(places.length);
  });
  it('holds a place once, in one circle of one concept',()=>{
    const [figure]=thought.circles,again=copy=>copy.circles.push({...structuredClone(figure),id:'again',places:[figure.places[0]]});
    expect(changed(again)).toEqual([`circle again: ${figure.places[0]} is listed in circle figure already`]);
    expect(changed(copy=>{copy.circles[0].of='nobody';})).toContain('circle figure: nobody is no concept of the core');
    expect(changed(copy=>{conception(copy,'cv-1').of=['nobody'];})).toContainEqual(expect.stringMatching(/^conception cv-1: is not a conception of der-erkennende/));
  });
  it('asks a conception or a reason for every place',()=>{
    const [first]=thought.outside,[early]=thought.conceptions,held=thought.circles.find(({places})=>places.includes(placeKey(first.at)));
    expect(changed(copy=>{copy.outside.shift();})).toEqual([`circle ${held.id}: ${placeKey(first.at)} has neither a conception nor a reason`]);
    expect(changed(copy=>{copy.outside[0].at=early.at;})).toContain(`outside ${placeKey(early.at)}: ${placeKey(early.at)} is answered by conception ${early.id} already`);
    expect(changed(copy=>{copy.outside[0].reason.en='';})).toContain(`outside ${placeKey(first.at)}: no reason in both languages`);
  });
});

describe('what the check of the core refuses',()=>{
  const refused=[
    ['a dating the oeuvre does not give',copy=>{conception(copy,'hl-1').dating=conception(copy,'wb-5').dating;},/^conception hl-1: dated by/],
    ['years the records do not give',copy=>{conception(copy,'ac-38').written.to=1895;},/^conception ac-38: written in 1885–1895, the records say 1885–1888$/],
    ['a later place set before an earlier one',copy=>{copy.conceptions.push(copy.conceptions.shift());},/^conception gt-1: stands after ac-38/],
    ['a sentence from outside the place',copy=>{conception(copy,'m-450').formula=conception(copy,'m-459').formula;},/^conception m-450: cites morgenroethe M-459, outside its place$/],
    ['a unit of another edition',copy=>{delete conception(copy,'fw-344').at.stratum;},/^conception fw-344: FW-344 is not addressed in FW$/],
    ['a thesis that is more than one line',copy=>{conception(copy,'m-450').thesis.ru+='\n…';},/^conception m-450: the thesis is not one line/],
    ['a place with no voice',copy=>{conception(copy,'za-ii-12').voice.kind='work';},/^conception za-ii-12: whose voice/],
    ['an admission without its verdict',copy=>{Object.assign(conception(copy,'hl-1'),{admission:'map',reading:{...conception(copy,'hl-1').reading,verdict:'undecided'}});},/^conception hl-1: map does not rest on the verdict undecided$/],
    ['a maker who reads its own claims',copy=>{copy.readers.push(copy.makers[0]);},/reads its own claims$/],
    ['a link from the earlier place to the later',copy=>{const item=copy.links[0];Object.assign(item,{from:item.to,to:item.from,id:`${item.to}:${item.from}`});},/leads to a place that was not written before$/],
    ['a verb that is not the relation\'s',copy=>{link(copy,'gm-iii-24:fw-344').verb={ru:'повторяет',en:'repeats'};},/^link gm-iii-24:fw-344: the verb is not the relation's$/],
    ['a link that does not say what became different',copy=>{delete link(copy,'gm-iii-24:fw-344').change;},/^link gm-iii-24:fw-344: no change in both languages$/],
    ['a link on the map with a held end',copy=>{Object.assign(conception(copy,'fw-344'),{admission:'held',reading:{...conception(copy,'fw-344').reading,verdict:'undecided'}});},/^link gm-iii-24:fw-344: is on the map while an end is not$/],
  ];
  it.each(refused)('%s',(_,change,issue)=>{
    expect(changed(change)).toEqual(expect.arrayContaining([expect.stringMatching(issue)]));
  });
});

describe('growing the core from its claims and readings',()=>{
  const reading=(record,found)=>({...thoughtReadings()[0],reader:{...thoughtReadings()[0].reader,id:record},record,conceptions:{},links:{},...found});
  const grown=(...readings)=>growThought({...ground,readings:[...thoughtReadings(),...readings]});
  it('lets a later reading replace an earlier one',()=>{
    const held=grown(reading('second',{conceptions:{'hl-1':{verdict:'undecided',note:'…'}}}));
    expect(conception(held,'hl-1')).toMatchObject({reading:{reader:'second',verdict:'undecided'},admission:'held'});
  });
  it('puts the reader\'s revision into the core and leaves the maker\'s claim in its record',()=>{
    const thesis={ru:'Исправлено.',en:'Revised.'},made=madeThought()[0].conceptions.find(({id})=>id==='hl-1').thesis;
    expect(conception(grown(reading('second',{conceptions:{'hl-1':{verdict:'revise',note:'…',revised:{thesis}}}})),'hl-1')).toMatchObject({thesis,admission:'map'});
    expect(made).not.toEqual(thesis);
  });
  it('refuses a revision without its text and a verdict on nothing',()=>{
    expect(()=>grown(reading('second',{conceptions:{'hl-1':{verdict:'revise',note:'…'}}}))).toThrow('hl-1: a claim is revised exactly where the verdict says so');
    expect(()=>grown(reading('second',{links:{'hl-1:cv-1':{verdict:'confirmed',note:'…'}}}))).toThrow('which no maker claims');
  });
});
