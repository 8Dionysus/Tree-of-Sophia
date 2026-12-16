// Distant scenery, painted once per viewport and theme. No stand data is inferred from the stars or the terrain.
import {seeded} from './world-grow.mjs';
import {ranges} from './world-summit.mjs';
import {workerTask} from '../worker-task.mjs';

const tau=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const fade=t=>t*t*(3-2*t);
function field(random){
  const grid=new Float32Array(65536);
  for(let i=0;i<grid.length;i++)grid[i]=random()-.5;
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),u=fade(x-i);
    const a=i&255,b=(i+1)&255,row=(j&255)<<8;
    const top=mix(grid[row+a],grid[row+b],u);
    // All six terrain octaves sample integral rows.
    if(y===j)return top;
    const next=((j+1)&255)<<8;
    return mix(top,mix(grid[next+a],grid[next+b],u),fade(y-j));
  };
}

// Static surfaces favour CPU backing so that losing the compositor need not erase the landscape.
// Release retired bitmaps promptly, including offscreen postcards. A resize can reuse the outcrop.
export function releaseSky(node,keepGround=false){
  node.remove();
  for(const c of node.querySelectorAll('canvas'))if(!keepGround||!c.classList.contains('world-ground'))c.width=0;
}

// Identical seeded drawing in the worker, the settings postcards and the
// synchronous fallback. Only the owner of the surface chooses its backing.
export function paintSky(plate,h,day,ratio,lake,makeCanvas){
  const {width:w,height:sea}=plate;
  const g=plate.getContext('2d',{willReadFrequently:true}),random=seeded(313),noise=field(random);
  const skyline=new Float32Array(w+1).fill(sea);
  // Turbulence in a long, oblique band. Sample the washes at their own resolution; line work stays device sharp.
  const wash=makeCanvas();
  const scale=Math.max(4*ratio,Math.max(w,h)/340),nx=wash.width=Math.ceil(w/scale),ny=wash.height=Math.ceil(sea/scale);
  const brush=wash.getContext('2d',{willReadFrequently:true}),image=brush.createImageData(nx,ny),pixels=image.data;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=(i-nx/2)/ny,y=j/ny;
    const cloud=noise(x*3,y*4)*.48+noise(x*8,y*9)*.26+noise(x*20,y*21)*.14+noise(x*57,y*62)*.08+noise(x*130,y*151)*.04;
    const k=4*(j*nx+i);
    if(day){
      const bank=Math.min(1,Math.max(0,.27+cloud*3+(y-.5)*.53+noise(x*6,y*13)*.42));
      const air=Math.min(1,y*.94+bank*.38),dust=(random()-.5)*5;
      pixels[k]=119+air*136+dust;
      pixels[k+1]=181+air*70+dust;
      pixels[k+2]=221+air*21+dust;
    }else{
      const lane=y-.49+x*.48+cloud*.42;
      const mist=(Math.exp(-lane*lane*17)+.6*Math.exp(-lane*lane*196))*(.47+cloud*1.6)+.09*random();
      const light=Math.exp(-x*x*3-(y-.88)**2*3.4),air=y**7*(1+cloud*.75),dust=(random()-.5)*5;
      pixels[k]=5+mist*34+air*41+light*6+dust;
      pixels[k+1]=10+mist*47+air*59+light*30+dust;
      pixels[k+2]=21+mist*81+air*49+light*41+dust;
    }
    pixels[k+3]=255;
  }
  brush.putImageData(image,0,0);
  g.drawImage(wash,0,0,w,sea);
  if(!day)for(let i=0;i<w*sea/(620*ratio*ratio);i++){
    const x=random()*w,y=random()*sea,r=(.27+random()**6*1.22)*ratio;
    const band=Math.exp(-((y/sea-.49+(x-w*.5)/sea*.48)**2)*19);
    g.globalAlpha=(.15+random()*.8)*(.32+band*.68);
    g.fillStyle=random()<.17?'#ffc67e':'#e1f5ff';
    g.beginPath();g.arc(x,y,r,0,tau);g.fill();
    if(r>1.36*ratio){
      g.fillRect(x-3*r,y-.35*ratio,6*r,.7*ratio);g.fillRect(x-.35*ratio,y-4*r,.7*ratio,8*r);
    }
  }
  g.globalAlpha=1;
  const water=lake?.lakefront(plate,h,day,ratio,noise,skyline,makeCanvas);
  if(!lake)ranges(g,w,h,day,noise,skyline);
  return {skyline,water};
}

export function skyField({width:w,height:h},day,ratio,horizon,lake,ready){
  const node=document.createElement('div'),plate=document.createElement('canvas');
  node.className='world-sky';node.setAttribute('aria-hidden','true');
  const sea=lake?Math.max(1,Math.min(h-1,Math.round(horizon*ratio))):h;
  plate.width=w;plate.height=sea;
  node.append(plate);
  let split;
  function fit(rootY){
    if(!lake)return;
    const level=Math.max(1,Math.min(sea,Math.round((rootY-18)*ratio)));
    if(level===split)return;
    split=level;
    node.style.setProperty('--waterline',100*level/h+'%');
  }
  const sky={node,fit,day,lake,w,h,sea};
  if(lake)fit(h);
  function local(){
    const {skyline,water}=paintSky(plate,h,day,ratio,lake,()=>document.createElement('canvas'));
    sky.skyline=skyline;
    if(water){water.className='world-water';plate.after(water);}
  }
  // Only the first landscape competes with initial layout and growth.
  // Keep the visible canvases on the page for restoration after context loss.
  if(ready&&typeof OffscreenCanvas!=='undefined'&&typeof Worker!=='undefined'){
    sky.cancel=workerTask(
      ()=>new Worker(new URL('./world-sky-worker.mjs',import.meta.url),{type:'module'}),
      {w,h,sea,day,ratio,lake:!!lake},result=>{
        sky.cancel=null;
        if(result){
          const {land,water,skyline}=result;
          try{
            plate.getContext('2d',{willReadFrequently:true}).drawImage(land,0,0);
            if(water){
              const surface=document.createElement('canvas');
              surface.width=water.width;surface.height=water.height;surface.className='world-water';
              surface.getContext('2d',{willReadFrequently:true}).drawImage(water,0,0);
              plate.after(surface);
            }
            sky.skyline=skyline;
          }catch{local();}
          finally{land.close();water?.close();}
        }else local();
        node.classList.remove('is-forming');
        ready(sky);
      },2200);
  }
  if(sky.cancel)node.classList.add('is-forming');
  else local();
  return sky;
}
