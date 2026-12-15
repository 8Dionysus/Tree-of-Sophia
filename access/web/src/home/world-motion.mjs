// The static scene can stand on its own. No extra motion code or loop for reduced motion.
import './world-motion.css';
import {releaseSky} from './world-sky.mjs';

// Only opacity and placement change in transit. Each sky has already been painted, including all snow and stars.
export function crossSky(before,after){
  const night=!after.day,altitude=before.lake!==after.lake;
  const duration=altitude?820:1350,fx=[];
  function move(el,keys){
    const animation=el.animate(keys,{duration,easing:'cubic-bezier(.37,0,.22,1)'});
    fx.push(animation);
    return animation;
  }
  let dusk;
  if(altitude){
    // Looking down to water, the incoming horizon rises. On the ascent it falls. The roots never slip.
    const y=after.lake?12:-12;
    move(after.node.firstChild,[{transform:'translateY('+y+'%) scale(1.24)'},{transform:'none'}]);
  }else{
    const side=night?1:-1;
    dusk=document.createElement('div');
    dusk.className='world-dusk';after.node.after(dusk);
    move(dusk,[{opacity:0,transform:'translateX('+(-side*21)+'%)'},{opacity:.94,offset:.42},
      {opacity:0,transform:'translateX('+side*21+'%)'}]);
  }
  const sweep=move(after.node,[{opacity:0},{opacity:1}]);
  after.finish=sweep.onfinish=()=>{
    after.finish=sweep.onfinish=null;
    releaseSky(before.node);dusk?.remove();
    for(const a of fx)a.cancel();
  };
}

const mix=(a,b,t)=>a+(b-a)*t;
const unit=t=>Math.min(1,Math.max(0,t));
const line=(g,x,y,u,v)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();};

export function birds(g,w,h,t,day){
  g.save();g.fillStyle=day?'#4f3d36':'#89a5bd';
  for(let i=0;i<3;i++){
    const u=((t*.024+.07-i*.04)%1+1)%1;
    const s=Math.min(w,h)/950*(1-i*.21);
    g.save();g.translate(w*u,h*(.46+.04*Math.cos(u*11)+i*.013));
    g.scale(s,s);g.rotate(.17*Math.sin(u*16));
    g.globalAlpha=Math.min(1,u*8,(1-u)*7);
    const wing=-5+4*Math.sin(t*4+i)*Math.sin(t*.79+i)**6;
    g.beginPath();g.moveTo(-14,wing);g.quadraticCurveTo(-7,wing-2,0,-.7);
    g.quadraticCurveTo(7,wing-2,14,wing);g.quadraticCurveTo(7,wing+1,0,3);g.quadraticCurveTo(-7,wing+1,-14,wing);g.fill();
    g.restore();
  }
  g.restore();
}

// Both end points are the moving midribs drawn above. The moth rests with its wings folded, climbs in
// a short spiral, then brakes over the next lit leaf. The wings beat faster on take-off than on approach.
export function moth(g,art,from,to,phase,t){
  const u=unit((phase-.29)/.69),k=u*u*(3-2*u),air=Math.sin(Math.PI*u);
  const r=Math.max(.64,mix(from.p.s,to.p.s,k));
  const x=mix(from.x,to.x,k)+air*r*(21*Math.sin(14*u)+6*Math.sin(36*u));
  const y=mix(from.y,to.y,k)-r*(5+air*(83+23*Math.sin(12*u)+6*Math.sin(29*u)));
  const wing=.23+.33*Math.sin(t*2.4)**2+air*(.14+.36*Math.sin(35*t+2*Math.sin(13*u)));
  g.save();g.translate(x,y);g.rotate(air*(Math.atan2(to.x-from.x,from.y-to.y)+.36*Math.cos(16*u))+.35);
  g.scale(r,r);art.glow(g,0,0,32,.58);
  for(const side of [-1,1]){
    g.save();g.scale(side*wing,1);
    g.fillStyle=art.gold;g.globalAlpha=.88;
    g.beginPath();g.moveTo(0,-2);g.bezierCurveTo(5,-9,11,-12,17,-11);
    g.bezierCurveTo(15,-2,12,0,9,1);g.bezierCurveTo(13,8,5,12,0,3);g.fill();
    g.strokeStyle=art.light;g.lineWidth=1;
    line(g,0,0,14,-9);line(g,0,0,10,0);line(g,1,0,7,6);
    g.fillStyle=art.light;art.star(g,10,-5,2);
    g.restore();
  }
  g.globalAlpha=1;g.strokeStyle=art.light;g.lineWidth=1.85;line(g,0,-4,0,5);
  g.lineWidth=.65;line(g,0,-3,-3,-7);line(g,0,-3,3,-7);
  g.restore();
}

// A petal slips from a flowering twig and tumbles in the same wind.
export function petals(g,order,clock,art){
  const bloom=order.find(e=>e.branch.id==='aesthetics')?.twigs;
  for(let i=0;i<(bloom?.length??0);i++){
    const {x,y,s}=bloom[i].leaves[0],f=(clock*.088+i*.37)%1;
    if(f>.55)continue;
    g.fillStyle=art.day?'#ad445a':'#ffd3c8';g.globalAlpha=Math.sin(f*5.71)*.86;
    g.beginPath();g.ellipse(x+(81*f+21*Math.sin(f*21))*s,y+f*262*s,4*s,(1.1+.84*Math.cos(f*51))*s,f*32,0,2*Math.PI);g.fill();
  }
}
