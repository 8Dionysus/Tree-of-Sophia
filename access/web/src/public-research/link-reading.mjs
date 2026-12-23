// The argument, its places, and a competing reading belong to the link.
// A neighbouring node's quotations do not establish a relation by themselves.
import {resolveLocale} from './locale.mjs';

const words={
  why:['Почему связаны','Why they are linked','Por qué se relacionan','Warum sie zusammenhängen','关联缘由'],
  counter:['Другое прочтение','Another reading','Otra lectura','Andere Lesart','另一种解读'],
  check:['Проверить по тексту','Check the text','Comprobar en el texto','Am Text prüfen','核对原文'],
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
};
const languages=['ru','en','es','de','zh-Hans'];
export const readingWord=(key,locale)=>words[key][Math.max(0,languages.indexOf(resolveLocale(locale)))];

export function placeKey(cite){
  if(!cite||typeof cite!=='object'||(!cite.u&&!cite.loc))return JSON.stringify(cite);
  return JSON.stringify([cite.w,cite.c,cite.loc,cite.u,cite.s,cite.e]);
}
export function distinctPlaces(...groups){
  const places=new Map();
  for(const cite of groups.flat())if(cite&&typeof cite==='object'){
    const key=placeKey(cite);
    if(!places.has(key))places.set(key,cite);
  }
  return [...places.values()];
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

// Only the selected reading supplies the passages below it. Keep opened
// fragments mounted so switching readings preserves the reader's language.
export function appendReading(parent,{reason,places=[],counter,path,review,title,onChoose},fragments,locale){
  if(!reason&&!places.length&&!counter&&!path)return;
  const box=el('section','ps-link-reading');
  const main=el('div','ps-reading-case');
  const heading=title||readingWord('why',locale);
  if(reason)main.append(el('p','ps-reading-claim',reason));
  if(review){
    const note=el('details','ps-link-review');
    note.append(el('summary','',readingWord('review',locale)),el('p','ps-card-evidence',review));
    main.append(note);
  }
  if(path)main.append(path);
  appendPlaces(main,places,fragments,locale);
  if(counter?.text){
    const options=el('div','ps-reading-options'),other=el('div','ps-reading-case');
    const language=counter.lang&&counter.lang!==resolveLocale(locale)?' · '+counter.lang.toUpperCase():'';
    const buttons=[heading,readingWord('counter',locale)+language].map(label=>el('button','',label));
    const claim=el('p','ps-reading-claim',counter.text);
    if(counter.lang)claim.lang=counter.lang;
    other.append(claim);
    function choose(at){
      main.hidden=at!==0;other.hidden=at!==1;
      onChoose?.(at===1?counter.places:places);
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(at===i)));
      if(at===1&&other.childElementCount===1)appendPlaces(other,counter.places,fragments,locale);
    }
    buttons.forEach((button,i)=>{button.type='button';button.addEventListener('click',()=>choose(i));options.append(button);});
    choose(0);box.append(options,main,other);
  }else{
    if(reason)box.append(el('h3','ps-reading-label',heading));
    box.append(main);
  }
  parent.append(box);
}
