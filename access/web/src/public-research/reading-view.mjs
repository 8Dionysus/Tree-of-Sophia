import {btn,el} from './bench/views/dom.mjs';
import {copyLocale,localeValue,localeText} from './locale.mjs';
import {fragmentOf} from '../../../../bonsai/lib/witnesses.mjs';
import {loadChapter,witnessManifest} from './bench/witnesses.mjs';
import {wordsOf,WORK,rangeOf} from './bench/place.mjs';
import {chapterName} from './fragments.mjs';
import {citationId,citedPlaces} from './research-index.mjs';
import {listenButton,stopPassageVoice} from './passage-voice.mjs';
import {readStudy,readingIndex,standReading,returnsAt,bookSteps} from './reading-index.mjs';
import './reading-view.css';

const block=(cls,...items)=>{const box=el('div',cls);box.append(...items.filter(Boolean));return box;};
const action=(title,fn,cls='',hint)=>{
  const key=btn(title,cls,hint);key.addEventListener('click',fn);return key;
};
const excerpt=(text,n=48)=>text?.length>n?text.slice(0,n).replace(/\s+\S*$/,'')+'…':text;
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
    const tab=action(name,()=>choose(key));
    tab.setAttribute('aria-pressed',String(key===current));strip.append(tab);
  }
  return strip;
}
function listOf(parent,items,render,more){
  let at=0;
  function add(){
    next.remove();
    const end=Math.min(items.length,at+32);
    for(;at<end;at++)parent.append(render(items[at]));
    if(at<items.length){next.textContent=more+' · '+(items.length-at);parent.append(next);}
  }
  const next=action('',add,'rm-secondary');
  add();
}

function sameSelection(a,b){
  if(a.cite||b.cite)return a.cite&&b.cite&&citationId(a.cite)===citationId(b.cite);
  return a.branch===b.branch&&a.object===b.object;
}

export function createReadingView({host,core,locale,fragments,bench,openMaterial,routes,material,stepMaterial,stepWitnesses}){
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
  let base,study,index,current,selection,pinned,witnesses,resume,loadId=0,request=0,history=[],cursor=-1,lang,noticeTimer;
  const phone=matchMedia('(max-width:906px)');
  const narrow=()=>phone.matches;
  const more=say('Показать ещё','Show more');
  const route=()=>index.focused?.id===current.id?index.focused:index.paths.get(current.id);
  const step=()=>route()?.steps[current.i];
  const address=c=>{
    const {a,b}=rangeOf(c,books.get(c.c));
    return c.c+':'+(a+1)+(a===b?'':'–'+(b+1));
  };
  const words=c=>wordsOf(c,books.get(c.c));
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
  function visit(value,save=true){
    if(popup.open)shut();
    if(save){
      if(current)current.scroll=[main.scrollTop,right.scrollTop,grid.scrollTop,side.scrollTop];
      history.splice(++cursor);
      history.push(value);
    }
    current=value;
    void paint();
  }
  function back(delta){
    if(!history[cursor+delta])return;
    current.scroll=[main.scrollTop,right.scrollTop,grid.scrollTop,side.scrollTop];
    cursor+=delta;visit(history[cursor],false);
  }
  function jump(hit){visit({...state(hit.id,hit.i,hit.j),order:current.order});}
  function focusSource(){
    if(narrow())grid.scrollTop=right.offsetTop-grid.offsetTop;
    right.scrollTop=0;
  }
  function placeRow(unit,family){
    const cite={w:WORK,c:unit.c,u:[unit.id,unit.id]};
    return listItem(unit.title,excerpt(unit.text,165),()=>visit({...current,inspect:cite,filter:-1,
      side:family?'terms':'paths',family,scroll:null,toSource:true}));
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
  function routeRow(id,from){
    const r=index.paths.get(id);
    return listItem(r.title,say('Шагов','Steps')+' · '+r.steps.length,()=>visit({...state(id),from}),id===current.id);
  }
  function chooseEntry(e){visit(state(e.route,e.i,e.j));}
  function catalog(kind){
    const data=index[kind],all=[...data.values()];
    const input=el('input','rm-find'),list=block('rm-results');
    input.type='search';
    input.placeholder=say('Поиск в указателе','Search this index');
    input.setAttribute('aria-label',input.placeholder);
    const draw=()=>{
      const q=input.value.toLocaleLowerCase().trim();
      const hits=all.filter(r=>!q||[r.title,r.text,r.scope,r.question,r.id,...r.forms??[]].some(v=>typeof v==='string'&&v.toLocaleLowerCase().includes(q)));
      list.replaceChildren(label(say('Найдено','Results')+' · '+hits.length));
      listOf(list,hits,r=>{
        if(kind==='places')return placeRow(r);
        if(kind==='families')return listItem(r.title,sectionName('places')+' · '+r.places.size,()=>familyPage(r));
        if(kind==='paths')return routeRow(r.id);
        return listItem(r.title,sectionName('paths')+' · '+r.routes.length,()=>subject(r,kind));
      },more);
    };
    input.addEventListener('input',draw);draw();
    show(sectionName(kind),block('rm-pad',input,list));input.focus();
  }
  function subject(item,kind='subjects',other=null){
    const isTopic=kind==='subjects';
    const col=block('rm-subject',label(sectionName(kind)),headline(item.title),item.scope&&para(item.scope),
      pair(say('Предел вывода','Scope'),item.limit));
    if(!isTopic){
      const status={'open-in-part-i':say('Открыт в первой части','Open in Part I'),
        'deferred-comparison':say('Сопоставление отложено','Comparison deferred'),
        'settled-in-scope':say('Решён в указанных пределах','Settled within scope'),qualified:say('Вывод с оговорками','Qualified')};
      if(Object.hasOwn(status,item.status))col.prepend(label(status[item.status]));
    }
    const link={item,kind,other};
    const items=other?item.routes.filter(id=>other.routes.includes(id)):item.routes;
    if(isTopic){
      const chips=block('rm-tags');
      const add=(next,count)=>chips.append(action((next?.title??say('Все','All'))+' · '+count,()=>subject(item,kind,next),other===next?'is-on':''));
      add(null,item.routes.length);
      const ids=new Set(item.routes);
      const shared=[...index.subjects.values()].filter(x=>x!==item).map(x=>[x,x.routes.filter(k=>ids.has(k)).length]).filter(([,n])=>n);
      for(const [topic,count] of shared.sort((a,b)=>b[1]-a[1]))add(topic,count);
      col.append(label(say('Другие темы в тех же маршрутах','Other subjects on these routes')),chips);
      if(index===base&&core?.materialIds[item.id])col.append(action(say('Показать на карте','Show on the map'),()=>{dialog.close();openMaterial(core.materialIds[item.id]);},'rm-secondary'));
    }
    const list=block('rm-subject',headline((other?.title??sectionName('paths'))+' · '+items.length));
    listOf(list,items,id=>routeRow(id,link),more);
    show(item.title,block('rm-pair',col,list),true);
    if(narrow()&&other)popup.scrollTop=list.offsetTop-popup.firstChild.offsetHeight;
  }
  const sectionName=k=>({paths:say('Маршруты','Routes'),subjects:say('Понятия и фигуры','Topics and figures'),questions:say('Вопросы','Questions'),
    places:say('Абзацы','Paragraphs'),families:say('Семейства слов','Word families')})[k];

  function menu(){
    const result=block('rm-sidebar');
    if(index.starts.size){
      result.append(label(say('Карточки','Cards')));
      for(const e of index.starts.values())result.append(action(e.title,()=>chooseEntry(e),e.route===current.id?'is-on':''));
    }
    result.append(label(say('Указатели','Indexes')));
    for(const k of ['subjects','paths','questions','places','families'])if(index[k].size){
      const line=action(sectionName(k),()=>catalog(k));line.append(el('small','',index[k].size));result.append(line);
    }
    const related=index.byTopic.get(current.id)??[];
    if(related.length){
      result.append(label(say('В этом маршруте','On this route')));
      for(const x of related)result.append(action(x.title,()=>subject(x)));
    }
    if(core){
      result.append(label(say('Редакция','Edition')));
      if(study){
        result.append(action(welcome(),()=>use(base),index===base?'is-on':''),
          action(say('Исследование','Study')+' · '+study.revision,()=>use(study),index===study?'is-on':''));
      }
      result.append(action(say('Открыть файл чтения','Open reading file'),pickFile,'rm-import',say('Выберите файл или перетащите его сюда','Choose a file or drop it here')));
      if(study)result.append(action(say('Выгрузить из памяти','Unload from memory'),()=>{loadId++;study=null;use(base);}));
    }
    return result;
  }
  async function apply(file){
    const ticket=++loadId;
    note(say('Сверяю цитаты с текстом…','Checking quotations against the book…'));
    try{
      const next=await readStudy(file);
      if(ticket!==loadId||!dialog.open)return;
      if(study?.fileHash===next.fileHash){
        if(index!==study)use(study);
        note(say('Эта редакция уже открыта','This edition is already open'));return;
      }
      study=next;use(study);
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
  function use(next,automatic=false){
    index=next;history=[];cursor=-1;current=null;pinned=null;
    const e=[...index.starts.values()].find(x=>x.object&&x.object===selection.object);
    if(e){chooseEntry(e);return;}
    if(selection.cite){
      const chapter=books.get(selection.cite.c);
      const hit=chapter&&returnsAt(index,chapter,selection.cite).rows[0]?.hits[0];
      if(hit&&hit.rank<2){
        visit({...state(hit.id,hit.i,hit.j),inspect:hit.rank===0?null:selection.cite});return;
      }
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
    if(current.order==='text')return bookSteps(r,books);
    return r.steps.map((s,i)=>({i,j:current.i===i?current.j:0,cite:s.cites[current.i===i?current.j:0]}));
  }
  function chart(){
    const r=route(),list=stops(),pos=list.findIndex(x=>x.i===current.i&&x.j===current.j);
    const count=Math.min(list.length,narrow()?3:5);
    const start=Math.min(list.length-count,Math.max(0,pos-Math.floor(count/2)));
    const path=block('rm-path');
    const bookOrder=current.order==='text';
    const go=point=>visit({...state(r.id,point.i,point.j),order:current.order,from:current.from});
    const name=x=>bookOrder?words(x.cite):titleFor(r,x.i);
    list.slice(start,start+count).forEach((x,k)=>{
      const place=x.cite?address(x.cite):'';
      const dot=action('',()=>go(x),'rm-stop',name(x)+' · '+place);
      if(start+k===pos)dot.setAttribute('aria-current','step');
      dot.append(el('b','',x.i+1),block('rm-label',el('span','',excerpt(name(x),30)),el('small','',place)));
      path.append(dot);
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
    if(core&&!r.collection)head.append(tabs([['steps',say('Ход мысли','Argument')],['text',say('Порядок книги','Book order')]],current.order,change));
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
    const info=block('rm-line',block('rm-row',goBy(-1),goBy(1),el('small','',(bookOrder?say('Цитата','Quotation'):r.collection?say('Место','Place'):say('Шаг','Step'))+' '+(pos+1)+' / '+list.length)),all);
    return block('rm-chart',head,path,info);
  }
  function drawMain(){
    const r=route(),s=step(),e=entry();
    const lead=e?.lead||r.question||r.conclusion;
    const heading=block('rm-heading',label([e?.kind,badge()].filter(Boolean).join(' · ')),
      el('h1','',e?.title??r.title),lead&&el('p','rm-lead',lead));
    const related=index.byTopic.get(r.id)??[];
    if(current.from){
      const {item,kind,other}=current.from;
      heading.append(action('↩ '+[item.title,other?.title].filter(Boolean).join(' · '),()=>subject(item,kind,other),'rm-link'));
    }else if(related.length){
      const list=block('rm-topics');
      for(const x of related)list.append(action(x.title+' · '+x.routes.length,()=>subject(x),'rm-link'));
      heading.append(list);
    }
    const content=block('rm-content');
    const tabsHere=[['step',r.collection?say('Место','Place'):say('Шаг','Step')],['bounds',say('Вывод и границы','Reading and scope')]];
    if(e?.review||s.previous||Object.keys(r.previous??{}).length)tabsHere.push(['review',say('Сверка','Compare versions')]);
    if(!tabsHere.some(([key])=>key===current.panel))current.panel='step';
    content.append(tabs(tabsHere,current.panel,k=>{current.panel=k;drawMain();}));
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
          choices.append(action(address(cite)+(same?' · '+(j+1):''),()=>{
            visit({...current,j,inspect:null,filter:-1,side:'paths',scroll:null,toSource:true});
          },current.j===j&&!current.inspect?'is-on':'',words(cite)));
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
  function passage(cite,compare=false){
    const chapter=books.get(cite.c);
    const box=block('rm-passage',label(say('Текст','Text')+' · '+address(cite)),headline(chapterName(chapter,locale())),
      el('small','rm-voices',voices(chapter,cite)));
    const part=fragmentOf(cite,chapter,'de');
    const quote=el('blockquote','rm-original');quote.lang='de';
    for(const u of part.units){
      const line=el('p');
      line.append(u.text.slice(0,u.from),el('mark','',u.text.slice(u.from,u.to)),u.text.slice(u.to));quote.append(line);
    }
    const voice=listenButton(words(cite),'de',locale,'rm-link');
    const languages=[['ru','RU'],['en','EN'],['de','DE']];
    box.append(quote,block('rm-line',voice,!compare&&tabs(languages,lang,k=>{lang=k;drawRight();})));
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
  function compareWith(cite){
    show(say('Два места рядом','Compare passages'),block('rm-pair',passage(pinned,true),passage(cite,true)),true);
  }
  function selectWords(list,cite){
    const body=block('rm-pad',para(say('Каждое число учитывает только те маршруты, которые цитируют эти слова целиком.','Each count includes only routes citing precisely these words.')));
    for(const row of list)body.append(listItem(words(row.cite),sectionName('paths')+' · '+row.ids.size,
      ()=>visit({...current,inspect:row.cite,filter:0,side:'paths',scroll:null,toSource:true}),citationId(row.cite)===citationId(cite)));
    show(say('Цитаты','Quotations')+' · '+address(cite),body);
  }
  function drawReturns(rows){
    const titles=[say('Те же слова','Same words'),say('Пересечение','Overlap'),say('Рядом','Nearby')];
    const labels=[[-1,say('Все','All')+' '+rows.length]];
    titles.forEach((name,i)=>{
      const n=rows.filter(row=>row.hits[0].rank===i).length;
      if(n)labels.push([i,name+' '+n]);
    });
    const box=block('rm-returns');
    if(!rows.length){box.append(para(say('В этом указателе нет маршрутов к абзацу.','No routes at this paragraph in this index.')));return box;}
    if(labels.length>2)box.append(tabs(labels,current.filter,key=>{current.filter=key;drawRight();}));
    const render=hit=>listItem(index.paths.get(hit.id).title,titles[hit.rank]+' · '+(hit.i+1)+' · «'+excerpt(words(hit.cite),62)+'»',()=>jump(hit),hit.id===current.id&&hit.i===current.i&&hit.j===current.j);
    for(const row of rows){
      if(current.filter!==-1&&current.filter!==row.hits[0].rank)continue;
      box.append(render(row.hits[0]));
      if(row.hits.length>1){
        const details=el('details');details.append(el('summary','',say('Другие обращения','Other references')+' · '+(row.hits.length-1)));
        for(const hit of row.hits.slice(1))details.append(render(hit));box.append(details);
      }
    }
    return box;
  }

  function drawRight(){
    stopPassageVoice(right);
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
    if(current.inspect&&active())right.append(action('↩ '+say('К основанию шага','Return to the step')+' · '+address(active()),()=>{
      visit({...current,inspect:null,filter:-1,side:'paths',scroll:null,toSource:true});
    },'rm-secondary'));
    const chapter=books.get(cite.c);
    const {rows,ranges}=returnsAt(index,chapter,cite);
    const tools=block('rm-row',action(say('Контекст','Context'),()=>{dialog.close();void fragments.showChapter(cite.c,cite);},'rm-link'));
    if(ranges.length)tools.append(action(say('Цитаты','Quotes')+' · '+ranges.length,()=>selectWords(ranges,cite),'rm-link'));
    tools.append(action(pinned?say('Снять','Unpin')+' '+address(pinned):say('Закрепить','Pin'),()=>{pinned=pinned?null:cite;drawRight();},'rm-link'));
    if(pinned)tools.append(action(say('Сравнить','Compare'),()=>compareWith(cite),'rm-secondary'));
    if(bench)tools.append(action(say('На Верстак','To workbench'),async()=>{
      const ticket=request;
      try{
        const laid=await bench.layPassage({cite,language:'de'});
        if(ticket!==request||!dialog.open)return;
        if(!laid){note(say('Недоступно','Unavailable'));return;}
        dialog.close();
        await bench.ctx.open({kind:'fragment',id:laid.id});
      }catch{if(dialog.open)note(say('Недоступно','Unavailable'));}
    },'rm-link'));
    const unit=index.places.get(cite.u[0]),notes=unit?.notes??[],terms=unit?.terms??[];
    const parts=[['paths',sectionName('paths')+' '+rows.length]];
    if(terms.length)parts.push(['terms',say('Слова','Words')+' '+terms.length]);
    if(notes.length||unit?.alignment?.length)parts.push(['notes',say('Разбор','Notes')]);
    parts.push(['source',say('Адрес','Source')]);
    if(!parts.some(([key])=>key===current.side))current.side='paths';
    right.append(passage(cite),tools,tabs(parts,current.side,key=>{current.side=key;drawRight();}));
    if(current.side==='paths')right.append(drawReturns(rows));
    if(current.side==='terms'){
      const names={include:say('По смыслу','In scope'),related:say('Смежное','Related'),other:say('Другое значение','Other meaning')};
      const selected=current.family;
      if(selected)right.append(action('↩ '+selected.title,()=>familyPage(selected),'rm-link'));
      const ordered=selected?[...terms].sort((x,y)=>Number(y.id===selected.id)-Number(x.id===selected.id)):terms;
      for(const term of ordered)right.append(block('rm-paragraph',label(names[term.disposition]??say('Требует чтения','Pending')),
        headline(term.form),action(term.title,()=>familyPage(index.families.get(term.id)),'rm-link'),term.reading&&para(term.reading)));
    }
    if(current.side==='notes'){
      for(const item of unit.alignment??[])right.append(pair(say('Выравнивание','Alignment'),item));
      for(const item of notes)right.append(pair(item.title??say('Примечание','Note'),item.reading));
    }
    if(current.side==='source'){
      right.append(block('rm-pad',label(say('Адрес ToS','Tree address')),el('code','',citationId(cite)),
        label(say('Маршрут и шаг','Route and step')),el('code','',route().id+' · '+(step().id||'#'+(current.i+1)+' ('+badge()+')')),
        index.sourceHash&&label('SHA-256'),index.sourceHash&&el('code','',index.sourceHash)));
    }
    if(narrow())right.prepend(action('↑ '+say('К карточке','Back to card'),()=>{grid.scrollTop=0;},'rm-secondary'));
  }

  async function paint(){
    const ticket=++request;
    stopPassageVoice(dialog);
    const prev=action('←',()=>back(-1),'rm-icon',say('Назад','Back')),next=action('→',()=>back(1),'rm-icon',say('Вперёд','Forward'));
    prev.disabled=cursor<=0;next.disabled=cursor>=history.length-1;
    header.replaceChildren(action('☰',()=>show(say('Указатели','Indexes'),menu()),'rm-icon rm-mobile',say('Указатели','Indexes')),
      el('span','rm-name',say('Карта чтения','Reading map')),prev,next,
      action(say('Поиск','Search')+'  /',()=>catalog('paths'),'rm-secondary'),
      action('×',()=>dialog.close(),'rm-icon',say('К карте','Back to map')));
    try{
      const keys=new Set(route().steps.flatMap(x=>x.cites.map(c=>c.c)));
      if(current.inspect)keys.add(current.inspect.c);
      await Promise.all([...keys].map(book));
      if(ticket!==request||!dialog.open)return;
      side.replaceChildren(menu());drawMain();drawRight();
      const scroll=current.scroll??[0,0,0,0];
      [main,right,grid,side].forEach((part,i)=>{part.scrollTop=scroll[i];});
      if(current.toSource&&!current.scroll)focusSource();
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
    const result=standReading(core,tr);
    // A card can have places without being part of an authored route. They are
    // offered separately, never counted as a new route or a conceptual link.
    if(selection.object||selection.cite){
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
    request++;loadId++;
    if(current){
      current.scroll=[main.scrollTop,right.scrollTop,grid.scrollTop,side.scrollTop];
      resume={selection,locale:locale(),history,cursor,pinned,lang,private:index===study};
    }
    stopPassageVoice(dialog);
    if(popup.open)shut();
    pinned=null;history=[];current=null;
    header.replaceChildren();main.replaceChildren();right.replaceChildren();side.replaceChildren();
    clearTimeout(noticeTimer);message.textContent='';
  }
  const resize=()=>{
    if(dialog.open&&current&&main.querySelector('.rm-heading'))void paint();
  };
  phone.addEventListener('change',resize);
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
  dialog.addEventListener('close',close);
  popup.addEventListener('close',()=>stopPassageVoice(popup));
  dialog.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(popup.open||event.altKey||event.metaKey||event.ctrlKey)return;
    if(event.key==='/'){event.preventDefault();catalog('paths');}
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();main.querySelectorAll('.rm-chart .rm-icon')[event.key==='ArrowLeft'?0:1]?.click();
    }
  });
  return {
    async open(start){
      selection=start;
      lang=copyLocale(locale)==='ru'?'ru':'en';
      if(core)witnesses=await witnessManifest();
      if(start.cite)await book(start.cite.c);
      if(!dialog.isConnected||host.classList.contains('experience-space-inactive'))return;
      base=makeBase();dialog.showModal();
      const last=resume;resume=null;
      if(last&&last.locale===locale()&&sameSelection(last.selection,start)){
        index=last.private?study:base;
        ({history,cursor,pinned,lang}=last);
        visit(history[cursor],false);
      }else use(study??base,true);
    },
    dispose(){phone.removeEventListener('change',resize);close();dialog.remove();}
  };
}
