// @vitest-environment happy-dom
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {mergeProgress,progressStore} from './progress.mjs';

const memoryStorage=()=>{const data=new Map();return {getItem:key=>data.has(key)?data.get(key):null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};};
const journal=(open=0)=>{
  const listeners=new Set();
  const acts={open,query:vi.fn(async({view})=>view==='review'?{groups:[],open_total:acts.open}:{}),
    subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
    async grow(by){acts.open+=by;for(const listener of listeners)listener({type:'append'});await new Promise(resolve=>setTimeout(resolve,0));}};
  return acts;
};
const items=()=>[...document.getElementById('tos-app-shell').shadowRoot.querySelectorAll('.item')].map(item=>item.dataset.item);
const strip=()=>document.getElementById('tos-app-shell').shadowRoot.querySelector('.strip');
const settle=()=>new Promise(resolve=>setTimeout(resolve,10));

async function mount(options={}){
  vi.resetModules();
  delete window.tosShell;delete window.tosSound;
  const {mountTreeShell}=await import('./shell.mjs');
  return mountTreeShell({storage:memoryStorage(),...options});
}

beforeEach(()=>{document.head.replaceChildren();document.body.replaceChildren();document.documentElement.lang='en';});
afterEach(()=>{window.tosShell?.dispose();vi.unstubAllGlobals();});

describe('the Tree\'s shell on the published site',()=>{
  it('shows only what the page has: a page without a journal gets the keys alone',async()=>{
    const shell=await mount({locale:()=> 'en'});
    expect(shell.live).toBe(false);
    expect(items()).toEqual(['help']);
    expect(document.getElementById('tos-app-shell').dataset.actions).toBe('help');
  });

  it('counts what waits for a decision from the page\'s own journal and opens the desk with Alt+R',async()=>{
    const acts=journal(2);
    const desk={openReview:vi.fn(async()=>{})};
    const shell=await mount({acts,desk,locale:()=> 'en'});
    await settle();
    expect(items()).toEqual(['review','help']);
    expect(shell.counts.open).toBe(2);
    const review=strip().querySelector('[data-item="review"]');
    expect(review.classList.contains('is-hot')).toBe(true);
    expect(review.textContent).toContain('Decisions');
    await acts.grow(1);await settle();
    expect(shell.counts.open).toBe(3);
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR',altKey:true,bubbles:true}));
    await settle();
    expect(desk.openReview).toHaveBeenCalledTimes(1);
  });

  it('keeps the decisions out of a visitor\'s way until something waits',async()=>{
    const acts=journal(0);
    await mount({acts,desk:{openReview(){}}});await settle();
    expect(items()).toEqual(['help']);
    await acts.grow(1);await settle();
    expect(items()).toEqual(['review','help']);
  });

  it('follows the site\'s theme inside its shadow root',async()=>{
    document.documentElement.setAttribute('data-site-theme','noon');
    await mount();
    const host=document.getElementById('tos-app-shell');
    expect(host.getAttribute('data-site-theme')).toBe('noon');
    document.documentElement.setAttribute('data-site-theme','midnight');await settle();
    expect(host.getAttribute('data-site-theme')).toBe('midnight');
    document.documentElement.removeAttribute('data-site-theme');
  });

  it('never offers the application\'s own actions outside the application',async()=>{
    const shell=await mount();
    for(const id of ['interface','interface-undo','hub','path'])expect(shell.available()).not.toContain(id);
    expect(await shell.run('interface-undo')).toBe(false);
  });

  it('speaks the page\'s language',async()=>{
    const acts=journal(1);
    await mount({acts,desk:{openReview(){}},locale:()=> 'ru'});
    await settle();
    expect(strip().querySelector('[data-item="review"]').textContent).toContain('Решения');
    expect(strip().getAttribute('aria-label')).toBe('Древо');
  });

  it('keeps the research page\'s keys out of F1 on a page without one, such as the home',async()=>{
    await mount();
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'F1',key:'F1',bubbles:true}));
    await settle();
    const listed=document.getElementById('tos-app-shell').shadowRoot.querySelector('.help').textContent;
    expect(listed).toContain('Every key here');
    expect(listed).not.toContain('Command palette');
    expect(listed).not.toContain('Search the space');
    expect(listed).not.toContain('Next presence layer');
  });

  it('mounts where a policy refuses even to name the browser\'s storage',async()=>{
    vi.stubGlobal('localStorage',undefined);
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new DOMException('denied','SecurityError');}});
    vi.resetModules();delete window.tosShell;
    const {mountTreeShell}=await import('./shell.mjs');
    const shell=await mountTreeShell();
    expect(items()).toEqual(['help']);
    shell.dispose();
    delete globalThis.localStorage;
  });

  it('opens F1 with the chords that work here and closes it with Escape',async()=>{
    window.tosPublicResearch={actions:{}};
    await mount({acts:journal(),desk:{openReview(){}}});
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'F1',key:'F1',bubbles:true}));
    await settle();
    const help=document.getElementById('tos-app-shell').shadowRoot.querySelector('.help');
    expect(help.hidden).toBe(false);
    const listed=help.textContent;
    expect(listed).toContain('Command palette');
    expect(listed).not.toContain('Roll back');
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true}));
    expect(help.hidden).toBe(true);
    delete window.tosPublicResearch;
  });

  it('lets another owner add an item of its own and take it away',async()=>{
    const shell=await mount();
    const run=vi.fn();
    const remove=shell.addItem({id:'quests',glyph:()=>'✦',label:()=> 'Quests',title:()=> 'Quests',run});
    expect(items()).toEqual(['quests','help']);
    strip().querySelector('[data-item="quests"]').click();await settle();
    expect(run).toHaveBeenCalled();
    expect(()=>shell.addItem({id:'quests',run})).toThrow();
    remove();
    expect(items()).toEqual(['help']);
  });
});

describe('the Tree\'s shell inside the application',()=>{
  it('adds the door, the look and the path, with progress kept by the application',async()=>{
    const meta=Object.assign(document.createElement('meta'),{name:'tos-app',content:JSON.stringify({mode:'work',hub:'http://127.0.0.1:8740/'})});
    document.head.append(meta);
    const calls=[];
    vi.stubGlobal('fetch',vi.fn(async(url,init)=>{calls.push([url,init?.method??'GET']);
      const body=url==='/__learn/v1/progress'?{level:'novice',steps:{},uses:{},hints:{}}:url==='/__interface/v1/state'?{commits:[{active:true,kind:'edit',sha:'a'}]}:{};
      return new Response(JSON.stringify(body),{status:200,headers:{'content-type':'application/json'}});}));
    vi.stubGlobal('EventSource',class{addEventListener(){}});
    const shell=await mount({acts:journal(),desk:{openReview(){}}});
    await settle();
    expect(shell.live).toBe(true);
    expect(items()).toEqual(['hub','review','interface','interface-undo','path','help']);
    expect(shell.counts.inForce).toBe(1);
    expect(calls).toContainEqual(['/__learn/v1/progress','GET']);
  });
});

describe('the person\'s progress',()=>{
  it('keeps steps, grows uses and lets the browser keep it where there is no application',async()=>{
    const storage=memoryStorage();
    const store=progressStore({storage});
    await store.write({uses:{help:2},steps:{welcome:'2026-12-10T00:00:00Z'}});
    const again=await progressStore({storage}).write({uses:{help:1},sound:{mode:'off'}});
    expect(again.uses.help).toBe(2);
    expect(again.steps.welcome).toBe('2026-12-10T00:00:00Z');
    expect(again.sound).toEqual({mode:'off'});
    expect(again.level).toBe('novice');
    expect(mergeProgress(again,{level:'expert'}).level).toBe('expert');
  });
  it('after a refused write the page keeps the person\'s latest choices, not the stale stored entry',async()=>{
    const stale=JSON.stringify(mergeProgress({},{level:'novice'}));
    const store=progressStore({storage:{getItem:()=>stale,setItem(){throw new DOMException('full','QuotaExceededError');}}});
    await store.write({level:'expert'});
    const after=await store.write({sound:{mode:'off'}});
    expect(after.level).toBe('expert');
    expect(after.sound).toEqual({mode:'off'});
    expect((await store.read()).level).toBe('expert');
  });
  it('a storage that refuses keeps the progress for the page',async()=>{
    const store=progressStore({storage:{getItem(){throw new Error('denied');},setItem(){throw new Error('denied');}}});
    expect((await store.write({uses:{help:1}})).uses.help).toBe(1);
  });
});

describe('the strip in a page\'s own bar',()=>{
  it('lies in the place a page offers while it is shown, and floats again when it is not',async()=>{
    const place=document.createElement('span');place.dataset.appDock='';document.body.append(place);
    let shown=true;
    place.getClientRects=()=>shown?[{}]:[];
    place.getBoundingClientRect=()=>({left:120,top:700,right:180,bottom:744,width:60,height:44});
    await mount({locale:()=> 'en'});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));await settle();
    const host=document.getElementById('tos-app-shell');
    expect(host.hasAttribute('data-docked')).toBe(true);
    expect(host.style.getPropertyValue('--dock-x')).toBe('120px');
    expect(place.style.getPropertyValue('--tos-strip-w')).toMatch(/px$/);
    shown=false;window.dispatchEvent(new Event('resize'));
    expect(host.hasAttribute('data-docked')).toBe(false);
  });
});

describe('a bar too full for the strip',()=>{
  it('leaves the strip floating rather than pushing the bar past its edge',async()=>{
    const bar=document.createElement('div');const place=document.createElement('span');place.dataset.appDock='';bar.append(place);document.body.append(bar);
    Object.defineProperty(bar,'clientWidth',{get:()=>300});
    Object.defineProperty(bar,'scrollWidth',{get:()=>340});
    place.getClientRects=()=>[{}];
    place.getBoundingClientRect=()=>({left:200,top:700,right:260,bottom:744,width:60,height:44});
    await mount({locale:()=> 'en'});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));await settle();
    const host=document.getElementById('tos-app-shell');
    expect(host.hasAttribute('data-docked')).toBe(false);
    expect(place.style.getPropertyValue('--tos-strip-w')).toBe('0px');
  });
});
