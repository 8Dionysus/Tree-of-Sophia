// Only the lake and its settings postcard need the shore, fish and reflection.
import {seeded,bezier} from './world-grow.mjs';
import {projectPoint} from '../../constructor/sky-camera.mjs';

const tau=2*Math.PI;
const unit=t=>Math.min(1,Math.max(0,t));
export function lakefront(plate,h,day,ratio,noise,skyline){
  const light=plate.width*(day?.78:.18);
  const w=plate.width,sea=plate.height,random=seeded(313);
  const g=plate.getContext('2d',{willReadFrequently:true});
  // Successive ridges emerge from haze. The closest shore bears little wind-beaten firs.
  const shades=day?['#9fbdd1','#749eb8','#5b8399','#3a6369','#244a4e']:['#365682','#243f63','#152c4c','#0a2038','#061423'];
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
    for(let x=0;x<=w;x++){
      g.lineTo(x,ridgeY[x]=Math.min(sea,ridge(x)));
      skyline[x]=Math.min(skyline[x],ridgeY[x]);
    }
    g.lineTo(w,sea);g.fill();
    if(n<3){
      // Snow follows the slope facing the light; a wash at the foot separates the next ridge.
      g.fillStyle=day?'#fffce7':'#afcde4';
      for(let x=0;x<w;x+=ratio){
        const y=ridgeY[x|0],slope=(ridgeY[Math.min(w,Math.round(x+ratio*5))]-y)/(ratio*5);
        if(y>=sea||slope*(x<light?1:-1)<.08)continue;
        const size=Math.min(sea-y,(.2+flake())*(sea-y)*.41);
        g.globalAlpha=(day?.14:.085)*flake();g.beginPath();g.moveTo(x,y);
        const drift=(x<light?1:-1)*size*.69;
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

  // Keep the two halves separate. Moving the waterline never resamples the whole scene on the CPU.
  const water=document.createElement('canvas');
  water.width=w;water.height=h-sea;
  const ctx=water.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle=day?'#80b2ba':'#091832';ctx.fillRect(0,0,w,h-sea);
  ctx.globalAlpha=.58;
  for(let y=0;y<h-sea;y+=2){
    const wave=Math.sin(y*.59)*random()*y*.14;
    ctx.drawImage(plate,0,sea-2-y*.8,w,2,wave,y,w,2);
  }
  ctx.fillStyle=day?'#fffbe4':'#b5d8ed';
  for(let i=0;i<2*w/ratio;i++){
    ctx.globalAlpha=random()*.22;
    ctx.fillRect(random()*w,random()*(h-sea),random()**3*30*ratio,ratio*.7);
  }
  water.className='world-water';
  return water;
}

export function island(g,{gold,shade,glow,bark,silver}){
  const random=seeded(19);
  g.save();g.translate(576,180);g.scale(2,2);
  g.strokeStyle=gold;g.lineWidth=.7;
  for(let i=1;i<=5;i++){
    g.globalAlpha=.55/i;
    g.beginPath();g.ellipse(0,25,100+36*i,10+i*5,0,0,tau);g.stroke();
  }
  glow(g,0,0,78,.64);
  g.globalAlpha=1;
  const ridge=x=>24-32*Math.exp(-x*x/6300)+Math.sin(x*.13)*2-Math.cos(x*.32)*1.4;
  g.fillStyle=shade;g.beginPath();g.moveTo(-143,25);
  for(let x=-143;x<=143;x++)g.lineTo(x,ridge(x));
  g.quadraticCurveTo(0,42,-143,25);g.fill();
  for(let i=0;i<520;i++){
    const x=random()*276-138,y=ridge(x),s=random()**2*(143-Math.abs(x))*.17;
    g.strokeStyle=i%3?shade:gold;g.globalAlpha=i%3?.9:.58*random();
    g.beginPath();g.moveTo(x,y+1);g.lineTo(x+Math.sin(x)*s*.36,y-s);g.stroke();
    g.fillStyle=i%2?bark:silver;g.globalAlpha=.49*random();
    g.fillRect(x,y+random()*(28-y),random()*6,random()*1.6);
  }
  g.restore();
}


// The reflection follows the actual tilt of the trunk. Sample the wood once per pose, then break
// its silhouette into rippling bands. A fish only disturbs the surface when its head reaches the air.
export function water(g,art,scene,base,t){
  const r=base.s;
  if(!scene.reflection){
    scene.reflection=Array.from({length:48},(_,i)=>{
      const u=i/116,p=projectPoint(scene.frame,bezier(scene.tree.trunk,u));
      return {x:p.x,y:base.y+34*r+(base.y-p.y)*.56,w:16*p.s*(1-u)**1.55};
    });
  }
  g.save();
  for(const [i,{x,y,w}] of scene.reflection.entries()){
    const wave=Math.sin(i*4.5+1.6*t)+.55*Math.sin(i*.51-t*2);
    const edge=x-w+wave*r*(3+i*.24);
    g.globalAlpha=(1-i/48)*.46;g.fillStyle=art.shadow;
    g.fillRect(edge,y,w*(2+.42*wave),2.8*r);
    g.fillStyle=art.gold;g.fillRect(edge,y,w*.28,r);
  }
  g.translate(base.x,base.y);g.scale(r,r);
  const phase=(t+3)%19,side=Math.floor((t+3)/19)%2?-1:1;
  g.scale(side,1);
  const x=-328+phase*28,y=70+15*Math.cos(phase*.72);
  const surface=unit(1-Math.abs(phase-6)/5);
  if(surface){
    const beat=Math.sin(phase*5.5)*5;
    g.save();g.translate(x,y);g.rotate(Math.atan2(-10.8*Math.sin(phase*.72),28));
    g.globalAlpha=.82*surface;g.fillStyle=art.gold;
    g.beginPath();g.moveTo(8,0);g.bezierCurveTo(5,-6,-7,-3,-16,beat);g.bezierCurveTo(-6,1,4,7,8,0);g.fill();
    g.beginPath();g.moveTo(-11,beat*.69);g.lineTo(-19,beat-3);g.lineTo(-18,beat+3);g.fill();
    g.fillStyle=art.light;g.beginPath();g.ellipse(3,0,2.7,2,.4,0,tau);g.fill();g.restore();
  }
  const age=phase-6;
  if(age>=0&&age<3){
    g.strokeStyle=art.light;g.lineWidth=.9;
    for(let i=0;i<3;i++){
      const progress=(age-i*.23)/2.4;
      if(progress<0||progress>1)continue;
      const radius=Math.sqrt(progress)*69;
      g.globalAlpha=.7*(1-progress)**2;
      g.beginPath();g.ellipse(-152,70+15*Math.cos(4.32),radius,radius*.22,0,0,tau);g.stroke();
    }
  }
  g.restore();
  g.fillStyle=art.gold;
  const random=seeded(712);
  for(let i=0;i<100;i++){
    const y=base.y+(31+random()*80)*r;
    const x=base.x+(random()-.5)*random()*280*r;
    g.globalAlpha=(.52+.46*Math.cos(t*2.5+i))*random()*.76;
    g.fillRect(x+Math.sin(t+i)*8*r,y,random()*22*r,r);
  }
}
