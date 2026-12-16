import './world-orbit.css';
import {seeded} from './world-grow.mjs';
import {skyAt} from './world-astronomy.mjs';
import {reference} from './world-places.mjs';

const tau=2*Math.PI,rad=Math.PI/180;
const clamp=x=>Math.min(1,Math.max(0,x));
// A small, independently movable disc. Its relief is painted once, even on a high-density screen.
function luminary(solar){
  const disc=document.createElement('canvas');
  disc.width=disc.height=440;disc.className='world-orb';
  const g=disc.getContext('2d',{willReadFrequently:true}),random=seeded(588);
  g.translate(220,220);
  const glow=g.createRadialGradient(0,0,30,0,0,220);
  glow.addColorStop(0,solar?'#fff9c7':'#cce7ff85');
  glow.addColorStop(.17,solar?'#ffef9f8c':'#9dd9ff59');
  glow.addColorStop(1,solar?'#ffde8d00':'#73a9ff00');
  g.fillStyle=glow;g.fillRect(-220,-220,440,440);
  if(solar){
    g.strokeStyle='#fff8d3';
    for(let i=0;i<124;i++){
      g.rotate(tau/124);g.globalAlpha=.04+random()*.35;
      g.lineWidth=.5+random()*2;
      g.beginPath();g.moveTo(0,43);g.lineTo(0,50+random()**5*94);g.stroke();
    }
    g.globalAlpha=1;
  }
  g.beginPath();g.arc(0,0,42,0,tau);g.fillStyle=solar?'#ffffea':'#e7f4ff';g.fill();
  if(!solar){
    g.save();g.clip();
    // Mottled highlands and maria. The moving terminator is drawn separately.
    // Keep the same seeded albedo and antialiased rim, but composite the
    // whole lunar relief in one operation instead of thousands of fills.
    const tile=document.createElement('canvas');tile.width=tile.height=85;
    const brush=tile.getContext('2d'),relief=brush.createImageData(85,85);
    const rock=Float32Array.from({length:1024},()=>random()-.5);
    const at=(x,y)=>rock[(x&31)+((y&31)<<5)];
    const noise=(x,y)=>{
      const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
      return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1));
    };
    for(let y=-42;y<=42;y++)for(let x=-42;x<=42;x++){
      const v=noise(x/13,y/13)+.5*noise(x/5,y/5)+.3*noise(x/2,y/2);
      const k=4*((y+42)*85+x+42);
      relief.data[k]=82;relief.data[k+1]=119;relief.data[k+2]=161;
      relief.data[k+3]=255*(.08+Math.max(0,v)*.57);
    }
    brush.putImageData(relief,0,0);g.drawImage(tile,-42,-42);
    g.fillStyle='#5277a1';
    for(let i=0;i<72;i++){
      const x=random()*84-42,y=random()*84-42,r=.4+random()**4*4;
      g.globalAlpha=.3;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
      g.strokeStyle='#fff';g.beginPath();g.arc(x,y,r,-1,1);g.stroke();
    }
    g.restore();
  }
  return disc;
}

let sunArt,moonArt;
function phase(g,{lit,tilt},day){
  g.clearRect(0,0,440,440);
  g.save();g.globalAlpha=.15+.85*lit;
  g.drawImage(moonArt??=luminary(false),0,0);
  g.translate(220,220);
  // The aureole fades with the phase. The sunlit part of the surface stays bright.
  g.save();g.beginPath();g.arc(0,0,42,0,tau);g.clip();g.globalAlpha=1;
  g.drawImage(moonArt,-220,-220);g.restore();
  g.rotate((tilt-90)*rad);
  // Orthographic projection of the circular terminator. Earthshine keeps a faint dark limb.
  g.globalCompositeOperation='destination-out';
  g.globalAlpha=day?1:.91;
  g.beginPath();g.arc(0,0,43,Math.PI/2,1.5*Math.PI);
  g.ellipse(0,0,Math.abs(1-2*lit)*42,43,0,-Math.PI/2,Math.PI/2,lit>.5);g.fill();
  g.globalCompositeOperation='source-over';g.globalAlpha=day?.045:.62;
  g.fillStyle=day?'#7194b6':'#061022';g.fill();
  g.restore();
}

function reflection(){
  const el=document.createElement('canvas');el.width=300;el.height=240;el.className='world-glitter';
  const g=el.getContext('2d',{willReadFrequently:true}),random=seeded(547);
  g.fillStyle='#fff7de';
  for(let i=0;i<480;i++){
    const y=random()*240,wave=(random()-.5)*(68+y*.91)*random();
    g.globalAlpha=random()*.66/(1+Math.abs(wave)*.045);
    g.fillRect(150+wave,y,random()*14,1.25);
  }
  return el;
}

// Compress the sky dome into a painting, east at left. Preserve the real order of horizon crossings.
// The local ridge masks the enlarged disc. Only the two small discs move, even when scrubbing the day.
export function skyMap({node,skyline,w,h,sea,lake,day}){
  const dome=document.createElement('div');
  dome.className='world-heavens';
  node.insertBefore(dome,node.querySelector('.world-ground'));
  const haze=document.createElement('div');
  haze.className='world-twilight';dome.append(haze);
  function body(solar){
    const disc=document.createElement('canvas'),glint=lake?reflection():null;
    disc.className='world-orb';disc.dataset.body=solar?'sun':'moon';
    const size=Math.min(w,h)*(solar?.35:.40),radius=size*42/440;
    disc.style.width=100*size/w+'%';
    dome.append(disc);
    if(glint)node.insertBefore(glint,dome);
    let signature;
    return value=>{
      const {limb,altitude,azimuth,lit,tilt}=value;
      const x=w*(.5-.409*Math.sin(azimuth*rad)*Math.cos(altitude*rad));
      if(solar){
        const light=clamp(1-Math.abs(altitude+1)/11);
        haze.hidden=light===0;
        if(light){
          haze.style.left=100*x/w+'%';haze.style.top=100*skyline[Math.round(x)]/sea+'%';
          haze.style.opacity=String(Math.sqrt(light)*(day?.85:.7));
        }
      }
      const absent=limb<=0||(!solar&&lit<.005);
      disc.hidden=absent;
      if(glint)glint.hidden=absent;
      if(absent)return;
      let edge=sea;
      for(let i=Math.floor(x-radius);i<=x+radius;i++)edge=Math.min(edge,skyline[i]);
      const up=Math.sin(clamp(limb/90)*Math.PI/2),low=1-clamp(limb/18);
      const base=(edge+radius)*low+sea*.50*(1-low);
      const y=base+(Math.max(h*.115,1.7*radius)-base)*Math.sqrt(up);
      disc.style.left=100*x/w+'%';disc.style.top=100*y/sea+'%';
      const key=solar?'sun':[Math.round(lit*500),Math.round(tilt*2)].join('/');
      if(key!==signature){
        if(!signature)disc.width=disc.height=440;
        const g=disc.getContext('2d',{willReadFrequently:true});
        if(solar)g.drawImage(sunArt??=luminary(true),0,0);
        else phase(g,value,day);
        signature=key;
      }
      // Skip the terrain mask high in the sky. Only sample the width occupied by the halo.
      if(y+size/2>sea*.27){
        let path='polygon(0 0,100% 0';
        for(let j=50;j>=0;j--){
          const i=Math.min(w,Math.max(0,Math.round(x+size*(j/50-.5))));
          path+=','+2*j+'% '+(50+100*(skyline[i]-y)/size).toFixed(2)+'%';
        }
        disc.style.clipPath=path+')';
      }else disc.style.clipPath='';
      disc.style.opacity=String(clamp(limb*1.7)*(solar?1:day?.8:1));
      if(glint){
        glint.style.left=disc.style.left;
        glint.style.opacity=String(clamp(limb/3)*(solar?1:lit*.84));
      }
    };
  }
  const sun=body(true),moon=body(false);
  return state=>{sun(state.sun);moon(state.moon);};
}

const key='tos.home.observer.v1';
export function coordinates(lat,lon){
  const pair=[lat,lon].map(v=>typeof v==='string'&&/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(v.trim())?Number(v.replace(',','.')):v);
  return pair.every((n,i)=>Number.isFinite(n)&&Math.abs(n)<=(i+1)*90)?pair.map(n=>Math.round(n*100)/100):null;
}

// One clock for both themes, both landscapes and the settings previews. No network, permission or frame loop.
export function skyClock(){
  let manual=null,stored=false,timer,preview=null,paint,report,state,zone,anchor;
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved)&&saved.length===2)manual=coordinates(...saved);
    stored=!!manual;
  }catch{}
  function update(){
    clearTimeout(timer);
    if(document.hidden)return;
    const now=Date.now(),ms=preview??now;
    const tz=preview===null?Intl.DateTimeFormat().resolvedOptions().timeZone:zone;
    if(zone!==tz||!anchor?.zone){
      zone=tz;anchor=reference(zone,new Date(now).getTimezoneOffset());
    }
    const point=manual??anchor.point;
    state={point,zone:anchor.zone,manual,stored,ms,preview,sky:skyAt(ms,point)};
    paint?.(state.sky);report?.(state);
    if(preview===null)timer=setTimeout(update,60000-now%60000);
  }
  document.addEventListener('visibilitychange',update);
  const resume=event=>{if(event.persisted)update();};
  window.addEventListener('pageshow',resume);
  update();
  return {
    attach(sky){paint=skyMap(sky);if(state)paint(state.sky);},
    inspect(fn){report=fn;preview=null;update();},
    preview(ms){preview=ms;update();},
    locate(point,remember){
      manual=point;stored=false;
      try{
        if(point&&remember){localStorage.setItem(key,JSON.stringify(point));stored=true;}
        else localStorage.removeItem(key);
      }catch{}
      update();return stored;
    },
    destroy(){
      clearTimeout(timer);paint=report=null;
      document.removeEventListener('visibilitychange',update);window.removeEventListener('pageshow',resume);
    },
  };
}
