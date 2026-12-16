// The two postcards are reduced plates of the real scene. Switching the landscape leaves the camera and theme alone.
import {skyField,releaseSky} from './world-sky.mjs';
import * as lake from './world-lake.mjs';
import {ledge} from './world-summit.mjs';
import {almanac} from './world-almanac.mjs';
import {skyMap} from './world-orbit.mjs';
import './world-settings.css';

const labels={
  ru:['Горная вершина','Озеро','Пейзаж','Назад','Вперёд','Закрыть'],
  en:['Mountain peak','Lake','Landscape','Previous','Next','Close'],
  es:['Cumbre','Lago','Paisaje','Anterior','Siguiente','Cerrar'],
  de:['Berggipfel','See','Landschaft','Zurück','Weiter','Schließen'],
  'zh-Hans':['山巅','湖泊','景观','上一个','下一个','关闭'],
};
const make=(tag,cls,text)=>{
  const el=document.createElement(tag);el.className=cls;
  if(text)el.textContent=text;
  return el;
};
function preview(card,summit){
  if(card.firstChild)releaseSky(card.firstChild);
  const day=document.documentElement.dataset.siteTheme==='noon';
  const sky=skyField({width:540,height:222},day,1,147,summit?null:lake);
  const {node}=sky,paint=skyMap(sky);
  if(summit){
    const stone=document.createElement('canvas');stone.width=540;stone.height=222;
    const ctx=stone.getContext('2d',{willReadFrequently:true});
    ctx.translate(216,155);ctx.scale(.58,.58);ledge(ctx,day);node.append(stone);
  }
  card.replaceChildren(node);return paint;
}

export function showSettings(words,locale,theme,clock,landscape,change){
  if(document.querySelector('.world-settings'))return;
  const copy=labels[locale]??labels.en,ids=['summit','lake'];
  const dialog=make('dialog','world-settings'),heading=make('h2','',words.settings);
  dialog.setAttribute('aria-label',words.settings);
  const close=make('button','view-close','×');close.setAttribute('aria-label',copy[5]);
  const row=make('label','view-theme',words.theme);row.append(theme);
  const view=make('section','view-slides'),track=make('div','view-track'),list=make('div','view-choices');
  view.setAttribute('aria-label',copy[2]);view.append(track);
  const prev=make('button','view-prev','‹'),next=make('button','view-next','›');
  prev.setAttribute('aria-label',copy[3]);next.setAttribute('aria-label',copy[4]);
  list.append(prev);
  let index=ids.indexOf(landscape);
  const slides=ids.map((id,i)=>{
    const btn=make('button','view-choice',copy[i]),canvas=make('div','view-card');
    canvas.setAttribute('aria-hidden','true');
    btn.onclick=()=>choose(i);list.append(btn);track.append(canvas);
    return {btn,canvas,id};
  });
  list.append(next);
  let sky;
  const draw=()=>slides.forEach(slide=>{
    slide.paint=preview(slide.canvas,slide.id==='summit');
    if(sky)slide.paint(sky);
  });
  function choose(i){
    const value=(i+ids.length)%ids.length;
    if(index!==value)change(ids[value]);
    index=value;
    if(sky)slides[index].paint(sky);
    track.style.transform='translateX('+(-100*index)+'%)';
    slides.forEach(({btn},j)=>btn.setAttribute('aria-pressed',String(j===index)));
  }
  prev.onclick=()=>choose(index-1);next.onclick=()=>choose(index+1);
  let start;
  view.onpointerdown=e=>{start=e.clientX;view.setPointerCapture?.(e.pointerId);};
  view.onpointerup=e=>{const dx=e.clientX-start;if(Math.abs(dx)>view.clientWidth*.11)choose(index-Math.sign(dx));};
  dialog.onkeydown=e=>{
    if(!e.target.closest('input,select,form')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){
      e.preventDefault();choose(index+(e.key==='ArrowRight'?1:-1));
      if(list.contains(e.target))slides[index].btn.focus();
    }
    e.stopPropagation();
  };
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
  };
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>{
    dispose?.();window.removeEventListener('site-theme',draw);
    // This select lives across visits. Detach it so it cannot keep two rendered postcards alive.
    for(const {canvas} of slides)releaseSky(canvas.firstChild);
    theme.remove();dialog.remove();
  };
  dialog.append(heading,close,view,list,row);
  choose(index);draw();window.addEventListener('site-theme',draw);
  const dispose=clock&&almanac(dialog,locale,clock,make,value=>{
    sky=value;slides[index].paint(sky);
  });
  document.body.append(dialog);dialog.showModal();
}
