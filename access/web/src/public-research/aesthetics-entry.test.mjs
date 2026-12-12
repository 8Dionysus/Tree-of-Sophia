import '../observatory/human-forms-wasm-test-runtime.mjs';
import {it,expect,vi} from 'vitest';
import {Window} from 'happy-dom';
import corpusManifest from '../../public/public-corpus/manifest.json' with {type:'json'};
const providerFixture=vi.hoisted(()=>({manifest:null,manifestReady:false,rulesReady:null,resolveRules:null}));
vi.mock('../../constructor/sky.mjs',()=>({mountConstructorSky:()=>new Proxy({}, {get:()=>()=>{}})}));
vi.mock('./bootstrap.mjs',()=>({initializePublicReaderRules:()=>providerFixture.rulesReady}));
vi.mock('./stands.mjs',()=>({STANDS:[
  {id:'antiquity',title:{ru:'Античность',en:'Antiquity'}},
  {id:'zarathustra',title:{ru:'Заратустра',en:'Zarathustra'}},
  {id:'aesthetics',title:{ru:'Эстетика',en:'Aesthetics'}},
  {id:'population',title:{ru:'Население',en:'Population'}}
]}));
vi.mock('./space-library.mjs',async()=>{
  const actual=await vi.importActual('./space-library.mjs');
  return {...actual,createPublicSpace:vi.fn(actual.createPublicSpace)};
});
vi.mock('../corpus-reader/notebook.mjs',()=>({createCorpusNotebook:()=>({getPreference:async()=>undefined,setPreference:async()=>{},close(){}})}));
vi.mock('../corpus-reader/retained-public-provider.mjs',async original=>{
  const {createRetainedPublicCorpusProvider}=await original();
  return {createRetainedPublicCorpusProvider:options=>createRetainedPublicCorpusProvider({...options,fetch:async path=>{
    if(!path.endsWith('/manifest.json'))return new Response(null,{status:404});
    providerFixture.manifestReady=true;
    return Response.json(providerFixture.manifest);
  }})};
});
vi.mock('../corpus-reader/host.mjs',()=>({mountCorpusEntry:({root,notebook})=>{const opener=document.createElement('button');opener.className='test-reader-open';root.append(opener);return {opener,notebook,reader:{setSelectionActions(){}},open:async()=>{},destroy(){}};}}));
vi.mock('./workspace-view.mjs',()=>({createPublicResearchOwners:()=>({workspace:null,shelf:null}),mountPublicWorkspaceView:()=>({connectAgentBridge(){},render(){},destroy(){},hasUnsavedDraft:()=>false})}));
vi.mock('./agent-bridge.mjs',()=>({mountPublicAgentBridge:()=>({destroy(){}})}));
vi.mock('./experience-view.mjs',()=>({mountResearchExperience:({header,space})=>{const menu=document.createElement('div');menu.className='rb-menu';menu.append(...space.actions.menuActions());header.append(menu);return {cognitiveRoot:document.createElement('div'),getState:()=>({}),refreshLocale(){},destroy(){}};}}));
vi.mock('./cognitive-session.mjs',()=>({mountCognitiveSession:()=>({refreshLocale(){},destroy(){}})}));
vi.mock('./page-agent.mjs',()=>({connectResearchPage:()=>({destroy(){}})}));

it('starts the page, lists the four stands and enables the selected corpus reader',async()=>{
  const window=new Window({url:'http://localhost/aesthetics/'});
  providerFixture.manifest=corpusManifest;providerFixture.manifestReady=false;
  providerFixture.rulesReady=new Promise(resolve=>{providerFixture.resolveRules=resolve;});
  expect(corpusManifest.profiles.aesthetics.documentIds).toHaveLength(3);
  expect(corpusManifest.profiles.antiquity.documentIds).toHaveLength(51);
  for(const key of ['window','document','location','history','localStorage','navigator','getComputedStyle','CustomEvent','Event','HTMLElement','Element','Node','CSS','MutationObserver','requestAnimationFrame','cancelAnimationFrame'])vi.stubGlobal(key,key==='window'?window:window[key]);
  const errors=[];window.addEventListener('error',event=>errors.push(event.error));
  document.body.innerHTML='<div id="public-research" data-profile="aesthetics"></div>';document.body.dataset.publicEntry='enabled';
  try{
    await import('./app.mjs');
    const {createPublicSpace}=await import('./space-library.mjs');
    await vi.waitFor(()=>expect(providerFixture.manifestReady).toBe(true));
    await new Promise(resolve=>setTimeout(resolve,0));
    expect(createPublicSpace).not.toHaveBeenCalled();
    providerFixture.resolveRules();
    await vi.waitFor(()=>{expect(document.querySelector('#tree')?.dataset.ready).toBe('true');expect(document.querySelector('.test-reader-open')?.disabled).toBe(false);},{timeout:10000});
    expect(createPublicSpace).toHaveBeenCalledTimes(1);
    expect(window.tosPublicResearch.profile).toBe('aesthetics');
    expect([...document.querySelectorAll('.pr-spaces > *')].map(node=>node.textContent)).toEqual(['Antiquity','Zarathustra','Aesthetics','Population']);
    expect(document.querySelector('.test-reader-open').disabled).toBe(false);
    expect(document.querySelector('.pr-provider-state').textContent).toContain('3 works are listed');
    expect(document.querySelector('.pr-library-link')).toBeNull();
    expect(document.querySelector('.rb-menu .pr-library-menu-link')?.getAttribute('href')).toBe('/read/en/aesthetics/');
    const language=document.querySelector('.ps-locale-select:not(.ps-theme-select)');expect(language).not.toBeNull();
    expect([...language.options].map(option=>option.value)).toEqual(['en','ru','es','de','zh-Hans']);
    language.value='ru';language.dispatchEvent(new window.Event('change',{bubbles:true}));
    await vi.waitFor(()=>expect(new URLSearchParams(window.location.search).get('lang')).toBe('ru'));
    expect(document.querySelector('.rb-menu .pr-library-menu-link')?.getAttribute('href')).toBe('/read/ru/aesthetics/');
    expect(document.querySelector('.rb-menu .pr-library-menu-link')?.textContent).toBe('Книги и скачивание');
    expect(document.querySelector('.pr-error')).toBeNull();expect(errors).toEqual([]);
  }finally{window.dispatchEvent(new window.Event('pagehide'));await Promise.resolve();vi.unstubAllGlobals();window.happyDOM.abort();}
},15000);
