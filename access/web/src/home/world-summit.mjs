// Distant ranges are a single landscape plate. The ledge is a second drawing in the root's coordinates.
import {seeded} from './world-grow.mjs';

export function ranges(g,w,h,day,noise){
  const random=seeded(882);
  const far=day?['#d7c4b7','#b0a9a2','#8593a0','#586574']:['#8b7382','#50516e','#2c3551','#121e36'];
  const snow=day?['#fff4dc','#fff7e1','#e9dcd0','#d4c2b1']:['#f3bd96','#e3b696','#a9a5b5','#758294'];
  const air=day?'#ede3ce':'#b38b91';
  const grad=g.createLinearGradient(0,h*.26,0,h);
  grad.addColorStop(0,day?'#fff8e700':'#72355100');
  grad.addColorStop(.37,day?'#f9ddb8ba':'#df865275');
  grad.addColorStop(.56,day?'#f8d298':'#e1a16d');
  grad.addColorStop(1,far[2]);
  g.globalAlpha=1;g.fillStyle=grad;g.fillRect(0,0,w,h);
  // The sun is low enough to light the snow while the valley is already in shadow.
  const x=w*.895,y=h*(w<h?.365:.462),r=Math.min(w,h)*.037;
  const halo=g.createRadialGradient(x,y,0,x,y,6*r);
  halo.addColorStop(0,'#fff7d9');halo.addColorStop(.18,'#ffca70ae');halo.addColorStop(1,'#ff9e4200');
  g.fillStyle=halo;g.fillRect(x-r*6,y-r*6,r*12,r*12);
  g.fillStyle='#fff6d7';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  // Jagged strata share a light direction. Each projecting spine splits into alternating sunlit and shaded facets.
  for(let n=0;n<4;n++){
    const base=h*(.58+n*.124),amp=h*(.147+.024*n);
    const profile=new Float32Array(w+1);
    const shade=g.createLinearGradient(0,base-amp,0,Math.min(h,base+h*.15));
    shade.addColorStop(0,far[n]);shade.addColorStop(.58,far[n]);shade.addColorStop(1,n<3?air:far[3]);
    g.fillStyle=shade;g.beginPath();g.moveTo(0,h);
    for(let i=0;i<=w;i++){
      const u=i/w,t=i/h;
      const rock=noise(t*8,21+n)+noise(t*20,n)*.48+noise(t*45,n)*.2+noise(t*91,3+n)*.14+noise(t*265,n)*.065;
      const a=1-Math.abs(u-[.1,.34,.18,.04][n])*5.4,b=1-Math.abs(u-[.67,.89,.74,.96][n])*5.7;
      const peaks=Math.max(.13,a,b,n===3?Math.abs(u-.5)*3.1-1:0);
      const top=base-amp*(peaks+rock*.74+noise(t*545,17+n)*.03);
      profile[i]=top;g.lineTo(i,top);
    }
    g.lineTo(w,h);g.closePath();g.fill();
    g.save();g.clip();
    for(let i=0;i<w;){
      const span=Math.min(w-i,Math.ceil((.004+random()**2*.035)*h)),j=i+span;
      const y=profile[i],v=profile[j],depth=(.11+random()*.89)*amp,lit=(v>=y)===(i<x);
      const tilt=(i>x?1:-1)*depth*(.16+.88*random());
      g.fillStyle=lit?snow[n]:far[n];g.globalAlpha=(lit?.47:.33)*(.36+random()*.64);
      g.beginPath();g.moveTo(i,y);
      for(let k=i;k<=j;k++)g.lineTo(k,profile[k]);
      g.lineTo(j+tilt*.3,v+depth*.26);g.lineTo(i+tilt*.58,y+depth*.5);
      g.lineTo(i+tilt,y+depth);g.lineTo(i+tilt*.62,y+depth*.8);g.fill();
      if(lit){
        g.globalAlpha=.68;g.beginPath();g.moveTo(i,y-1);g.lineTo(j,v);
        g.lineTo(i+tilt*.45,y+depth*.45);g.lineTo(i+tilt*.28,y+depth*.21);g.fill();
      }
      // Snow collects in fissures, broken by short, dark shelves of rock.
      const detail=seeded(i*17+n);
      for(let k=0;k<7;k++){
        const a=Math.floor(i+span*detail()),b=profile[a],f=detail()**2;
        const l=depth*(.1+.6*detail()),u=a+tilt*f,z=b+depth*f;
        g.globalAlpha=.08+detail()*.36;g.fillStyle=k%3?snow[n]:far[3];
        g.beginPath();g.moveTo(u,z);g.lineTo(u+1+detail()*span*.18,z-1);
        g.lineTo(u+tilt*l/depth*.45+detail()*3,z+l*.43);g.lineTo(u+tilt*l/depth,z+l);g.fill();
      }
      i=j;
    }
    g.restore();
    // Thin banks of cloud obscure the foot of each ridge.
    const mist=g.createLinearGradient(0,base-amp*.37,0,base+h*.13);
    mist.addColorStop(0,'#e7ced700');mist.addColorStop(1,n===3?far[2]:air);
    g.fillStyle=mist;g.globalAlpha=n===3?.48:.96;g.fillRect(0,base-amp*.37,w,h);
    for(let i=0;i<165;i++){
      const u=random()*w,v=base+(.05+noise(u/h*4,n+9)*.1)*h+random()**2*h*.06;
      g.globalAlpha=.014+random()*.044;g.fillStyle=day?'#fffdf1':'#ded5e0';
      g.beginPath();g.ellipse(u,v,w*(.012+random()*.092),h*(.002+random()**3*.017),-.046,0,2*Math.PI);g.fill();
    }
    g.globalAlpha=1;
  }
}

export function ledge(g,day){
  const edge=day?'#e5bb7f':'#ffd093',stone=day?'#454450':'#131928',face=day?'#70626a':'#353043',dark=day?'#252432':'#060d19';
  const random=seeded(9);
  const shape=(fill,...points)=>{
    g.fillStyle=fill;g.beginPath();
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.closePath();g.fill();
  };
  // A narrow cantilever. The eye can follow the fault from the roots down to the break.
  shape(stone,-320,600,-294,329,-260,303,-245,203,-163,114,-144,55,-96,22,-60,9,72,6,118,15,161,32,143,61,110,72,85,127,29,139,-10,207,-45,225,-91,352,-142,391,-177,600);
  g.save();g.clip();
  shape(dark,-330,576,-141,33,151,39,29,112,-60,287,-85,592);
  for(let i=0;i<280;i++){
    const x=random()*445-283,y=12+random()**2*421,l=18+random()*144;
    const a=8+random()*38,b=random()*.7*l;
    g.globalAlpha=.24+random()*.52;
    shape(i%4?stone:face,x,y,x+a,y-4,x-b,y+l,x-b-5,y+l*.85);
    if(i%3===0)shape(i%9===0?edge:face,x+a,y-4,x+a+2,y-3,x-b,y+l);
  }
  g.restore();
  shape(face,-147,56,-89,16,-36,5,70,6,161,32,98,38,63,65,6,48,-35,58);
  shape(stone,-117,34,-36,1,58,3,157,30,54,42,-28,31);
  shape(edge,-67,13,-26,1,73,6,161,32,119,26,87,33,96,27,48,15);
  shape(face,-116,34,-46,50,-106,115,-73,71,-148,115);
  shape(dark,-89,38,-20,28,-41,64,-35,39);
  shape(edge,130,42,89,61,84,93,94,63);
  for(let i=0;i<400;i++){
    const x=random()*239-101,y=5+Math.abs(x)*.16+random()*13;
    g.fillStyle=i%5?dark:edge;g.globalAlpha=.3+.6*random();
    g.fillRect(x,y,random()*11,random()*2.4);
    if(i%4===0)shape(i%8?edge:stone,x,y,x+2,y,x+random()*13,y-7-random()*14);
  }
  // Saxifrage clings to cracks along the outer edge. The stems bend together toward the light.
  for(const [x,y] of [[-102,32],[-89,58],[81,28],[100,33],[51,60],[-67,109]]){
    for(let k=0;k<13;k++){
      const a=x+random()*21,b=y+random()*5,h=5+random()**2*18;
      g.globalAlpha=.95;shape(k%2?'#658474':'#234243',a,b,a-2,b-3,a+h*.36,b-h);
      if(k%4===0){
        g.fillStyle=k%8?edge:'#ff9c69';g.beginPath();g.arc(a+h*.36,b-h,1.72,0,7);g.fill();
      }
    }
  }
  g.globalAlpha=1;
}

export function flight(g,w,h,t,day){
  g.save();g.fillStyle=day?'#4f3d36':'#201724';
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
