// The stand's spatial renderer with its own temporary camera. Nothing from
// this lens is merged into the saved sky, its labels, or the research model.
import {mountConstructorSky} from '../../constructor/sky.mjs';
import {btn,el} from './bench/views/dom.mjs';
import {bookSteps,matchingReturns,splitQuote} from './reading-index.mjs';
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
  modal.setAttribute('aria-label',say('Место на Древе','Passage on the Tree'));
  modal.append(group('rs-top',head,close),tools,skyBox,panel);
  host.append(modal);modal.showModal();
  let sky,observer,ticket=0,items=[],start=0,end=0,active=-1,preview=-1,loading=false;
  let route,ordered,position,previous,next,chooser,delay,overlap;
  let width=skyBox.clientWidth,height=skyBox.clientHeight;
  const data=()=>view.cards?cards:rows;
  const total=()=>loading?0:route?ordered.length:items.length;
  const point=k=>route?ordered[k]:items[k]?.hits[view.hits[k]??0];
  const title=k=>{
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
    view.path=null;
    draw();
  }
  function cancel(event){
    event.preventDefault();
    if(view.path)reset();else leave();
  }
  modal.addEventListener('cancel',cancel);
  modal.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(event.ctrlKey||event.altKey||event.metaKey||event.target.tagName==='SELECT')return;
    const delta={ArrowLeft:-1,ArrowRight:1,Home:-active,End:total()-1-active}[event.key];
    if(delta!==undefined){event.preventDefault();choose(active+delta);}
    if(event.key==='+'||event.key==='=')sky?.zoomBy(1.25);
    if(event.key==='-')sky?.zoomBy(.8);
  });
  function switchGroup(isCard,rank){
    Object.assign(view,{cards:isCard,rank,at:0,hits:[]});
    draw();
  }
  function navigation(){
    tools.replaceChildren();
    if(route){
      tools.append(action('↩ '+paths,reset,'rs-return'),el('span','rs-name',route.title));
      const order=(name,value)=>tab(name,view.order===value,()=>{view.order=value;draw();});
      tools.append(group('rs-tabs',order(argument,'steps'),order(text,'text')));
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
    chooser=el('select','rs-choose');chooser.setAttribute('aria-label',route?step:view.cards?say('Карточки','Cards'):paths);
    for(let k=0;k<total();k++)chooser.append(new Option((k+1)+' · '+title(k)+(route?' · '+address(point(k).cite):''),k));
    chooser.addEventListener('change',()=>choose(chooser.selectedIndex));
    previous=action('‹',()=>choose(active-1),'rs-arrow',say('Назад','Back'));
    next=action('›',()=>choose(active+1),'rs-arrow',say('Дальше','Next'));
    position=el('span','rs-count');position.setAttribute('aria-live','polite');
    bar.replaceChildren(previous,position,next,chooser);
    bar.hidden=!total();panel.replaceChildren(bar,detail);
  }
  function quotation(cite,mark){
    const line=el('blockquote');line.lang='de';
    if(mark){
      const units=fragmentOf(cite,books.get(cite.c),'de').units;
      const [left,match,right]=splitQuote(units,original);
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
  function choose(k,edge=false){
    if(k<0||k>=total())return;
    clearTimeout(delay);preview=-1;view.edge=edge;
    if(route){
      const {i,j}=ordered[k];view.path={id:route.id,i,j};
    }else view.at=k;
    active=k;
    previous.disabled=k===0;next.disabled=k===total()-1;
    position.textContent=(k+1)+' / '+total();
    chooser.selectedIndex=k;
    if(k<start||k>=end)render();
    sky?.select('p'+k,{reveal:false});
    describe(k);
  }
  function render(){
    if(!sky||!live()||loading)return;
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
    if(route){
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
      active=ordered.findIndex(x=>x.i===i&&x.j===j);
    }else{
      items=matchingReturns(data(),view.rank);
      active=items.length?view.at:-1;
    }
    navigation();render();
    if(active<0)describe(-1);else choose(active,!!route&&view.edge);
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
