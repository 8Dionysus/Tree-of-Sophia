// @vitest-environment happy-dom
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {chronicleOf,contributionOf,keptLook,newlyEarned,CHRONICLE_CONTRACT} from './chronicle.mjs';
import {mergeProgress} from './progress.mjs';

const person={type:'human',id:'local-person'}, agent={type:'agent',id:'codex',role:'cartographer'};
let seq=0;
const row=(record)=>({seq:++seq,record:{at:'2026-12-10T08:00:00Z',...record}});
beforeEach(()=>{seq=0;});

describe('the chronicle reads contributions from the journal',()=>{
  it('knows a remark, a decision with its reason and a proposal of the person, and nothing of an agent',()=>{
    expect(contributionOf({id:'a',kind:'ticket',author:person,body:{observation:' Тут  нет цитаты '}})).toMatchObject({type:'remark',text:'Тут нет цитаты'});
    expect(contributionOf({id:'b',kind:'review',author:person,body:{decision:'reject',reason:'Не то место'}})).toMatchObject({type:'reject',reason:'Не то место'});
    expect(contributionOf({id:'c',kind:'review',author:person,body:{decision:'accept-with-edit',reason:'ok'}})).toMatchObject({type:'accept'});
    expect(contributionOf({id:'d',kind:'proposal',author:person,body:{change:{statement:'Связь'}}})).toMatchObject({type:'proposal',text:'Связь'});
    expect(contributionOf({id:'e',kind:'ticket',author:agent,body:{observation:'x'}})).toBeNull();
    expect(contributionOf({id:'f',kind:'ticket',author:person,withdrawn:true})).toBeNull();
  });

  it('gathers what grew from a remark and the statement of an accepted thread',()=>{
    const rows=[
      row({id:'r1',kind:'ticket',author:person,body:{observation:'Федон перекликается с Ницше'}}),
      row({id:'p1',kind:'proposal',author:agent,parents:['r1'],body:{change:{statement:'Федон 64a ↔ Заратустра I'}},grounds:['place:a','place:b']}),
      row({id:'n1',kind:'note',author:agent,targets:['act:r1'],body:{text:'Посмотрел'}}),
      row({id:'l1',kind:'lease',author:agent,targets:['act:r1'],intent:'Беру в работу'}),
      row({id:'v1',kind:'review',author:person,targets:['group:relation:x'],body:{decision:'accept',reason:'Верно'}}),
    ];
    const chronicle=chronicleOf(rows.reverse(),{proposalOfReview:new Map([['v1','p1']])});
    expect(chronicle.remarks).toHaveLength(1);
    expect(chronicle.remarks[0].fruits.map(fruit=>fruit.id)).toEqual(['p1','n1']);
    expect(chronicle.remarks[0].fruits[0].by).toBe('cartographer');
    expect(chronicle.threads[0]).toMatchObject({statement:'Федон 64a ↔ Заратустра I',places:['place:a','place:b'],reason:'Верно'});
  });
});

describe('a group review and a burst of acts',()=>{
  it('gives a thread to every proposal one review accepted',()=>{
    const rows=[
      row({id:'p1',kind:'proposal',author:agent,body:{change:{statement:'Первая'}}}),
      row({id:'p2',kind:'proposal',author:agent,body:{change:{statement:'Вторая'}}}),
      row({id:'v1',kind:'review',author:person,body:{decision:'accept',reason:'Обе верны'}}),
    ];
    const chronicle=chronicleOf(rows,{proposalOfReview:new Map([['v1',['p1','p2']]])});
    expect(chronicle.threads.map(thread=>thread.statement)).toEqual(['Первая','Вторая']);
  });

  it('keeps the reason but awards no thread when a decision no longer accepts any proposal',()=>{
    const rows=[
      row({id:'p1',kind:'proposal',author:agent,body:{change:{statement:'Первая'}}}),
      row({id:'v1',kind:'review',author:person,body:{decision:'accept-with-edit',edit:'Поправка',reason:'точнее'}}),
      row({id:'w1',kind:'withdrawal',author:person,targets:['act:p1']}),
    ];
    const chronicle=chronicleOf(rows,{proposalOfReview:new Map()});
    expect(chronicle.reasons.map(review=>review.reason)).toEqual(['точнее']);
    expect(chronicle.threads).toEqual([]);
    expect(newlyEarned(chronicle,{}).some(item=>item.milestone.id==='first-thread')).toBe(false);
  });

  it('shows a link accepted with an edit in the person\'s own wording',()=>{
    const rows=[
      row({id:'p1',kind:'proposal',author:agent,body:{change:{statement:'Как предложил агент'}}}),
      row({id:'v1',kind:'review',author:person,body:{decision:'accept-with-edit',edit:' Как поправил человек ',reason:'точнее'}}),
    ];
    const chronicle=chronicleOf(rows,{proposalOfReview:new Map([['v1',['p1']]])});
    expect(chronicle.threads[0].statement).toBe('Как поправил человек');
    expect(newlyEarned(chronicle,{}).find(item=>item.milestone.id==='first-thread').mark.epigraph).toBe('Как поправил человек');
  });
});

describe('milestones are earned once, with an epigraph from the act itself',()=>{
  const rows=()=>[
    row({id:'r1',kind:'ticket',author:person,body:{observation:'Первое замечание'}}),
    row({id:'v1',kind:'review',author:person,body:{decision:'reject',reason:'Цитата не дословна'}}),
  ];
  const now=new Date('2026-12-10T09:00:00Z');

  it('writes the first remark and the reasoned refusal, never again once marked',()=>{
    const earned=newlyEarned(chronicleOf(rows()),{}, {now});
    expect(earned.map(item=>item.milestone.id)).toEqual(['first-remark','reasoned-refusal']);
    expect(earned[0].mark).toEqual({at:now.toISOString(),epigraph:'Первое замечание',act:'r1'});
    expect(earned[1].mark.epigraph).toBe('Цитата не дословна');
    const marks=Object.fromEntries(earned.map(item=>[item.milestone.id,item.mark]));
    expect(newlyEarned(chronicleOf(rows()),marks,{now})).toEqual([]);
  });

  it('keeps «Свой облик» to the application and to a look kept long enough',()=>{
    const id=CHRONICLE_CONTRACT.milestones.find(item=>item.when?.look==='kept').id;
    const look={sha:'abc1234',subject:'Карточка шире, шрифт крупнее'};
    expect(newlyEarned(chronicleOf([]),{}, {look,now}).map(item=>item.milestone.id)).not.toContain(id);
    expect(newlyEarned(chronicleOf([]),{}, {look,now,live:true,door:'app:practice'})).toEqual([]);
    const [earned]=newlyEarned(chronicleOf([]),{}, {look,now,live:true,door:'app:work'});
    expect(earned).toMatchObject({milestone:{id},mark:{sha:'abc1234',source:'app:work',epigraph:'Карточка шире, шрифт крупнее'}});
    const state={commits:[
      {sha:'new',kind:'edit',active:true,at:'2026-12-10T08:55:00Z',subject:'свежая'},
      {sha:'old',kind:'edit',active:true,at:'2026-12-10T08:00:00Z',subject:'устоялась'},
    ]};
    expect(keptLook(state,{keptMs:600000,now:now.getTime()})).toEqual({sha:'old',subject:'устоялась'});
    expect(keptLook({commits:[{...state.commits[1],active:false}]},{keptMs:600000,now:now.getTime()})).toBeNull();
  });
});

describe('the progress keeps marks once and how far each door read',()=>{
  it('never lets a later write replace an earned mark and keeps the furthest read',()=>{
    let progress=mergeProgress({}, {marks:{'first-remark':{at:'2026-12-10T08:00:00Z',epigraph:'первое',junk:{}}},read:{'site:home':5}});
    progress=mergeProgress(progress,{marks:{'first-remark':{at:'2026-12-11T08:00:00Z',epigraph:'другое'},'Bad Id!':{at:'x'}},read:{'site:home':3,'app:study':9}});
    expect(progress.marks).toEqual({'first-remark':{at:'2026-12-10T08:00:00Z',epigraph:'первое'}});
    expect(progress.read).toEqual({'site:home':5,'app:study':9});
  });
});

describe('the chronicle on the strip',()=>{
  const memoryStorage=()=>{const data=new Map();return {getItem:key=>data.has(key)?data.get(key):null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};};
  const settle=()=>new Promise(resolve=>setTimeout(resolve,20));
  const shadow=()=>document.getElementById('tos-app-shell').shadowRoot;
  const items=()=>[...shadow().querySelectorAll('.item')].map(item=>item.dataset.item);
  const journal=(initial=[])=>{
    const rows=[...initial], listeners=new Set();
    return {rows,
      query:vi.fn(async({view})=>view==='review'?{groups:[],open_total:0}:{proposals:[]}),
      recent:async({before=Number.MAX_SAFE_INTEGER,limit=100}={})=>rows.filter(item=>item.seq<before).sort((a,b)=>b.seq-a.seq).slice(0,limit),
      subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
      async add(record){rows.push(row(record));for(const listener of listeners)listener({type:'append'});await settle();}};
  };
  beforeEach(()=>{document.head.replaceChildren();document.body.replaceChildren();document.documentElement.lang='ru';try{localStorage.clear();}catch{}});
  afterEach(()=>{window.tosShell?.dispose();});

  it('appears with the first remark, answers it with a line and opens with Alt+Y',async()=>{
    vi.resetModules();delete window.tosShell;delete window.tosSound;
    const {mountTreeShell}=await import('./shell.mjs');
    const acts=journal();
    const shell=await mountTreeShell({acts,storage:memoryStorage(),locale:()=> 'ru'});
    await settle();
    expect(items()).not.toContain('chronicle');
    await acts.add({id:'r1',kind:'ticket',author:person,body:{observation:'Здесь Платон спорит сам с собой'}});
    await settle();
    expect(items()).toContain('chronicle');
    expect(shell.chronicle.has()).toBe(true);
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyY',altKey:true,bubbles:true}));
    await settle();
    const panel=shadow().querySelector('.chronicle');
    expect(panel.hidden).toBe(false);
    expect(panel.textContent).toContain('Здесь Платон спорит сам с собой');
    await acts.add({id:'w1',kind:'withdrawal',author:person,targets:['act:r1']});
    await shell.chronicle.heard();
    expect(panel.textContent).not.toContain('Здесь Платон спорит сам с собой');
    expect(shell.chronicle.has()).toBe(true);
    await acts.add({id:'w2',kind:'withdrawal',author:person,targets:['act:w1']});
    await shell.chronicle.heard();
    expect(panel.textContent).toContain('Здесь Платон спорит сам с собой');
    expect(panel.querySelectorAll('.page')).toHaveLength(1);
    await acts.add({id:'w3',kind:'withdrawal',author:person,targets:['act:r1']});
    // Reopen with the saved milestone and a history window containing neither act.
    await shell.chronicle.connect(journal([row({id:'newer',kind:'note',author:agent,body:{text:'другое'}})]));
    expect(panel.querySelectorAll('.page')).toHaveLength(1);
    expect(panel.textContent).not.toContain('Здесь Платон спорит сам с собой');
  });
});

describe('the chronicle keeps up with the journal and the look',()=>{
  const memoryStorage=()=>{const data=new Map();return {getItem:key=>data.has(key)?data.get(key):null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};};
  const settle=()=>new Promise(resolve=>setTimeout(resolve,20));
  afterEach(()=>{window.tosShell?.dispose();vi.useRealTimers();});

  it('reads every act of a burst larger than one window',async()=>{
    vi.resetModules();delete window.tosShell;delete window.tosSound;
    document.body.replaceChildren();
    const {mountTreeShell}=await import('./shell.mjs');
    const rows=[],listeners=new Set();
    const acts={query:async({view})=>view==='review'?{groups:[],open_total:0}:{proposals:[]},
      recent:async({before=Number.MAX_SAFE_INTEGER,limit=100}={})=>rows.filter(item=>item.seq<before).sort((a,b)=>b.seq-a.seq).slice(0,limit),
      subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);}};
    const shell=await mountTreeShell({acts,storage:memoryStorage(),locale:()=> 'ru'});
    await settle();
    rows.push(row({id:'r-first',kind:'ticket',author:person,body:{observation:'Самое первое'}}));
    for(let index=0;index<150;index++)rows.push(row({id:`n${index}`,kind:'note',author:agent,body:{text:'шум'}}));
    for(const listener of listeners)listener({type:'append'});
    await settle();await shell.chronicle.heard();
    expect(shell.chronicle.chronicle.remarks.map(remark=>remark.id)).toEqual(['r-first']);
  });

  it('awards «Свой облик» when the look has been kept long enough, without a refresh',async()=>{
    const {mountChronicle}=await import('./chronicle.mjs');
    vi.useFakeTimers({now:new Date('2026-12-10T09:00:00Z'),toFake:['setTimeout','clearTimeout','Date']});
    let progress={};
    const host=document.createElement('div');document.body.append(host);
    const shadowRoot=host.attachShadow({mode:'open'});
    const el=(tag,props={},...children)=>{const node=Object.assign(document.createElement(tag),props);node.append(...children.filter(Boolean));return node;};
    const store={write:async patch=>(progress=mergeProgress(progress,patch))};
    const chronicle=mountChronicle({shadow:shadowRoot,el,lang:()=> 'ru',store,getProgress:()=>progress,setProgress:next=>{progress=next;},hear(){},say(){},getJson:async()=>null,live:true,door:'app:work'});
    await chronicle.interfaceState({commits:[{sha:'abc',kind:'edit',active:true,at:'2026-12-10T08:59:00Z',subject:'Мой облик'}]});
    expect(progress.marks?.['own-look']).toBeUndefined();
    await vi.advanceTimersByTimeAsync(9*60*1000+100);
    expect(progress.marks?.['own-look']).toMatchObject({sha:'abc',epigraph:'Мой облик'});
    chronicle.dispose();
  });

  it('hears an act that lands while its first read is still writing progress',async()=>{
    const {mountChronicle}=await import('./chronicle.mjs');
    let progress={},release;
    const gate=new Promise(resolve=>{release=resolve;});
    const rows=[row({id:'r1',kind:'ticket',author:person,body:{observation:'Первое'}})],listeners=new Set();
    const acts={query:async()=>({proposals:[]}),
      recent:async({before=Number.MAX_SAFE_INTEGER,limit=100}={})=>rows.filter(item=>item.seq<before).sort((a,b)=>b.seq-a.seq).slice(0,limit),
      subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);}};
    const host=document.createElement('div');document.body.append(host);
    const el=(tag,props={},...children)=>{const node=Object.assign(document.createElement(tag),props);node.append(...children.filter(Boolean));return node;};
    const store={write:async patch=>{await gate;return (progress=mergeProgress(progress,patch));}};
    const chronicle=mountChronicle({shadow:host.attachShadow({mode:'open'}),el,lang:()=> 'ru',store,getProgress:()=>progress,setProgress:next=>{progress=next;},hear(){},say(){},getJson:async()=>null,live:false,door:'site:home'});
    const connecting=chronicle.connect(acts);
    await settle();
    rows.push(row({id:'r2',kind:'ticket',author:person,body:{observation:'Второе'}}));
    for(const listener of listeners)listener({type:'append'});
    release();
    await connecting;await chronicle.heard();
    expect(chronicle.chronicle.remarks.map(remark=>remark.id)).toEqual(['r1','r2']);
    chronicle.dispose();
  });

  it('resolves an earlier proposal on the second page of decisions outside recent history',async()=>{
    const {mountChronicle}=await import('./chronicle.mjs');
    const rows=[];
    for(let index=0;index<1200;index++)rows.push(row({id:`p${index}`,kind:'proposal',author:agent,body:{change:{statement:`Нить ${index}`}}}));
    rows.push(row({id:'v-last',kind:'review',author:person,body:{decision:'accept',reason:'да'}}));
    const decided=[...rows.slice(0,1200).map((item,index)=>({review:index<1199?`v${index}`:'v-last',proposal:item.record.id}))];
    const earlier=rows.splice(0,1200).at(-1).record;
    earlier.grounds=['left','right'];
    const records=vi.fn(async()=>[earlier]);
    const acts={records,query:async({offset=0,limit})=>({total:decided.length,proposals:decided.slice(offset,offset+limit)}),
      recent:async({before=Number.MAX_SAFE_INTEGER,limit=100}={})=>rows.filter(item=>item.seq<before).sort((a,b)=>b.seq-a.seq).slice(0,limit),
      subscribe(){return ()=>{};}};
    let progress={};
    const host=document.createElement('div');document.body.append(host);
    const el=(tag,props={},...children)=>{const node=Object.assign(document.createElement(tag),props);node.append(...children.filter(Boolean));return node;};
    const chronicle=mountChronicle({shadow:host.attachShadow({mode:'open'}),el,lang:()=> 'ru',store:{write:async patch=>(progress=mergeProgress(progress,patch))},getProgress:()=>progress,setProgress:next=>{progress=next;},hear(){},say(){},getJson:async()=>null,live:false,door:'site:home'});
    await chronicle.connect(acts);
    expect(chronicle.chronicle.threads.map(thread=>thread.statement)).toEqual(['Нить 1199']);
    expect(records).toHaveBeenCalledExactlyOnceWith(['p1199']);
    expect(chronicle.chronicle.threads[0].places).toEqual(['left','right']);
    expect(progress.marks['first-thread'].epigraph).toBe('Нить 1199');
    chronicle.dispose();
  });

  it.each(['initial','later'])('retries a failed %s history page before advancing the cursor',async phase=>{
    const {mountChronicle}=await import('./chronicle.mjs');
    const rows=[],listeners=new Set();let failOnce=false;
    const acts={query:async()=>({proposals:[]}),
      recent:async({before=Number.MAX_SAFE_INTEGER,limit=100}={})=>{
        if(failOnce&&before!==Number.MAX_SAFE_INTEGER){failOnce=false;throw new Error('bridge down');}
        return rows.filter(item=>item.seq<before).sort((a,b)=>b.seq-a.seq).slice(0,limit);},
      subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);}};
    let progress={};
    const host=document.createElement('div');document.body.append(host);
    const el=(tag,props={},...children)=>{const node=Object.assign(document.createElement(tag),props);node.append(...children.filter(Boolean));return node;};
    const chronicle=mountChronicle({shadow:host.attachShadow({mode:'open'}),el,lang:()=> 'ru',store:{write:async patch=>(progress=mergeProgress(progress,patch))},getProgress:()=>progress,setProgress:next=>{progress=next;},hear(){},say(){},getJson:async()=>null,live:false,door:'site:home'});
    if(phase==='later')await chronicle.connect(acts);
    rows.push(row({id:'r-early',kind:'ticket',author:person,body:{observation:'Раннее'}}));
    for(let index=0;index<1100;index++)rows.push(row({id:`n${index}`,kind:'note',author:agent,body:{text:'шум'}}));
    failOnce=true;
    if(phase==='initial')await chronicle.connect(acts);
    else for(const listener of listeners)listener({type:'append'});
    await chronicle.heard();
    expect(chronicle.chronicle.remarks).toEqual([]);
    expect(progress.read?.['site:home']??0).toBe(0);
    for(const listener of listeners)listener({type:'append'});
    await chronicle.heard();
    expect(chronicle.chronicle.remarks.map(remark=>remark.id)).toEqual(['r-early']);
    chronicle.dispose();
  });

  it('holds a thread and its milestone back until the decided fold can be read',async()=>{
    const {mountChronicle}=await import('./chronicle.mjs');
    const rows=[],listeners=new Set();let foldDown=false;
    const decided=[];
    const acts={query:async({offset=0,limit})=>{if(foldDown)throw new Error('down');return {total:decided.length,proposals:decided.slice(offset,offset+limit)};},
      recent:async({before=Number.MAX_SAFE_INTEGER,limit=100}={})=>rows.filter(item=>item.seq<before).sort((a,b)=>b.seq-a.seq).slice(0,limit),
      subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);}};
    let progress={};
    const host=document.createElement('div');document.body.append(host);
    const el=(tag,props={},...children)=>{const node=Object.assign(document.createElement(tag),props);node.append(...children.filter(Boolean));return node;};
    const chronicle=mountChronicle({shadow:host.attachShadow({mode:'open'}),el,lang:()=> 'ru',store:{write:async patch=>(progress=mergeProgress(progress,patch))},getProgress:()=>progress,setProgress:next=>{progress=next;},hear(){},say(){},getJson:async()=>null,live:false,door:'site:home'});
    await chronicle.connect(acts);
    rows.push(row({id:'p1',kind:'proposal',author:agent,body:{change:{statement:'Федон ↔ Заратустра'}}}));
    rows.push(row({id:'v1',kind:'review',author:person,body:{decision:'accept',reason:'да'}}));
    decided.push({review:'v1',proposal:'p1'});
    foldDown=true;
    for(const listener of listeners)listener({type:'append'});
    await chronicle.heard();
    expect(chronicle.chronicle.threads).toEqual([]);
    expect(progress.marks?.['first-thread']).toBeUndefined();
    foldDown=false;
    for(const listener of listeners)listener({type:'append'});
    await chronicle.heard();
    expect(chronicle.chronicle.threads[0].statement).toBe('Федон ↔ Заратустра');
    expect(progress.marks['first-thread'].epigraph).toBe('Федон ↔ Заратустра');
    chronicle.dispose();
  });
});
