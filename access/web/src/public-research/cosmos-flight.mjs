import {viewGestures,touchControls} from '../view-gestures.mjs';
import {arrive} from './flight-landing.mjs';
import {score} from './flight-music.mjs';
import './cosmos-flight.css';

const copy={
  ru:['Вселенная','Остановить полёт','Продолжить полёт','Музыка полёта','К карте','Отдалить','Весь вид','Приблизить','Снимок Уэбба','Композиция Древа'],
  en:['Universe','Pause flight','Resume flight','Flight music','Go to map','Zoom out','Fit view','Zoom in','Webb image','Tree composition'],
  es:['Universo','Pausar vuelo','Continuar vuelo','Música del vuelo','Ir al mapa','Alejar','Encuadrar','Acercar','Imagen del Webb','Composición del Árbol'],
  de:['Universum','Flug anhalten','Flug fortsetzen','Flugmusik','Zur Karte','Verkleinern','Einpassen','Vergrößern','Webb-Aufnahme','Baumansicht'],
  'zh-Hans':['宇宙','暂停飞行','继续飞行','飞行音乐','进入地图','缩小','适合窗口','放大','韦布图像','智慧之树']
};
const icons={
  pause:'M8 5V19 M16 5V19',play:'M7 4L20 12 7 20Z',
  music:'M8 17V6L19 3V14 M8 17a3 2.4 0 1 1-6 1a3 2.4 0 1 1 6-1 M19 14a3 2.4 0 1 1-6 1a3 2.4 0 1 1 6-1',
  map:'M4 12H20 M13 5L20 12 13 19',out:'M5 12H19',in:'M5 12H19 M12 5V19',
  fit:'M9 4H4V9 M15 4H20V9 M4 15V20H9 M20 15V20H15 M11 12H13',
  plate:'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0 M12 1V23 M2.5 6.5L21.5 17.5 M2.5 17.5L21.5 6.5'
};
const unit=(a,b,x)=>Math.max(a,Math.min(b,x));
const svg='http://www.w3.org/2000/svg';

export function mountFlight({host,deep,stand,locale,inspect,still,seeds,advance,hold,sound}){
  const words=copy[locale]??copy.en,events=new AbortController();
  const listen=(node,type,handler,options={})=>node.addEventListener(type,handler,{...options,signal:events.signal});
  const field=host.querySelector('.cosmos-field'),focus=document.activeElement;
  const controls=document.createElement('div'),tools=document.createElement('div');
  controls.className='flight-controls';tools.className='flight-tools';tools.hidden=true;
  host.append(controls,tools);
  host.removeAttribute('aria-hidden');
  host.setAttribute('aria-label',words[0]);host.setAttribute('role','dialog');
  function label(button,name,index){
    button.title=words[index];button.setAttribute('aria-label',words[index]);
    button.firstChild.firstChild.setAttribute('d',icons[name]);
  }
  function button(parent,name,index,fn){
    const b=document.createElement('button'),symbol=document.createElementNS(svg,'svg');
    symbol.setAttribute('viewBox','0 0 24 24');symbol.setAttribute('aria-hidden','true');
    symbol.append(document.createElementNS(svg,'path'));b.type='button';b.dataset.flight=name;
    b.append(symbol);parent.append(b);label(b,name,index);
    b.onclick=e=>{e.stopPropagation();fn();};return b;
  }
  let held=false,landing,photo=false,image,scale=1,x=0,y=0;
  const pause=button(controls,'pause',1,()=>toggle(!held));
  const music=button(controls,'music',3,()=>audio.toggle(!held));
  const next=button(controls,'map',4,()=>advance());
  pause.hidden=inspect||still();
  const audio=score(stand,sound,on=>music.setAttribute('aria-pressed',String(on)));
  music.hidden=!audio.available;music.setAttribute('aria-pressed','false');
  const plate=button(tools,'plate',8,()=>photograph(!photo));
  button(tools,'out',5,()=>zoom(1/1.32));
  button(tools,'fit',6,()=>fit());
  button(tools,'in',7,()=>zoom(1.32));

  // Do not let the map land under a finger already touching a control.
  touchControls(host,'button[data-flight]',{signal:events.signal,hold:down=>{
    if(!held&&host.dataset.state==='on')hold(down);
  }});

  const storageKey='tos.cosmos.view.v1.'+stand;
  function save(){
    try{sessionStorage.setItem(storageKey,JSON.stringify({photo,scale,x:x/innerWidth,y:y/innerHeight}));}catch{}
  }
  function paint(){
    const w=innerWidth,h=innerHeight;
    // In photographic mode one unit fits the entire exposure, including the
    // outskirts cropped by the cinematic framing of the entrance.
    const factor=photo?Math.min(w/(deep.naturalWidth||w),h/(deep.naturalHeight||h)):1;
    const width=photo?(deep.naturalWidth||w)*factor:w,height=photo?(deep.naturalHeight||h)*factor:h;
    const dx=Math.max(0,(width*scale-w)/2),dy=Math.max(0,(height*scale-h)/2);
    x=unit(-dx,dx,x);y=unit(-dy,dy,y);
    host.classList.toggle('is-enlarged',scale>1.01);
    const target=photo?image:field;
    target.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
  }
  function fit(){scale=1;x=y=0;paint();}
  function photograph(show,restore=false){
    const changed=photo!==show;
    photo=show;
    if(show&&!image){
      image=deep.cloneNode();image.className='flight-plate';image.draggable=false;
      image.onerror=()=>{plate.hidden=true;photograph(false);};
      host.insertBefore(image,controls);
    }
    if(image)image.hidden=!photo;
    host.classList.toggle('is-photo',photo);
    label(plate,'plate',photo?9:8);plate.setAttribute('aria-pressed',String(photo));
    fit();
    if(changed&&!restore&&!still()&&held){
      (photo?image:field).animate([{opacity:.3},{opacity:1}],{duration:170,easing:'ease-out'});
    }
  }
  function zoom(by,cx=innerWidth/2,cy=innerHeight/2){
    if(!held)toggle(true);
    const was=scale;scale=unit(1,6,scale*by);
    x+=(cx-innerWidth/2-x)*(1-scale/was);
    y+=(cy-innerHeight/2-y)*(1-scale/was);
    paint();audio.move(2*cx/innerWidth-1,scale);
  }
  function pan(dx,dy){
    if(scale===1)zoom(1.55);
    x+=dx;y+=dy;paint();audio.move(x/innerWidth,scale);
  }
  function toggle(on){
    if(host.dataset.state!=='on'||held===on)return;
    held=on;tools.hidden=!on;
    host.classList.toggle('is-held',on);host.setAttribute('aria-modal',String(on));
    label(pause,on?'play':'pause',on?2:1);
    if(on){
      hold(true);
      if(!deep.isConnected)plate.hidden=true;
      if(inspect){
        try{
          const pose=JSON.parse(sessionStorage.getItem(storageKey));
          if(pose&&[pose.x,pose.y,pose.scale].every(Number.isFinite)){
            photograph(pose.photo===true&&!plate.hidden,true);
            scale=unit(1,6,pose.scale);x=pose.x*innerWidth;y=pose.y*innerHeight;paint();
          }
        }catch{}
      }
      (pause.hidden?next:pause).focus({preventScroll:true});
    }else{
      save();resetPointers();photograph(false);field.style.removeProperty('transform');
      hold(false);
    }
    if(host.dataset.state==='on')audio.resume(!on);
  }
  const resetPointers=viewGestures(host,{
    signal:events.signal,zoom,
    accept:e=>host.dataset.state==='on'&&!e.target.closest('button,a'),
    pan(dx,dy,pinch){
      if(pinch&&scale===1)return;
      if(!held)toggle(true);
      pan(dx,dy);
    }
  });
  listen(window,'resize',()=>{if(held)paint();});
  listen(deep,'load',()=>{if(held)paint();});
  listen(window,'pagehide',()=>{if(held)save();audio.silence();});
  listen(document,'visibilitychange',()=>document.hidden?audio.silence():audio.resume(!held));
  if(inspect)toggle(true);
  audio.start(!held&&!still());
  return {
    key(e){
      if(e.altKey||e.ctrlKey||e.metaKey||host.dataset.state!=='on')return false;
      if(e.key==='Tab'){
        const list=[...host.querySelectorAll('button,a[href]')].filter(b=>!b.closest('[hidden]'));
        const at=list.indexOf(document.activeElement);
        list[(at+(e.shiftKey?-1:1)+list.length)%list.length]?.focus({preventScroll:true});return true;
      }
      if(e.key==='Escape'){advance();return true;}
      if(e.key==='Enter'){
        if(e.target?.closest?.('.tos-cosmos button'))e.target.closest('button').click();else advance();
        return true;
      }
      if(e.key===' '){
        const focused=e.target?.closest?.('.tos-cosmos button');
        if(focused){if(!e.repeat)focused.click();return true;}
        if(e.target?.closest?.('.cosmos-credit a'))return true;
        if(!e.repeat){if(inspect||still())advance();else toggle(!held);}return true;
      }
      if(['-','+','='].includes(e.key)){zoom(e.key==='-'?1/1.32:1.32);return true;}
      if(held&&e.key==='0'){fit();return true;}
      if(held&&e.key.startsWith('Arrow')){
        pan(e.key==='ArrowLeft'?48:e.key==='ArrowRight'?-48:0,e.key==='ArrowUp'?48:e.key==='ArrowDown'?-48:0);
        return true;
      }
      return false;
    },
    land(sky){audio.land();landing=arrive(host,sky,seeds);return !!landing;},
    dispose(){
      if(held)save();
      events.abort();landing?.();audio.dispose();
      if(focus?.isConnected&&host.contains(document.activeElement))focus.focus({preventScroll:true});
    }
  };
}
