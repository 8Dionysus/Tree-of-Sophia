// The site's own address: the world of the Tree (TOS-D-0100). One space, one Tree, a branch for every stand the bonsai
// declare; what waits for the person, the path walked and the next step live inside it, nowhere else. It loads only
// what it shows (the world the build read from the bonsai, the theme, its own drawing), so it opens at once; a stand
// loads its catalogs and its sky when the reader enters it.
import {BONSAI_LOCALES,initialLocale,resolveLocale} from '../../../../bonsai/lib/locale-choice.mjs';
import {SYSTEM_NAME,SYSTEM_THEME,THEMES,applyTheme,currentTheme} from '../public-research/site-theme.mjs';
import {WORLD} from '../public-research/stands.mjs';
import {androidBuild,lastPlace,mountAndroidSurface,sendToAndroid} from '../platform/android.mjs';
import {mountWorld} from './world.mjs';
import {bonsaiTree} from './home-bonsai.mjs';
import {nextStep,questsByGroups,readWalk} from './world-memory.mjs';
import {labelRepository,repositoryLink} from '../repository-link.mjs';
import './home.css';

const LOCALE_KEY='tos.public-research.locale.v1';
const LANDSCAPE_KEY='tos.world.landscape.v1';
let landscape='summit';
try{if(localStorage.getItem(LANDSCAPE_KEY)==='lake')landscape='lake';}catch{}
const LANGUAGE_NAMES={en:'English',ru:'Русский',es:'Español',de:'Deutsch','zh-Hans':'简体中文'};
// Russian counts in three forms: one, a few, many.
const ruCount=(n,[one,few,many])=>{const a=n%10,b=n%100;return `${n} ${a===1&&b!==11?one:a>=2&&a<=4&&(b<12||b>14)?few:many}`;};
const RINGS={
  en:['Works','People','Places','Artifacts','Representations','Expressions','Witness units','Organizations'],
  ru:['Произведения','Персоны','Места','Артефакты','Представления','Выражения','Единицы свидетельств','Организации'],
  es:['Obras','Personas','Lugares','Artefactos','Representaciones','Expresiones','Unidades del testimonio','Organizaciones'],
  de:['Werke','Personen','Orte','Artefakte','Repräsentationen','Ausdrucksformen','Zeugniseinheiten','Organisationen'],
  'zh-Hans':['作品','人物','地点','文物','表征','表达形式','见证单元','组织'],
};
const kinds=['works','agents','places','artifacts','representations','expressions','witness_units','organizations'];
const COPY={
  en:{frame:'Show the whole Tree',settings:'View settings',inspect:'Look closer',pause:'Pause the scene',resume:'Resume the scene',site:'Tree of Sophia',tagline:'Thought grown from the sources',language:'Language',theme:'Theme',library:'Library',world:'The Tree and its bonsai',
    graft:(r,t)=>`The Tree holds ${r} of its ${t} names`,waiting:n=>n===1?'1 proposal awaits your decision':`${n} proposals await your decision`,
    path:(d,t)=>`${d} of ${t} branches walked`,continue:'Continue where you stopped',unwalked:'You have not been here yet'},
  ru:{frame:'Показать Древо целиком',settings:'Настройки вида',inspect:'Рассмотреть',pause:'Остановить движение',resume:'Возобновить движение',site:'Древо Софии',tagline:'Мысль, выращенная из источников',language:'Язык',theme:'Тема',library:'Библиотека',world:'Древо и его бонсай',
    graft:(r,t)=>`Древо держит ${r} из ${t} имён`,waiting:n=>`${ruCount(n,['предложение ждёт','предложения ждут','предложений ждут'])} вашего решения`,
    path:(d,t)=>`Пройдено ${d} из ${t} ветвей`,continue:'Продолжить с того места, где остановились',unwalked:'Здесь вы ещё не были'},
  es:{frame:'Ver el Árbol completo',settings:'Ajustes de vista',inspect:'Ver de cerca',pause:'Pausar la escena',resume:'Reanudar la escena',site:'Árbol de Sofía',tagline:'Pensamiento que crece de las fuentes',language:'Idioma',theme:'Tema',library:'Biblioteca',world:'El Árbol y sus bonsáis',
    graft:(r,t)=>`El Árbol guarda ${r} de sus ${t} nombres`,waiting:n=>n===1?'1 propuesta espera su decisión':`${n} propuestas esperan su decisión`,
    path:(d,t)=>`${d} de ${t} ramas recorridas`,continue:'Seguir donde lo dejó',unwalked:'Aún no ha estado aquí'},
  de:{frame:'Ganzen Baum zeigen',settings:'Ansicht einstellen',inspect:'Näher ansehen',pause:'Bewegung anhalten',resume:'Bewegung fortsetzen',site:'Tree of Sophia',tagline:'Denken, aus den Quellen gewachsen',language:'Sprache',theme:'Design',library:'Bibliothek',world:'Der Baum und seine Bonsais',
    graft:(r,t)=>`Der Baum hält ${r} von ${t} Namen`,waiting:n=>n===1?'1 Vorschlag wartet auf Ihre Entscheidung':`${n} Vorschläge warten auf Ihre Entscheidung`,
    path:(d,t)=>`${d} von ${t} Ästen begangen`,continue:'Dort weiter, wo Sie aufgehört haben',unwalked:'Hier waren Sie noch nicht'},
  'zh-Hans':{frame:'查看整棵树',settings:'显示设置',inspect:'仔细查看',pause:'暂停动画',resume:'继续动画',site:'智慧之树',tagline:'从原典中生长出的思想',language:'语言',theme:'主题',library:'图书馆',world:'智慧之树与它的盆景',
    graft:(r,t)=>`树已收录其 ${t} 个名称中的 ${r} 个`,waiting:n=>`${n} 条提议等待您的决定`,
    path:(d,t)=>`已走过 ${t} 根枝中的 ${d} 根`,continue:'从上次停下的地方继续',unwalked:'您还没有来过这里'},
};
const THEME_NAMES={es:{system:'Sistema',midnight:'Medianoche',noon:'Mediodía'},de:{system:'System',midnight:'Mitternacht',noon:'Mittag'},'zh-Hans':{system:'跟随系统',midnight:'午夜',noon:'正午'}};
const make=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};

const query=new URLSearchParams(location.search);
let saved;try{saved=localStorage.getItem(LOCALE_KEY);}catch{}
let locale=initialLocale({requested:query.get('lang'),saved,system:navigator.languages??[navigator.language]});
// In development the stands live under the build's base; the site serves them at its root.
const base=location.pathname.endsWith('/home/')?location.pathname.slice(0,-'home/'.length):'/';
const copy=()=>COPY[locale]??COPY.en;
const say=value=>value?.[locale]??value?.en??'';
const reducedMotion=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch{return false;}})();

const withLocale=href=>{const url=new URL(href,location.origin);if(locale==='en')url.searchParams.delete('lang');else url.searchParams.set('lang',locale);return url.pathname+url.search+url.hash;};
const stands=WORLD.stands.map(stand=>({...stand,get href(){return withLocale(`${base}${stand.path.replace(/^\//,'')}`);}}));
const bar=document.querySelector('.home-bar'),host=document.querySelector('.world');
const language=make('select','home-select'),theme=make('select','home-select');
const publicEntry=document.body?.dataset.publicEntry==='enabled';
const library=publicEntry?make('a','home-library'):null;
for(const value of BONSAI_LOCALES){const option=make('option','',LANGUAGE_NAMES[value]);option.value=value;option.lang=value;language.append(option);}
for(const value of [{id:SYSTEM_THEME},...THEMES]){const option=make('option');option.value=value.id;theme.append(option);}
const github=publicEntry?repositoryLink():null;
const cycle=make('button','home-select home-cycle');
cycle.type='button';
cycle.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14ZM17 3v5m-2.5-2.5h5"/><g><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></g></svg><span></span>';
const otherHour=()=>currentTheme()==='noon'?'midnight':'noon';
function showHour(){
  const title=id=>theme.querySelector('option[value="'+id+'"]').textContent;
  const now=title(currentTheme());
  cycle.lastChild.textContent=now;
  cycle.setAttribute('aria-label',cycle.title=now+' → '+title(otherHour()));
}
function setTheme(id){
  const old=currentTheme(),next=applyTheme(id,{save:false});
  theme.value=id;
  if(old!==next)document.dispatchEvent(new CustomEvent('tos-sound',{detail:{event:next==='noon'?'unfold':'space.settle',by:'person'}}));
}
cycle.onclick=()=>setTheme(otherHour());
window.addEventListener('site-theme',()=>{theme.value=SYSTEM_THEME;showHour();});
const settings=make('button','home-select home-settings');
settings.type='button';settings.setAttribute('aria-haspopup','dialog');
settings.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 7h4m6 0h10M2 17h10m6 0h4"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/></svg>';
settings.onclick=async()=>{
  const {showSettings}=await import('./world-settings.mjs');
  showSettings(copy(),locale,theme,await world.clock,landscape,value=>{
    world.setLandscape(value);landscape=value;
    try{localStorage.setItem(LANDSCAPE_KEY,value);}catch{}
  });
};
bar.replaceChildren(...[language,cycle,settings,library,github].filter(Boolean));
const updates=androidBuild?make('button','home-select'):null;
const updateCopy={en:'Updates',ru:'Обновления',es:'Actualizaciones',de:'Updates','zh-Hans':'更新'};
if(updates){updates.type='button';updates.addEventListener('click',()=>sendToAndroid('updates.open'));bar.append(updates);}

const enter=async (stand,flight)=>{
  const walk=readWalk(),place=walk.stands[stand.id]?.href,android=androidBuild&&lastPlace()?.stand===stand.id?lastPlace().href:null;
  const href=withLocale(next?.stand===stand.id&&next.why==='continue'?(place||stand.href):(android||stand.href));
  // On the site the destination paints its own sky. Keep this page usable if the navigation is cancelled.
  if(await window.tosCosmos?.show({stand:stand.id,title:say(stand.title),...flight})===false)return;
  if(!flight.valid()){window.tosCosmos?.reset();return;}
  location.assign(href);
};
// Each visit follows the system, even after trying another palette here or saving a choice in a stand.
applyTheme(SYSTEM_THEME,{save:false});
const world=mountWorld({host,landscape,world:{stands},title:()=>copy().site,enter,reducedMotion,miniature:bonsaiTree,
  copy:()=>({...copy(),locale,kind:kind=>RINGS[locale][kinds.indexOf(kind)]??kind,title:stand=>say(stand.title),summary:stand=>say(stand.summary),
    ring(kind,n,total){return `${this.kind(kind)} · ${n} / ${total}`;}})});

let next=null,quests={};
function chooseNext(){
  const step=nextStep(stands,{quests,walk:readWalk()});
  next=step?{...step,text:step.why==='waiting'?copy().waiting(step.count):copy()[step.why]}:null;
  world.setNext(next);
}
function walkPath(){const walk=readWalk(),done=stands.filter(stand=>walk.stands[stand.id]).length;world.setPath(done?{done,total:stands.length}:null);}

function render(){
  const words=copy();
  document.documentElement.lang=locale==='zh-Hans'?'zh':locale;document.title=words.site;
  host.setAttribute('aria-label',words.world);
  language.value=locale;language.setAttribute('aria-label',words.language);
  if(library){library.textContent=words.library;library.href=`/read/${locale}/`;library.setAttribute('aria-label',words.library);}
  if(github)labelRepository(github,locale);
  settings.setAttribute('aria-label',settings.title=words.settings);
  theme.setAttribute('aria-label',words.theme);
  for(const option of theme.options){const named=THEMES.find(item=>item.id===option.value)??{id:SYSTEM_THEME,name:SYSTEM_NAME};option.textContent=THEME_NAMES[locale]?.[named.id]??named.name[locale==='ru'?'ru':'en'];}
  showHour();
  if(updates)updates.textContent=say(updateCopy);
  chooseNext();walkPath();world.words();
}
language.addEventListener('change',()=>{locale=resolveLocale(language.value);try{localStorage.setItem(LOCALE_KEY,locale);}catch{}render();const url=new URL(location.href);if(locale==='en')url.searchParams.delete('lang');else url.searchParams.set('lang',locale);history.replaceState(history.state,'',`${url.pathname}${url.search}${url.hash}`);});
theme.addEventListener('change',()=>setTheme(theme.value));
mountAndroidSurface();
render();
// Back from a stand through the browser's history (bfcache), the page is not run again: the walk is read afresh.
window.addEventListener('pageshow',event=>{if(event.persisted){applyTheme(SYSTEM_THEME,{save:false});chooseNext();walkPath();}});
// Once the Tree has grown, it turns the next branch toward the eye; a reader who already turned it keeps their view.
// A reader who came back from a stand (Alt+W, the Tree's mark) finds that stand's branch turned toward them instead.
const from=stands.some(stand=>stand.id===query.get('from'))?query.get('from'):null;
world.on(kind=>{if(kind==='grown'&&(from||next)&&!world.touched())void world.choose(from??next.stand);});
// The keys (from the one registry) and the agents' verbs come right after the first view, not before it.
const page=document;
const keysReady=import('./world-keys.mjs').then(module=>module.mountWorldKeys({world,doc:page}));
const agentReady=import('./world-agent.mjs').then(module=>module.mountWorldAgent({world,doc:page}));
const view=window;
view.tosWorldReady=Promise.all([keysReady,agentReady]).then(()=>view.tosWorld);
document.documentElement.dataset.ready='true';

// What waits for the person: at their bridge, the proposals in review, by the stand they concern; heard as they come.
// Only a page on the person's own machine asks; the published site never loads the journal for it.
const loopback=['127.0.0.1','localhost','[::1]','::1'].includes(location.hostname);
if(loopback)import('../act-journal/bridge.mjs').then(async({detectBridge,createBridgeJournal})=>{
  if(!await detectBridge())return;
  const journal=createBridgeJournal();
  // The whole queue, page by page: each group's own count, its sampled records only to learn which stand it concerns.
  const read=async()=>{
    const groups=[];
    for(let offset=0;offset<5000;){
      const page=await journal.query({view:'review',limit:100,offset}).catch(()=>null);if(!page)return;
      groups.push(...(page.groups??[]));offset+=page.groups?.length??0;
      if(!page.groups?.length||offset>=(page.groups_total??0))break;
    }
    const ids=[...new Set(groups.flatMap(group=>group.open??[]))],byId=new Map();
    for(let at=0;at<ids.length;at+=400){
      const chunk=ids.slice(at,at+400),records=await journal.records(chunk).catch(()=>[]);
      chunk.forEach((id,index)=>byId.set(id,records[index]??null));
    }
    ({byStand:quests}=questsByGroups(groups,id=>byId.get(id),stands.map(stand=>stand.id)));
    world.setQuests(quests);chooseNext();
  };
  void read();
  let timer=0;journal.subscribe(()=>{clearTimeout(timer);timer=setTimeout(read,300);});
});
// The Tree's shell (TOS-D-0098): its keys, sound and F1, loaded once the home is on screen.
if(!androidBuild&&typeof requestAnimationFrame==='function')requestAnimationFrame(()=>setTimeout(()=>void import('../shell/shell.mjs').then(({mountTreeShell})=>mountTreeShell({locale:()=>locale})).catch(error=>console.error('Tree shell',error)),0));
