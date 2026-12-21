import {afterEach,expect,test,vi} from 'vitest';
vi.mock('./research-history.mjs',()=>({loadResearchVersion:vi.fn(async revision=>({status:'version-unavailable',revision}))}));
vi.mock('./operation-view.mjs',()=>({mountResearchOperations:vi.fn(()=>({destroy(){},refreshLocale(){}}))}));
import {claimLine,mountResearchExperience} from './experience-view.mjs';
import {mountResearchOperations} from './operation-view.mjs';

class Element{
  constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.dataset={};this.attributes={};this.isConnected=true;this.classList={add(){},remove(){},toggle(){}};this.textContent='';}
  append(...items){this.children.push(...items);}
  insertBefore(item,other){const at=this.children.indexOf(other);this.children.splice(at<0?this.children.length:at,0,item);}
  replaceChildren(...items){this.children=[...items];}
  setAttribute(key,value){this.attributes[key]=value;}
  addEventListener(key,fn){this.listeners[key]=fn;}
  removeEventListener(){}
  remove(){}
}
afterEach(()=>vi.unstubAllGlobals());

test('the page title follows article navigation and the selected display language',async()=>{
  const window={history:{replaceState:vi.fn(),pushState:vi.fn(),state:null},listeners:{},addEventListener(type,listener){this.listeners[type]=listener;},removeEventListener(){},scrollTo(){},scrollY:0};
  const location={href:'http://localhost/?experience=reference'};
  vi.stubGlobal('document',{createElement:tag=>new Element(tag)});vi.stubGlobal('window',window);vi.stubGlobal('location',location);vi.stubGlobal('requestAnimationFrame',fn=>fn());
  const entries=new Map([
    ['lion',{id:'lion',kind:'conception',title:{ru:'Лев',en:'Lion'},dependencies:[]}],
    ['child',{id:'child',kind:'conception',title:{ru:'Ребёнок',en:'Child'},dependencies:[]}]
  ]),index={revision:'current',items:entries,get:id=>entries.get(id),resolveId:id=>id,search:()=>[],references:()=>[]};
  const root=new Element('root'),header=new Element('header'),space={root:new Element('space'),renderResearch:vi.fn(),fragments:{},selection:()=>null};root.append(space.root);
  const notebook={getPreference:vi.fn(async()=>undefined),setPreference:vi.fn(async()=>{})},titles=[],locale={value:'en'};
  const view=mountResearchExperience({root,header,profile:'test',locale:()=>locale.value,index,space,notebook,api:{getQuestion:()=>''},onTitleChange:title=>titles.push(title)});
  await vi.waitFor(()=>expect(notebook.getPreference).toHaveBeenCalled());
  view.open('lion');view.open('child');
  expect(titles.at(-1)).toBe('Child');
  location.href='http://localhost/?experience=reference&item=lion&revision=current';
  window.listeners.popstate();
  expect(titles.at(-1)).toBe('Lion');
  locale.value='ru';view.refreshLocale();
  expect(titles.at(-1)).toBe('Лев');
  view.destroy();
});

test('reference navigation keeps an unavailable historic version distinct from the current item',async()=>{
  const document={createElement:tag=>new Element(tag)};
  const window={history:{replaceState:vi.fn(),pushState:vi.fn(),state:null},addEventListener(){},removeEventListener(){},scrollTo(){},scrollY:0};
  vi.stubGlobal('document',document);vi.stubGlobal('window',window);vi.stubGlobal('location',{href:'http://localhost/?experience=reference&item=one&revision=old'});vi.stubGlobal('requestAnimationFrame',fn=>fn());
  const entries=new Map([['one',{id:'one',kind:'conception',title:{en:'One'},dependencies:[]}]]),index={revision:'current',items:entries,get:id=>entries.get(id),resolveId:id=>id,search:()=>[],references:()=>[]};
  const root=new Element('root'),spaceroot=new Element('space'),space={root:spaceroot,renderResearch:vi.fn(),openResearch:vi.fn(),fragments:{},selection:()=>null};root.append(spaceroot);
  let stored;const notebook={getPreference:vi.fn(async()=>undefined),setPreference:vi.fn(async(_key,value)=>{stored=value;})};
  const header=new Element('header'),view=mountResearchExperience({root,header,profile:'test',locale:()=> 'en',index,space,notebook,api:{getQuestion:()=>''}});
  await vi.waitFor(()=>expect(root.children.some(node=>node.className==='experience-pane'&&node.children.some(child=>child.className==='experience-body'&&child.children.find(item=>item.className==='experience-article')?.children.some(item=>item.textContent?.includes('version is unavailable'))))).toBe(true));
  expect(view.getState()).toMatchObject({mode:'reference',id:'one',revision:'old'});expect(space.renderResearch).not.toHaveBeenCalled();
  // The modes and tools live in the page's one bar, the header, in every mode.
  expect(header.children.some(node=>node.className==='experience-toolbar')).toBe(true);
  const find=(node,test)=>test(node)?node:node.children?.map(child=>find(child,test)).find(Boolean);
  find(header,node=>node.tag==='button'&&node.textContent==='Calculations').listeners.click();
  await vi.waitFor(()=>expect(root.children.find(node=>node.className==='experience-pane').children.at(-1).children[1].textContent).toContain('version is unavailable'));
  expect(mountResearchOperations).not.toHaveBeenCalled();
  view.setMode('original');expect(space.openResearch).not.toHaveBeenCalled();view.setMode('reference');
  view.open('one');await vi.waitFor(()=>expect(stored?.revision).toBe('current'));expect(space.renderResearch).toHaveBeenCalled();
  expect(mountResearchOperations).toHaveBeenCalledWith(expect.objectContaining({index}));
  expect(stored.stack.map(entry=>entry.revision)).toEqual(['old','current']);view.setMode('original');expect(space.openResearch).toHaveBeenCalledWith('one');view.destroy();
});

test('a concurrent preference change preserves the local draft before recovery',async()=>{
  const window={history:{replaceState:vi.fn(),pushState:vi.fn(),state:null},addEventListener(){},removeEventListener(){},scrollTo(){},scrollY:0};
  vi.stubGlobal('document',{createElement:tag=>new Element(tag)});vi.stubGlobal('window',window);vi.stubGlobal('location',{href:'http://localhost/'});vi.stubGlobal('requestAnimationFrame',fn=>fn());
  const index={revision:'current',items:new Map(),get:()=>null,resolveId:id=>id,search:()=>[],references:()=>[]},root=new Element('root'),space={root:new Element('space'),renderResearch:vi.fn(),selection:()=>null,fragments:{}};root.append(space.root);
  let remote;const writes=[];const notebook={getPreference:vi.fn(async()=>remote),setPreference:vi.fn(async(key,value,options)=>{writes.push({key,value});if(options&&JSON.stringify(options.expectedValue)!==JSON.stringify(remote))throw Object.assign(new Error('conflict'),{code:'conflict'});if(!key.includes('.recovery.'))remote=value;})};
  const view=mountResearchExperience({root,header:new Element('header'),profile:'test',locale:()=> 'en',index,space,notebook,api:{getQuestion:()=>''}});
  await vi.waitFor(()=>expect(notebook.getPreference).toHaveBeenCalled());remote={mode:'original',id:null,revision:'current',stack:[],cursor:-1,pins:[],question:'remote'};
  view.setMode('reference');const pane=root.children.find(child=>child.className==='experience-pane'),recover=pane.children.find(child=>child.tag==='button');
  await vi.waitFor(()=>expect(recover.hidden).toBe(false));recover.listeners.click();
  await vi.waitFor(()=>expect(writes.some(item=>item.key.includes('.recovery.')&&item.value.mode==='reference')).toBe(true));
  await vi.waitFor(()=>expect(view.getState().mode).toBe('original'));expect(remote.question).toBe('remote');view.destroy();
});

test('refreshing an unchanged question preserves the notebook generation used by import preview',async()=>{
  const window={history:{replaceState:vi.fn(),pushState:vi.fn(),state:null},addEventListener(){},removeEventListener(){},scrollTo(){},scrollY:0};
  vi.stubGlobal('document',{createElement:tag=>new Element(tag)});vi.stubGlobal('window',window);vi.stubGlobal('location',{href:'http://localhost/'});vi.stubGlobal('requestAnimationFrame',fn=>fn());
  const index={revision:'current',items:new Map(),get:()=>null,search:()=>[],references:()=>[]},root=new Element('root'),space={root:new Element('space'),selection:()=>null,fragments:{}};root.append(space.root);
  const notebook={getPreference:vi.fn(async()=>undefined),setPreference:vi.fn(async()=>{})};
  let value='',refresh;
  const api={getQuestion:()=>value,subscribeQuestion:listener=>{refresh=listener;return()=>{};}};
  const view=mountResearchExperience({root,header:new Element('header'),profile:'test',locale:()=> 'en',index,space,notebook,api});
  await vi.waitFor(()=>expect(notebook.getPreference).toHaveBeenCalled());
  refresh();refresh();await Promise.resolve();expect(notebook.setPreference).not.toHaveBeenCalled();
  value='Why does the receiver matter?';refresh();refresh();
  await vi.waitFor(()=>expect(notebook.setPreference).toHaveBeenCalledTimes(1));
  expect(view.getState().question).toBe(value);view.destroy();
});

test('moving through history keeps the scroll position each entry had',async()=>{
  const window={history:{replaceState:vi.fn(),pushState:vi.fn(),state:null},addEventListener(){},removeEventListener(){},scrollTo:vi.fn(),scrollY:0};
  vi.stubGlobal('document',{createElement:tag=>new Element(tag)});vi.stubGlobal('window',window);vi.stubGlobal('location',{href:'http://localhost/?experience=reference'});vi.stubGlobal('requestAnimationFrame',fn=>fn());
  const entries=new Map(['a','b'].map(id=>[id,{id,kind:'conception',title:{en:id.toUpperCase()},dependencies:[]}])),index={revision:'current',items:entries,get:id=>entries.get(id),resolveId:id=>id,search:()=>[],references:()=>[]};
  const root=new Element('root'),space={root:new Element('space'),renderResearch:vi.fn(),openResearch:vi.fn(),fragments:{},selection:()=>null};root.append(space.root);
  const notebook={getPreference:vi.fn(async()=>undefined),setPreference:vi.fn(async()=>{})};
  const header=new Element('header'),view=mountResearchExperience({root,header,profile:'test',locale:()=> 'en',index,space,notebook,api:{getQuestion:()=>''}});
  await vi.waitFor(()=>expect(notebook.getPreference).toHaveBeenCalled());await new Promise(resolve=>setTimeout(resolve,0));
  view.open('a');window.scrollY=100;view.open('b');window.scrollY=500;
  const all=node=>[node,...(node.children??[]).flatMap(all)],back=all(header).find(node=>node.tag==='button'&&node.title==='Back');
  back.listeners.click();
  expect(window.scrollTo).toHaveBeenLastCalledWith(0,100);expect(view.getState().stack.map(entry=>entry.scroll)).toEqual([100,500]);
  view.destroy();
});

test('a stand without a sky of its own offers no learning mode, and an address that asks for it opens the space',async()=>{
  const window={history:{replaceState:vi.fn(),pushState:vi.fn(),state:null},addEventListener(){},removeEventListener(){},scrollTo(){},scrollY:0};
  vi.stubGlobal('document',{createElement:tag=>new Element(tag)});vi.stubGlobal('window',window);vi.stubGlobal('location',{href:'http://localhost/?experience=cognitive'});vi.stubGlobal('requestAnimationFrame',fn=>fn());
  const index={revision:'current',items:new Map(),get:()=>null,resolveId:id=>id,search:()=>[],references:()=>[]},root=new Element('root'),space={root:new Element('space'),renderResearch:vi.fn(),selection:()=>null,fragments:{}};root.append(space.root);
  const notebook={getPreference:vi.fn(async()=>undefined),setPreference:vi.fn(async()=>{})},header=new Element('header');
  const view=mountResearchExperience({root,header,profile:'test',locale:()=> 'en',index,space,notebook,learning:false,api:{getQuestion:()=>''}});
  const modes=[];const walk=node=>{if(node?.tag==='button'&&node.dataset?.mode)modes.push(node.dataset.mode);for(const child of node?.children??[])walk(child);};walk(header);
  expect(modes).toEqual(['original','reference']);
  expect(view.getState().mode).toBe('original');
  view.setMode('cognitive');expect(view.getState().mode).toBe('original');
  view.setMode('reference');expect(view.getState().mode).toBe('reference');view.destroy();
});

test('a long claim is named by whole sentences, a single long sentence by whole words',()=>{
  const short='Литания истолковывает I-A как вечное «да».';
  expect(claimLine(short)).toBe(short);
  const two=`${'Первое предложение говорит о литании и о вечном «да» осла, которое славят высшие люди. '.repeat(2)}Третье предложение продолжает мысль о празднике и о согласии на жизнь.`;
  expect(claimLine(two)).toMatch(/осла, которое славят высшие люди\.$/u);
  const one='Заратустра встречает его без унижающей милостыни и даёт убежище после общего праздника и говорит что один день примирил его с землёй и дорогой к новому утру и вечному возвращению всего что было и будет снова и снова под тем же небом';
  const line=claimLine(one);
  expect(line.endsWith('…')).toBe(true);expect(one.startsWith(line.slice(0,-1))).toBe(true);expect(one[line.length-1]).toBe(' ');
});

test('the space is given the reader’s trail of cards and walks it back and forth',async()=>{
  const window={history:{replaceState:vi.fn(),pushState:vi.fn(),state:null},addEventListener(){},removeEventListener(){},scrollTo:vi.fn(),scrollY:0};
  vi.stubGlobal('document',{createElement:tag=>new Element(tag)});vi.stubGlobal('window',window);vi.stubGlobal('location',{href:'http://localhost/?experience=original'});vi.stubGlobal('requestAnimationFrame',fn=>fn());
  const entries=new Map(['a','b','c'].map(id=>[id,{id,kind:'conception',title:{en:id.toUpperCase()},dependencies:[]}])),index={revision:'current',items:entries,get:id=>entries.get(id),resolveId:id=>id,search:()=>[],references:()=>[]};
  const root=new Element('root'),space={root:new Element('space'),renderResearch:vi.fn(),openResearch:vi.fn(),setTrail:vi.fn(),fragments:{},selection:()=>null};root.append(space.root);
  const notebook={getPreference:vi.fn(async()=>undefined),setPreference:vi.fn(async()=>{})};
  const view=mountResearchExperience({root,header:new Element('header'),profile:'test',locale:()=> 'en',index,space,notebook,api:{getQuestion:()=>''}});
  await vi.waitFor(()=>expect(notebook.getPreference).toHaveBeenCalled());await new Promise(resolve=>setTimeout(resolve,0));
  view.open('a');view.open('b');view.open('c');
  const last=()=>space.setTrail.mock.calls.at(-1)[0];
  expect(last().items.map(item=>item.title)).toEqual(['A','B','C']);expect(last().cursor).toBe(2);
  last().go(-2);expect(last().cursor).toBe(0);expect(space.openResearch).toHaveBeenLastCalledWith('a');
  view.destroy();
});

test('a late notebook read never reopens the card already in use, but supplies the expected value for its save',async()=>{
  const window={history:{replaceState:vi.fn(),pushState:vi.fn(),state:null},addEventListener(){},removeEventListener(){},scrollY:0};
  vi.stubGlobal('document',{createElement:tag=>new Element(tag)});vi.stubGlobal('window',window);
  vi.stubGlobal('location',{href:'http://localhost/'});vi.stubGlobal('requestAnimationFrame',fn=>fn());
  const root=new Element('root'),space={root:new Element('space'),openResearch:vi.fn(),selection:()=>null};
  root.append(space.root);
  const index={revision:'current',get:id=>({id,kind:'conception',title:{en:id}}),search:()=>[]};
  let finish;
  const notebook={getPreference:()=>new Promise(resolve=>{finish=resolve;}),setPreference:vi.fn()};
  const view=mountResearchExperience({root,header:new Element('header'),profile:'test',locale:()=> 'en',index,space,notebook,api:{getQuestion:()=>''}});
  try{
    root.listeners['public-research-selection']({detail:{id:'live',kind:'node'}});
    const saved={id:'previous',mode:'original',revision:'current'};
    finish(saved);
    await vi.waitFor(()=>expect(notebook.setPreference).toHaveBeenCalledWith(expect.anything(),expect.objectContaining({id:'live'}),{expectedValue:saved}));
    expect(space.openResearch).not.toHaveBeenCalled();
    expect(view.getState().id).toBe('live');
  }finally{view.destroy();}
});

test('a star closed on the map leaves the address and the saved state, and the next visit opens on the tree',async()=>{
  const window={history:{replaceState:vi.fn(),pushState:vi.fn(),state:null},addEventListener(){},removeEventListener(){},scrollTo:vi.fn(),scrollY:0};
  vi.stubGlobal('document',{createElement:tag=>new Element(tag)});vi.stubGlobal('window',window);vi.stubGlobal('location',{href:'http://localhost/?experience=original'});vi.stubGlobal('requestAnimationFrame',fn=>fn());
  const entries=new Map(['a','b'].map(id=>[id,{id,kind:'conception',title:{en:id.toUpperCase()},dependencies:[]}])),index={revision:'current',items:entries,get:id=>entries.get(id),resolveId:id=>id,search:()=>[],references:()=>[]};
  const root=new Element('root'),space={root:new Element('space'),renderResearch:vi.fn(),openResearch:vi.fn(),fragments:{},selection:()=>null};root.append(space.root);
  // The last visit left the star b open.
  let stored={mode:'original',id:'b',revision:'current',stack:[{id:'a',revision:'current',scroll:0},{id:'b',revision:'current',scroll:0}],cursor:1,pins:[],question:''};
  const notebook={getPreference:vi.fn(async()=>stored),setPreference:vi.fn(async(_key,value)=>{stored=value;})};
  const view=mountResearchExperience({root,header:new Element('header'),profile:'test',locale:()=> 'en',index,space,notebook,api:{getQuestion:()=>''}});
  const select=detail=>root.listeners['public-research-selection']({detail});
  // The space reports an empty map before the saved star is opened; that leaves the star to be opened.
  select(null);
  await vi.waitFor(()=>expect(space.openResearch).toHaveBeenCalledWith('b'));expect(view.getState().id).toBe('b');
  select({id:'b',kind:'node'});select(null);
  expect(view.getState()).toMatchObject({id:null,cursor:1});expect(view.getState().stack.map(entry=>entry.id)).toEqual(['a','b']);
  expect(String(window.history.replaceState.mock.calls.at(-1)[2])).not.toContain('item=');
  await vi.waitFor(()=>expect(stored.id).toBe(null));
  view.destroy();
  // The next visit opens on the tree.
  space.openResearch.mockClear();
  const next=mountResearchExperience({root:Object.assign(new Element('root'),{children:[space.root]}),header:new Element('header'),profile:'test',locale:()=> 'en',index,space,notebook,api:{getQuestion:()=>''}});
  await vi.waitFor(()=>expect(notebook.getPreference).toHaveBeenCalledTimes(2));await new Promise(resolve=>setTimeout(resolve,0));
  expect(next.getState().id).toBe(null);expect(space.openResearch).not.toHaveBeenCalled();
  next.destroy();
});

test('on a wide screen the language and the theme stand first under "more" on every page; on a phone they stand in the bar\'s list',async()=>{
  // Elements that know their parent and find a class among their descendants, as the move under "more" needs.
  class Node extends Element{
    constructor(tag){super(tag);this.parentNode=null;}
    detach(item){if(item.parentNode)item.parentNode.children=item.parentNode.children.filter(child=>child!==item);item.parentNode=this;}
    append(...items){for(const item of items){this.detach(item);this.children.push(item);}}
    prepend(...items){for(const item of [...items].reverse()){this.detach(item);this.children.unshift(item);}}
    insertBefore(item,other){this.detach(item);const at=this.children.indexOf(other);this.children.splice(at<0?this.children.length:at,0,item);}
    querySelector(selector){const name=selector.slice(1);for(const child of this.children){if(String(child.className??'').split(' ').includes(name))return child;const deep=child.querySelector?.(selector);if(deep)return deep;}return null;}
  }
  const phone={matches:false,listeners:[],addEventListener(type,listener){this.listeners.push(listener);},removeEventListener(type,listener){this.listeners=this.listeners.filter(item=>item!==listener);}};
  const quiet={matches:false,addEventListener(){},removeEventListener(){}};
  vi.stubGlobal('document',{createElement:tag=>new Node(tag)});
  vi.stubGlobal('window',{history:{replaceState:vi.fn(),pushState:vi.fn(),state:null},addEventListener(){},removeEventListener(){},scrollTo(){},scrollY:0,matchMedia:query=>query==='(max-width: 900px)'?phone:quiet});
  vi.stubGlobal('location',{href:'http://localhost/'});vi.stubGlobal('requestAnimationFrame',fn=>fn());
  const entries=new Map(),index={revision:'current',items:entries,get:id=>entries.get(id),resolveId:id=>id,search:()=>[],references:()=>[]};
  const root=new Node('root'),spaceroot=new Node('space'),space={root:spaceroot,renderResearch:vi.fn(),openResearch:vi.fn(),fragments:{},selection:()=>null};root.append(spaceroot);
  const notebook={getPreference:vi.fn(async()=>undefined),setPreference:vi.fn(async()=>{})};
  const header=new Node('header'),bar=new Node('nav'),language=new Node('div');bar.className='pr-toolbar';language.className='language ps-language';bar.append(language);header.append(bar);
  const view=mountResearchExperience({root,header,profile:'test',locale:()=> 'en',index,space,notebook,api:{getQuestion:()=>''}});
  const turn=matches=>{phone.matches=matches;phone.listeners.forEach(listener=>listener());};
  expect(language.parentNode.className).toBe('rb-menu');expect(language.parentNode.children[0]).toBe(language);
  turn(true);
  expect(language.parentNode).toBe(bar);expect(bar.children.indexOf(language)).toBeLessThan(bar.children.findIndex(node=>node.className==='experience-tools'));
  turn(false);
  expect(language.parentNode.className).toBe('rb-menu');
  view.destroy();
  expect(language.parentNode).toBe(bar);expect(phone.listeners).toHaveLength(0);
});
