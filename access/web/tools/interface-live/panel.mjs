// The interface journal on the live page (TOS-D-0090): what the agent changed in how the Tree is shown, newest
// first, with «Откатить» (take back the newest change) and «Вернуть сюда» (return the interface to that point).
// Only the live server (vite-plugin.mjs) adds this script to a page. Ctrl+Alt+Z takes back the newest change.
const API='/__interface/v1/';
const ru=/^ru\b/i.test(document.documentElement.lang||'')||/^ru\b/i.test(navigator.language||'');
const t=(r,e)=>ru?r:e;

const host=document.createElement('tos-interface-live');
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
:host{all:initial;position:fixed;left:12px;bottom:12px;z-index:2147483000;font:13px/1.4 system-ui,sans-serif;color:#e8eefc}
button{font:inherit;color:inherit;cursor:pointer}
.toggle{display:flex;gap:6px;align-items:center;background:#0d1626ee;border:1px solid #3a4d73;border-radius:999px;padding:6px 12px;box-shadow:0 4px 16px #0008}
.toggle b{background:#3a4d73;border-radius:999px;padding:0 7px;font-weight:600}
.toggle i{width:8px;height:8px;border-radius:50%;background:#f2b84b;display:none}
.toggle.pending i{display:inline-block}
.panel{display:none;position:absolute;left:0;bottom:44px;width:min(380px,calc(100vw - 24px));max-height:min(70vh,560px);overflow:auto;background:#0d1626f7;border:1px solid #3a4d73;border-radius:12px;padding:12px;box-shadow:0 8px 32px #000a}
:host([open]) .panel{display:block}
h2{margin:0 0 4px;font-size:14px}
.note{margin:0 0 10px;color:#9fb0d0;font-size:12px}
.pending{color:#f2b84b;font-size:12px;margin:0 0 8px}
.undo{width:100%;padding:8px;border-radius:8px;border:1px solid #5b7bc0;background:#1d3160;margin-bottom:10px}
.undo:disabled{opacity:.5;cursor:default}
ol{list-style:none;margin:0;padding:0}
li{display:grid;grid-template-columns:1fr auto;gap:2px 8px;padding:7px 0;border-top:1px solid #23314d}
li .said{overflow-wrap:anywhere}
li.rollback .said{color:#9fb0d0}
li .meta{grid-column:1;color:#7f8fb0;font-size:11px}
li button{grid-row:1/3;grid-column:2;align-self:center;padding:4px 8px;border-radius:6px;border:1px solid #3a4d73;background:transparent;font-size:12px}
li.current button{visibility:hidden}
.error{color:#ff8a8a;font-size:12px;margin:6px 0 0}
</style>
<button class="toggle" part="toggle" aria-expanded="false"><i></i>${t('Интерфейс','Interface')} <b>0</b></button>
<section class="panel" role="dialog" aria-label="${t('Правки интерфейса','Interface changes')}">
  <h2>${t('Правки интерфейса','Interface changes')}</h2>
  <p class="note">${t('Только вид: данные Древа здесь не меняются. Каждая правка — локальный коммит, откат тоже.','View only: the Tree’s data never changes here. Each change is a local commit, and so is a rollback.')}</p>
  <p class="pending" hidden></p>
  <button class="undo" disabled>⟲ ${t('Откатить последнюю правку','Take back the last change')}</button>
  <ol></ol>
  <p class="error" hidden></p>
</section>`;
document.body.append(host);

const $=selector=>root.querySelector(selector);
const toggle=$('.toggle'),list=$('ol'),undoButton=$('.undo'),pendingLine=$('.pending'),errorLine=$('.error');
toggle.addEventListener('click',()=>{const open=!host.hasAttribute('open');host.toggleAttribute('open',open);toggle.setAttribute('aria-expanded',String(open));});

const time=at=>{const d=new Date(at);return Number.isNaN(+d)?'':d.toLocaleString(ru?'ru':undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});};
const files=n=>ru?`${n} ${n%10===1&&n%100!==11?'файл':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'файла':'файлов'}`:`${n} file${n===1?'':'s'}`;

function row({said,at,kind,files:touched=[],sha,current=false,origin=false}){
  const item=document.createElement('li');
  item.className=`${kind??''}${current?' current':''}`;
  const text=document.createElement('span');text.className='said';
  text.textContent=origin?t('Исходный вид (до первой правки)','The original view (before the first change)'):`${kind==='rollback'?'⟲ ':''}${said}`;
  const meta=document.createElement('span');meta.className='meta';
  meta.textContent=origin?sha.slice(0,9):`${time(at)} · ${files(touched.length)} · ${sha.slice(0,7)}`;
  const back=document.createElement('button');back.textContent=t('Вернуть сюда','Return here');
  back.title=t('Вернуть интерфейс к виду сразу после этой правки','Return the interface to how it was right after this change');
  back.addEventListener('click',()=>act('restore',{to:sha}));
  item.append(text,meta,back);
  return item;
}

function render(view){
  const {changes,pending,origin}=view;
  toggle.querySelector('b').textContent=String(changes.length);
  toggle.classList.toggle('pending',pending.length>0);
  pendingLine.hidden=!pending.length;
  pendingLine.textContent=t(`Агент сейчас правит: ${files(pending.length)} ещё не зафиксировано`,`An agent is changing ${files(pending.length)}, not committed yet`);
  undoButton.disabled=!changes.length&&!pending.length;
  list.replaceChildren(...changes.map((change,index)=>row({...change,current:index===0&&!pending.length})),
    ...(origin?[row({sha:origin,origin:true})]:[]));
}

let busy=false;
async function refresh(){
  try{const response=await fetch(`${API}changes`,{cache:'no-store'});if(response.ok)render(await response.json());}catch{}
}
async function act(name,body={}){
  if(busy)return;busy=true;errorLine.hidden=true;undoButton.disabled=true;
  try{
    const response=await fetch(`${API}${name}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const value=await response.json().catch(()=>({}));
    if(!response.ok){errorLine.hidden=false;errorLine.textContent=value.error==='undo_conflict'?t('Эту правку нельзя снять отдельно: её файлы потом менялись. Верни вид к точке.','This change cannot be taken back alone: its files changed later. Return to a point instead.'):(value.message??value.error??String(response.status));}
    else render(value.view);
  }finally{busy=false;}
}
undoButton.addEventListener('click',()=>act('undo'));
addEventListener('keydown',event=>{if(event.ctrlKey&&event.altKey&&event.code==='KeyZ'){event.preventDefault();act('undo');}});

import.meta.hot?.on('tos-interface:changed',refresh);
refresh();
