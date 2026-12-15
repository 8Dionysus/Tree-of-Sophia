// Engraved lines are fixed to the camera. Only the sap, leaves and light on the water need another pass at rest.
import {projectPoint} from '../../constructor/sky-camera.mjs';
import {bezier,seeded} from './world-grow.mjs';

const tau=2*Math.PI;
const mix=(a,b,t)=>a+(b-a)*t;
const unit=t=>Math.min(1,Math.max(0,t));
const arc=(g,x,y,r,a=0,b=tau)=>{g.beginPath();g.arc(x,y,r,a,b);g.stroke();};
const line=(g,x,y,u,v)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();};
function star(g,x,y,r){
  g.beginPath();
  for(let i=0;i<8;i++){
    const a=i*tau/8,s=r*(i%2?.15:1);
    g.lineTo(x+s*Math.cos(a),y+s*Math.sin(a)*1.35);
  }
  g.fill();
}

export function worldPaint(day,tree){
  const gold=day?'#99601a':'#ffcd78',light=day?'#73441b':'#fff7ca',silver=day?'#365565':'#b9e8ef';
  const wood=day?'#49382c':'#30212a',shade=day?'#211e20':'#070f1b';
  const bark=day?'#ac7741':'#ab7246';
  const tints=day?['#2d6960','#385b73','#924049','#4b536d']:['#83e1c6','#90cdee','#f7b0b5','#bac8f9'];
  const perches=tree.branches.map(branch=>branch.twigs.flatMap(twig=>twig.leaves.filter(leaf=>leaf.resolved)))
    .filter(group=>group.length);
  // A soft pen for the pools of light. Keep the opacity of the fine lines independent of the haze.
  const pen=document.createElement('canvas');pen.width=pen.height=128;
  const brush=pen.getContext('2d'),halo=brush.createRadialGradient(64,64,0,64,64,64);
  halo.addColorStop(0,day?'#dea842':'#fff1ac');halo.addColorStop(.17,'#ffbc5980');halo.addColorStop(.5,'#f89a3923');halo.addColorStop(1,'#f8963500');
  brush.fillStyle=halo;brush.fillRect(0,0,128,128);
  function glow(g,x,y,r,alpha){
    g.globalAlpha=unit(alpha)*(day?.54:1);g.drawImage(pen,x-r,y-r,2*r,2*r);
  }

  // An azimuth dial. Each bead turns with its actual branch, including the ones behind the trunk.
  function dial(g,tree,frame,chosen,top,base,r){
    const x=(top.x+base.x)/2,y=(top.y+base.y)/2;
    g.save();g.translate(x,y);
    g.strokeStyle=gold;g.lineWidth=.7;g.globalAlpha=.37;
    arc(g,0,0,r);arc(g,0,0,r*1.038,-2.96,-.18);
    g.globalAlpha=.19;arc(g,0,0,r*.76);arc(g,0,0,r*1.5,Math.PI+.45,tau-.45);
    g.beginPath();
    for(let i=0;i<360;i++){
      const a=i*tau/360,c=Math.cos(a),s=Math.sin(a),d=i%30===0?13:i%5===0?6:2.5;
      g.moveTo(c*r,s*r);g.lineTo(c*(r-d),s*(r-d));
    }
    g.globalAlpha=.52;g.stroke();
    g.strokeStyle=silver;g.globalAlpha=.25;
    g.beginPath();g.ellipse(0,0,r*1.52,r*.54,-.46,0,tau);g.stroke();
    g.beginPath();g.ellipse(0,0,r*.55,r,0,0,tau);g.stroke();
    for(const branch of tree.branches){
      const [p,,,q]=branch.curve;
      const a=Math.atan2(q[2]-p[2],q[0]-p[0])+frame.yaw;
      const u=Math.cos(a)*r,v=-Math.sin(a)*r,active=chosen===branch.id;
      g.globalAlpha=active?1:.72;g.strokeStyle=g.fillStyle=active?gold:silver;
      arc(g,u,v,active?7:5);star(g,u,v,active?5:3.5);
    }
    g.restore();
  }

  function island(g,base,r){
    const random=seeded(19);
    g.save();g.translate(base.x,base.y);g.scale(r,r);
    g.strokeStyle=gold;g.lineWidth=.7;
    for(let i=1;i<=5;i++){
      g.globalAlpha=.55/i;
      g.beginPath();g.ellipse(0,25,100+36*i,10+i*5,0,0,tau);g.stroke();
    }
    glow(g,0,0,126,.64);
    g.globalAlpha=1;
    const ridge=x=>24-32*Math.exp(-x*x/6300)+Math.sin(x*.13)*2-Math.cos(x*.32)*1.4;
    g.fillStyle=shade;g.beginPath();g.moveTo(-143,25);
    for(let x=-143;x<=143;x++)g.lineTo(x,ridge(x));
    g.quadraticCurveTo(0,42,-143,25);g.fill();
    for(let i=0;i<520;i++){
      const x=random()*276-138,y=ridge(x),s=random()**2*(143-Math.abs(x))*.17;
      g.strokeStyle=i%3?shade:gold;g.globalAlpha=i%3?.9:.58*random();
      line(g,x,y+1,x+Math.sin(x)*s*.36,y-s);
      g.fillStyle=i%2?bark:silver;g.globalAlpha=.49*random();
      g.fillRect(x,y+random()*(28-y),random()*6,random()*1.6);
    }
    g.restore();
  }

  // Draw the bark along the limb's own normals. Its fibres spiral at different rates and taper into the join.
  function limb(g,project,curve,w0,w1,amount,alpha,trunk=false){
    if(amount<=0)return;
    const n=w0>8?32:12,points=[];
    for(let i=0;i<=n;i++){
      const t=amount*i/n,p=project(bezier(curve,t));
      const width=(trunk?Math.min(1,t*24+.1):Math.min(1,t*12+.18))*(w1+(w0-w1)*(1-t)**1.55)*(1+.055*Math.sin(22*t)+.028*Math.cos(35*t))*p.s;
      points.push({x:p.x,y:p.y,w:width*.5,t});
    }
    for(let i=0;i<=n;i++){
      const a=points[Math.max(0,i-1)],b=points[Math.min(n,i+1)],dx=b.x-a.x,dy=b.y-a.y;
      const d=points[i].w/(Math.hypot(dx,dy)||1);
      points[i].nx=-dy*d;points[i].ny=dx*d;
    }
    const ribbon=(left,right,tone,opacity)=>{
      g.fillStyle=tone;g.globalAlpha=alpha*opacity;g.beginPath();
      for(let i=0;i<=n;i++){const p=points[i],f=left(p.t);g.lineTo(p.x+f*p.nx,p.y+f*p.ny);}
      for(let i=n;i>=0;i--){const p=points[i],f=right(p.t);g.lineTo(p.x+f*p.nx,p.y+f*p.ny);}
      g.fill();
    };
    ribbon(()=>-1,()=>1,shade,1);
    ribbon(()=>-.96,()=>.81,wood,1);
    ribbon(()=>-.96,t=>.28+.28*Math.sin(13*t),bark,.7);
    ribbon(()=>-.99,()=>-.84,gold,.96);
    const count=w0>20?21:w0>8?9:3;
    for(let i=0;i<count;i++){
      const offset=i/count*1.8-.9;
      const strand=t=>offset+(.97-Math.abs(offset))*(.54*Math.sin(11*t+i*.43)+.24*Math.sin(22*t+i*.3));
      ribbon(strand,t=>strand(t)+(.07+.06*Math.cos(i+14*t))*9/count,i%3?shade:light,i%3?.7:.78);
    }
    g.globalAlpha=alpha*.78;g.strokeStyle=gold;g.lineWidth=w0>8?.85:.6;
    g.beginPath();for(const p of points)g.lineTo(p.x-p.nx,p.y-p.ny);g.stroke();
    g.globalAlpha=1;
  }

  // A leaf opens along its midrib. A bud keeps both halves closed around a cool, dark centre.
  function blade(g,x,y,a,size,open,tone){
    g.save();g.translate(x,y);g.rotate(a);g.scale(size,size*(open?.39:.52));
    g.fillStyle=open?gold:tone;
    g.beginPath();g.moveTo(-.5,0);g.bezierCurveTo(-.24,-.8,.13,-.41,.56,0);
    g.quadraticCurveTo(-.14,.98,-.5,0);g.fill();
    g.fillStyle=open?light:shade;
    g.beginPath();g.moveTo(-.41,0);g.quadraticCurveTo(.03,.57,.43,0);g.fill();
    g.restore();
  }

  function plate(g,frame,grow,chosen,order){
    const project=p=>projectPoint(frame,p),base=project(tree.trunk[0]),top=project(tree.crown);
    const scale=base.s;
    dial(g,tree,frame,chosen,top,base,(base.y-top.y)*.57);
    island(g,base,scale);
    for(const root of tree.roots)if(project(root[3]).z<=base.z)limb(g,project,root,10,.4,unit((grow-.08)*3),.91);
    const branchLayer=({branch,z,amount,twigs})=>{
      const alpha=(chosen&&chosen!==branch.id?.8:1)*(.82+.18*unit(.5+z/500));
      limb(g,project,branch.curve,branch.width,1.4,amount,alpha);
      for(const {twig,extension} of twigs)limb(g,project,twig.curve,branch.width*.36,.55,extension,alpha);
    };
    for(const entry of order)if(entry.z<0)branchLayer(entry);
    limb(g,project,tree.trunk,38,2,unit(grow*1.36),1,true);
    for(const root of tree.roots)if(project(root[3]).z>base.z)limb(g,project,root,11,.45,unit((grow-.08)*3),1);
    for(const entry of order)if(entry.z>=0)branchLayer(entry);
    // A small collar marks each graft, exactly where the two curves meet.
    for(const {branch,amount} of order){
      if(!amount)continue;
      const p=project(branch.curve[0]),r=(4.2+branch.width*.09)*p.s;
      g.globalAlpha=amount;g.fillStyle=wood;g.strokeStyle=gold;g.lineWidth=.95;
      arc(g,p.x,p.y,r);g.fill();
      g.fillStyle=branch.id===chosen?light:gold;star(g,p.x,p.y,r*.77);
    }
    // The two parts of the seedling at the crown leave room for the Tree's own star.
    const s=top.s*unit((grow-.73)/.27);
    if(s>0){
      glow(g,top.x,top.y,85*s,.9);g.globalAlpha=.87;
      g.strokeStyle=gold;g.lineWidth=.85;arc(g,top.x,top.y,15*s);arc(g,top.x,top.y,21*s,-2.8,-.34);
      const joint=project(bezier(tree.trunk,.938));
      for(const side of [-1,1]){
        const a=side===1?-.72:Math.PI+.67;
        blade(g,joint.x+Math.cos(a)*18*s,joint.y+Math.sin(a)*18*s,a,37*s,true,gold);
      }
      g.fillStyle=light;star(g,top.x,top.y,s*12);
    }
    g.globalAlpha=1;
  }
  return {plate,glow,blade,light,gold,silver,tints,perches};
}

// A branch and its twigs wait for their actual attachment points before unfolding.
export function canopy(tree,frame,grow){
  const project=p=>projectPoint(frame,p);
  return tree.branches.map(branch=>{
    const amount=unit((grow-branch.at/1.36)/.31);
    const twigs=branch.twigs.map(twig=>{
      const extension=unit((amount-twig.at*.68)/.32);
      const tip=project(twig.tip);
      const leaves=twig.leaves.map(leaf=>({leaf,p:project(leaf.p)})).sort((a,b)=>a.p.z-b.p.z);
      return {twig,extension,tip,leaves};
    });
    return {branch,amount,z:project(bezier(branch.curve,.5)).z,twigs};
  }).sort((a,b)=>a.z-b.z);
}

// The current follows one graft. Its front forks when it reaches each twig; a closed bud never lights as a leaf.
export function animate(g,art,scene,t,trace,pointed){
  const {tree,frame,order,chosen,grow}=scene;
  const {gold,light,silver,glow,blade}=art;
  const project=p=>projectPoint(frame,p),base=project(tree.trunk[0]),top=project(tree.crown);
  const live=t!==null,clock=t??0;
  g.lineCap='round';
  const flight=clock/7,leg=Math.floor(flight),visit=i=>{
    const group=art.perches[i%art.perches.length];
    return group?.[Math.floor(i/art.perches.length)%group.length];
  };
  const origin=visit(leg),destination=visit(leg+1);
  let from,to;
  function current(curve,at,end,weight){
    if(at<0||at>end+.2)return;
    const p=project(bezier(curve,Math.min(at,end)));
    const intensity=weight*unit(at*10)*unit(1+(end-at)*5);
    glow(g,p.x,p.y,37*p.s,intensity);
    g.globalAlpha=intensity;g.strokeStyle=light;g.lineWidth=1.6*p.s;
    g.beginPath();
    for(let i=0;i<=9;i++){
      const q=project(bezier(curve,Math.max(0,Math.min(at,end)-.014*i)));
      g.lineTo(q.x,q.y);
    }
    g.stroke();g.fillStyle=light;star(g,p.x,p.y,3.7*p.s);
  }
  if(live&&grow===1&&trace)current(tree.trunk,trace.age/2.2,trace.branch.at,1);
  for(const {branch,twigs} of order){
    const age=live&&grow===1&&branch===trace?.branch?trace.age-branch.at*2.2:-10;
    const bright=branch.id===chosen||!chosen;
    const tint=art.tints[branch.index%art.tints.length];
    if(age>=0)current(branch.curve,age/1.65,1,.95);
    for(const {twig,extension,tip,leaves} of twigs){
      const bloom=unit((extension-.55)/.45);
      if(!bloom)continue;
      const local=age-1.65*twig.at;
      if(twig.resolved)current(twig.curve,local/.65,1,.74);
      const inspect=pointed?.twig===twig;
      const depth=unit(.64+tip.z/900);
      const opacity=bloom*(bright?.98:.78)*(.69+.31*depth)*(pointed&&!inspect?.69:1);
      const response=twig.resolved?Math.exp(-(((local-.76)/.32)**2)):0;
      if(twig.resolved)glow(g,tip.x,tip.y,68*tip.s,opacity*(.18+response*.68));
      if(inspect){
        g.strokeStyle=gold;g.lineWidth=.9;g.globalAlpha=.94;
        arc(g,tip.x,tip.y,8*tip.s);
      }
      // One gust moves across the canopy in world coordinates. Longer petioles trail it, each blade twists on its own.
      const phase=clock*1.38-twig.tip[0]*.014-twig.tip[2]*.006;
      const wind=live?Math.sin(phase)+.43*Math.sin(phase*1.61+twig.at*3):0;
      for(const spot of leaves){
        const {leaf,p}=spot;
        const size=leaf.size,delay=leaf.p[1]*.13+size*9;
        const flutter=live?Math.sin(clock*(2+size)+delay):0;
        const dx=p.x-tip.x,dy=p.y-tip.y;
        const reach=Math.min(1,Math.hypot(dx,dy)/(45*p.s));
        const drift=(wind*(1+3.4*reach)+flutter)*p.s;
        const x=tip.x+(dx+drift)*bloom,y=tip.y+(dy+drift*.38+flutter*p.s)*bloom;
        spot.x=x;spot.y=y;
        const a=Math.atan2(dy,dx)+.31*wind+.27*flutter;
        const s=Math.max(.59,p.s)*size*bloom;
        const open=leaf.resolved;
        if(leaf===origin)from=spot;
        if(leaf===destination)to=spot;
        g.strokeStyle=open?gold:tint;g.lineWidth=Math.max(.5,p.s*.65);g.globalAlpha=opacity*(open?.7:.51);
        g.beginPath();g.moveTo(tip.x,tip.y);
        g.bezierCurveTo(tip.x+dx*.32,tip.y+dy*.12+10*p.s,x-Math.cos(a)*12*s,y-Math.sin(a)*12*s,x,y);g.stroke();
        if(open)glow(g,x,y,(15+response*14)*s,opacity*(.56+.22*flutter+response*.33));
        g.globalAlpha=unit(opacity*(open?1:.84)+flutter*.1);
        blade(g,x,y,a,(open?17:13)*s,open,inspect?silver:tint);
        if(!open){
          g.fillStyle=silver;
          g.globalAlpha=opacity*(.52+.44*Math.sin(phase+delay));
          star(g,x,y,s*1.85);
        }
        if(open){
          g.fillStyle=light;
          star(g,x,y,s*(2.3+3.3*response+1.2*flutter));
        }
      }
    }
  }
  if(from&&to&&grow===1)moth(g,art,from,to,flight-leg,clock);
  const leader=unit((grow-.73)/.27);
  if(leader)glow(g,top.x,top.y,top.s*(40+15*Math.sin(clock*1.42)),leader*.92);
  const random=seeded(251),r=base.s;
  // Insects lift off the water, hang in the updraught, then disappear before their next flight.
  for(let k=0;k<58;k++){
    const f=(random()+clock*(.024+.043*random()))%1;
    const x=base.x+(random()-.5)*740*r+Math.sin(19*f+k)*18*r;
    const y=base.y-f*(base.y-top.y)*.77+Math.sin(f*33+k)*6*r;
    const strength=Math.sin(Math.PI*f)*(.51+.46*Math.sin(23*f+k));
    glow(g,x,y,8*r,strength*.78);
    g.globalAlpha=strength;g.fillStyle=light;g.fillRect(x,y,1.6*r,1.6*r);
  }
  g.fillStyle=gold;
  for(let i=0;i<100;i++){
    const y=base.y+(31+random()*80)*r;
    const x=base.x+(random()-.5)*random()*280*r;
    g.globalAlpha=(.52+.46*Math.cos(clock*2.5+i))*random()*.76;
    g.fillRect(x+Math.sin(clock+i)*8*r,y,random()*22*r,r);
  }
  g.globalAlpha=1;
}

// Both end points are the moving midribs drawn above. The moth rests with its wings folded, climbs in
// a short spiral, then brakes over the next lit leaf. The wings beat faster on take-off than on approach.
function moth(g,art,from,to,phase,t){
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
    g.fillStyle=art.light;star(g,10,-5,2);
    g.restore();
  }
  g.globalAlpha=1;g.strokeStyle=art.light;g.lineWidth=1.85;line(g,0,-4,0,5);
  g.lineWidth=.65;line(g,0,-3,-3,-7);line(g,0,-3,3,-7);
  g.restore();
}
