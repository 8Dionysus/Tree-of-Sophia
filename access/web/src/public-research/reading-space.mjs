// The stand's spatial renderer with its own temporary camera. Nothing from
// this lens is merged into the saved sky, its labels, or the research model.
import {mountConstructorSky} from '../../constructor/sky.mjs';
import {btn,el} from './bench/views/dom.mjs';
import {bookSteps,comparisonPoint,matchingReturns,reverseCrossing,routeCrossings,splitQuote} from './reading-index.mjs';
import {fragmentOf} from '../../../../bonsai/lib/witnesses.mjs';
import {currentTheme,THEMES} from './site-theme.mjs';
import './reading-space.css';

function group(cls,...items){
  const node=el('div',cls);node.append(...items.filter(Boolean));return node;
}
function action(name,run,cls='',hint){
  const button=btn(name,'rs-action '+cls,hint);
  button.addEventListener('click',run);return button;
}
const short=text=>text.length>54?text.slice(0,52).replace(/\s+\S*$/,'')+'…':text;

// Only consecutive *visible* steps are joined. A change of order is
// navigation through the book, never another philosophical assertion.
export function readingScene({items,start,anchor,order,compact,ranks}){
  const nodes=[],edges=[],labels={};
  const node=(id,title,subtitle,position,color,side)=>{
    nodes.push({id,title,subtitle,position,color,major:true,prominent:true,labelLines:2,
      labelMaxWidth:compact?110:174,labelSide:side,accessibilityLabel:title+' · '+subtitle});
    labels[id]=title;
  };
  if(anchor)node('source',anchor.title,compact?'':anchor.subtitle,[0,0,52],'#edc47e','below');
  const n=items.length;
  items.forEach(({title,subtitle,rank},i)=>{
    const id='p'+(start+i),angle=(n===4?-.75:-.5)*Math.PI+2*Math.PI*i/n;
    const x=n===1?0:2*i/(n-1)-1;
    const pos=anchor?[(n===4?342:289)*Math.sin(angle),196*Math.cos(angle),-36*Math.sin(angle*2)]
      :[x*310,Math.sin(x*Math.PI*1.45)*125,-60*Math.cos(x*Math.PI)];
    const color=anchor?['#85e4ca','#8ebfe7','#c5b1dc'][rank]:'#85e4ca';
    node(id,title,subtitle,pos,color,pos[1]<0?'above':'below');
    if(anchor||i)edges.push({id:'e'+(start+i),from:anchor?'source':'p'+(start+i-1),to:id,
      kind:'relates',label:anchor?ranks[rank]:order,labelOneLine:true,color,highlight:true});
  });
  return {nodes,edges,labels};
}

export function openReadingSpace({host,view,anchor,index,cards,rows,books,book,words,address,card,
  say,ranks,badge,controls,leave,read,openCard,benchButton}){
  const modal=el('dialog','rm-space'),skyBox=group('rs-field',el('canvas','tree-sky'));
  const tools=group('rs-tools'),panel=group('rs-panel'),bar=group('rs-bar');
  let detail=el('article','rs-detail');
  const step=say('Шаг','Step'),quote=say('Цитата','Quotation'),paths=say('Маршруты','Routes');
  const all=say('Все','All'),argument=say('Ход мысли','Argument'),text=say('Порядок книги','Book order');
  const original=fragmentOf(anchor,books.get(anchor.c),'de').units;
  const close=action('×',()=>leave(),'rs-close',say('Вернуться к чтению','Back to reading'));
  const head=group('rs-head',el('span','rs-kicker',badge+' · '+address(anchor)),el('q','',words(anchor)));
  head.lastChild.lang='de';
  const origin=[...head.childNodes];
  modal.setAttribute('aria-label',say('Место на Древе','Passage on the Tree'));
  modal.append(group('rs-top',head,close),tools,skyBox,panel);
  host.append(modal);modal.showModal();
  let sky,observer,ticket=0,items=[],start=0,end=0,active=-1,preview=-1,loading=false;
  let route,ordered,position,previous,next,chooser,delay,overlap,cross,comparisons;
  let width=skyBox.clientWidth,height=skyBox.clientHeight;
  const data=()=>view.cards?cards:rows;
  const total=()=>loading?0:cross?items.length:route?ordered.length:items.length;
  const point=k=>route?ordered[k]:items[k]?.hits[view.hits[k]??0];
  const title=k=>{
    if(cross){
      const {a,b,reading,directions}=items[k];
      return (reading?short(directions?.title||reading)+' · ':'')+(cross.global?short(index.paths.get(a.id).title)+' × ':'')+index.paths.get(b.id).title;
    }
    const hit=point(k);
    return route?step+' '+(hit.i+1)+(view.order==='text'?' · '+(hit.j+1):'')
      :view.cards?card(hit.id).title:index.paths.get(hit.id).title;
  };
  function spot(k,compact){
    const hit=point(k),part=words(hit.cite);
    if(height<260||width<350)
      return {title:route?step+' '+(hit.i+1):String(k+1),subtitle:'',rank:hit.rank};
    return {title:route?title(k)+' · '+address(hit.cite):short(title(k)),
      subtitle:route?short(part):compact?'':ranks[hit.rank],rank:hit.rank};
  }
  const colors=()=>sky.setInk(THEMES.find(t=>t.id===currentTheme())?.dark?1:1.7);
  const live=()=>modal.open&&modal.isConnected;
  function dispose(){
    ticket++;
    clearTimeout(delay);
    observer?.disconnect();sky?.dispose();
    window.removeEventListener('site-theme',colors);
    modal.close();modal.remove();
  }
  function tab(name,on,fn){
    const button=action(name,()=>{
      const picker=document.activeElement?.classList.contains('rs-filter');
      const group=button.closest('.rs-quotes')?'.rs-quotes':button.closest('.rs-filters')?'.rs-filters':'.rs-tools';
      fn();
      const updated=modal.querySelector(picker?'.rs-filter':group+' [aria-pressed=true]');
      updated?.focus({preventScroll:true});
      updated?.scrollIntoView({block:'nearest',inline:'nearest'});
    });
    button.setAttribute('aria-pressed',String(on));return button;
  }
  function reset(){
    // The original citation is the hub. The current page of neighbours
    // and its selected occurrence survive a trip along an argument.
    const fromPair=!!view.cross;
    if(fromPair){delete view.cross;comparisons=null;}
    else view.path=null;
    draw().then(()=>{if(fromPair)modal.querySelector('.rs-cross')?.focus({preventScroll:true});});
  }
  function cancel(event){
    event.preventDefault();
    if(view.cross||view.path)reset();else leave();
  }
  modal.addEventListener('cancel',cancel);
  modal.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(event.ctrlKey||event.altKey||event.metaKey||event.target.tagName==='SELECT')return;
    if(event.target===query){
      if(event.key==='Escape'){event.preventDefault();find.click();}
      if(event.key==='Enter')chooser.focus();
      return;
    }
    if(event.key==='/'&&cross){event.preventDefault();find.click();return;}
    const delta={ArrowLeft:-1,ArrowRight:1,Home:-active,End:total()-1-active}[event.key];
    if(delta!==undefined){event.preventDefault();choose(active+delta);}
    if(event.key==='+'||event.key==='=')sky?.zoomBy(1.25);
    if(event.key==='-')sky?.zoomBy(.8);
  });
  function switchGroup(isCard,rank){
    Object.assign(view,{cards:isCard,rank,at:0,hits:[]});
    draw();
  }
  const crossingName=say('Пересечения','Crossings');
  const kinds={convergence:say('Схождение','Convergence'),divergence:say('Расхождение','Divergence'),
    contradiction:say('Противоречие','Contradiction'),comparison:say('Общий разбор','Joint reading'),
    shared:say('Общие слова','Shared words'),near:say('Один абзац','Same paragraph')};
  const relations=Object.assign(Object.create(null),{'Условие':say('Условие','Condition'),'Возврат':say('Возврат','Return in a new form'),
    'Пересечение':say('Пересечение','Intersection of ideas'),'Предел аналогии':say('Предел аналогии','Limit of analogy')});
  const query=el('input','rs-query rs-choose');
  query.type='search';query.autocomplete='off';query.spellcheck=false;
  query.placeholder=say('Название маршрута или разбор','Route title or reading');
  query.setAttribute('aria-label',query.placeholder);
  const find=action(say('Поиск','Search'),()=>{
    if(!cross||loading)return;
    if(cross.search){
      cross.search=false;
      const selected=items[active];
      cross.query='';
      filterPairs();
      cross.row=Math.max(0,items.indexOf(selected));
      draw();
    }else{
      cross.search=true;
      searchBar();query.focus();
    }
  },'rs-find');
  close.before(find);
  query.oninput=()=>{
    if(loading)return;
    cross.query=query.value;
    cross.row=cross.pair=0;cross.flipped=false;
    filterPairs();fillChooser();selectPair();
  };
  const names=group('rs-pair');
  function searchBar(){
    find.hidden=!cross;
    find.setAttribute('aria-pressed',String(!!cross?.search));
    query.value=cross?.query||'';
    if(!cross)head.replaceChildren(...origin);
    else head.replaceChildren(el('span','rs-kicker',badge),cross.search?query:names);
  }
  function filterPairs(){
    const q=cross.query?.trim().toLowerCase();
    items=(cross.global?index.crossings:comparisons).filter(x=>{
      if(cross.kind?.startsWith('relation:')){
        if(x.kind!=='comparison'||x.directions?.relation!==cross.kind.slice(9))return false;
      }else if(cross.kind&&x.kind!==cross.kind)return false;
      return !q||[index.paths.get(x.a.id).title,index.paths.get(x.b.id).title,x.reading,
        x.directions?.title,x.directions?.relation,relations[x.directions?.relation],x.directions?.forward,
        x.directions?.backward,x.directions?.limit,...(x.directions?.evidence??[]).map(c=>c.q)]
        .some(s=>s?.toLowerCase().includes(q));
    });
    active=items.length?cross.row:-1;
  }
  function selectPair(){
    if(active>=0){choose(active);return;}
    ticket++;pair=null;
    sky?.update({nodes:[],edges:[]},{});
    names.replaceChildren();
    detail.replaceChildren(el('p','',cross.query?.trim()?say('Совпадений нет.','No matches.')
      :say('Других маршрутов с этими местами нет.','No other routes cite these passages.')));
  }
  function crossings(at){
    return action(crossingName,()=>{
      view.cross={at:at&&{id:at.id,i:at.i,j:at.j},global:!at,kind:'',row:0,pair:0};
      draw();
    },'rs-cross');
  }
  function crossingTools(){
    const parent=route?step:view.cards?say('Карточки','Cards'):paths;
    tools.append(action('↩ '+parent,reset,'rs-return',parent));
    const scope=el('select','rs-choose rs-scope'),filter=el('select','rs-choose rs-kind');
    scope.setAttribute('aria-label',say('Где искать','Search in'));
    filter.setAttribute('aria-label',crossingName);
    if(cross.at)scope.append(new Option(say('Этот маршрут','This route'),'local'));
    if(index.crossings.length)scope.append(new Option(say('Все разборы','All readings'),'global'));
    scope.value=cross.global?'global':'local';
    scope.disabled=scope.length<2;
    const change=(global,kind,focus)=>{
      Object.assign(cross,{global,kind,row:0,pair:0,flipped:false});
      draw();
      tools.querySelector(focus)?.focus({preventScroll:true});
    };
    scope.onchange=()=>change(scope.value==='global','','.rs-scope');
    const list=cross.global?index.crossings:comparisons;
    for(const [kind,label] of Object.entries({'':all,...kinds})){
      const n=kind?list.filter(x=>x.kind===kind).length:list.length;
      if(n||!kind)filter.append(new Option(label+' · '+n,kind));
      if(kind==='comparison')for(const [relation,name] of Object.entries(relations)){
        const count=list.filter(x=>x.kind===kind&&x.directions?.relation===relation).length;
        if(count)filter.append(new Option('↳ '+name+' · '+count,'relation:'+relation));
      }
    }
    filter.value=cross.kind;
    filter.onchange=()=>change(cross.global,filter.value,'.rs-kind');
    tools.append(scope,filter);
  }
  function navigation(){
    tools.replaceChildren();
    if(cross)crossingTools();
    else if(route){
      tools.append(action('↩ '+paths,reset,'rs-return',paths),el('span','rs-name',route.title));
      const order=(name,value)=>tab(name,view.order===value,()=>{view.order=value;draw();});
      const picker=el('select','rs-choose rs-order');
      picker.setAttribute('aria-label',say('Порядок','Order'));
      picker.append(new Option(argument,'steps'),new Option(text,'text'));
      picker.value=view.order;
      picker.onchange=()=>{view.order=picker.value;draw();tools.querySelector('.rs-order')?.focus();};
      tools.append(group('rs-tabs',order(argument,'steps'),order(text,'text')),picker,crossings(view.path));
    }else{
      const tabs=group('rs-tabs',tab(paths+' · '+rows.length,!view.cards,()=>switchGroup(false,-1)),
        tab(say('Карточки','Cards')+' · '+cards.length,view.cards,()=>switchGroup(true,-1)));
      tabs.firstChild.disabled=!rows.length;tabs.lastChild.disabled=!cards.length;
      tools.append(tabs);
      const filters=group('rs-tabs',tab(all,view.rank===-1,()=>switchGroup(view.cards,-1)));
      ranks.forEach((name,i)=>{
        const n=data().filter(r=>r.hits.some(h=>h.rank===i)).length;
        if(n)filters.append(tab(name+' · '+n,view.rank===i,()=>switchGroup(view.cards,i)));
      });
      overlap=!view.cards&&data().some(r=>r.hits.some(h=>h.rank!==r.hits[0].rank));
      if(filters.childElementCount>2){
        const picker=el('select','rs-choose rs-filter');
        picker.setAttribute('aria-label',say('Совпадения','Matches'));
        const tabs=[...filters.children];
        for(const b of tabs)picker.append(new Option(b.textContent,'',false,b.getAttribute('aria-pressed')==='true'));
        picker.addEventListener('change',()=>tabs[picker.selectedIndex].click());
        filters.classList.add('rs-filters');
        tools.append(filters,picker);
      }
    }
    chooser=el('select','rs-choose');chooser.setAttribute('aria-label',cross?say('Пара маршрутов','Route pair'):route?step:view.cards?say('Карточки','Cards'):paths);
    fillChooser();
    chooser.addEventListener('change',()=>choose(chooser.selectedIndex));
    previous=action('‹',()=>choose(active-1),'rs-arrow',say('Назад','Back'));
    next=action('›',()=>choose(active+1),'rs-arrow',say('Дальше','Next'));
    position=el('span','rs-count');position.setAttribute('aria-live','polite');
    bar.replaceChildren(previous,position,next,chooser);
    panel.replaceChildren(bar,detail);
  }
  function fillChooser(){
    chooser.replaceChildren(...Array.from({length:total()},(_,k)=>
      new Option((k+1)+' · '+title(k)+(route&&!cross?' · '+address(point(k).cite):''),k)));
    bar.hidden=!total();
  }
  function quotation(cite,mark,selection=original){
    const line=el('blockquote');line.lang='de';
    if(mark){
      const units=fragmentOf(cite,books.get(cite.c),'de').units;
      const [left,match,right]=splitQuote(units,selection);
      if(match){line.append(left,el('mark','',match),right);return line;}
    }
    line.textContent=words(cite);
    return line;
  }
  function describe(k,edge=view.edge&&k===active){
    const hit=point(k);
    // A fresh scroll box starts at the top without forcing layout between
    // updating the selected option and painting the new step.
    const last=detail;
    detail=el('article','rs-detail');last.replaceWith(detail);
    const caption=str=>el('div','rs-kicker',str);
    if(!hit){
      detail.append(caption(address(anchor)),quotation(anchor,false),
        el('p','',say('У этого места нет обращений в открытом указателе.','No references to this passage in the open index.')));
      if(index.crossings.length)detail.append(crossings(null));
      return;
    }
    const {cite,i,j,id}=hit;
    const path=route??(view.cards?null:index.paths.get(id));
    const s=path?.steps[i];
    const item=!path&&card(id);
    const kind=route?(view.order==='text'?text:argument):ranks[hit.rank];
    const tags=[kind,path&&step+' '+(i+1),address(cite)].filter(Boolean);
    detail.append(caption(tags.join(' · ')),el('h3','',route?s.title||route.title:title(k)));
    if(route&&k>0){
      const before=point(k-1);
      const names=before.cite.c===cite.c&&address(before.cite)===address(cite)
        ?[title(k-1),title(k)]:[address(before.cite),address(cite)];
      const toggle=action(names.join(' → '),()=>{
        view.edge=!edge;describe(k);detail.querySelector('.rs-transition')?.focus({preventScroll:true});
      },'rs-transition');
      toggle.setAttribute('aria-expanded',String(!!edge));
      detail.append(toggle);
      if(edge){
        const from=group('rs-before',caption(step+' '+(before.i+1)+' · '+address(before.cite)),quotation(before.cite,false));
        if(before.i!==i)from.append(el('p','',route.steps[before.i].reading));
        detail.append(from,caption('↓ '+kind+' · '+address(cite)));
      }
    }
    const line=quotation(cite,!route||cite.c===anchor.c);
    const list=route?s.cites:items[k].hits;
    if(list.length>1&&!(route&&view.order==='text')){
      const quotes=group('rs-tabs rs-quotes');
      list.forEach((_,n)=>quotes.append(tab(quote+' '+(n+1),n===(route?j:view.hits[k]??0),()=>{
        if(route){view.path.j=n;draw();}
        else{view.hits[k]=n;choose(k);render();}
      })));
      detail.append(quotes);
    }
    detail.append(line);
    const controls=group('rs-buttons');
    if(!route&&path)controls.append(action(say('Пройти маршрут','Follow route')+' →',()=>{
      view.path={id,i,j};draw();
    },'rs-primary'));
    if(item)controls.append(action(say('Открыть карточку','Open card')+' ↗',()=>openCard(id),'rs-primary'));
    if(!route&&(path||index.crossings.length))controls.append(crossings(path?hit:null));
    controls.append(action((route?say('Открыть шаг','Open step'):say('К словам','To text'))+' ↗',()=>read(cite,path&&{id:path.id,i,j})));
    if(benchButton){const bench=benchButton(cite);bench.classList.add('rs-action');controls.append(bench);}
    detail.append(controls);
    const paragraph=value=>el('p','',value);
    if(s?.from)detail.append(caption(s.from+' → '+s.to));
    if(s?.reading||item?.reading)detail.append(paragraph(s?.reading||item.reading));
    if(path){
      for(const [label,value] of [[say('Другое чтение','Another reading'),path.counterreading||path.alternative],
        [say('Вывод','Conclusion'),path.conclusion],[say('Предел','Scope'),path.limit],
        [say('Прежний шаг','Earlier step'),s.previous],[say('Исходное чтение','Earlier reading'),path.prior]]){
        if(!value)continue;
        const more=el('details');more.append(el('summary','',label),paragraph(value));detail.append(more);
      }
      if(!route&&overlap)detail.append(el('small','',say('Один маршрут может входить в несколько групп.','A route can appear in more than one group.')));
    }
  }
  // The two paths keep their own order. They both point to a reading in
  // the middle, never from the first proposition to the second one.
  const strands={a:'#77d7c5',b:'#dcb475'};
  let pair,flanks;
  function drawPair(){
    if(!sky||!pair)return;
    const compact=width<640||height<360;
    const nodes=[],edges=[],labels={};
    const add=(id,title,subtitle,x,y,color,side)=>{
      nodes.push({id,title,subtitle,color,position:[x,y,0],major:true,prominent:true,
        labelMaxWidth:id==='meet'?152:compact?104:176,labelLines:2,labelSide:side,accessibilityLabel:title+' '+subtitle});
      labels[id]=title;
    };
    const link=(id,from,to,color,label)=>edges.push({id,from,to,color,label,kind:'relates',highlight:true,labelOneLine:true});
    const tone=pair.kind==='contradiction'?'#ef8b7b':pair.kind==='divergence'?'#c2a7ed':'#8ac0e7';
    add('meet',width<360?'A × B':kinds[pair.kind],'',0,0,tone,'right');
    for(const key of ['a','b']){
      const sign=key==='a'?-1:1;
      for(const d of [-1,0,1]){
        const id=key+d,p=flanks.get(id);
        if(!p)continue;
        const main=!d,letter=key.toUpperCase();
        const name=main?letter+' · '+address(p.cite):step+' '+(p.i+1);
        const subtitle=main?index.paths.get(p.id).title:words(p.cite);
        add(id,name,compact?'':short(subtitle),d*302,sign*(main?106:155),strands[key],sign<0?'above':'below');
        if(main)link('join'+key,id,'meet',tone,kinds[pair.kind]);
        else link('side'+id,d<0?id:key+0,d<0?key+0:id,strands[key],argument);
      }
    }
    sky.update({nodes,edges},labels);
    sky.select('meet',{reveal:false});fit();
  }
  function pairText(){
    const row=items[active];
    detail.replaceChildren();
    names.replaceChildren();
    detail.scrollTop=0;
    const cap=el('div','rs-kicker rs-verdict',kinds[pair.kind]);
    cap.dataset.kind=pair.kind;
    cap.append(el('span','rs-edition',' · '+badge));
    detail.append(cap);
    if(pair.directions){
      const {title,relation,forward,backward,limit,evidence}=pair.directions;
      if(title)detail.append(el('h3','rs-direction-title',title));
      if(relation)detail.append(el('p','rs-direction-relation',relations[relation]||relation));
      const flip=action(say('Поменять направление','Reverse direction')+' ↔',()=>{
        cross.flipped=!cross.flipped;void showPair('.rs-direction');
      },'rs-direction');
      detail.append(flip,el('small','rs-direction-label',pair.reversed
        ?say('Обратное прочтение · от A к B','Reverse reading · from A to B')
        :say('Прямое прочтение · от A к B','Forward reading · from A to B')),
        el('p','rs-sense',pair.reversed?backward:forward));
      if(pair.reversed&&relation==='Условие')detail.append(el('small','rs-direction-label',
        say('Обратный ход проверяет условие, не обращая его.','The reverse reading examines the condition without reversing it.')));
      const other=el('details','rs-other-direction');
      other.append(el('summary','',(pair.reversed?say('Прямой ход','Forward reading'):say('Обратный ход','Reverse reading'))+' · B → A'),
        el('p','',pair.reversed?forward:backward));
      detail.append(other);
      if(limit){
        const scope=el('section','rs-limit');
        scope.append(el('strong','',say('Предел','Scope')),el('p','',limit));detail.append(scope);
      }
      if(evidence?.length){
        const extra=el('details','rs-evidence');
        extra.append(el('summary','',say('Дополнительные основания','Additional grounds')));
        for(const cite of evidence){
          const link=action(address(cite)+' ↗',()=>read(cite),'rs-extra-cite');
          const text=el('q','',words(cite));text.lang='de';link.append(text);extra.append(link);
        }
        detail.append(extra);
      }
    }else if(pair.reading){
      cap.append(el('span','rs-reading',' · '+say('Прочтение','Reading')));
      detail.append(el('p','rs-sense',pair.reading));
    }else{
      detail.append(el('small','rs-hint',pair.kind==='near'
        ?say('Разные слова одного абзаца.','Different words in one paragraph.')
        :say('Совпадение слов оставляет вопрос о согласии открытым.','Shared words leave agreement open.')));
    }
    if(row.points?.length>1){
      const hits=el('select','rs-choose rs-occurrences');
      hits.setAttribute('aria-label',say('Пары цитат','Quotation pairs'));
      const tag=p=>(p.i+1)+'.'+(p.j+1);
      row.points.forEach(({a,b},n)=>hits.append(new Option((n+1)+' / '+row.points.length+' · '+address(a.cite)+' · A '+tag(a)+' × B '+tag(b),n)));
      hits.selectedIndex=cross.pair;
      hits.onchange=()=>{cross.pair=hits.selectedIndex;showPair(true);};
      detail.append(hits);
    }
    for(const key of ['a','b']){
      const target=pair[key],other=pair[key==='a'?'b':'a'];
      const {id,i,j,cite}=target,path=index.paths.get(id),s=path.steps[i];
      const letter=key.toUpperCase();
      const name=action(letter,()=>focusStar(key+'0'),'rs-name',letter+' · '+path.title);
      name.append(el('span','',' · '+path.title));names.append(name);
      const side=el('section','rs-strand');
      side.dataset.strand=key;
      const label=key.toUpperCase()+' · '+step+' '+(i+1)+(s.cites.length>1?' · '+quote+' '+(j+1):'')+' · '+address(cite);
      const select=action(label+' ↗',()=>read(cite,target),'rs-open-step');
      const sameChapter=!target.ambiguous&&!other.ambiguous&&cite.c===other.cite.c;
      const text=quotation(cite,sameChapter,sameChapter&&fragmentOf(other.cite,books.get(cite.c),'de').units);
      side.append(select,el('h3','',path.title),text);
      if(s.reading||s.title)side.append(el('p','',s.reading||s.title));
      const controls=group('rs-buttons',action(say('Пройти маршрут','Follow route')+' →',()=>read(cite,target,true)));
      if(benchButton){const bench=benchButton(cite);bench.classList.add('rs-action');controls.append(bench);}
      if(path.conclusion){
        const more=el('details');
        more.append(el('summary','',say('Вывод','Conclusion')),el('p','',path.conclusion));
        if(path.limit)more.append(el('p','',path.limit));
        side.append(more);
      }
      side.append(controls);
      detail.append(side);
    }
    for(const line of detail.querySelectorAll('blockquote')){
      if(line.scrollHeight<=line.clientHeight)continue;
      line.tabIndex=0;
      const match=line.querySelector('mark');
      if(match)line.scrollTop=match.getBoundingClientRect().top-line.getBoundingClientRect().top-line.clientHeight/4;
    }
  }
  async function showPair(focus=false){
    const row=items[active];
    let next=row.points?.[cross.pair]??row;
    if(cross.flipped&&next.directions)next=reverseCrossing(next);
    const turns=new Map(),turn=++ticket;
    pair=null;
    for(const key of ['a','b']){
      const p=next[key],steps=index.paths.get(p.id).steps;
      turns.set(key+0,p);
      for(const d of [-1,1]){
        const i=p.i+d,cite=steps[i]?.cites[0];
        if(cite)turns.set(key+d,{id:p.id,i,j:0,cite});
      }
    }
    const missing=new Set([...turns.values()].map(p=>p.cite.c)
      .concat((next.directions?.evidence??[]).map(c=>c.c)).filter(c=>!books.has(c)));
    if(missing.size){
      sky?.update({nodes:[],edges:[]},{});
      names.replaceChildren();
      detail.replaceChildren(el('p','',say('Загрузка…','Loading…')));
      try{await Promise.all([...missing].map(book));}
      catch{if(turn===ticket&&live())detail.replaceChildren(el('p','',say('Недоступно','Unavailable')));return;}
      if(turn!==ticket||!live())return;
    }
    for(const [id,p] of turns)turns.set(id,comparisonPoint(p,books));
    pair={...next,a:turns.get('a0'),b:turns.get('b0')};flanks=turns;
    pairText();drawPair();
    if(focus)detail.querySelector(typeof focus==='string'?focus:'.rs-occurrences')?.focus({preventScroll:true});
  }
  function choose(k,edge=false){
    if(k<0||k>=total())return;
    clearTimeout(delay);preview=-1;
    if(cross){
      if(cross.row!==k){cross.pair=0;cross.flipped=false;}
      cross.row=k;
    }else if(route){
      const {i,j}=ordered[k];view.path={id:route.id,i,j};
    }else view.at=k;
    active=k;
    previous.disabled=k===0;next.disabled=k===total()-1;
    position.textContent=(k+1)+' / '+total();
    chooser.selectedIndex=k;
    if(cross){void showPair();return;}
    view.edge=edge;
    if(k<start||k>=end)render();
    sky?.select('p'+k,{reveal:false});
    describe(k);
  }
  function render(){
    if(!sky||!live()||loading)return;
    // Short fields leave no clear corner between the two rows of labels.
    if(cross&&(height<290||width<360)){
      if(zoom.parentNode===skyBox)close.before(zoom);
    }else if(zoom.parentNode!==skyBox)skyBox.append(zoom);
    if(cross){drawPair();return;}
    const compact=width<570||height<355;
    const count=compact?(route?3:4):width<880?5:7;
    const focus=Math.max(0,active);
    start=route?Math.max(0,Math.min(total()-count,focus-Math.floor(count/2))):Math.floor(focus/count)*count;
    end=Math.min(total(),start+count);
    const slice=Array.from({length:end-start},(_,i)=>spot(start+i,compact));
    const hub=!route&&{title:address(anchor),subtitle:short(words(anchor))};
    const scene=readingScene({items:slice,start,compact,ranks,anchor:hub,order:view.order==='text'?text:argument});
    sky.update(scene,scene.labels);
    sky.select(active<0?'source':'p'+active,{reveal:false});
    fit();
  }
  const fit=()=>sky.frame({x:[-405,405],y:[-228,228]});
  function edgePreview(id){
    if(cross)return;
    const k=id?Number(id.slice(1)):-1;
    clearTimeout(delay);
    if(preview===k||loading||k>=total()||!live()||detail.contains(document.activeElement))return;
    // The edge label is placed over the line under the pointer. Give it
    // time to take over from the canvas without losing the comparison.
    if(k<0){delay=setTimeout(()=>{preview=-1;describe(active);},180);return;}
    preview=k;describe(k,true);
  }
  const focusStar=id=>{
    if(loading)return;
    if(cross){
      if(!pair)return;
      const key=id.replace(/^side/,'');
      if(!flanks.has(key)){sky?.select('meet',{reveal:false});detail.scrollTop=0;return;}
      const p=flanks.get(key);
      if(key.endsWith('0')){
        sky?.select(key,{reveal:false});
        detail.querySelector('[data-strand='+key[0]+']')?.scrollIntoView({block:'start'});
      }else read(p.cite,p);
      return;
    }
    if(id==='source'){leave();return;}
    const k=Number(id.slice(1));
    choose(k,id.startsWith('e'));
  };
  async function draw(){
    const turn=++ticket;
    clearTimeout(delay);
    loading=false;
    preview=-1;
    route=view.path&&index.paths.get(view.path.id);
    cross=view.cross;
    pair=null;
    modal.classList.toggle('rs-comparing',!!cross);
    searchBar();
    if(cross){
      if(cross.at&&!comparisons){
        const steps=index.paths.get(cross.at.id).steps;
        const missing=new Set(steps.flatMap(s=>s.cites.map(c=>c.c)).filter(c=>!books.has(c)));
        if(missing.size){
          loading=true;tools.replaceChildren();panel.replaceChildren(el('p','',say('Загрузка…','Loading…')));
          try{await Promise.all([...missing].map(book));}
          catch{if(turn===ticket&&live())reset();return;}
          if(!live()||turn!==ticket)return;
          loading=false;
        }
        comparisons=routeCrossings(index,cross.at,books);
      }
      filterPairs();
    }else if(route){
      const {i,j}=view.path;
      const missing=[...new Set(route.steps.flatMap(s=>s.cites.map(c=>c.c)))].filter(key=>!books.has(key));
      if(missing.length){
        loading=true;
        tools.replaceChildren();panel.replaceChildren(el('p','',say('Загрузка…','Loading…')));
        try{await Promise.all(missing.map(book));}
        catch{if(turn===ticket&&live())reset();return;}
        if(!live()||turn!==ticket)return;
        loading=false;
      }
      ordered=view.order==='text'?bookSteps(route,books):route.steps.map((s,n)=>({i:n,j:n===i?j:0,cite:s.cites[n===i?j:0]}));
      if(view.compareQuotes)ordered=ordered.map(p=>comparisonPoint(p,books));
      active=ordered.findIndex(x=>x.i===i&&x.j===j);
    }else{
      items=matchingReturns(data(),view.rank);
      active=items.length?view.at:-1;
    }
    navigation();render();
    if(cross)selectPair();
    else if(active<0)describe(-1);
    else choose(active,!!route&&view.edge);
    if(!modal.contains(document.activeElement))close.focus({preventScroll:true});
  }
  try{
    sky=mountConstructorSky(skyBox,{controls,dragNodes:false,rest:{yaw:0,pitch:0},touch:true,
      secondaryPan:true,holdToMove:380,turnFromStars:true,nativeTitles:false,
      getViewport:({width,height})=>({left:12,right:width-12,top:10,bottom:height-10}),
      onSelect:focusStar,onEdgeSelect:focusStar,onEdgeHover:edgePreview});
    sky.motion(false);
    colors();window.addEventListener('site-theme',colors);
    const edge=target=>target.closest?.('.edge-label')?.dataset.edge;
    for(const name of ['pointerover','focusin'])skyBox.addEventListener(name,e=>{if(edge(e.target))edgePreview(edge(e.target));});
    for(const name of ['pointerout','focusout'])skyBox.addEventListener(name,e=>{if(edge(e.target)&&!edge(e.relatedTarget??skyBox))edgePreview(null);});
    observer=new ResizeObserver(([entry])=>{
      const box=entry.contentRect;
      if(width===box.width&&height===box.height)return;
      width=box.width;height=box.height;render();
    });
    observer.observe(skyBox);
  }catch{
    // The selector and the source remain usable on a device without Canvas.
    skyBox.hidden=true;
  }
  const zoom=group('rs-zoom',action('−',()=>sky.zoomBy(.8),'',say('Отдалить','Zoom out')),
    action('⤢',fit,'',say('Вписать в экран','Fit to screen')),
    action('+',()=>sky.zoomBy(1.25),'',say('Приблизить','Zoom in')));
  skyBox.append(zoom);
  draw();
  return dispose;
}
