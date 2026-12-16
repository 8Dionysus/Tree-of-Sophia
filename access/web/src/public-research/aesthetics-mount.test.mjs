import '../observatory/human-forms-wasm-test-runtime.mjs';
import {expect,it,vi} from 'vitest';
import {Window} from 'happy-dom';
const sky=vi.hoisted(()=>({scenes:[]}));
vi.mock('../../constructor/sky.mjs',()=>({mountConstructorSky:()=>new Proxy({}, {get:(_,key)=>key==='update'?(scene=>sky.scenes.push(scene)):(()=>{})})}));
import {createPublicSpace} from './space-library.mjs';
import {mountPublicResearchSpace} from './public-space.mjs';
import {bonsaiFor} from './bonsai.mjs';
import {aestheticsTimeline} from './space-timeline.mjs';

it('builds both local stand libraries without loading the public corpus catalog',async()=>{
  const provider={describe:vi.fn(),catalog:vi.fn(),document:vi.fn(),structure:vi.fn()};
  for(const profile of ['aesthetics','population']){
    const prepared=await createPublicSpace({profile,provider,manifest:{revision:'fixture'}});
    expect(prepared.sourceRevision).toBe('fixture');
    expect(prepared.library.nodes.length).toBeGreaterThan(0);
  }
  for(const method of Object.values(provider))expect(method).not.toHaveBeenCalled();
});

it('mounts Aesthetics and opens its four lenses',async()=>{
  const window=new Window({url:'http://localhost/aesthetics/'});
  for(const key of ['window','document','location','history','localStorage','navigator','getComputedStyle','CustomEvent','Event','HTMLElement','Element','Node','CSS','requestAnimationFrame','cancelAnimationFrame','innerWidth'])vi.stubGlobal(key,key==='window'?window:window[key]);
  const errors=[];window.addEventListener('error',event=>errors.push(event.error));
  const provider={describe:vi.fn(async()=>({revision:'fixture',profiles:{antiquity:{documentIds:[]}},documents:[]})),catalog:vi.fn(async()=>({items:[]})),document:vi.fn(async()=>null),structure:vi.fn(async()=>({items:[],nextCursor:null}))};
  const prepared=await createPublicSpace({profile:'aesthetics',provider,manifest:{revision:'fixture'}});
  expect(provider.describe).not.toHaveBeenCalled();
  expect(provider.catalog).not.toHaveBeenCalled();
  expect(provider.document).not.toHaveBeenCalled();
  expect(provider.structure).not.toHaveBeenCalled();
  expect(prepared.sourceRevision).toBe('fixture');
  const host=document.createElement('main');document.body.append(host);
  const view=await mountPublicResearchSpace({host,profile:'aesthetics',locale:()=> 'ru',...prepared,api:{provider,reader:{setSelectionActions(){}}},saveState:()=>{}});
  try{
    expect(view.root.dataset.ready).toBe('true');
    const rail=view.root.querySelector('.ps-lens-rail');
    for(const name of ['Древо','Источники','Время','Близость']){
      const button=[...rail.querySelectorAll('button')].find(node=>node.textContent.includes(name));expect(button,name).toBeTruthy();button.click();expect([...rail.querySelectorAll('button')].find(node=>node.textContent.includes(name))?.getAttribute('aria-pressed'),name).toBe('true');expect(sky.scenes.at(-1)?.nodes.length,name).toBeGreaterThan(0);expect(errors,name).toEqual([]);
      if(name==='Древо'){const names=sky.scenes.at(-1).clusters.filter(item=>item.id.startsWith('group-'));expect(names.map(item=>item.title)).toEqual(['Категории','Опыт','Искусство','Мир']);expect(names.every(item=>!item.yields)).toBe(true);}
      if(name==='Время'){
        const scene=sky.scenes.at(-1),bonsai=bonsaiFor('aesthetics'),time=aestheticsTimeline({field:bonsai.field,library:prepared.library,chronology:bonsai.chronology});
        const shown=new Map(scene.nodes.map(node=>[node.materialId,node.position]));
        for(const [id,position] of time.positions)expect(shown.get(id),id).toEqual(position);
        expect(scene.clusters.filter(item=>item.variant==='lane').map(item=>item.title)).toEqual(['Категории','Опыт','Искусство','Мир']);
      }
    }
    // The browser may still call an interrupted transition's update. The latest choice wins,
    // including when a workspace is restored synchronously while an animation is pending.
    const pending=[];
    document.startViewTransition=update=>{
      const {promise:finished,resolve}=Promise.withResolvers();
      pending.push({update,resolve});return {finished};
    };
    const [first,second]=view.actions.lenses();
    const choose=id=>rail.querySelector(`[data-lens="${id}"]`).click();
    choose(first.id);choose(second.id);
    pending[1].update();pending[0].update();pending[0].resolve();await Promise.resolve();
    expect(view.actions.lens()).toBe(second.id);
    expect(document.documentElement.classList.contains('tos-lens-vt')).toBe(true);
    pending[1].resolve();await Promise.resolve();
    expect(document.documentElement.classList.contains('tos-lens-vt')).toBe(false);
    choose(second.id);
    expect(view.actions.setLens(first.id)).toBe(true);
    expect(view.actions.lens()).toBe(first.id);
    pending[2].update();pending[2].resolve();await Promise.resolve();
    expect(view.actions.lens()).toBe(first.id);
    delete document.startViewTransition;
    // A search result says its name once: a concept whose body is its own name shows the name alone.
    const search=view.root.ownerDocument.querySelector('.ps-search');search.value='прекрас';search.dispatchEvent(new window.Event('input'));
    const results=[...view.root.ownerDocument.querySelectorAll('.ps-result')];expect(results.length).toBeGreaterThan(2);
    for(const result of results){const name=result.querySelector('strong')?.textContent.trim().toLocaleLowerCase(),body=result.querySelector(':scope>span')?.textContent.trim().toLocaleLowerCase();expect(body,name).not.toBe(name);}
    expect(results.some(result=>!result.querySelector(':scope>span'))).toBe(true);
    // The rail keeps to what needs no subject: comparing and linking stand on a star's card; the way to investigate a
    // question shows while a route puts one. Saving and opening the space stand in words under "more".
    const actionsShown=()=>[...rail.querySelectorAll('[data-space-action]')].filter(node=>!node.hidden).map(node=>node.dataset.spaceAction);
    expect(actionsShown()).toEqual(['routes','grow','research','new','measureAction']);
    expect(view.actions.startRoute(view.actions.routes()[0].id)).toBe(true);
    expect(actionsShown()).toContain('lensInquiry');
    expect(view.actions.menuActions().map(node=>node.textContent)).toEqual(['Экспорт пространства','Импорт пространства']);
    expect(view.root.querySelector('[data-tool="export"],[data-tool="import"]')).toBeNull();
  }finally{view.destroy();vi.unstubAllGlobals();window.happyDOM.abort();}
});

it('grows the four stands as branches in the order the Tree grew them, the Aesthetics with its own tree',async()=>{
  const window=new Window({url:'http://localhost/home/'});
  for(const key of ['window','document','location','history','localStorage','navigator','getComputedStyle','CustomEvent','Event','HTMLElement','Element','Node','CSS','ResizeObserver','MutationObserver','requestAnimationFrame','cancelAnimationFrame','matchMedia'])vi.stubGlobal(key,key==='window'?window:window[key]);
  vi.stubGlobal('fetch',vi.fn(async()=>({ok:false,status:404})));
  document.body.innerHTML='<div class="home-bar"></div><main class="world"></main>';
  try{
    await import('../home/home.mjs');
    await window.tosWorldReady;
    await vi.dynamicImportSettled();
    const links=[...document.querySelectorAll('.world-link')];expect(links.map(link=>new URL(link.href).pathname)).toEqual(['/antiquity/','/zarathustra/','/aesthetics/','/population/']);
    expect(links[2].getAttribute('aria-label')).toContain('The philosophy of beauty, art and sensory experience');
    links[2].dispatchEvent(new window.Event('tos-open'));
    expect(links[2].closest('.world-sign').querySelector('.world-fold .home-tree')).not.toBeNull();
    // The small tree's drawing arrives after the fetch settles.
    await new Promise(done=>setTimeout(done,20));
  }finally{vi.unstubAllGlobals();window.happyDOM.abort();}
});
