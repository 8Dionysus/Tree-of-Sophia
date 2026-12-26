// The argument, its places, and a competing reading belong to the link.
// A neighbouring node's quotations do not establish a relation by themselves.
import {resolveLocale} from './locale.mjs';
import {fingerprintOf,locateQuotation,passageAddress,rangeOf,WORK} from './bench/place.mjs';

const words={
  why:['Почему связаны','Why they are linked','Por qué se relacionan','Warum sie zusammenhängen','关联缘由'],
  counter:['Другое прочтение','Another reading','Otra lectura','Andere Lesart','另一种解读'],
  otherGrounds:['Другие опоры','Other passages','Otros pasajes','Andere Belege','其他依据'],
  sharedSource:['Общая опора','Shared passage','Pasaje común','Gemeinsamer Beleg','共同依据'],
  onlyHere:['Только здесь','Only here','Sólo aquí','Nur hier','仅此处'],
  expandPassage:['Весь отрывок','Full passage','Pasaje completo','Ganze Textstelle','完整段落'],
  toQuote:['К цитате','Back to quote','Volver a la cita','Zum Zitat','返回引文'],
  two:['Два прочтения','Two readings','Dos lecturas','Zwei Lesarten','两种解读'],
  allEnds:['Все связанные узлы','All connected nodes','Todos los nodos relacionados','Alle verbundenen Knoten','所有关联节点'],
  filter:['Выбрать узел или показать связи с двумя прочтениями','Choose a node or show links with two readings','Elegir un nodo o ver relaciones con dos lecturas','Knoten wählen oder Verbindungen mit zwei Lesarten anzeigen','选择节点或查看有两种解读的关联'],
  check:['Проверить по тексту','Check the text','Comprobar en el texto','Am Text prüfen','核对原文'],
  exactWords:['Точные слова · DE','Exact words · DE','Cita exacta · DE','Wortlaut · DE','德语原文'],
  more:['Ещё фрагменты','More passages','Más pasajes','Weitere Stellen','更多段落'],
  context:['Контекст узлов','Node context','Contexto de los nodos','Kontext der Knoten','节点语境'],
  gap:['Основание этой связи пока не указано.','No basis is recorded for this link yet.','Aún no se indica el fundamento de esta relación.','Für diese Verbindung ist noch keine Begründung angegeben.','尚未注明这条关联的依据。'],
  route:['Порядок чтения','Reading order','Orden de lectura','Lesereihenfolge','阅读顺序'],
  routeNote:['Эти узлы идут друг за другом в маршруте','These nodes are consecutive on the route','Estos nodos son consecutivos en el recorrido','Diese Knoten folgen aufeinander im Lesepfad','这两个节点在阅读路径中相邻'],
  register:['По реестру','Registry','Registro','Register','名录'],
  region:['В реестре этот узел отнесён к указанному региону.','The register assigns this node to the region shown.','El registro asigna este nodo a la región indicada.','Das Register ordnet diesen Knoten der gezeigten Region zu.','名录将此节点归入所示地区。'],
  rows:['Записи об этом лице в реестре узла','Entries for this person in the node’s register','Entradas de esta persona en el registro del nodo','Einträge zu dieser Person im Knotenregister','此人在该节点名录中的条目'],
  comparison:['Сопоставление','Comparison','Comparación','Gegenüberstellung','对照'],
  review:['Из разбора связи','From the review','Del análisis de la relación','Aus der Prüfung','审读意见'],
  reading:['Прочтение','Reading','Lectura','Lesart','解读'],
  both:['В обоих прочтениях','In both readings','En ambas lecturas','In beiden Lesarten','两种解读均引用'],
  only:['Только в этом прочтении','Only in this reading','Solo en esta lectura','Nur in dieser Lesart','仅此解读引用'],
  same:['То же место, другие слова','Same passage, different words','Mismo pasaje, otras palabras','Gleiche Stelle, andere Worte','同处不同措辞'],
  ground:['Опора','Ground','Fundamento','Beleg','依据'],
  voices:['В отрывке','In this passage','En el pasaje','In der Passage','本段中'],
  copyPlace:['Скопировать ссылку на это место','Copy link to this passage','Copiar enlace a este pasaje','Link zu dieser Stelle kopieren','复制段落链接'],
  think:['Записать мысль об этом месте','Write a thought on this passage','Anotar una idea sobre este pasaje','Gedanken zur Stelle festhalten','记录对此段的想法'],
  ask:['Добавить оригинал к вопросу для агента','Add the original to the agent question','Añadir el original a la pregunta para el agente','Original zur Frage an den Agenten hinzufügen','将原文加入智能体问题'],
  omitted:['В этом переводе отрывок пропущен. Показан оригинал.','This translation omits the passage. The original is shown.','La traducción omite este pasaje. Se muestra el original.','Die Passage fehlt in dieser Übersetzung. Angezeigt wird das Original.','此译本缺少这一段，现显示原文。'],
  partial:['В этом переводе есть только часть отрывка.','This translation contains only part of the passage.','La traducción solo contiene una parte del pasaje.','Die Passage ist nur teilweise übersetzt.','此译本只包含部分段落。'],
  uncertain:['Точные границы не установлены','Exact span uncertain','Límites imprecisos','Wortlaut nicht eindeutig zugeordnet','原文范围未确定'],
};
const languages=['ru','en','es','de','zh-Hans'];
export const readingWord=(key,locale)=>words[key][Math.max(0,languages.indexOf(resolveLocale(locale)))];

export function placeKey(cite){
  if(!cite||typeof cite!=='object'||(!cite.u&&!cite.loc))return JSON.stringify(cite);
  return JSON.stringify([cite.w,cite.c,cite.loc,cite.u,cite.s,cite.e]);
}
function uniqueBy(keyOf,groups){
  const places=new Map();
  for(const cite of groups.flat())if(cite&&typeof cite==='object'){
    const key=keyOf(cite);
    if(!places.has(key))places.set(key,cite);
  }
  return [...places.values()];
}
export const distinctPlaces=(...groups)=>uniqueBy(placeKey,groups);
// A place may be cited twice for different words. Its identity in the library
// is unchanged. Only the link's reading distinguishes the two quotations.
function focusKey(cite){
  if(cite.w!==WORK||!cite.q||Number.isInteger(cite.s)&&Number.isInteger(cite.e))return placeKey(cite);
  return JSON.stringify([placeKey(cite),cite.q.trim().replace(/\s+/g,' ')]);
}
export const readingGrounds=(...groups)=>uniqueBy(focusKey,groups);

// A saved visit and the card must agree on the exact authored words. The
// ordinal is only for display, and two matching selectors are ambiguous.
function readingSteps(cases){
  return cases.map(({places},side)=>{
    const entries=places.map(cite=>{
      const key=focusKey(cite),token=side+'-'+fingerprintOf(key).split(':')[1].padStart(8,'0');
      return {cite,key,token,side};
    });
    // The answer can cite the whole paragraph that supplies a quotation.
    // Keep its address, but count it once. Never choose between two quotes.
    const steps=entries.filter(entry=>{
      if(entry.cite.q)return true;
      const quotes=entries.filter(g=>g.cite.q&&placeKey(g.cite)===entry.key);
      if(quotes.length!==1)return true;
      quotes[0].passage=entry;
      return false;
    });
    steps.forEach((g,i)=>{
      g.i=i;
      if(g.passage){g.passage.i=i;g.passage.whole=true;}
    });
    return steps;
  });
}
function savedStep(lists,token){
  const matches=lists.flat().flatMap(g=>g.passage?[g,g.passage]:[g]).filter(g=>g.token===token);
  return matches.length===1?matches[0]:null;
}
const alignedCases=cases=>cases.every(c=>c.places.length&&c.places.every(p=>p.w===WORK&&p.c&&p.u));
export function readingVisit({places,counter},ground){
  const cases=counter?.text?[{places},counter]:[{places}];
  if(!ground||!alignedCases(cases))return null;
  const lists=readingSteps(cases),step=savedStep(lists,ground.replace(/-de$/,''));
  if(!step)return null;
  const twin=lists[1-step.side]?.[step.i];
  const sameLabel=twin?.key===step.key||!!step.cite.q&&step.cite.q===twin?.cite.q;
  return {...step,total:lists[step.side].length,original:ground.endsWith('-de'),sameLabel,label:step.side?counter.label:null};
}

const el=(tag,cls,text)=>{
  const node=document.createElement(tag);node.className=cls;
  if(text)node.textContent=text;
  return node;
};

// Keep the same aligned reader, its language switch and its exact return
// address. Longer lists load on demand, in the order supplied by the author.
function appendPlaces(parent,places,fragments,locale){
  if(!places.length)return;
  const section=el('section','ps-link-places');
  section.append(el('h3','ps-reading-label',readingWord('check',locale)+' · '+places.length));
  for(const cite of places.slice(0,2))section.append(fragments.fragment(cite));
  if(places.length>2){
    const rest=el('details','ps-link-more');
    rest.append(el('summary','',readingWord('more',locale)+' · '+(places.length-2)));
    rest.addEventListener('toggle',()=>{
      if(rest.open&&rest.childElementCount===1)for(const cite of places.slice(2))rest.append(fragments.fragment(cite));
    });
    section.append(rest);
  }
  parent.append(section);
}

// On the aligned text, follow one argument at a time. A switch at a shared
// quotation keeps that quotation in view. Other steps keep their own place.
function followGrounds(box,cases,fragments,locale,link){
  const word=key=>readingWord(key,locale);
  const section=el('section','ps-link-places ps-grounded');
  const steps=el('nav','ps-ground-steps'),meta=el('div','ps-ground-meta'),body=el('div','ps-ground-body');
  steps.setAttribute('aria-label',word('check'));
  meta.setAttribute('aria-live','polite');
  section.append(steps,meta,body);box.append(section);
  const lists=readingSteps(cases);
  const chosen=lists.map(list=>list[0]);
  const sameClaim=cases.length===2&&cases[1].text===cases[0].text;
  const common=word(sameClaim?'sharedSource':'both');
  const matches=(a,b)=>a.key===b.key||a.position&&a.position===b.position;
  const sameWords=(a,b)=>a.cite.q&&a.cite.c===b.cite.c&&a.cite.q===b.cite.q;
  const repeated=lists[1]?lists.flat().filter(step=>
    lists[1-step.side].some(g=>g.key!==step.key&&sameWords(step,g))):[];
  let side,active,original=false;
  function role(ground){
    const others=lists[1-side];
    if(!others?.length)return '';
    if(others.some(g=>matches(g,ground)))return common;
    if(others.some(g=>sameWords(g,ground)&&(!g.position||!ground.position)))return '';
    return others.some(g=>placeKey(g.cite)===placeKey(ground.cite))?word('same'):word(sameClaim?'onlyHere':'only');
  }
  function describe(g){
    const label=role(g);
    const name=[word('ground')+' '+(g.i+1)+' / '+lists[side].length,g.cite.c,label,g.cite.q].filter(Boolean).join(' · ');
    g.button.setAttribute('aria-label',name);g.button.title=name;
    if(label===common)g.button.dataset.shared='';
    return label;
  }
  // A chapter can arrive after a different step was selected. Compare all
  // its matching phrases by position before updating the visible buttons.
  function align(chapter){
    let changed=false;
    for(const g of repeated){
      if(g.position||g.cite.c!==chapter.key)continue;
      const exact=locateQuotation(g.cite,chapter),range=exact&&rangeOf(exact,chapter);
      if(range){g.position=JSON.stringify([g.cite.c,range]);changed=true;}
    }
    if(changed)for(const g of lists[side])if(g.cite.c===chapter.key)describe(g);
  }
  function focus(ground,reveal='words'){
    const list=lists[side],{i}=ground,step=list[i];
    chosen[side]=ground;
    for(const g of list)g.button.setAttribute('aria-pressed',String(g===step));
    const label=el('span','ps-ground-role',role(step));
    const address=el('span','ps-ground-address',ground.cite.c);
    meta.replaceChildren(address,label);
    const places=list.map(g=>(g===step?ground:g).cite);
    const point={side,i,reveal,cite:ground.cite,claim:cases[side].text,places,original,within:ground.whole?step.cite:null,
      id:link.id,title:link.title,label:cases[side].label||word(side?'counter':'why'),
      alternative:sameClaim?'':cases[1-side]?.text,limit:side?'':link.limit,
      returnTo(index){if(point===active&&list[index]&&i!==index)focus(list[index]);},
      togglePassage:step.passage?()=>{if(point===active)focus(ground.whole?step:step.passage,'context');}:null,
      token:ground.token,
      resolved(cite,chapter){
        align(chapter);
        if(active!==point)return;
        point.cite=cite;
        if(step.position)label.textContent=role(step);
        address.textContent=passageAddress(cite,chapter);
        const {voice,stars,terms}=link.context(cite,chapter);
        if(voice)meta.append(el('span','ps-ground-voice',word('voices')+' · '+voice));
        if(terms)meta.append(el('span','ps-ground-terms',terms));
        link.point?.(point,stars);
      },
      swap(value){point.original=original=value;link.change?.(point);}
    };
    active=point;
    body.replaceChildren(fragments.fragment(point.cite,{ground:point}));
    if(reveal)link.change?.(point);
  }
  function select(at,notify){
    const list=lists[at];
    if(side!==at&&active){
      const previous=lists[side][chosen[side].i];
      const same=list.find(g=>matches(g,previous));
      if(same)chosen[at]=same;
      else{
        // If this reading quotes other words of the same passage, show
        // them directly. Several possible matches need the reader's choice.
        const beside=list.filter(g=>placeKey(g.cite)===placeKey(previous.cite));
        if(beside.length===1)chosen[at]=beside[0];
        else if(sameClaim&&!beside.length){
          const chapter=list.filter(g=>g.cite.c===previous.cite.c);
          if(chapter.length===1)chosen[at]=chapter[0];
        }
      }
    }
    side=at;
    steps.replaceChildren();
    let group;
    list.forEach((ground,i)=>{
      const {cite}=ground,prev=list[i-1]?.cite;
      if(!prev||prev.c!==cite.c){
        group=el('div','ps-ground-group');
        group.append(el('span','',cite.c));steps.append(group);
      }
      const button=el('button','ps-ground-step',String(i+1));button.type='button';
      ground.button=button;
      describe(ground);
      button.addEventListener('click',()=>{
        if(chosen[side]!==ground)focus(ground);
        else{active.reveal='words';link.reveal?.(active);link.change?.(active);}
      });
      group.append(button);
    });
    steps.hidden=list.length===1;
    focus(chosen[side],notify?'claim':null);
  }
  return {select,get current(){return active;},restore(saved,choose){
    const step=savedStep(lists,saved?.token);
    if(!step)return false;
    if(active?.token!==saved.token||original!==!!saved.original){
      chosen[step.side]=step;original=!!saved.original;
      active=null;choose(step.side,false);
    }
    if(saved.reveal){active.reveal=saved.reveal==='layout'?'layout':'words';link.reveal?.(active);}
    return true;
  },snapshot(){return {token:active.token,original};}};
}

export function appendReading(parent,{reason,places=[],counter,path,review,title,onChoose,link},fragments,locale){
  if(!reason&&!places.length&&!counter&&!path)return;
  const box=el('section','ps-link-reading');
  const main=el('div','ps-reading-case');
  const heading=title||readingWord('why',locale);
  if(reason)main.append(el('p','ps-reading-claim',reason));
  const cases=[{text:reason,places}];
  if(counter?.text)cases.push(counter);
  const aligned=link&&alignedCases(cases);
  const notes=aligned?el('div','ps-ground-notes'):main;
  if(review){
    const note=el('details','ps-link-review');
    note.append(el('summary','',readingWord('review',locale)),el('p','ps-card-evidence',review));
    notes.append(note);
  }
  if(path)notes.append(path);
  if(!aligned)appendPlaces(main,places,fragments,locale);
  let reader,choose=()=>reader?.select(0,false);
  if(counter?.text){
    const options=el('div','ps-reading-options'),other=el('div','ps-reading-case');
    const language=counter.lang&&counter.lang!==resolveLocale(locale)?' · '+counter.lang.toUpperCase():'';
    const buttons=[heading,(counter.label||readingWord('counter',locale))+language].map(label=>el('button','',label));
    const claim=el('p','ps-reading-claim',counter.text);
    if(counter.lang)claim.lang=counter.lang;
    other.append(claim);
    choose=(at,notify=true)=>{
      main.hidden=at!==0;other.hidden=at!==1;
      notes.hidden=at!==0;
      onChoose?.(at===1?counter.places:places);
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(at===i)));
      if(reader)reader.select(at,notify);
      else if(at===1&&other.childElementCount===1)appendPlaces(other,counter.places,fragments,locale);
    };
    buttons.forEach((button,i)=>{button.type='button';button.addEventListener('click',()=>{if(reader?.current.side!==i)choose(i);});options.append(button);});
    box.append(options,main,other);
  }else{
    if(reason)box.append(el('h3','ps-reading-label',heading));
    box.append(main);
  }
  if(aligned){
    reader=followGrounds(box,cases,fragments,locale,link);
    box.append(notes);
  }
  choose(0,false);
  parent.append(box);
  if(reader)return {get current(){return reader.current;},snapshot:reader.snapshot,restore:saved=>reader.restore(saved,choose)};
}
