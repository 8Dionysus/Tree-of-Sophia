// Distant scenery, painted once per viewport and theme. No stand data is inferred from the stars or the terrain.
import {seeded} from './world-grow.mjs';
import {ranges} from './world-summit.mjs';

const tau=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const fade=t=>t*t*(3-2*t);
function field(random){
  const grid=Float32Array.from({length:65536},()=>random()-.5);
  const at=(x,y)=>grid[(x&255)+((y&255)<<8)];
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),u=fade(x-i),v=fade(y-j);
    return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v);
  };
}

export function skyField(canvas,day,ratio,horizon,summit=true){
  const plate=document.createElement('canvas');
  const w=plate.width=canvas.width,h=plate.height=canvas.height;
  const g=plate.getContext('2d'),random=seeded(313),noise=field(random);
  const sea=summit?h:Math.max(1,Math.min(h-1,Math.round(horizon*ratio)));
  // Turbulence in a long, oblique band. Sample the washes at their own resolution; line work stays device sharp.
  const wash=document.createElement('canvas');
  const scale=Math.max(3*ratio,Math.max(w,h)/480),nx=wash.width=Math.ceil(w/scale),ny=wash.height=Math.ceil(sea/scale);
  const brush=wash.getContext('2d'),image=brush.createImageData(nx,ny);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=(i-nx/2)/ny,y=j/ny;
    const cloud=noise(x*3,y*4)*.48+noise(x*8,y*9)*.26+noise(x*20,y*21)*.14+noise(x*57,y*62)*.08+noise(x*130,y*151)*.04;
    const lane=y-.49+x*.48+cloud*.42;
    const mist=(Math.exp(-lane*lane*17)+.6*Math.exp(-lane*lane*196))*(.47+cloud*1.6)+.09*random();
    const light=Math.exp(-x*x*3-(y-.88)**2*3.4),edge=Math.min(1,x*x*.6+(y-.6)**2);
    const k=4*(j*nx+i),dust=(random()-.5)*5,air=y**7*(1+cloud*.75);
    const rgb=day
      ? [249-edge*26-mist*42+air*12,245-edge*31-mist*29-air*9,232-edge*32-mist*18-air*37]
      : [5+mist*34+air*41+light*6,10+mist*47+air*59+light*30,21+mist*81+air*49+light*41];
    for(let c=0;c<3;c++)image.data[k+c]=rgb[c]+dust;
    image.data[k+3]=255;
  }
  brush.putImageData(image,0,0);
  g.drawImage(wash,0,0,w,sea);
  for(let i=0;i<w*sea/(620*ratio*ratio);i++){
    const x=random()*w,y=random()*sea,r=(.27+random()**6*1.22)*ratio;
    const band=Math.exp(-((y/sea-.49+(x-w*.5)/sea*.48)**2)*19);
    g.globalAlpha=(.15+random()*.8)*(.32+band*.68)*(day?.47:1);
    g.fillStyle=day?'#675732':random()<.17?'#ffc67e':'#e1f5ff';
    g.beginPath();g.arc(x,y,r,0,tau);g.fill();
    if(r>1.36*ratio){
      g.fillRect(x-3*r,y-.35*ratio,6*r,.7*ratio);g.fillRect(x-.35*ratio,y-4*r,.7*ratio,8*r);
    }
  }
  g.globalAlpha=1;
  if(summit){ranges(g,w,h,day,noise);return ctx=>ctx.drawImage(plate,0,0);}
  // Successive ridges emerge from haze. The closest shore bears little wind-beaten firs.
  const shades=day?['#c6bfb0','#b1b6aa','#90a3a1','#697f80','#3e565e']:['#3a5b71','#29465e','#18334b','#0d2337','#061423'];
  const u=Math.min(w,h);
  const ridgeY=new Float32Array(w+1);
  const flake=seeded(761);
  shades.forEach((shade,n)=>{
    const edge=x=>Math.abs(x/w-.5)*2;
    const ridge=x=>{
      const t=x/u;
      const rock=noise(t*6,n)*.65+noise(t*17,n)*.3+noise(t*48,n)*.15+noise(t*150,n)*.055+noise(t*370,n)*.033;
      return sea-u*(.054-n*.023+(edge(x)**1.7)*(.24-.038*n)+rock*(.12+.32*edge(x))/(1+n*.5));
    };
    const ink=g.createLinearGradient(0,sea-u*.13,0,sea);
    ink.addColorStop(0,shade);ink.addColorStop(1,shades[Math.max(0,n-1)]);
    g.fillStyle=ink;g.beginPath();g.moveTo(0,sea);
    for(let x=0;x<=w;x++)g.lineTo(x,ridgeY[x]=Math.min(sea,ridge(x)));
    g.lineTo(w,sea);g.fill();
    if(n<3){
      // Snow follows the slope facing the light; a wash at the foot separates the next ridge.
      g.fillStyle=day?'#fffce7':'#afcde4';
      for(let x=0;x<w;x+=ratio){
        const y=ridgeY[x|0],slope=(ridgeY[Math.min(w,Math.round(x+ratio*5))]-y)/(ratio*5);
        if(y>=sea||slope*(x<w/2?1:-1)<.08)continue;
        const size=Math.min(sea-y,(.2+flake())*(sea-y)*.41);
        g.globalAlpha=(day?.14:.085)*flake();g.beginPath();g.moveTo(x,y);
        const drift=(x<w/2?1:-1)*size*.69;
        g.lineTo(x+drift,y+size);g.lineTo(x+4*ratio,y+5*ratio);g.fill();
      }
      g.globalAlpha=1;return;
    }
    g.fillStyle=shade;
    for(let x=0;x<w;x+=ratio*(.35+random()*2)){
      const y=ridgeY[x|0],size=(.003+random()**3*.033)*u*edge(x)**3*(n-2);
      if(y>sea||size<1)continue;
      g.beginPath();g.moveTo(x,y-size);
      for(const side of [-1,1]){
        for(let j=0;j<12;j++){
          const t=side<0?j/11:1-j/11;
          g.lineTo(x+side*size*t*(.06+.16*random()),y-size*(1-t*1.12));
        }
      }
      g.fill();
    }
  });
  // Streaks of reflected light are broken along the waterline.
  g.fillStyle=day?'#c5ccc0':'#081a29';g.fillRect(0,sea,w,h-sea);
  // Keep one copy of the reflected strip. Drawing the plate onto itself snapshots it again for every ripple.
  const shore=document.createElement('canvas');
  shore.width=w;shore.height=Math.min(sea,Math.ceil((h-sea)*.8)+2);
  shore.getContext('2d').drawImage(plate,0,shore.height-sea);
  g.globalAlpha=.65;
  for(let y=sea;y<h;y+=2){
    const wave=Math.sin(y*.59)*random()*(y-sea)*.14;
    g.drawImage(shore,0,shore.height-2-(y-sea)*.8,w,2,wave,y,w,2);
  }
  g.fillStyle=day?'#fff6e3':'#a3c2bf';
  for(let i=0;i<2*w/ratio;i++){
    g.globalAlpha=random()*.23;
    g.fillRect(random()*w,sea+random()*(h-sea),random()**3*30*ratio,ratio*.7);
  }
  g.globalAlpha=1;
  // On zooming out, keep water below the island as the root approaches the horizon.
  return (ctx,rootY)=>{
    const split=Math.max(1,Math.min(sea,Math.round((rootY-18)*ratio)));
    if(split===sea){ctx.drawImage(plate,0,0);return;}
    ctx.drawImage(plate,0,0,w,sea,0,0,w,split);
    ctx.drawImage(plate,0,sea,w,h-sea,0,split,w,h-split);
  };
}
