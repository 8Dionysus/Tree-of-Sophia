import {iconElement} from './space-icons.mjs';
import {keyLabel} from './control-prefs.mjs';
import {readingWord} from './link-reading.mjs';
import {btn,el,offsetIn} from './bench/views/dom.mjs';
import {copyLocale,localeValue,localeText} from './locale.mjs';
import {fragmentOf} from '../../../../bonsai/lib/witnesses.mjs';
import {loadChapter,witnessManifest} from './bench/witnesses.mjs';
import {wordsOf,WORK,rangeOf,passageAddress,rawOffset,citeOfSelection} from './bench/place.mjs';
import {chapterName} from './fragments.mjs';
import {citationId,citedPlaces} from './research-index.mjs';
import {listenButton,stopPassageVoice} from './passage-voice.mjs';
import {readStudy,readingIndex,standReading,returnsAt,sameExtent,locateQuotation,bookSteps,searchReadings,prepareReadingSearch,releaseReadingSearch,splitQuote,matchingReturns,cardCitations,transferVisits} from './reading-index.mjs';
import './reading-view.css';

const block=(cls,...items)=>{const box=el('div',cls);box.append(...items.filter(Boolean));return box;};
const action=(title,fn,cls='',hint)=>{
  const key=btn(title,cls,hint);key.addEventListener('click',fn);return key;
};
const excerpt=(text,n=48)=>text?.length>n?text.slice(0,n).replace(/\s+\S*$/,'')+'…':text;
const tail=text=>text.length>48?'…'+text.slice(-48).replace(/^\S*\s/,''):text;
const label=text=>el('div','rm-caption',text);
const headline=text=>el('h3','',text);
const para=text=>el('p','rm-prose',text);
const pair=(name,value,cls='')=>value?block('rm-paragraph '+cls,label(name),para(value)):null;
const listItem=(title,info,fn,on=false)=>{
  const item=action('',fn,'rm-item'+(on?' is-on':''));
  item.append(el('span','',title));
  if(info)item.append(el('small','',info));
  return item;
};
function tabs(options,current,choose){
  const strip=block('rm-tabs');
  for(const [key,name]of options){
    const tab=action(name,()=>{
      choose(key);
      if(strip.isConnected)for(const button of strip.children)button.setAttribute('aria-pressed',String(button===tab));
    });
    tab.setAttribute('aria-pressed',String(key===current));strip.append(tab);
  }
  return strip;
}
function listOf(parent,items,render,more,reveal=-1){
  let at=0;
  function add(){
    next.remove();
    const end=Math.min(items.length,Math.max(at+(at?32:12),reveal+1));
    for(;at<end;at++)parent.append(render(items[at],at));
    if(at<items.length){next.textContent=more+' · '+(items.length-at);parent.append(next);}
  }
  const next=action('',add,'rm-secondary');
  add();
}

function sameSelection(a,b){
  if(a.ground||b.ground)return a.ground&&b.ground&&a.ground.id===b.ground.id&&a.ground.side===b.ground.side;
  if(a.cite||b.cite)return a.cite&&b.cite&&citationId(a.cite)===citationId(b.cite);
  return a.branch===b.branch&&a.object===b.object;
}

export function createReadingView({host,core,crossings,locale,fragments,bench,controlPrefs,contextActions,onVisibility,openMaterial,routes,material,stepMaterial,stepWitnesses}){
  const tr=x=>localeValue(x,locale());
  const say=(ru,en)=>copyLocale(locale)==='ru'?ru:localeText(en,locale);
  const dialog=el('dialog','rm-reader'),popup=el('dialog','rm-popup');
  const header=el('header','rm-bar'),side=el('aside','rm-menu'),main=el('article','rm-main'),right=el('aside','rm-source');
  dialog.setAttribute('aria-label',say('Карта чтения','Reading map'));
  const grid=block('rm-grid',side,main,right);
  dialog.append(header,grid,popup);
  host.append(dialog);
  const message=el('div','rm-notice');message.setAttribute('role','status');dialog.append(message);
  const books=new Map();
  let base,study,index,current,selection,pinned,witnesses,resume,parked,loadId=0,request=0,history=[],cursor=-1,lang,noticeTimer;
  let cards,closeSpace,handOff;
  const phone=matchMedia('(max-width:739px) and (min-height:521px), (max-width:639px)');
  const medium=matchMedia('(min-width:640px) and (max-width:1049px)');
  const nav=block('rm-panels');
  header.after(nav);
  const activePrefs=()=>controlPrefs?.get();
  const searchKey=()=>activePrefs()?.keys.search??'Slash';
  const narrow=()=>phone.matches;
  const more=say('Показать ещё','Show more');
  const route=(at=current)=>index.focused?.id===at.id?index.focused:index.paths.get(at.id);
  const step=()=>route()?.steps[current.i];
  const address=c=>passageAddress(c,books.get(c.c));
  const sameWords=(a,b)=>a.w===b.w&&a.c===b.c&&
    sameExtent(rangeOf(a,books.get(a.c)),rangeOf(b,books.get(b.c)));
  const wording=new WeakMap(),orderedSteps=new WeakMap();
  const words=c=>{
    if(!wording.has(c))wording.set(c,wordsOf(c,books.get(c.c)));
    return wording.get(c);
  };
  const active=()=>step()?.cites[current.j];
  const here=()=>current.inspect??active();
  const entry=()=>index.startsByRoute.get(current.id);
  const welcome=()=>say('Материалы бонсая','Bonsai readings');
  const badge=()=>index===study?say('Частное чтение','Private reading')+' · '+index.revision:welcome();
  const state=(id,i=0,j=0)=>({id,i,j,order:'steps',panel:'step',side:'paths',filter:-1});
  const titleFor=(r,i)=>index.startsByRoute.get(r.id)?.names?.[i]||r.steps[i].title||excerpt(r.steps[i].reading);
  const shut=()=>{stopPassageVoice(popup);popup.close();popup.replaceChildren();};
  function note(text){
    clearTimeout(noticeTimer);message.textContent=text;
    noticeTimer=setTimeout(()=>{message.textContent='';},4200);
  }
  function show(name,content,wide=false){
    stopPassageVoice(popup);
    popup.classList.toggle('rm-wide',wide);
    popup.setAttribute('aria-label',name);
    popup.replaceChildren(block('rm-pophead',headline(name),action('×',shut,'rm-icon',say('Закрыть','Close'))),content);
    if(!popup.open)popup.showModal();
    popup.scrollTop=0;
  }
  // On wide screens the witness and its links scroll independently.
  const scrollers=()=>[main,right,grid,side,...right.querySelectorAll('.rm-witness,.rm-links,.rm-original,.rm-translation')];
  function remember(){
    if(current&&dialog.open)current.scroll=scrollers().map(part=>part.scrollTop);
  }
  function visit(value,save=true){
    dismissSpace();
    if(popup.open)shut();
    if(save){
      remember();
      history.splice(++cursor);
      history.push(value);
    }
    current=value;
    void paint();
  }
  function back(delta){
    if(!history[cursor+delta])return;
    if(!delta){shut();return;}
    remember();
    cursor+=delta;visit(history[cursor],false);
  }
  function pane(which){
    if(narrow()&&dialog.dataset.pane!==which)right.scrollTop=0;
    current.pane=which;
    dialog.dataset.pane=which;
    for(const button of nav.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.pane===which));
  }
  function focusSource(){
    pane('text');
    right.scrollTop=0;
    const witness=right.querySelector('.rm-witness');
    if(witness)witness.scrollTop=0;
  }
  function inspect(cite,extra={}){
    visit({...current,cardPassage:null,inspect:cite,filter:-1,side:'paths',family:null,scroll:null,toSource:true,pane:'text',...extra});
  }
  function placeRow(unit,family,search){
    const cite={w:WORK,c:unit.c,u:[unit.id,unit.id]};
    return listItem(unit.title,search?.sample||excerpt(unit.text,165),()=>inspect(cite,
      {side:family?'terms':'paths',family,lookup:search?.lookup,detached:true,pane:family?'links':'text',toSource:!family}));
  }
  function familyPage(family){
    const list=block('rm-pad',label(sectionName('places')+' · '+family.places.size),para([...family.forms].join(' · ')));
    listOf(list,[...family.places.values()],unit=>placeRow(unit,family),more);
    show(family.title,list);
  }
  async function book(key){
    if(!books.has(key))books.set(key,await loadChapter(key));
    return books.get(key);
  }
  const matchCount=hits=>say('Совпадения','Matches')+' · '+hits.length;
  function routeRow(id,from,match){
    const r=index.paths.get(id);
    const info=match?.sample?(match.i===undefined?'':say('Шаг','Step')+' '+(match.i+1)+' · ')+match.sample:say('Шагов','Steps')+' · '+r.steps.length;
    const repeats=match?.occurrences?.length>1?' · '+matchCount(match.occurrences):'';
    return listItem(r.title,info+repeats,()=>visit({...state(id,match?.i,match?.j),from,lookup:match?.lookup,locate:match?.locate,toSource:match?.toSource}),id===current.id);
  }
  function chooseEntry(e){visit(state(e.route,e.i,e.j));}
  function catalog(kind,query='',focusId,whole=false){
    const input=el('input','rm-find'),list=block('rm-results');
    input.type='search';input.value=query;
    const hint=kind==='paths'?say('Название, мысль, немецкая цитата','Title, argument, German quotation'):say('Поиск в указателе','Search this index');
    input.placeholder=narrow()?say('Поиск','Search'):hint;
    input.setAttribute('aria-label',hint);
    const kinds=['paths','subjects','questions','places','families'].filter(k=>index[k].size);
    const switcher=tabs(kinds.map(k=>[k,sectionName(k)]),kind,k=>catalog(k,input.value));
    const rows=block('rm-matches');
    const draw=hits=>{
      rows.replaceChildren();
      let chosen;
      listOf(rows,hits,match=>{
        const r=match.record;
        match.lookup={kind,query:input.value,id:r.id,whole,occurrences:match.occurrences};
        let row;
        if(kind==='places')row=placeRow(r,null,match);
        else if(kind==='families')row=listItem(r.title,sectionName('places')+' · '+r.places.size,()=>familyPage(r));
        else if(kind==='paths')row=routeRow(r.id,null,match);
        else row=listItem(r.title,sectionName('paths')+' · '+r.routes.length,()=>subject(r,kind));
        if(r.id===focusId)chosen=row;
        return row;
      },more,hits.findIndex(x=>x.record.id===focusId));
      return chosen;
    };
    const search=()=>{
      const hits=searchReadings(index[kind],input.value);
      const quotes=kind==='paths'?hits.filter(hit=>hit.occurrences?.length):[];
      const hasBoth=quotes.length>0&&quotes.length<hits.length;
      const title=quotes.length?say('Цитата целиком','Whole quotation'):say('Найдено','Results');
      const controls=hasBoth?tabs([[false,say('Все','All')+' · '+hits.length],[true,title+' · '+quotes.length]],whole,key=>{
        whole=key;draw(whole?quotes:hits);
      }):label(title+' · '+hits.length);
      list.replaceChildren(controls,rows);
      return draw(whole?quotes:hits);
    };
    input.addEventListener('input',()=>{focusId=null;whole=false;popup.scrollTop=0;search();});
    const chosen=search();
    if(!query)void prepareReadingSearch(index[kind]);
    show(sectionName(kind),block('rm-catalog',block('rm-query',input,narrow()&&kind==='paths'&&el('small','rm-hint',hint),switcher),list));
    if(chosen){chosen.focus({preventScroll:true});chosen.scrollIntoView({block:'center'});}
    else input.focus();
  }
  function subject(item,kind='subjects',{other=null,place,local=!!place,filter=-1,focus}={}){
    const isTopic=kind==='subjects';
    const col=block('rm-subject',label(sectionName(kind)),item.scope&&para(item.scope),
      pair(say('Предел вывода','Scope'),item.limit));
    if(!isTopic){
      const status={'open-in-part-i':say('Открыт в первой части','Open in Part I'),
        'deferred-comparison':say('Сопоставление отложено','Comparison deferred'),
        'settled-in-scope':say('Решён в указанных пределах','Settled within scope'),qualified:say('Вывод с оговорками','Qualified')};
      if(Object.hasOwn(status,item.status))col.prepend(label(status[item.status]));
    }
    // Topic membership is route-level. Narrow the ranked rows, keeping every
    // occurrence and the reader's precise range independent of the next step.
    const link={item,kind,other,place,local,filter};
    const routes=other?item.routes.filter(id=>other.routes.includes(id)):item.routes;
    const nearby=place?.rows.filter(row=>item.routes.includes(row.id));
    const rows=other?nearby?.filter(row=>other.routes.includes(row.id)):nearby;
    const count=local?rows.length:routes.length;
    const list=block('rm-subject');
    if(place){
      const source=action('↩ '+place.title+' · «'+excerpt(words(place.cite),86)+'»',()=>{
        inspect(place.cite,{detached:true,from:null,lookup:place.lookup});
      },'rm-anchor',words(place.cite));
      const scope=tabs([[true,say('Абзац','Paragraph')+' · '+rows.length],
        [false,say('Всего','Total')+' · '+routes.length]],local,key=>{
        if(key!==local)subject(item,kind,{other,place,local:key});
      });
      scope.firstChild.disabled=!rows.length;
      list.append(block('rm-scope',source,scope));
    }
    if(isTopic){
      const chips=block('rm-tags');
      const pool=local?nearby.map(row=>row.id):item.routes;
      const add=(next,n)=>{
        const meet=()=>subject(item,kind,{other:next,place,local});
        const chip=action((next?.title??say('Все','All'))+' · '+n,meet,other===next?'is-on':'');
        chip.setAttribute('aria-pressed',String(other===next));
        chips.append(!next?chip:contextActions.attach(chip,()=>({
          caption:[local&&place.title,item.title].filter(Boolean).join(' · '),title:next.title,detail:excerpt(next.scope,116),
          actions:[
            {label:say('Общие маршруты','Shared routes'),count:n,run:meet},
            ...(local?[{label:say('В этом абзаце','In this paragraph'),count:place.rows.filter(row=>next.routes.includes(row.id)).length,
              run:()=>subject(next,kind,{place})}]:[]),
            {label:say('Вся тема','Entire topic'),count:next.routes.length,run:()=>subject(next,kind,{place,local:false})},
          ],
        }),{split:true}));
      };
      add(null,pool.length);
      const counts=new Map();
      for(const id of pool)for(const topic of index.byTopic.get(id)??[]){
        if(topic!==item)counts.set(topic,(counts.get(topic)??0)+1);
      }
      if(counts.size){
        for(const [topic,n] of [...counts].sort((a,b)=>b[1]-a[1]))add(topic,n);
        col.append(label(say('Другие темы в тех же маршрутах','Other subjects on these routes')),chips);
      }
      if(index===base&&core?.materialIds[item.id])col.append(action(say('Показать на карте','Show on the map'),()=>{dialog.close();openMaterial(core.materialIds[item.id]);},'rm-secondary'));
    }
    if(other){
      if(!place)list.append(label(say('Общие маршруты','Shared routes')+' · '+count));
      list.append(block('rm-joint',
        action(other.title+' ↗',()=>subject(other,kind,{place,local}),'rm-pivot'),
        action('×',()=>subject(item,kind,{place,local}),'rm-icon',say('Убрать вторую тему','Remove second topic'))));
    }else if(!place)list.append(headline(sectionName('paths')+' · '+count));
    if(local)list.append(drawReturns(rows,link,focus));
    else listOf(list,routes,id=>routeRow(id,link),more,routes.indexOf(focus?.id));
    const pairView=block('rm-pair',col,list);
    const section=other||place||focus?'routes':'topics';
    const sheet=block('rm-sheet',pairView);
    if(isTopic){
      const modes=tabs([['topics',say('Темы','Topics')],['routes',sectionName('paths')]],section,key=>{
        sheet.dataset.section=key;
        popup.scrollTop=0;
      });
      sheet.dataset.section=section;
      sheet.prepend(modes);
    }
    show(item.title,sheet,true);
    const active=focus&&list.querySelector('.rm-item.is-on');
    if(active){
      active.focus({preventScroll:true});active.scrollIntoView({block:'center'});
    }else{
      const target=(narrow()?sheet.querySelector(':scope > .rm-tabs [aria-pressed=true]'):null)??list.querySelector('.rm-scope [aria-pressed=true],.rm-pivot,.rm-item');
      target?.focus({preventScroll:true});
    }
  }
  const sectionName=k=>({paths:say('Маршруты','Routes'),subjects:say('Понятия и фигуры','Topics and figures'),questions:say('Вопросы','Questions'),
    places:say('Абзацы','Paragraphs'),families:say('Семейства слов','Word families')})[k];

  function menu(){
    const result=block('rm-sidebar');
    if(index.starts.size){
      result.append(label(say('Карточки','Cards')));
      for(const e of index.starts.values())result.append(action(e.title,()=>chooseEntry(e),!current.detached&&e.route===current.id?'is-on':''));
    }
    result.append(label(say('Указатели','Indexes')));
    if(narrow())result.append(action(historyName(),showHistory,'rm-small-history'));
    for(const k of ['subjects','paths','questions','places','families'])if(index[k].size){
      const line=action(sectionName(k),()=>catalog(k));line.append(el('small','',index[k].size));result.append(line);
      if(k==='paths'&&index.crossings.length){
        const pairs=action(say('Пересечения','Crossings'),()=>project(here(),null,true),'rm-crossings');
        pairs.append(el('small','',index.crossings.length));result.append(pairs);
      }
    }
    const related=current.detached?[]:index.byTopic.get(current.id)??[];
    if(related.length){
      result.append(label(say('В этом маршруте','On this route')));
      for(const x of related)result.append(action(x.title,()=>subject(x)));
    }
    if(core){
      if(bench)result.append(action(say('Мои фрагменты','My excerpts'),savedPlaces,'rm-saved'));
      result.append(label(say('Редакция','Edition')));
      if(study){
        result.append(action(welcome(),()=>switchEdition(base),index===base?'is-on':''),
          action(say('Исследование','Study')+' · '+study.revision,()=>switchEdition(study),index===study?'is-on':''));
      }
      result.append(action(say('Открыть файл чтения','Open reading file'),pickFile,'rm-import',say('Выберите файл или перетащите его сюда','Choose a file or drop it here')));
      if(study)result.append(action(say('Выгрузить из памяти','Unload from memory'),unload));
    }
    return result;
  }
  function savedPlaces(){
    const content=block('rm-pad');
    const items=Object.values(bench.ctx.state().fragments).filter(f=>f.cite.w===WORK).reverse();
    if(!items.length)content.append(para(say('Откройте фразу на Верстаке, чтобы вернуться к ней здесь.','Open a passage on the workbench to return to it here.')));
    listOf(content,items,f=>listItem(f.label||f.cite.c,[f.cite.c,...f.notes.map(n=>excerpt(n.body,100))].join(' · '),
      async()=>{
        const ticket=request;
        const chapter=await book(f.cite.c).catch(()=>null);
        if(!dialog.open||ticket!==request)return;
        if(!chapter||!rangeOf(f.cite,chapter)){shut();note(say('Недоступно','Unavailable'));return;}
        inspect(f.cite,{detached:true,lookup:null});
      }),more);
    show(say('Мои фрагменты','My excerpts'),content);
  }
  async function apply(file){
    const ticket=++loadId;
    note(say('Сверяю цитаты с текстом…','Checking quotations against the book…'));
    try{
      const next=await readStudy(file,study);
      if(ticket!==loadId||!dialog.open)return;
      if(study===next){
        switchEdition(study);
        note(say('Эта редакция уже открыта','This edition is already open'));return;
      }
      const carried=study&&transferVisits(study,next,index===study?position():parked,books);
      const passage=current.inspect??current.cardPassage;
      if(index===base)parked=position();
      study=next;use(study,false,carried,!carried&&passage&&study.places.has(passage.u[0])?passage:null);
      note(say('Цитаты сверены. Частное чтение в памяти этой страницы.','Quotations checked. Reading held in this page only.'));
    }catch{
      if(ticket===loadId)note(say('Файл или источник не совпал. Сохранено прежнее чтение.','File or source mismatch. The previous reading is still open.'));
    }
  }
  function pickFile(){
    if(popup.open)shut();
    const input=el('input');input.type='file';input.accept='.json,application/json';
    input.onchange=()=>{if(input.files[0])void apply(input.files[0]);};
    input.click();
  }
  // Public and private routes are independent. Only a switch can restore
  // the other position. Replacing a file carries only verified addresses.
  function position(){
    remember();
    return {history,cursor,pinned,lang};
  }
  function switchEdition(next){
    if(index===next){if(popup.open)shut();return;}
    const saved=parked;
    parked=position();
    use(next,false,saved);
  }
  function unload(){
    loadId++;
    const saved=index===base?position():parked;
    study=parked=null;
    use(base,false,saved);
  }
  function use(next,automatic=false,saved=null,passage=null){
    if(next!==index)releaseReadingSearch(index);
    index=next;
    if(saved){
      ({history,cursor,pinned,lang}=saved);
      if(!passage){visit(history[cursor],false);return;}
    }else{
      history=[];cursor=-1;current=null;pinned=null;
    }
    if(passage){
      // Use the cited place in the card's collection when available. Never
      // infer a preferred argument from a quotation in the study.
      const key=citationId(passage);
      const last=history[cursor];
      if(last?.cardPassage&&citationId(last.cardPassage)===key&&(!selection.ground||last.i===selection.ground.i)){
        visit(last,false);focusSource();return;
      }
      const i=selection.ground?.i??index.focused?.steps.findIndex(s=>citationId(s.cites[0])===key)??-1;
      const place=i<0?{inspect:passage,detached:true,order:'steps',filter:-1,side:'paths'}:state(index.focused.id,i);
      visit({...place,cardPassage:passage,pane:'text',toSource:true});
      return;
    }
    const e=[...index.starts.values()].find(x=>x.object&&x.object===selection.object);
    if(e){chooseEntry(e);return;}
    // The workbench identifies a passage, not a preferred interpretation of it.
    // Even identical words can belong to several distinct arguments.
    if(selection.cite&&(index===base||index.places.has(selection.cite.u[0]))){
      inspect(selection.cite,{detached:true,order:'steps'});return;
    }
    if(automatic&&index===study){use(base);return;}
    if(index===base&&index.focused){visit(state(index.focused.id));return;}
    const id=selection.branch??index.subjects.get(selection.object)?.routes[0];
    if(id&&index.paths.has(id)){visit(state(id));return;}
    if(index.starts.size)chooseEntry(index.starts.values().next().value);
    else visit(state(index.paths.keys().next().value));
    note(say('Прямой связи с этой карточкой нет. Выберите маршрут.','No direct link to this card. Choose a route.'));
    catalog('paths');
  }
  function stops(){
    const r=route();
    if(current.order==='text'){
      if(!orderedSteps.has(r))orderedSteps.set(r,bookSteps(r,books));
      return orderedSteps.get(r);
    }
    return r.steps.map((s,i)=>({i,j:current.i===i?current.j:0,cite:s.cites[current.i===i?current.j:0]}));
  }
  const pinName=()=>address(pinned)+' · «'+excerpt(words(pinned),28)+'»';
  function pinAction(cite,button){
    const same=pinned&&sameWords(cite,pinned);
    if(pinned&&!same)return {label:say('Сравнить','Compare')+' · '+pinName(),run:()=>compareWith(cite,pinned,button)};
    return {label:same?say('Снять','Unpin'):say('Закрепить','Pin'),run:()=>{
      pinned=same?null:cite;drawRight();
      if(popup.contains(button)){
        popup.querySelector('.rm-pin-label')?.remove();
        if(pinned)button.append(el('small','rm-pin-label',say('Закреплено','Pinned')));
      }else if(pinned)note(say('Закреплено','Pinned')+' · '+pinName());
    }};
  }
  function withPassage(button,cite,title,label,run,source){
    if(!cite)return button;
    const compare=source&&!sameWords(cite,source);
    return contextActions.attach(button,()=>{
      const actions=[{label,run}];
      actions.push({label:spaceName(),run:()=>project(cite)});
      if(compare)actions.push({label:say('Сравнить с выделением','Compare with selection'),run:()=>compareWith(cite,source,button)});
      if(!compare||!pinned||!sameWords(pinned,source))actions.push(pinAction(cite,button));
      return {caption:address(cite),title,detail:'«'+excerpt(words(cite),139)+'»',actions};
    },{split:!!source});
  }
  const spaceName=()=>say('Показать на Древе','Show on the Tree');
  const treeButton=(cite,path)=>action(spaceName(),()=>project(cite,path),'rm-link rm-project');
  function dismissSpace(){
    closeSpace?.();closeSpace=null;
  }
  function project(cite,path,allReadings=false){
    if(popup.open)shut();
    // A browser selection disappears on focus change. Give that exact
    // range its own visit so Back highlights it again, including on touch.
    if(!sameWords(cite,here()))inspect(cite,{detached:true});
    const view={path,order:current.order,rank:-1,hits:[],at:0};
    if(allReadings)view.cross={global:true,kind:'',row:0,pair:0};
    void spatialView(view);
  }
  async function spatialView(view){
    const ticket=request;
    try{
      const {openReadingSpace}=await import('./reading-space.mjs');
      if(ticket!==request||!dialog.open||closeSpace)return;
      const anchor=here(),{rows}=references(anchor);
      cards??=cardCitations(core,material);
      const grounded=returnsAt(cards,books.get(anchor.c),anchor).rows;
      grounded.sort((a,b)=>a.hits[0].rank-b.hits[0].rank||Number(b.id===selection.object)-Number(a.id===selection.object));
      view.cards??=!rows.length&&!!grounded.length;
      current.space=view;
      stopPassageVoice(dialog);
      closeSpace=openReadingSpace({host,view,anchor,index,rows,cards:grounded,books,book,words,address,
        say,ranks:rankNames(),badge:badge(),controls:activePrefs,
        card:id=>{
          const record=core.records[id];
          return {title:tr(record.title),reading:tr(record.question??record.conception?.question??record.essence?.question)};
        },
        leave:()=>{delete current.space;dismissSpace();},
        read:(cite,path,follow=false)=>{
          if(!path){inspect(cite,{detached:true,space:null});return;}
          const {id,i,j}=path;
          // A comparison's address opens its German words; following the
          // route is a separate action and keeps the argument in focus.
          const target={...state(id,i,j),order:view.order,toSource:!!view.cross&&!follow||!view.path&&!view.cross};
          if(cite!==index.paths.get(id)?.steps[i].cites[j])target.inspect=cite;
          if(follow)target.space={path:{id,i,j},order:view.order,rank:-1,hits:[],at:0,compareQuotes:true};
          visit(target);
        },
        openCard:id=>{
          remember();dismissSpace();
          handOff={star:id};dialog.close('star');
          openMaterial(core.materialIds[id]);
        },
        benchButton:bench&&((cite)=>benchButton(cite,true))});
    }catch(error){
      if(ticket===request&&dialog.open){
        delete current.space;note(say('Недоступно','Unavailable'));console.error(error);
      }
    }
  }
  function chart(){
    const r=route(),list=stops(),pos=list.findIndex(x=>x.i===current.i&&x.j===current.j);
    const count=Math.min(list.length,narrow()||medium.matches?3:5);
    const start=Math.min(list.length-count,Math.max(0,pos-Math.floor(count/2)));
    const path=block('rm-path');
    const bookOrder=current.order==='text';
    const go=point=>visit({...state(r.id,point.i,point.j),order:current.order,from:current.from,lookup:current.lookup});
    const name=x=>bookOrder?words(x.cite):titleFor(r,x.i);
    list.slice(start,start+count).forEach((x,k)=>{
      const place=x.cite?address(x.cite):'';
      const dot=action('',()=>go(x),'rm-stop',name(x)+' · '+place);
      if(start+k===pos)dot.setAttribute('aria-current','step');
      dot.append(el('b','',x.i+1),block('rm-label',el('span','',excerpt(name(x),30)),el('small','',place)));
      path.append(withPassage(dot,x.cite,titleFor(r,x.i),say('Открыть шаг','Open step')+' '+(x.i+1),()=>go(x)));
    });
    const line=document.createElementNS('http://www.w3.org/2000/svg','svg');
    line.setAttribute('aria-hidden','true');line.setAttribute('viewBox','0 0 1000 200');line.setAttribute('preserveAspectRatio','none');
    const dx=1000/count;
    for(let i=1;i<count;i++){
      const x=(i-.5)*dx,y=i%2?50:-50;
      for(const delta of [-14,-7,0,7,14]){
        const p=document.createElementNS(line.namespaceURI,'path');
        p.setAttribute('d',['M',x,100,'c',dx*.35,y+delta,dx*.65,-y+delta,dx,0].join(' '));
        p.setAttribute('fill','none');p.setAttribute('stroke',delta?'var(--ps-gold)':'var(--rm-accent)');
        p.setAttribute('opacity',delta?'.2':'.9');p.setAttribute('stroke-width',delta?'1':'2');
        line.append(p);
      }
    }
    path.append(line);
    const change=order=>{current.order=order;drawMain();};
    const head=block('rm-line',headline(r.collection?say('Места в книге','Places in the book'):say('Карта чтения','Reading map')));
    if(core&&(!r.collection||r.grounds))head.append(tabs([['steps',say('Ход мысли','Argument')],['text',say('Порядок книги','Book order')]],current.order,change));
    const goBy=d=>{
      const key=action(d<0?'‹':'›',()=>go(list[pos+d]),'rm-icon',d<0?say('Назад','Back'):say('Дальше','Next'));
      key.disabled=!list[pos+d];return key;
    };
    const all=action(say('Список','List')+' ☷',()=>{
      const items=block('rm-pad');
      for(const x of list)items.append(listItem((x.i+1)+'   '+name(x),x.cite?address(x.cite):'',()=>go(x),x===list[pos]));
      show(r.title,items);
      const chosen=items.querySelector('.is-on');if(chosen)popup.scrollTop=Math.max(0,chosen.offsetTop-popup.clientHeight/2);
    },'rm-link');
    const info=block('rm-line',block('rm-row',goBy(-1),goBy(1),el('small','',(bookOrder?say('Цитата','Quotation'):r.collection?say('Место','Place'):say('Шаг','Step'))+' '+(pos+1)+' / '+list.length)),
      core&&treeButton(active(),!r.collection?{id:r.id,i:current.i,j:current.j}:null),all);
    return block('rm-chart',head,path,info);
  }
  function quoteContext(cite,limit=Infinity){
    const units=fragmentOf(cite,books.get(cite.c),'de').units;
    const first=units[0],last=units.at(-1);
    return [tail(first.text.slice(0,first.from)),el('mark','',excerpt(words(cite),limit)),excerpt(last.text.slice(last.to),48)];
  }
  // The same words may be spoken twice in one paragraph, or reappear in a
  // different argument. Keep the step and the precise range for each use.
  function showOccurrences(){
    const {lookup,order}=current,r=route(),hits=lookup.occurrences;
    const selected=hits.findIndex(h=>h.i===current.i&&h.j===current.j);
    const severalSteps=hits.some(hit=>hit.i!==hits[0].i);
    const list=block('rm-pad rm-returns');
    listOf(list,hits,({i,j,inspect})=>{
      const cite=inspect??r.steps[i].cites[j];
      const go=()=>visit({...state(r.id,i,j),order,lookup,inspect,toSource:true});
      const title=address(cite)+' · '+say('Шаг','Step')+' '+(i+1)+' · '+say('Цитата','Quotation')+' '+(j+1);
      const row=listItem('',title,go,i===current.i&&j===current.j);
      row.firstChild.lang='de';
      row.firstChild.append(...quoteContext(cite,86));
      // One passage can support several different steps of the argument.
      if(severalSteps){
        const reading=r.steps[i].reading||titleFor(r,i);
        if(reading)row.append(el('small','rm-step-reading',excerpt(reading,135)));
      }
      return withPassage(row,cite,title,say('К словам','To text'),go,here());
    },more,selected);
    show(matchCount(hits)+' · «'+excerpt(hits[0].value)+'»',list);
    const chosen=list.querySelector('.is-on');
    if(chosen){chosen.focus({preventScroll:true});chosen.scrollIntoView({block:'center'});}
  }
  function occurrenceLink(){
    const hits=current.lookup?.occurrences;
    if(!current.detached&&hits?.length>1)return action(matchCount(hits),showOccurrences,'rm-link rm-occurrences');
  }
  function returnSearch({kind,query,id,whole}){
    return action('↩ '+sectionName(kind)+(query?' · '+query:''),()=>catalog(kind,query,id,whole),'rm-link');
  }
  const rankNames=()=>[say('Те же слова','Same words'),say('Пересечение','Overlap'),say('Рядом','Nearby')];
  // A topic belongs to routes. Its route can cite the same words, overlap the
  // selection, or merely visit its paragraph. The menu keeps this distinction.
  function topicChip(item,matching,primary=null){
    const local=()=>subject(item,'subjects',{place:matching});
    const chip=primary??action(item.title,local);
    return contextActions.attach(chip,()=>{
      const rows=matching.rows.filter(row=>item.routes.includes(row.id));
      const hit=rows[0].hits[0];
      return {
        caption:matching.title+' · '+rankNames()[hit.rank],
        title:item.title,detail:hit.rank===0&&words(hit.cite).length>82?'':'«'+excerpt(words(hit.cite),99)+'»',
        actions:[
          {label:say('Шаг','Step')+' '+(hit.i+1)+' · '+excerpt(index.paths.get(hit.id).title,80),
            run:()=>visit({...state(hit.id,hit.i,hit.j),from:{item,kind:'subjects',place:matching,local:true,focus:hit}})},
          {label:say('В этом абзаце','In this paragraph'),count:rows.length,run:local},
          {label:say('Вся тема','Entire topic'),count:item.routes.length,run:()=>subject(item,'subjects',{place:matching,local:false})},
        ],
      };
    },{split:!primary});
  }
  function paragraphMatches(cite){
    const {rows}=references(cite);
    return {title:address(cite),cite,rows,lookup:current.lookup};
  }
  function neighbors(cite,chapter){
    const {a,b}=rangeOf(cite,chapter);
    const bar=block('rm-neighbors');
    for(const n of [a-1,b+1]){
      const unit=chapter.units.de[n];
      if(!unit)continue;
      const next={w:WORK,c:cite.c,u:[unit.id,unit.id]};
      const go=()=>inspect(next,{detached:true,pane:'thought',toSource:false});
      const button=listItem((n<a?'← ':'→ ')+address(next),excerpt(words(next),98),go);
      bar.append(withPassage(button,next,chapterName(chapter,locale()),say('К словам','To text'),
        ()=>inspect(next,{detached:true}),cite));
    }
    return bar;
  }
  function detachedPlace(){
    const cite=here(),chapter=books.get(cite.c);
    const group=block('rm-heading',label(badge()+' · '+address(cite)),headline(chapterName(chapter,locale())));
    if(current.lookup)group.append(returnSearch(current.lookup));
    if(current.family)group.append(action('↩ '+current.family.title,()=>familyPage(current.family),'rm-link'));
    const topics=new Map(),matching=paragraphMatches(cite);
    for(const {id} of matching.rows)for(const t of index.byTopic.get(id)??[])topics.set(t.id,t);
    const tags=block('rm-tags');
    for(const item of topics.values())tags.append(topicChip(item,matching));
    group.classList.add('rm-independent');
    const content=block('rm-content',label(say('Чтение абзаца','Reading a paragraph')),
      para(words(cite)),action(say('К словам','To text')+' ↗',focusSource,'rm-link'),
      topics.size?label(say('Темы связанных маршрутов','Topics on matching routes')):null,tags);
    main.replaceChildren(group,content,neighbors(cite,chapter));
  }
  function drawMain(){
    if(current.detached){detachedPlace();return;}
    const r=route(),s=step(),e=entry();
    const lead=e?.lead||r.question||r.conclusion,titleText=e?.title??r.title;
    const headingText=lead===titleText+'?'?lead:titleText;
    const heading=block('rm-heading',label([e?.kind,r.label,badge()].filter(Boolean).join(' · ')),
      el('h1','',headingText),lead&&lead!==headingText&&el('p','rm-lead',lead));
    const related=index.byTopic.get(r.id)??[];
    if(current.lookup)heading.append(block('rm-row',returnSearch(current.lookup),occurrenceLink()));
    if(current.from){
      const {item,kind,other,place}=current.from;
      heading.append(action('↩ '+[place?.title,item.title,other?.title].filter(Boolean).join(' · '),
        ()=>subject(item,kind,{...current.from,focus:current.from.focus??{id:current.id}}),'rm-link'));
    }else if(related.length){
      const list=block('rm-topics');
      const matching=here()&&paragraphMatches(here());
      for(const x of related){
        const chip=action(x.title+' · '+x.routes.length,()=>subject(x),'rm-link');
        list.append(matching?.rows.some(row=>row.id===r.id)?topicChip(x,matching,chip):chip);
      }
      heading.append(list);
    }
    const content=block('rm-content');
    const tabsHere=[['step',r.collection?say('Место','Place'):say('Шаг','Step')],['bounds',say('Вывод и границы','Reading and scope')]];
    if(r.grounds&&!r.alternative&&!r.limit)tabsHere.pop();
    if(e?.review||s.previous||Object.keys(r.previous??{}).length)tabsHere.push(['review',say('Сверка','Compare versions')]);
    if(!tabsHere.some(([key])=>key===current.panel))current.panel='step';
    if(tabsHere.length>1)content.append(tabs(tabsHere,current.panel,k=>{current.panel=k;drawMain();}));
    const add=(...parts)=>content.append(...parts.filter(Boolean));
    if(current.panel==='step'){
      const title=titleFor(r,current.i);
      add(block('rm-line',label((r.collection?say('Место','Place'):say('Шаг','Step'))+' '+(current.i+1)+(s.from?' · '+s.from+' → '+s.to:'')),
        core&&action(say('К словам','To text')+' ↗',focusSource,'rm-link')),
        title&&title!==excerpt(s.reading)&&headline(title),s.reading&&para(s.reading));
      if(s.cites.length){
        const choices=block('rm-tags');
        s.cites.forEach((cite,j)=>{
          const same=s.cites.filter(x=>x.u[0]===cite.u[0]).length>1;
          const go=()=>visit({...current,j,inspect:null,filter:-1,side:'paths',scroll:null,toSource:true});
          const tag=action(address(cite)+(same?' · '+(j+1):''),go,current.j===j&&!current.inspect?'is-on':'',words(cite));
          choices.append(withPassage(tag,cite,title,say('К словам','To text'),go));
        });
        add(choices);
      }
      if(e)add(pair(say('Вопрос','Question'),e.question));
    }else if(current.panel==='bounds'){
      add(pair(say('Маршрут','Route'),r.title),pair(say('Вопрос','Question'),r.question),
        pair(say('Исходное чтение','Earlier reading'),r.prior),
        pair(say('Другое чтение','Another reading'),r.counterreading||r.alternative),
        pair(say('Вывод','Conclusion'),r.conclusion),pair(say('Предел','Scope'),r.limit));
      for(const id of r.prior_routes??[])if(index.paths.has(id))add(routeRow(id));
    }else{
      if(e){
        const ob=Object.hasOwn(core.records,e.object)?core.records[e.object]:null;
        const field=ob?.essence&&Object.hasOwn(ob.essence,e.field)?ob.essence[e.field]:null;
        add(pair(say('Сейчас в бонсае','Current bonsai'),tr(field),'rm-old'),
          pair(say('Предложение к карточке','Card proposal'),e.lead,'rm-new'));
        for(const change of e.changes??[]){
          const status=change.decision==='confirmed'?say('Подтверждено в исследовании','Supported in study'):say('Отклонено','Rejected');
          add(pair(status+' · '+change.elsewhere,change.reading,change.decision==='confirmed'?'rm-new':'rm-old'),pair(say('Предел','Scope'),change.limit));
        }
        add(pair(say('Суждение для проверки','For review'),e.review));
      }
      if(s.previous)add(pair(say('Прежний шаг','Earlier step'),s.previous,'rm-old'),pair(say('Текущий шаг','Current step'),s.reading,'rm-new'));
      for(const [key,before]of Object.entries(r.previous??{})){
        if(before!==r[key])add(pair(say('Прежде','Before'),before,'rm-old'),pair(say('Теперь','Now'),r[key],'rm-new'));
      }
    }
    if(r.collection&&current.panel==='step')content.append(neighbors(here(),books.get(here().c)));
    main.replaceChildren(heading,chart(),content);
  }
  function voices(chapter,cite){
    const names=[];
    const loc=rangeOf(cite,chapter);
    for(const v of core.voices?.[chapter.key]??[]){
      const b=rangeOf(v,chapter);
      if(!b||b.a>loc.b||b.b<loc.a)continue;
      const name=tr(core.records[v.speaker]?.title)||(v.speaker==='narrator'?say('Рассказчик','Narrator'):v.speaker);
      const mode=v.mode==='narration'?say('рассказ','narration'):v.mode==='quoted'?say('цитата','quotation'):say('речь','speech');
      names.push(name+' · '+mode+(v.layer==='embedded'?' · '+say('Вложенная речь','Embedded voice'):''));
    }
    return [...new Set(names)].join('  /  ');
  }
  // A reader may select words that have never been cited in any route.
  // Recover raw offsets through the same text transformation as the workbench.
  function readSelection(){
    const selection=document.getSelection(),quote=right.querySelector('.rm-original');
    if(!quote||!selection?.rangeCount||selection.isCollapsed)return;
    const range=selection.getRangeAt(0),chapter=books.get(here().c);
    const point=(node,offset)=>{
      const line=(node.nodeType===Node.ELEMENT_NODE?node:node.parentElement)?.closest('p');
      if(!line||!quote.contains(line))return;
      const index=Number(line.dataset.unit);
      const shown=offsetIn(line,node,offset);
      if(shown==null)return;
      return {index,offset:rawOffset(chapter.units.de[index],shown)};
    };
    const start=point(range.startContainer,range.startOffset),end=point(range.endContainer,range.endOffset);
    if(!start||!end)return;
    const cite=citeOfSelection(chapter,'de',start,end)?.cite;
    if(cite&&words(cite))return cite;
  }
  let selectedWords;
  function onSelection(){
    if(!dialog.open||popup.open)return;
    const tools=right.querySelector('.rm-picked');
    if(!tools)return;
    const cite=readSelection();
    // Keyboard focus can collapse a native selection before activation.
    // Keep the displayed range only while its own controls hold focus.
    if(!cite&&tools.contains(document.activeElement))return;
    if(cite&&selectedWords&&sameWords(cite,selectedWords))return;
    if(!cite&&!selectedWords)return;
    selectedWords=cite;
    stopPassageVoice(tools);
    tools.hidden=!cite;
    tools.replaceChildren();
    if(!cite)return;
    const sample=el('q','',excerpt(words(cite),58));sample.lang='de';
    const clear=action('×',()=>{
      document.getSelection()?.removeAllRanges();
      clear.blur();onSelection();
    },'rm-link',say('Закрыть','Close'));
    const inspectWords=action(say('Разобрать выделение','Inspect selection'),()=>inspect(cite,{detached:true}),'rm-secondary rm-select');
    const pin=pinAction(cite,inspectWords);
    const row=block('rm-row',inspectWords,treeButton(cite),action(pin.label,pin.run,'rm-link'),chapterButton(cite),bench&&benchButton(cite),
      listenButton(words(cite),'de',locale,'rm-link'));
    tools.append(block('rm-line',sample,clear),row);
  }
  function passage(cite,compare=false){
    const chapter=books.get(cite.c);
    const box=block('rm-passage',label(say('Текст','Text')+' · '+address(cite)),headline(chapterName(chapter,locale())),
      el('small','rm-voices',voices(chapter,cite)));
    const part=fragmentOf(cite,chapter,'de');
    const quote=el('blockquote','rm-original');quote.lang='de';
    const uncertain=cite.q&&!locateQuotation(cite,chapter);
    if(uncertain)box.append(el('small','rm-voices',readingWord('uncertain',locale())+' · «'+cite.q+'»'));
    for(const u of part.units){
      const line=el('p');line.dataset.unit=u.index;
      if(uncertain)line.textContent=u.text;
      else line.append(u.text.slice(0,u.from),el('mark','',u.text.slice(u.from,u.to)),u.text.slice(u.to));
      quote.append(line);
    }
    const voice=listenButton(words(cite),'de',locale,'rm-link');
    const languages=[['ru','RU'],['en','EN'],['de','DE']];
    const language=()=>tabs(languages,lang,k=>{
      if(k===lang)return;
      lang=k;
      stopPassageVoice(box);
      selectedWords=null;
      box.replaceWith(passage(cite));
    });
    box.append(quote);
    if(!compare){
      const tools=block('rm-picked');
      tools.hidden=true;
      tools.addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault();});
      tools.addEventListener('focusout',()=>queueMicrotask(onSelection));
      box.append(tools);
    }
    box.append(block('rm-line',voice,!compare&&language()));
    if(lang!=='de'){
      const version=fragmentOf(cite,chapter,lang);
      const title=tr(witnesses.witnesses[lang]?.short)||lang.toUpperCase();
      const translated=el('blockquote','rm-translation');translated.lang=lang;
      if(!version||version.omitted)translated.textContent=say('В переводе пропуск','Omitted in this translation');
      else for(const u of version.units)translated.append(el('p','',u.text.slice(u.from,u.to)));
      box.append(el('small','rm-edition',title),translated);
      if(!version?.omitted&&version?.units.length)box.append(listenButton(wordsOf(cite,chapter,lang),lang,locale,'rm-link'));
    }
    return box;
  }
  function compareWith(cite,first=pinned,origin){
    // A comparison temporarily replaces the list. Keep its expanded rows,
    // filters and the separate pin, even through a language switch.
    let back;
    if(origin&&popup.contains(origin)){
      const name=popup.getAttribute('aria-label'),wide=popup.classList.contains('rm-wide');
      const content=popup.children[1],scroll=popup.scrollTop;
      back=action('↩ '+name,()=>{
        show(name,content,wide);popup.scrollTop=scroll;
        origin.focus({preventScroll:true});origin.scrollIntoView({block:'nearest'});
      },'rm-link rm-back');
    }
    drawComparison(first,cite,back);
  }
  function drawComparison(first,cite,back){
    const columns=block('rm-pair rm-comparison');
    const extracts=block('rm-extract'),repeated=words(first)===words(cite);
    for(const [i,c] of [first,cite].entries()){
      const item=passage(c,true);
      const text=para(words(c));text.lang='de';
      if(repeated)text.replaceChildren(...quoteContext(c));
      const short=block('rm-selection',block('rm-line',label((i?'B':'A')+' · '+address(c)),listenButton(words(c),'de',locale,'rm-link')),text);
      extracts.append(short);
      columns.append(item);
    }
    const display=tabs([['ru','RU'],['en','EN'],['de','DE']],lang,k=>{
      if(lang===k)return;
      lang=k;drawRight();drawComparison(first,cite,back);
    });
    show(say('Два места рядом','Compare passages'),block('rm-compare',back,extracts,display,columns),true);
    if(back)back.focus({preventScroll:true});
  }
  function selectWords(list,cite){
    const body=block('rm-pad',para(say('Каждое число учитывает только те маршруты, которые цитируют эти слова целиком.','Each count includes only routes citing precisely these words.')));
    for(const row of list){
      const go=()=>inspect(row.cite,{filter:0});
      const count=sectionName('paths')+' · '+row.ids.size;
      const item=listItem(words(row.cite),count,go,sameWords(row.cite,cite));
      if(pinned&&sameWords(row.cite,pinned))item.append(el('small','rm-pin-label',say('Закреплено','Pinned')));
      body.append(withPassage(item,row.cite,count,say('К словам','To text'),go));
    }
    show(say('Цитаты','Quotations')+' · '+address(cite),body);
  }
  function drawReturns(rows,from,focus){
    const scope=from??current;
    const titles=rankNames();
    const labels=[[-1,say('Все','All')+' '+rows.length]];
    titles.forEach((name,i)=>{
      const n=rows.filter(row=>row.hits.some(hit=>hit.rank===i)).length;
      if(n)labels.push([i,name+' '+n]);
    });
    const box=block('rm-returns');
    if(!rows.length){box.append(para(say('В этом указателе нет маршрутов к абзацу.','No routes at this paragraph in this index.')));return box;}
    if(labels.length>2)box.append(tabs(labels,scope.filter,key=>{
      if(scope.filter===key)return;
      scope.filter=key;
      const next=drawReturns(rows,from);
      box.replaceWith(next);
      next.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    }));
    const quote=from&&fragmentOf(from.place.cite,books.get(from.place.cite.c),'de');
    const cursor=focus??current;
    const selected=hit=>!current.detached&&hit.id===cursor.id&&hit.i===cursor.i&&hit.j===cursor.j;
    const render=hit=>{
      const title=index.paths.get(hit.id).title;
      const go=()=>visit({...state(hit.id,hit.i,hit.j),order:current.order,from:from&&{...from,focus:hit}});
      const row=listItem(title,say('Шаг','Step')+' '+(hit.i+1)+' · '+titles[hit.rank],go,
        selected(hit));
      const sample=el('q');sample.lang='de';
      if(quote&&hit.rank===1){
        const units=fragmentOf(hit.cite,books.get(hit.cite.c),'de').units;
        const [before,overlap,after]=splitQuote(units,quote.units);
        if(before||after)sample.append(tail(before),el('mark','',excerpt(overlap,86)),excerpt(after,48));
        else sample.textContent=excerpt(overlap,86);
      }else sample.textContent=excerpt(words(hit.cite),62);
      row.lastChild.append(' · ',sample);
      return withPassage(row,hit.cite,title,say('Открыть шаг','Open step')+' '+(hit.i+1),go,from?.place.cite);
    };
    if(scope.filter!==-1&&rows.some(row=>row.hits.some(hit=>hit.rank!==row.hits[0].rank))){
      box.append(el('small','rm-rank-note',say('Один маршрут может входить в несколько групп.','A route can appear in more than one group.')));
    }
    const filtered=matchingReturns(rows,scope.filter);
    listOf(box,filtered,row=>{
      const first=render(row.hits[0]);
      if(row.hits.length===1)return first;
      const details=el('details');
      details.append(el('summary','',say('Другие обращения','Other references')+' · '+(row.hits.length-1)));
      const expand=()=>{for(const hit of row.hits.slice(1))details.append(render(hit));};
      // The focused substep must exist before the dialog restores focus.
      if(focus&&row.hits.slice(1).some(selected)){expand();details.open=true;}
      else details.addEventListener('toggle',expand,{once:true});
      return block('rm-return',first,details);
    },more,filtered.findIndex(row=>row.id===focus?.id));
    return box;
  }

  let cached;
  function references(cite){
    if(cached?.cite!==cite||cached.index!==index){
      cached={cite,index,...returnsAt(index,books.get(cite.c),cite)};
    }
    return cached;
  }
  function chapterButton(cite){
    return action(say('Контекст','Context'),async()=>{
      // Reading the chapter may collapse the browser selection. Its
      // lifetime follows the underlying visit, including chapter changes.
      const ticket=request;
      const active=()=>ticket===request&&dialog.open;
      stopPassageVoice(dialog);
      try{
        await fragments.showChapter(cite.c,cite,{language:lang,active,
          back:say('Вернуться к чтению','Back to reading'),address:address(cite),leave:()=>dialog.close()});
      }catch{if(active())note(say('Не удалось открыть это место.','Could not open this passage.'));}
    },'rm-link');
  }
  function benchButton(cite,spatial=false){
    return action(say('На Верстак','To workbench'),async()=>{
      const ticket=request;
      try{
        const laid=await bench.layPassage({cite,language:'de'});
        if(ticket!==request||!dialog.open)return;
        if(!laid){note(say('Недоступно','Unavailable'));return;}
        // Keep the path back in this page only. The saved fragment carries
        // its source address, never the private route, search or reading.
        if(spatial){handOff={benchCite:cite};dismissSpace();}
        else if(citationId(here())!==citationId(cite))inspect(cite,{detached:true});
        remember();
        dialog.close('workbench');
        await bench.ctx.open({kind:'fragment',id:laid.id});
      }catch{if(dialog.open)note(say('Недоступно','Unavailable'));}
    },'rm-link');
  }
  function drawRight(){
    stopPassageVoice(right);
    selectedWords=null;
    right.replaceChildren();
    if(!core){
      const s=step();
      right.append(label(say('Основание','Source')),headline(s.title));
      if(s.source)right.append(para(s.source));
      if(s.body)fragments.render(right,s.body,{className:'rm-prose'});
      if(s.node)right.append(action(say('На карте','Show on the map'),()=>{dialog.close();openMaterial(s.node);},'rm-secondary'));
      return;
    }
    const cite=here();
    if(current.inspect&&!current.detached&&active())right.append(action('↩ '+say('К основанию шага','Return to the step')+' · '+address(active()),()=>{
      visit({...current,inspect:null,filter:-1,side:'paths',scroll:null,toSource:true});
    },'rm-secondary'));
    const chapter=books.get(cite.c);
    if(!current.inspect&&cite.q){
      const part=locateQuotation(cite,chapter);
      if(part&&part!==cite){
        const go=()=>inspect(part);
        const link=action('«'+excerpt(words(part),56)+'» ↗',go,'rm-link rm-quoted');
        link.lang='de';
        right.append(withPassage(link,part,titleFor(route(),current.i),say('К словам','To text'),go,cite));
      }
    }
    const {rows,ranges}=references(cite);
    const tools=block('rm-row rm-place-tools',chapterButton(cite),treeButton(cite));
    const repeat=occurrenceLink();
    if(repeat)tools.append(repeat);
    if(ranges.length)tools.append(action(say('Цитаты','Quotes')+' · '+ranges.length,()=>selectWords(ranges,cite),'rm-link'));
    tools.append(action(pinned?say('Снять','Unpin')+' '+pinName():say('Закрепить','Pin'),()=>{pinned=pinned?null:cite;drawRight();},'rm-link'));
    if(pinned&&!sameWords(pinned,cite))tools.append(action(say('Сравнить','Compare'),()=>compareWith(cite),'rm-secondary'));
    if(bench)tools.append(benchButton(cite));
    const unit=index.places.get(cite.u[0]),notes=unit?.notes??[],terms=unit?.terms??[];
    const parts=[['paths',sectionName('paths')+' '+rows.length]];
    if(terms.length)parts.push(['terms',say('Слова','Words')+' '+terms.length]);
    if(notes.length||unit?.alignment?.length)parts.push(['notes',say('Разбор','Notes')]);
    parts.push(['source',say('Адрес','Source')]);
    if(!parts.some(([key])=>key===current.side))current.side='paths';
    const witness=block('rm-witness',...right.children,passage(cite),tools);
    if(current.detached&&current.lookup)witness.prepend(block('rm-lookup',returnSearch(current.lookup)));
    right.append(witness);
    function drawLinks(){
      const links=block('rm-links',action(address(cite)+' · «'+excerpt(words(cite),81)+'»',focusSource,'rm-reference'),
        tabs(parts,current.side,key=>{if(current.side!==key){current.side=key;drawLinks();}}));
      const old=right.querySelector('.rm-links');
      if(old)old.replaceWith(links);else right.append(links);
      if(current.side==='paths')links.append(drawReturns(rows));
      if(current.side==='terms'){
        const names={include:say('По смыслу','In scope'),related:say('Смежное','Related'),other:say('Другое значение','Other meaning')};
        const selected=current.family;
        if(selected)links.append(action('↩ '+selected.title,()=>familyPage(selected),'rm-link'));
        const ordered=selected?[...terms].sort((x,y)=>Number(y.id===selected.id)-Number(x.id===selected.id)):terms;
        for(const term of ordered)links.append(block('rm-paragraph',label(names[term.disposition]??say('Требует чтения','Pending')),
          headline(term.form),action(term.title,()=>familyPage(index.families.get(term.id)),'rm-link'),term.reading&&para(term.reading)));
      }
      if(current.side==='notes'){
        for(const item of unit.alignment??[])links.append(pair(say('Выравнивание','Alignment'),item));
        for(const item of notes)links.append(pair(item.title??say('Примечание','Note'),item.reading));
      }
      if(current.side==='source'){
        const ref=citationId(cite);
        const origin=!current.detached&&!current.inspect?route().id+' · '+(step().id||'#'+(current.i+1)):'';
        const text=['«'+words(cite)+'»',chapterName(chapter,locale())+' · '+address(cite)+' · DE',ref,origin,badge(),
          index.sourceHash?'SHA-256 '+index.sourceHash:''].filter(Boolean).join('\n');
        const addressBox=block('rm-address',action(say('Копировать цитату с адресом','Copy quotation with reference'),async()=>{
          try{await navigator.clipboard.writeText(text);note(say('Скопировано','Copied'));}
          catch{const area=el('textarea','rm-copy');area.readOnly=true;area.value=text;addressBox.replaceChildren(area);area.select();}
        },'rm-secondary'),label(say('Адрес ToS','Tree address')),el('code','',ref),
          origin&&label(say('Маршрут и шаг','Route and step')),origin&&el('code','',origin),
          index.sourceHash&&label('SHA-256'),index.sourceHash&&el('code','',index.sourceHash));
        links.append(addressBox);
      }
    }
    drawLinks();drawNav(rows.length);
  }

  function drawNav(count){
    const tabs=[['thought',say('Мысль','Thought')],['text',say('Текст','Text')]];
    if(core)tabs.push(['links',say('Возвраты','Returns')+' · '+count]);
    nav.replaceChildren(...tabs.map(([key,name])=>{
      const button=action(name,()=>pane(key));button.dataset.pane=key;
      return button;
    }));
    pane(current.pane??(current.toSource?'text':'thought'));
  }
  function appearance(){
    const prefs=activePrefs(),box=block('rm-pad rm-settings');
    const sample=para(here()?words(here()):step()?.reading);
    const size=el('input'),percent=el('output');
    const name=say('Размер текста для чтения','Reading text size');
    size.type='range';size.min='.85';size.max='1.5';size.step='.05';size.value=String(prefs.textScale);
    size.setAttribute('aria-label',name);
    const update=()=>{percent.textContent=Math.round(Number(size.value)*100)+' %';};
    size.addEventListener('input',()=>{update();controlPrefs.set({textScale:Number(size.value)});});
    update();
    const contrast=tabs([['normal',say('Обычный','Normal')],['high',say('Высокий','High')]],prefs.contrast,key=>controlPrefs.set({contrast:key}));
    box.append(block('rm-line',label(name),percent),size,label(say('Контраст знаков','Contrast of signs')),contrast,sample);
    show(say('Вид текста','Text appearance'),box);
  }
  // These are visits in the current reading, not links claimed by the author.
  const historyName=()=>say('История чтения','Reading history');
  function visited(at){
    const r=at.detached?null:route(at),s=r?.steps[at.i];
    const c=at.inspect??s?.cites[at.j];
    // A quick second navigation can overtake a chapter request.
    const cite=c&&books.has(c.c)?c:null;
    const title=r?.title??(cite?chapterName(books.get(c.c),locale()):c?.c);
    const number=r?.collection?say('Место','Place'):say('Шаг','Step');
    const caption=[cite&&address(cite),s&&number+' '+(at.i+1),
      !at.inspect&&s?.cites.length>1&&say('Цитата','Quotation')+' '+(at.j+1)].filter(Boolean).join(' · ');
    return {cite,title,caption};
  }
  function showHistory(){
    const list=block('rm-pad rm-returns rm-trail');
    const selected=history.length-1-cursor,source=visited(current).cite;
    listOf(list,history.slice().reverse(),(at,i)=>{
      const {title,caption,cite}=visited(at);
      const go=()=>back(selected-i);
      const row=listItem(title,'',go,i===selected);
      if(i===selected)row.setAttribute('aria-current','location');
      row.prepend(el('small','rm-when',caption));
      if(cite){
        const line=el('small','rm-snippet');
        line.lang='de';line.append(...quoteContext(cite,80));row.append(line);
      }
      return withPassage(row,cite,title,say('Вернуться к чтению','Back to reading'),go,source);
    },more,selected);
    show(historyName()+' · '+history.length,list);
    const chosen=list.querySelector('[aria-current]');
    chosen.focus({preventScroll:true});
    chosen.scrollIntoView({block:'center'});
  }
  function historyArrow(delta){
    const label=delta<0?say('Назад','Back'):say('Вперёд','Forward');
    const go=()=>back(delta);
    const key=action(delta<0?'←':'→',go,'rm-icon',label);
    return contextActions.attach(key,()=>{
      const at=history[cursor+delta];
      if(!at)return {};
      const {title,caption,cite}=visited(at);
      const actions=[{label,run:go}];
      const source=visited(current).cite;
      const compare=cite&&source&&!sameWords(cite,source);
      if(compare)actions.push({
        label:say('Сравнить с выделением','Compare with selection'),run:()=>compareWith(cite,source)});
      actions.push({label:historyName(),count:history.length,run:showHistory});
      let detail=cite&&excerpt(words(cite),110);
      if(compare&&words(cite)===words(source)){
        const [before,phrase,after]=quoteContext(cite,70);
        detail=before+'«'+phrase.textContent+'»'+after;
      }
      return {title,caption,detail,actions};
    });
  }
  function drawHeader(){
    const prev=historyArrow(-1),next=historyArrow(1);
    const trail=action('',showHistory,'rm-secondary rm-history',historyName());
    trail.append(iconElement(document,'time'),el('span','rm-history-label',say('История','History')));
    const search=action('',()=>catalog('paths'),'rm-secondary rm-search',say('Поиск','Search'));
    search.append(el('span','',say('Поиск','Search')),el('kbd','',keyLabel(searchKey())));
    const buttons=[action('☰',()=>show(say('Указатели','Indexes'),menu()),'rm-icon rm-mobile',say('Указатели','Indexes')),
      el('span','rm-name',say('Карта чтения','Reading map')),prev,next,trail,search];
    if(activePrefs())buttons.push(action('Aa',appearance,'rm-icon rm-appearance',say('Вид текста','Text appearance')));
    buttons.push(action('×',()=>{remember();dialog.close();},'rm-icon',say('К карте','Back to map')));
    header.replaceChildren(...buttons);
  }
  async function paint(){
    const ticket=++request;
    stopPassageVoice(dialog);
    if(!header.childElementCount)drawHeader();
    const [prev,next]=header.querySelectorAll('.rm-icon:not(.rm-mobile)');
    prev.disabled=cursor<=0;next.disabled=cursor>=history.length-1;
    try{
      const keys=new Set(current.detached?[]:route().steps.flatMap(x=>x.cites.map(c=>c.c)));
      if(current.inspect)keys.add(current.inspect.c);
      const missing=[...keys].filter(key=>!books.has(key));
      if(missing.length)await Promise.all(missing.map(book));
      if(ticket!==request||!dialog.open)return;
      if(current.locate){
        const locate=({i,j})=>{
          const cite=route().steps[i].cites[j];
          return locateQuotation(cite,books.get(cite.c));
        };
        const found=locate(current);
        if(found&&found!==active())current.inspect=found;
        current.lookup.occurrences=current.locate.flatMap(hit=>{
          const range=locate(hit);
          if(!range)return [];
          return [{...hit,inspect:range===route().steps[hit.i].cites[hit.j]?null:range}];
        });
        current.locate=null;
      }
      if(side.index!==index||side.route!==route()||side.detached!==current.detached||side.study!==study){
        side.replaceChildren(menu());side.index=index;side.route=route();side.detached=current.detached;side.study=study;
      }
      const onChart=document.activeElement?.closest?.('.rm-stop');
      drawMain();drawRight();
      if(!core)drawNav(0);
      // Replacing the active step drops keyboard focus onto the page body.
      // Keep arrow keys and Escape in this reader, even during a redraw.
      if(!popup.open&&document.activeElement===document.body){
        const stop=onChart&&main.querySelector('.rm-stop[aria-current]');
        (stop?.offsetWidth?stop:dialog).focus({preventScroll:true});
      }
      dialog.dataset.reading=index===study?'study':'base';
      scrollers().forEach((part,i)=>{part.scrollTop=current.scroll?.[i]??0;});
      if(current.toSource&&!current.scroll)focusSource();
      if(current.space)void spatialView(current.space);
    }catch(error){
      if(ticket!==request)return;
      main.replaceChildren(para(say('Не удалось открыть это место.','Could not open this passage.')));
      right.replaceChildren();side.replaceChildren(menu());
      console.error(error);
    }
  }
  function makeBase(){
    if(!core){
      return readingIndex({routes:routes.filter(r=>r.steps?.length).map(r=>({
        id:r.id,title:tr(r.title)||r.id,question:tr(r.question),conclusion:tr(r.sense??r.subtitle),
        steps:r.steps.map(s=>{
          const node=stepMaterial(s),m=material(node);
          return {title:tr(s.title??m?.title)||node,reading:tr(s.question??m?.question??s.sense),node,
            source:stepWitnesses(s).join(' · '),body:s.body??m?.atlasBody??m?.body,cites:[]};
        })
      }))});
    }
    const result=standReading(core,tr,crossings);
    // A card can have places without being part of an authored route. They are
    // offered separately, never counted as a new route or a conceptual link.
    if(selection.ground){
      const {id,side,title,claim,places,label,alternative,limit}=selection.ground;
      const steps=places.map(source=>{
        const chapter=books.get(source.c),cite=locateQuotation(source,chapter)??source;
        return {title:excerpt(words(cite),64),reading:claim,cites:[cite]};
      });
      result.focused={id:'link:'+id+':'+side,collection:true,grounds:true,title,steps,label,alternative,limit};
    }else if(selection.object||selection.cite){
      const obj=core.records[selection.object],about=obj?.conception??obj?.essence;
      const list=new Map();
      function add(cite,title,reading){
        if(cite?.w===WORK&&cite.u&&!list.has(citationId(cite)))list.set(citationId(cite),{title,reading,cites:[cite]});
      }
      add(selection.cite,say('Фрагмент','Fragment'),'');
      for(const x of [about?.formula,...about?.formulas??[]])if(x)add(x.cite,excerpt(tr(x.why))||say('Место','Passage'),tr(x.why));
      add(obj?.cite,tr(obj?.title),tr(obj?.reading?.reading));
      for(const c of obj?.reading?.grounds??[])add(c,tr(obj.title),tr(obj.reading.reading));
      for(const x of [...obj?.appearances??[],...obj?.voice??[]])add(x.cite,excerpt(tr(x.line))||tr(obj.title),tr(x.line));
      for(const cite of citedPlaces(obj))add(cite,tr(obj?.title),tr(obj?.reading?.reading));
      for(const x of core.links??[]){
        if(x.admission!=='map'||![x.from,x.to].includes(selection.object))continue;
        for(const c of x.grounds??[])add(c,tr(x.verb),tr(x.sense));
      }
      const steps=[...list.values()];
      if(steps.length){
        const id='object:'+selection.object;
        // Separate the focused object from the catalogue of authored chains.
        const focused={id,collection:true,title:tr(obj?.title)||say('Фрагмент','Fragment'),question:tr(obj?.question??about?.question),conclusion:tr(about?.answer??about?.thesis),steps};
        result.focused=focused;
      }
    }
    return result;
  }
  function close(){
    dismissSpace();
    request++;loadId++;
    releaseReadingSearch(index);
    if(current){
      if(route()?.grounds&&!current.inspect)selection.ground?.returnTo(current.i);
      const benchCite=dialog.returnValue==='workbench'?here():null;
      resume={selection,locale:locale(),...position(),private:index===study,benchCite,...handOff};
    }
    handOff=null;
    stopPassageVoice(dialog);
    if(popup.open)shut();
    pinned=null;history=[];current=null;cached=null;selectedWords=null;
    side.index=null;side.route=null;side.study=null;
    document.removeEventListener('selectionchange',onSelection);
    onVisibility?.(false);
    header.replaceChildren();main.replaceChildren();right.replaceChildren();side.replaceChildren();
    clearTimeout(noticeTimer);message.textContent='';
  }
  const resize=()=>{
    if(dialog.open&&current&&!current.detached&&main.querySelector('.rm-chart'))main.querySelector('.rm-chart').replaceWith(chart());
  };
  phone.addEventListener('change',resize);
  medium.addEventListener('change',resize);
  const unlisten=controlPrefs?.subscribe?.(()=>{
    const search=header.querySelector('kbd');if(search)search.textContent=keyLabel(searchKey());
  });
  if(core){
    dialog.addEventListener('dragover',event=>{
      if(!event.dataTransfer?.types.includes('Files'))return;
      event.preventDefault();event.stopPropagation();
      event.dataTransfer.dropEffect='copy';
    });
    dialog.addEventListener('drop',event=>{
      if(!event.dataTransfer?.files.length)return;
      event.preventDefault();event.stopPropagation();
      if(popup.open)shut();
      if(event.dataTransfer.files.length===1)void apply(event.dataTransfer.files[0]);
      else note(say('Откройте один файл чтения','Open one reading file'));
    });
  }
  dialog.addEventListener('cancel',remember);
  dialog.addEventListener('close',close);
  popup.addEventListener('cancel',event=>{
    const back=popup.querySelector('.rm-back');
    if(back){event.preventDefault();back.click();}
  });
  popup.addEventListener('close',()=>{
    if(!popup.open){stopPassageVoice(popup);popup.replaceChildren();}
  });
  dialog.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(popup.open||event.target.closest('.ps-context')||event.altKey||event.metaKey||event.ctrlKey)return;
    if(event.code===searchKey()){event.preventDefault();catalog('paths');return;}
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();main.querySelectorAll('.rm-chart .rm-icon,.rm-heading .rm-icon')[event.key==='ArrowLeft'?0:1]?.click();
    }
  });
  return {
    isOpen:()=>dialog.open,
    returnFromStar:id=>(handOff??resume)?.star===id,
    resumeSpace(){if(resume?.star)return this.open(resume.selection);},
    async open(start,stillSelected=()=>true){
      const ticket=++request;
      const last=resume?.locale===locale()?resume:null;
      const returning=last?.benchCite&&start.cite?sameSelection({cite:last.benchCite},start)
        :last&&sameSelection(last.selection,start);
      // Rebuild a card's own collection from the card, even when its exact
      // quotation brought us back from a different window on the workbench.
      const {passage,...origin}=start;
      const target=returning&&!start.ground?last.selection:origin;
      const chapters=target.ground?target.ground.places.map(c=>c.c):[passage?.c??start.cite?.c].filter(Boolean);
      const [manifest]=await Promise.all([core?witnessManifest():null,...[...new Set(chapters)].map(book)]);
      if(ticket!==request||!dialog.isConnected||host.classList.contains('experience-space-inactive')||!stillSelected())return;
      selection=target;witnesses=manifest;
      lang=copyLocale(locale)==='ru'?'ru':'en';
      base=makeBase();dialog.returnValue='';dialog.showModal();
      onVisibility?.(true);
      document.addEventListener('selectionchange',onSelection);
      resume=null;
      if(!returning)parked=null;
      const next=start.ground||returning&&!last.private?base:study??base;
      const saved=returning?last:null;
      if(passage&&next===study&&!study.places.has(passage.u[0])){
        const other=parked;
        parked=saved;
        use(base,false,other,passage);
      }else use(next,true,saved,passage);
    },
    dispose(){phone.removeEventListener('change',resize);medium.removeEventListener('change',resize);unlisten?.();close();dialog.remove();}
  };
}
