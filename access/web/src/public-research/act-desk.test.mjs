import '../observatory/human-forms-wasm-test-runtime.mjs';
import {expect,test,vi} from 'vitest';
import {Window} from 'happy-dom';
import {mountActDesk} from './act-desk.mjs';
import {createActJournal} from '../act-journal/journal.mjs';
import {createMemoryActStore} from '../act-journal/store.mjs';

const record={id:'affirmation:link:01:child',verb:{ru:'одно из имён дитяти',en:'is one of the child’s names'},
  grounds:[{w:'also-sprach-zarathustra',c:'I.02',u:['tos.text-unit.sid-78b5795aca827182f53ba266a3271646','tos.text-unit.sid-78b5795aca827182f53ba266a3271646'],q:'Unschuld ist das Kind'}]};
const terms=[{id:'child',original:{lemma:'Kind'},renderings:{ru:{tos:{term:'ребёнок'}}}}];

function setup(){
  const window=new Window({url:'http://localhost/zarathustra/'});
  const document=window.document;document.body.innerHTML='<div id="tree"></div>';
  const shell=document.querySelector('#tree');
  const item={id:record.id,kind:'relation',title:record.verb,record};
  const space={index:{revision:'r1',get:id=>id===record.id?item:null},actions:{terms:()=>terms}};
  const acts=createActJournal({store:createMemoryActStore(),locks:null,channel:null});
  const added=[];const actionLayer={addActions:list=>{added.push(...list);return ()=>{};},say:vi.fn(),copy:vi.fn(async()=>true),linkTo:()=>'http://localhost/zarathustra/?item=x'};
  const storage=new Map();const store={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)};
  const desk=mountActDesk({shell,actionLayer,space,acts,registry:null,api:{getQuestion:()=>''},locale:()=> 'en',profile:'zarathustra',storage:store});
  return {window,document,acts,desk,added,actionLayer,target:{type:'link',id:record.id,label:'one of the child’s names',item}};
}
const set=(document,id,value)=>{const node=document.querySelector(`#${id}`);node.value=value;node.dispatchEvent(new document.defaultView.Event(node.tagName==='SELECT'?'change':'input'));};

test('the desk adds its actions to the menu',()=>{
  const {added}=setup();
  expect(added.map(action=>action.id)).toEqual(['ticket','transfer','board','review','connect']);
});

test('a ticket with a proposal is checked on the device, saved, decided as a group and gathered into a packet',async()=>{
  const {document,acts,desk,target}=setup();
  await desk.openTicket(target);
  set(document,'ad-category','translation');set(document,'ad-variant','outdated');
  set(document,'ad-observation','the 1913 word; the Tree says ребёнок');
  const toggle=document.querySelector('#ad-propose');toggle.checked=true;toggle.dispatchEvent(new document.defaultView.Event('change'));
  set(document,'ad-field','verb');set(document,'ad-change-from','дитяти');set(document,'ad-change-to','ребёнка');set(document,'ad-term','child');
  expect(document.querySelector('#ad-to-lemma').value).toBe('ребёнок');
  const levels=[...document.querySelectorAll('.ad-check')].map(row=>row.dataset.level);
  expect(levels.every(level=>level==='ok')).toBe(true);
  document.querySelector('.ad-save').click();
  await vi.waitFor(async()=>expect((await acts.query({view:'summary'})).acts).toBe(2));
  const review=await acts.query({view:'review'});
  expect(review.groups[0]).toMatchObject({category:'translation',open_count:1});
  await desk.openReview();
  await vi.waitFor(()=>expect(document.querySelector('.ad-group')).not.toBeNull());
  expect(document.querySelector('.ad-group h3').textContent).toContain('Kind → ребёнок');
  const reason=document.querySelector('.ad-group input');reason.value='the Tree\'s word for Kind';
  document.querySelector('.ad-group .primary').click();
  await vi.waitFor(async()=>expect((await acts.query({view:'decided'})).unpacked).toBe(1));
  await vi.waitFor(()=>expect(document.querySelector('.ad-packet .primary')).not.toBeNull());
  document.querySelector('.ad-packet .primary').click();
  await vi.waitFor(async()=>expect((await acts.query({view:'decided'})).unpacked).toBe(0));
  const board=await acts.query({view:'board'});
  expect(board.tickets[0].status).toBe('reviewed');
});

test('the agent tier is the person\'s choice and the instruction carries the rules and roles',async()=>{
  const {document,desk}=setup();
  expect(desk.tier()).toBe('propose');
  desk.openConnect();
  const draft=document.querySelector('#ad-tier-draft');draft.checked=true;draft.dispatchEvent(new document.defaultView.Event('change'));
  expect(desk.tier()).toBe('draft');
  expect(desk.instruction()).toContain('Tier: draft.');
  expect(desk.instruction()).toContain('Philologist of the word (philologist)');
});

test('5,000 results of an army are reviewed as groups, the exceptions first, with spread samples read in one go',async()=>{
  const {simulateArmy}=await import('../../fixtures/army-simulator.mjs');
  const {document,acts,desk}=setup();
  const army=simulateArmy({agents:500,acts:17000,seed:21,start:Date.now()-3600000,stepMs:20});
  await acts.appendMany(army.acts);
  // One agent alone proposes a change nobody else makes: an exception.
  await acts.act({kind:'proposal',author:{type:'agent',id:'lone',model:'only-model'},targets:['sim:link:7'],grounds:['sim:place:1'],intent:'alone',
    body:{category:'translation',change:{field:'verb',from:'x',to:'y',term:'z',to_lemma:'y'}}});
  const proposals=(await acts.query({view:'summary'})).by_kind.find(row=>row.kind==='proposal').count;
  expect(proposals).toBeGreaterThanOrEqual(5000);
  let reads=0;const records=acts.records;acts.records=async ids=>{reads++;return records(ids);};
  const started=performance.now();
  await desk.openReview();
  const took=performance.now()-started;
  const groups=[...document.querySelectorAll('.ad-group')];
  expect(groups.length).toBeGreaterThan(1);
  expect(groups[0].dataset.exception).toBe('true');
  expect(document.querySelector('.ad-review-part').textContent).toContain('Read closely');
  expect(reads).toBe(1);
  expect(took).toBeLessThan(2000);
});

test('a repeated change at one place stands once in the review sample, with its count',async()=>{
  const {document,acts,desk}=setup();
  for(let n=0;n<5;n++)await acts.act({kind:'proposal',author:{type:'agent',id:`a${n}`,model:n%2?'m1':'m2'},targets:['affirmation:link:01:child'],grounds:[`place:zarathustra:de:I.01#u${n}`],intent:'word',
    body:{category:'translation',change:{field:'verb',from:'дитя',to:'ребёнок',term:'child',to_lemma:'ребёнок'}}});
  await desk.openReview();
  const rows=[...document.querySelectorAll('.ad-sample li')];
  expect(rows).toHaveLength(1);
  expect(rows[0].querySelector('.ad-count').textContent).toBe('×5');
});

test('review walks by keyboard and decides by the person\'s chords only (keymap: Alt+↑/↓, Ctrl+Enter, Ctrl+Shift+Enter)',async()=>{
  const {document,acts,desk}=setup();
  for(const [n,to] of [[0,'ребёнок'],[1,'младенец']])await acts.act({kind:'proposal',author:{type:'agent',id:`k${n}`,model:'m'},targets:[`affirmation:link:0${n+1}:child`],grounds:[`place:zarathustra:de:I.01#u${n}`],intent:'word',
    body:{category:'translation',change:{field:'verb',from:'дитя',to,term:'child',to_lemma:to}}});
  await desk.openReview();
  const reasons=()=>[...document.querySelectorAll('.ad-group input[id^="ad-reason-"]')];
  await vi.waitFor(()=>expect(reasons()).toHaveLength(2));
  expect(document.activeElement).toBe(reasons()[0]);
  const press=(init,agent=false)=>{const event=new document.defaultView.KeyboardEvent('keydown',{bubbles:true,cancelable:true,...init});
    if(agent)Object.defineProperty(event,'tosAgent',{value:true});document.activeElement.dispatchEvent(event);return event;};
  press({code:'ArrowDown',altKey:true});
  expect(document.activeElement).toBe(reasons()[1]);
  press({code:'ArrowUp',altKey:true});
  expect(document.activeElement).toBe(reasons()[0]);
  reasons()[0].value='the Tree\'s word';
  expect(press({code:'Enter',ctrlKey:true},true).defaultPrevented).toBe(false);
  const reviews=async()=>(await acts.query({view:'summary'})).by_kind.find(row=>row.kind==='review')?.count??0;
  expect(await reviews()).toBe(0);
  press({code:'Enter',ctrlKey:true,shiftKey:true});
  await vi.waitFor(async()=>expect(await reviews()).toBe(1));
  expect((await acts.query({view:'review'})).groups).toHaveLength(1);
  await vi.waitFor(()=>expect(reasons()).toHaveLength(1));
  await vi.waitFor(()=>expect(document.activeElement).toBe(reasons()[0]));
});

test('an open review opens «Accept» when the form check arrives, keeping the reason typed',async()=>{
  const {document,acts,desk}=setup();
  const place={w:'phaedo',u:['tos.text-unit.sid-8c581526119641b0aa82574612f36a2f','tos.text-unit.sid-8c581526119641b0aa82574612f36a2f'],s:1325,e:1493};
  const other={w:'on-nature',u:['tos.text-unit.sid-280cdf71388d42a88fd4d41e5181ec87','tos.text-unit.sid-280cdf71388d42a88fd4d41e5181ec87'],s:2,e:588};
  const quotes={from:'ἀπὸ τοῦ σώματος ἀπαλλαγήν',to:'nil igitur mors est ad nos'};
  await acts.act({kind:'proposal',author:{type:'agent',id:'finder',model:'m1',role:'link-finder'},targets:['antiquity:reading:phaedo-separation'],grounds:['antiquity:reading:nature-death'],intent:'link',
    body:{category:'relation',variant:'missing',change:{statement:'Death as the soul\'s release and death as nothing to us: two answers to one fear.',link:{kind:'contrasts',from:place,to:other,quotes}}}});
  await desk.openReview();
  await vi.waitFor(()=>expect(document.querySelector('.ad-group .primary')).not.toBeNull());
  expect(document.querySelector('.ad-group .primary').disabled).toBe(true);
  const reason=document.querySelector('.ad-group input[id^="ad-reason-"]');reason.value='both quotations stand';
  const proposal=(await acts.query({view:'review'})).groups[0].open[0];
  const cite=(locator,label,language)=>({work:{title:{en:'Phaedo'},author:{en:'Plato'}},locator:{en:locator},witness:{label,language,licence:'CC BY-SA 4.0'}});
  await acts.act({kind:'note',author:{type:'human',id:'local-person',session:'bonsai-apply'},targets:[`act:${proposal}`],grounds:[],intent:'form filled',
    body:{text:'The link form is filled.',form:'link',version:1,ok:true,checker:'bonsai/lib/canon-forms.mjs',problems:[],card:{kind:'contrasts',quotes,
      from:cite('64c','Platonis Opera · 1905 · John Burnet','grc'),to:cite('III 830–842','Lucretius','la')}}});
  await vi.waitFor(()=>expect(document.querySelector('.ad-group .primary').disabled).toBe(false),{timeout:3000});
  expect(document.querySelector('.ad-group input[id^="ad-reason-"]').value).toBe('both quotations stand');
});
test('a link proposal is accepted only with a filled canon form, its places shown with their sources',async()=>{
  const {document,acts,desk}=setup();
  const place={w:'phaedo',u:['tos.text-unit.sid-8c581526119641b0aa82574612f36a2f','tos.text-unit.sid-8c581526119641b0aa82574612f36a2f'],s:1325,e:1493};
  const other={w:'on-nature',u:['tos.text-unit.sid-280cdf71388d42a88fd4d41e5181ec87','tos.text-unit.sid-280cdf71388d42a88fd4d41e5181ec87'],s:2,e:588};
  await acts.act({kind:'proposal',author:{type:'agent',id:'finder',model:'m1',role:'link-finder'},targets:['antiquity:reading:phaedo-separation'],grounds:['antiquity:reading:nature-death'],intent:'link',
    body:{category:'relation',variant:'missing',change:{statement:'Death as the soul\'s release and death as nothing to us: two answers to one fear.',link:{kind:'contrasts',from:place,to:other}}}});
  await desk.openReview();
  await vi.waitFor(()=>expect(document.querySelector('.ad-form')).not.toBeNull());
  const accept=()=>document.querySelector('.ad-group .primary');
  expect(accept().disabled).toBe(true);
  expect(document.querySelector('.ad-form').dataset.filled).toBe('false');
  expect(document.querySelector('.ad-form-missing').textContent).toContain('Quotation of place 1');
  expect(document.querySelector('.ad-source-quote').dataset.empty).toBe('true');
  // The bonsai's applier answers a filled form with its card: the desk shows the sources and opens «Accept».
  const proposal=(await acts.query({view:'review'})).groups[0].open[0];
  await acts.act({kind:'proposal',author:{type:'agent',id:'finder',model:'m1',role:'link-finder'},targets:['antiquity:reading:phaedo-separation'],grounds:['antiquity:reading:nature-death'],intent:'link',replaces:proposal,
    body:{category:'relation',variant:'missing',change:{statement:'Death as the soul\'s release and death as nothing to us: two answers to one fear.',link:{kind:'contrasts',from:place,to:other,quotes:{from:'ἀπὸ τοῦ σώματος ἀπαλλαγήν',to:'nil igitur mors est ad nos'}}}}});
  const groups=(await acts.query({view:'review'})).groups,filled=groups.flatMap(group=>group.open).find(id=>id!==proposal);
  const cite=(locator,label,language)=>({work:{title:{en:'Phaedo'},author:{en:'Plato'}},locator:{en:locator},witness:{label,language,licence:'CC BY-SA 4.0'}});
  await acts.act({kind:'note',author:{type:'human',id:'local-person',session:'bonsai-apply'},targets:[`act:${filled}`],grounds:[],intent:'form filled',
    body:{text:'The link form is filled.',form:'link',version:1,ok:true,checker:'bonsai/lib/canon-forms.mjs',problems:[],card:{kind:'contrasts',quotes:{from:'ἀπὸ τοῦ σώματος ἀπαλλαγήν',to:'nil igitur mors est ad nos'},
      from:cite('64c','Platonis Opera · 1905 · John Burnet','grc'),to:cite('III 830–842','Lucretius','la')}}});
  await desk.openReview();
  await vi.waitFor(()=>expect(document.querySelectorAll('.ad-form[data-filled=true]').length).toBeGreaterThan(0));
  const box=document.querySelector('.ad-form[data-filled=true]').closest('.ad-group');
  expect(box.querySelector('.ad-source-quote').textContent).toBe('ἀπὸ τοῦ σώματος ἀπαλλαγήν');
  expect(box.querySelector('.ad-source-byline').textContent).toContain('PlatoPhaedo64c');
  expect([...box.querySelectorAll('.ad-source[data-end="1"] .ad-chip')].map(chip=>chip.textContent)).toEqual(['Platonis Opera · 1905 · John Burnet','grc','CC BY-SA 4.0']);
  expect(box.querySelector('.ad-form-kind-word').textContent).toBe('contrasts with');
  expect(box.querySelector('.primary').disabled).toBe(false);
});
