// The operator's mode: a clean frame for a recording of the agent at work (TOS-D-0096).
//
// Two forms, both needed:
//  · soft — the stand keeps its interface, and before each gesture the agent's hand puts away what is in the way: the
//    controls card, an open menu or palette, and a card or a list of results that covers the point it reaches for. It
//    does so as a person does, with a click on the layer's own close or with Escape, so a recording shows why it went.
//  · full — the frame keeps only what a recording is about: the space, its title, the open card or reading, the review
//    sheet and the agent's hand. The bars, the rails, the map's tools, the legend and the hints fade out, and the space
//    takes the room they leave.
//
// Alt+O turns the modes in a ring (off → soft → full → off), Alt+Shift+O the other way; `?operator=full` (or soft)
// opens a stand already in that mode; an agent sets it with tos.space.operator. The mode belongs to this visit.

import './operator-mode.css';
import {localeText} from './locale.mjs';

export const OPERATOR_MODES=Object.freeze(['off','soft','full']);
export const OPERATOR_CHORD=Object.freeze({code:'KeyO',alt:true,label:'Alt+O',back:'Alt+Shift+O'});

/** What leaves the frame in the full mode. The space, its title, the card, the reading, the review sheet and the hand stay. */
export const OPERATOR_CHROME=Object.freeze(['#research-bar','.ps-lens-rail','.ps-map-tools','.ps-controls','.ps-relations','.ps-footer','.ps-column-tab','.ps-hint','.rb-menu','.al-tray','.al-toast']);

/**
 * The layers the soft mode puts away. `always`: whenever the hand acts; otherwise only when the layer covers the point
 * the hand reaches for. A modal layer comes first: while it is open nothing behind it takes a click. `close`: a selector of the layer's own close inside it, the word Escape, or a selector outside it.
 */
export const OPERATOR_LAYERS=Object.freeze([
  {id:'palette',kind:'menu',selector:'dialog.al-palette[open]',close:'Escape',always:true},
  {id:'capabilities',kind:'menu',selector:'dialog.al-capabilities[open]',close:'Escape',always:true},
  {id:'settings',kind:'menu',selector:'dialog.al-settings[open]',close:'Escape',always:true},
  {id:'more',kind:'menu',selector:'.rb-menu',close:'outside:.rb-more',always:true},
  {id:'controls',kind:'hint',selector:'.ps-controls',close:'.ps-controls-close',always:true},
  {id:'results',kind:'results',selector:'.ps-search-results',close:'Escape',always:false},
  // The card's close carries data-layer-close (public-space.mjs), whatever language names it.
  {id:'card',kind:'card',selector:'.ps-panel',close:'[data-layer-close]',always:false},
]);

const WORDS={
  ru:{off:'Обычный вид',soft:'Операторский режим: агент сам убирает лишнее',full:'Операторский режим: чистый кадр',next:'Alt+O — дальше'},
  en:{off:'Usual view',soft:"Operator mode: the agent puts away what's in the way",full:'Operator mode: a clean frame',next:'Alt+O — next'},
};

/** The mode after `mode` in the ring, forward (1) or back (-1). */
export function nextMode(mode,step=1){const at=OPERATOR_MODES.indexOf(mode);return OPERATOR_MODES[((at<0?0:at)+step+OPERATOR_MODES.length*2)%OPERATOR_MODES.length];}
/** The mode a page address asks for (`?operator=full`), or null. */
export function modeFromAddress(search=''){try{const value=new URLSearchParams(search).get('operator');return OPERATOR_MODES.includes(value)?value:null;}catch{return null;}}
const inside=(box,point,margin=8)=>!!point&&point.x>=box.left-margin&&point.x<=box.right+margin&&point.y>=box.top-margin&&point.y<=box.bottom+margin;
/** Which found layers the soft mode puts away before a gesture at `around` (a window point, or null for a gesture anywhere). */
export function layersInTheWay(found,around=null){return found.filter(layer=>layer.always||inside(layer.box,around));}

/**
 * The operator's mode on one page. `sky()` is the stand's sky (it is told when the space gains room); `hand()` the
 * agent's hand that puts layers away in the soft mode.
 */
export function createOperatorMode({doc=document,sky=()=>null,hand=()=>null,locale=()=>doc.documentElement.lang||'ru',start=null}={}){
  const root=doc.documentElement,win=doc.defaultView??globalThis;
  let mode='off',clearTimer=0,noteTimer=0,note=null;
  const listeners=new Set();
  const visible=node=>{if(!node||node.hidden||node.closest('[hidden]'))return false;const style=win.getComputedStyle(node);if(style.display==='none'||style.visibility==='hidden'||(style.opacity!==''&&Number(style.opacity)===0))return false;const box=node.getBoundingClientRect();return box.width>0&&box.height>0;};
  const reduced=()=>!!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const words=()=>{const language=String(locale());if(language.startsWith('ru'))return WORDS.ru;return Object.fromEntries(Object.entries(WORDS.en).map(([key,text])=>[key,localeText(text,language)]));};
  // The space takes the room the chrome left (or gives it back): the sky measures its free area again.
  const reflow=()=>{try{sky()?.refresh?.();}catch{}win.dispatchEvent(new win.Event('tos-sky-obstacles'));win.dispatchEvent(new win.Event('resize'));};
  /** What the full mode keeps out of the frame now, by selector. */
  const hidden=()=>mode==='full'?OPERATOR_CHROME.filter(selector=>doc.querySelector(selector)):[];
  function apply(){
    clearTimeout(clearTimer);
    root.dataset.operator=mode;root.dataset.tosOperator=mode;
    if(mode==='full'){
      // The chrome fades, and once it has faded it leaves the layout, so the free area grows to the window.
      clearTimer=setTimeout(()=>{if(mode!=='full')return;root.dataset.operatorClear='';reflow();},reduced()?0:340);
    }else if('operatorClear' in root.dataset){
      // Back into the layout first, then the fade in on the next frame.
      delete root.dataset.operatorClear;root.dataset.operator='full';reflow();
      win.requestAnimationFrame(()=>win.requestAnimationFrame(()=>{root.dataset.operator=mode;}));
    }
  }
  // A person who turns the mode sees its name for a moment; an agent's turn leaves the frame as it is.
  function say(text){
    note??=Object.assign(doc.createElement('p'),{className:'operator-note'});note.setAttribute('role','status');if(!note.isConnected)doc.body.append(note);
    note.textContent=text;note.dataset.shown='';clearTimeout(noteTimer);noteTimer=setTimeout(()=>{delete note.dataset.shown;},1700);
  }
  function set(next,{by='agent'}={}){
    if(!OPERATOR_MODES.includes(next))throw new TypeError('The operator mode is off, soft or full');
    if(next!==mode){mode=next;apply();for(const listen of listeners)listen(mode);}
    if(by==='person'){const w=words();say(`${w[mode]} · ${w.next}`);}
    return state();
  }
  /** The layers on screen now that the soft mode would put away, each with its box and its close (window pixels). */
  function clutter({around=null}={}){
    const found=[];
    for(const layer of OPERATOR_LAYERS){
      for(const node of doc.querySelectorAll(layer.selector)){
        if(!visible(node))continue;
        const box=node.getBoundingClientRect(),closer=closerOf(layer,node);
        found.push({id:layer.id,kind:layer.kind,always:layer.always,box:{left:Math.round(box.left),top:Math.round(box.top),right:Math.round(box.right),bottom:Math.round(box.bottom)},
          close:closer?{x:Math.round(closer.box.left+closer.box.width/2),y:Math.round(closer.box.top+closer.box.height/2),width:Math.round(Math.min(closer.box.width,closer.box.height))}:layer.close==='Escape'?'Escape':null,node});
      }
    }
    return {found,inTheWay:layersInTheWay(found,around)};
  }
  function closerOf(layer,node){
    const rule=layer.close;let button=null;
    if(rule==='Escape')return null;
    if(rule.startsWith('label:')){const names=rule.slice(6).split('|');button=[...node.querySelectorAll('button')].find(item=>visible(item)&&names.includes(String(item.getAttribute('aria-label')??item.textContent).trim().toLocaleLowerCase()));}
    else if(rule.startsWith('outside:'))button=doc.querySelector(rule.slice(8));
    else button=node.querySelector(rule);
    return button&&visible(button)?{button,box:button.getBoundingClientRect()}:null;
  }
  /**
   * Put away, with the agent's hand, what is in the way of a gesture at `around`: a click on each layer's close, or
   * Escape where a layer closes by it. A layer the hand cannot close is left and named.
   */
  async function tidy({around=null}={}){
    const body=hand(),closed=[],left=[];
    for(const layer of clutter({around}).inTheWay){
      if(!layer.node.isConnected||!visible(layer.node))continue;
      if(!body){left.push(layer.id);continue;}
      if(layer.close&&typeof layer.close==='object'){await body.moveTo({x:layer.close.x,y:layer.close.y},{width:Math.max(10,layer.close.width)});await body.click();}
      else if(layer.close==='Escape'){
        await body.press('Escape');
        // A modal dialog closes on a person's Escape by the browser itself, which a dispatched key does not reach: the
        // dialog is closed as that Escape would close it.
        if(layer.node.open&&typeof layer.node.close==='function'){layer.node.dispatchEvent(new win.Event('cancel',{cancelable:true}));if(layer.node.open)layer.node.close();}
      }
      else{left.push(layer.id);continue;}
      await new Promise(resolve=>win.requestAnimationFrame(()=>resolve()));
      (visible(layer.node)?left:closed).push(layer.id);
    }
    return {closed,left};
  }
  function state(){const view=clutter();return {mode,hidden:hidden(),clutter:view.found.map(({id,kind,always,box,close})=>({id,kind,always,box,close}))};}
  // Alt+O works everywhere, also while a field has the keyboard, as the application's other Alt chords do.
  const keydown=event=>{
    if(!event.altKey||event.ctrlKey||event.metaKey||event.code!==OPERATOR_CHORD.code||event.repeat)return;
    event.preventDefault();set(nextMode(mode,event.shiftKey?-1:1),{by:event.tosAgent?'agent':'person'});
  };
  doc.addEventListener('keydown',keydown);
  // The key registry (tos.keys.map) offers Alt+O only where this mode is on the page.
  root.dataset.tosOperator=mode;
  if(start&&start!=='off')set(start);
  return {
    mode:()=>mode,set,cycle:(step=1,options)=>set(nextMode(mode,step),options),state,clutter,tidy,
    onChange(listen){listeners.add(listen);return()=>listeners.delete(listen);},
    dispose(){doc.removeEventListener('keydown',keydown);clearTimeout(clearTimer);clearTimeout(noteTimer);note?.remove();delete root.dataset.operator;delete root.dataset.operatorClear;delete root.dataset.tosOperator;listeners.clear();},
  };
}
