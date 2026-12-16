// Engraved lines are fixed to the camera. Only the sap, leaves and light on the water need another pass at rest.
import {ledge} from './world-summit.mjs';
import {projectPoint} from '../../constructor/sky-camera.mjs';
import {bezier,seeded} from './world-grow.mjs';

const tau=2*Math.PI;
const unit=t=>Math.min(1,Math.max(0,t));
const arc=(g,x,y,r,a=0,b=tau)=>{g.beginPath();g.arc(x,y,r,a,b);g.stroke();};
function star(g,x,y,r){
  g.beginPath();
  for(let i=0;i<8;i++){
    const a=i*tau/8,s=r*(i%2?.15:1);
    g.lineTo(x+s*Math.cos(a),y+s*Math.sin(a)*1.35);
  }
  g.fill();
}

export function worldPaint(day,tree,lake){
  const summit=!lake;
  const gold=day?'#99601a':'#ffcd78',light=day?'#73441b':'#fff7ca',silver=day?'#365565':'#b9e8ef';
  const wood=day?'#49382c':'#30212a',shade=day?'#211e20':'#070f1b';
  const bark=day?'#ac7741':'#ab7246';
  const tints=tree.branches.map(({id,index})=>id==='zarathustra'?(day?'#b32720':'#ff703a')
    :(day?['#2d6960','#385b73','#924049','#4b536d']:['#84d6aa','#90cdee','#ffabba','#95c5f4'])[index%4]);
  const perches=tree.branches.map(branch=>branch.twigs.flatMap(twig=>twig.leaves.filter(leaf=>leaf.resolved)))
    .filter(group=>group.length);
  // A soft pen for the pools of light. Keep the opacity of the fine lines independent of the haze.
  const pen=document.createElement('canvas');pen.width=pen.height=128;
  const brush=pen.getContext('2d',{willReadFrequently:true}),halo=brush.createRadialGradient(64,64,0,64,64,64);
  halo.addColorStop(0,day?'#dea842':'#fff1ac');halo.addColorStop(.17,'#ffbc5980');halo.addColorStop(.5,'#f89a3923');halo.addColorStop(1,'#f8963500');
  brush.fillStyle=halo;brush.fillRect(0,0,128,128);
  function glow(g,x,y,r,alpha){
    g.globalAlpha=unit(alpha)*(day?.54:1);g.drawImage(pen,x-r,y-r,2*r,2*r);
  }

  // An azimuth dial. Each bead turns with its actual branch, including the ones behind the trunk.
  function dial(g,frame,chosen){
    const top=projectPoint(frame,tree.crown),base=projectPoint(frame,tree.trunk[0]),r=(base.y-top.y)*.57;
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

  // The roots and their outcrop turn together. Cache the stone and grass between turns.
  let shore;
  function ground(node,base,width,height){
    // In a compact view the entire cliff fits in its 500 × 600 design grid.
    const density=summit&&width<1000?1:2;
    if(!shore||(summit&&shore.width!==500*density)){
      shore?.remove();shore=document.createElement('canvas');
      shore.width=summit?500*density:1152;shore.height=summit?600*density:336;
      const ctx=shore.getContext('2d',{willReadFrequently:true});
      if(summit){ctx.scale(density,density);ctx.translate(324,6);ledge(ctx,day);}
      else lake.island(ctx,{gold,shade,glow,bark,silver});
    }
    if(shore.parentNode!==node){shore.className='world-ground';node.append(shore);}
    const r=base.s,x=base.x-r*(summit?324:288),y=base.y-r*(summit?6:90);
    const rise=summit?Math.max(r,(height-y)/598):r;
    shore.style.transform='translate('+x+'px,'+y+'px) scale('+r/density+','+rise/density+')';
  }

  // Draw the bark along the limb's own normals. Its fibres spiral at different rates and taper into the join.
  function limb(g,project,curve,w0,w1,amount,alpha,quick,trunk=false){
    if(amount<=0)return;
    if(quick&&w0<12){
      const [a,b,c,d]=curve.map(project);
      g.strokeStyle=bark;g.lineWidth=w0*.45*a.s;g.globalAlpha=alpha;
      g.beginPath();g.moveTo(a.x,a.y);
      if(amount>=1)g.bezierCurveTo(b.x,b.y,c.x,c.y,d.x,d.y);
      else for(let i=1;i<=4;i++){const q=project(bezier(curve,amount*i/4));g.lineTo(q.x,q.y);}
      g.stroke();g.globalAlpha=1;return;
    }
    const n=quick?16:w0>8?32:12,points=[];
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
    const count=quick?(trunk?5:2):w0>20?21:w0>8?9:3;
    for(let i=0;i<count;i++){
      const offset=i/count*1.8-.9;
      const strand=t=>offset+(.97-Math.abs(offset))*(.54*Math.sin(11*t+i*.43)+.24*Math.sin(22*t+i*.3));
      ribbon(strand,t=>strand(t)+(.07+.06*Math.cos(i+14*t))*9/Math.max(count,3),i%3?shade:light,i%3?.7:.78);
    }
    g.globalAlpha=alpha*.78;g.strokeStyle=gold;g.lineWidth=w0>8?.85:.6;
    g.beginPath();for(const p of points)g.lineTo(p.x-p.nx,p.y-p.ny);g.stroke();
    g.globalAlpha=1;
  }

  // Broad, cupped blades. The two halves catch different light and share a vein attached to the petiole.
  const broad=new Path2D('M-8 0C-11-6-2-8 4-5Q9-3 11 0Q7 1 5 4C-2 9-8 6-8 0Z');
  const maple=new Path2D('M-8 0Q-7-2-9-5L-4-4-3-8 0-6 4-8 4-4 11-2 9 0 11 2 4 3 5 7 0 6-3 8-4 4-9 5Q-6 2-8 0Z');
  const veins=new Path2D('M-9 0Q0-1 9 0M-5 0L-1-5M-4 0L0 5M0 0L4-4M1 0L5 3');
  const fingers=new Path2D('M-9 0L9 0M-7 0L3-6M-7 0L3 6M-7 0L-4-5M-7 0L-4 5');
  const half=new Path2D('M-8 0Q-1-1 11 0Q7 1 5 4C-2 9-8 6-8 0Z');
  function printBlade(g,open,tone,dawn){
    const shape=dawn?maple:broad;
    g.fillStyle=open&&!dawn?gold:tone;g.fill(shape);
    g.fillStyle=dawn?'#64182a':shade;g.globalAlpha*=.47;g.fill(half);
    g.globalAlpha*=1.86;
    g.lineWidth=open?1.4:.79;g.strokeStyle=open?light:dawn?'#ffbf69':day?'#e4c988':'#243f41';
    g.stroke(dawn?fingers:veins);
  }
  // Cache just the ink of each species in this palette. Every blade keeps
  // its own position, foreshortening, rotation, light and response to wind.
  const prints=new Map();
  function blade(g,x,y,a,size,open,tone,dawn=false){
    const w=size/18,h=w*(.89+.16*Math.cos(a));
    g.save();g.translate(x,y);g.rotate(a);
    if(w>2){
      g.scale(w,h);printBlade(g,open,tone,dawn);
    }else{
      const key=tone+(open?'+':'-')+(dawn?'m':'b');
      let image=prints.get(key);
      if(!image){
        image=document.createElement('canvas');image.width=96;image.height=80;
        const stamp=image.getContext('2d');
        if(!stamp){g.scale(w,h);printBlade(g,open,tone,dawn);g.restore();return;}
        stamp.setTransform(4,0,0,4,48,40);printBlade(stamp,open,tone,dawn);
        prints.set(key,image);
      }
      g.drawImage(image,-12*w,-10*h,24*w,20*h);
    }
    g.restore();
  }

  function plate(g,frame,grow,chosen,order,quick){
    const project=p=>projectPoint(frame,p),base=project(tree.trunk[0]),top=project(tree.crown);
    if(grow>.08)for(const root of tree.roots)if(project(root[3]).z<=base.z)limb(g,project,root,10,.4,unit((grow-.08)*3),.91,quick);
    const branchLayer=({branch,z,amount,twigs})=>{
      const alpha=(chosen&&chosen!==branch.id?.8:1)*(.82+.18*unit(.5+z/500));
      limb(g,project,branch.curve,branch.width,1.4,amount,alpha,quick);
      for(const {twig,extension} of twigs)limb(g,project,twig.curve,branch.width*.36,.55,extension,alpha,quick);
    };
    for(const entry of order)if(entry.z<0)branchLayer(entry);
    limb(g,project,tree.trunk,38,2,unit(grow*1.36),1,quick,true);
    if(grow>.08)for(const root of tree.roots)if(project(root[3]).z>base.z)limb(g,project,root,11,.45,unit((grow-.08)*3),1,quick);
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
  return {dial,plate,ground,star,glow,blade,light,gold,silver,tints,perches,shadow:shade,day,lake};
}

// A branch and its twigs wait for their actual attachment points before unfolding.
export function canopy(tree,frame,grow,previous){
  const project=p=>projectPoint(frame,p);
  // Project and depth-sort once per camera pose. Growth only advances the ends of the shoots.
  const order=previous??tree.branches.map(branch=>{
    const twigs=branch.twigs.map(twig=>{
      const tip=project(twig.tip);
      let last;
      const shoots=twig.leaves.map(leaf=>{
        const p=project(leaf.p),node=project(leaf.node);
        const angle=Math.atan2(p.y-node.y,p.x-node.x);
        const span=Math.max(9*p.s,Math.hypot(p.x-node.x,p.y-node.y));
        const spot={leaf,p,node,angle,span,prev:leaf.first?null:last,reach:Math.min(1,Math.hypot(node.x-tip.x,node.y-tip.y)/(40*p.s))};
        last=spot;
        return spot;
      });
      const leaves=shoots.slice().sort((a,b)=>a.p.z-b.p.z);
      return {twig,tip,shoots,leaves};
    });
    return {branch,z:project(bezier(branch.curve,.5)).z,twigs};
  }).sort((a,b)=>a.z-b.z);
  for(const entry of order){
    entry.amount=unit((grow-entry.branch.at/1.36)/.31);
    for(const part of entry.twigs)part.extension=unit((entry.amount-part.twig.at*.68)/.32);
  }
  return order;
}

// The current follows one graft. Its front forks when it reaches each twig; a closed bud never lights as a leaf.
export function animate(g,art,scene,t,trace,pointed,life){
  const {tree,frame,order,chosen,grow,quick}=scene;
  const {gold,light,silver,glow,blade}=art;
  const project=p=>projectPoint(frame,p),base=project(tree.trunk[0]),top=project(tree.crown);
  const live=t!==null,clock=t??0;
  g.lineCap='round';
  if(!art.lake)life?.birds(g,scene.width,scene.height,clock,art.day);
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
    const tint=art.tints[branch.index],dawn=branch.id==='zarathustra';
    if(age>=0)current(branch.curve,age/1.65,1,.95);
    for(const {twig,extension,tip,shoots,leaves} of twigs){
      const bloom=unit((extension-.55)/.45);
      if(!bloom)continue;
      const local=age-1.65*twig.at;
      if(twig.resolved)current(twig.curve,local/.65,1,.74);
      const inspect=pointed?.twig===twig;
      const depth=unit(.64+tip.z/900);
      const opacity=bloom*(bright?1:.93)*(.79+.21*depth)*(pointed&&!inspect?.69:1);
      const response=twig.resolved?Math.exp(-(((local-.76)/.32)**2)):0;
      if(twig.resolved)glow(g,tip.x,tip.y,68*tip.s,opacity*(.18+response*.68));
      if(inspect){
        g.strokeStyle=gold;g.lineWidth=.9;g.globalAlpha=.94;
        arc(g,tip.x,tip.y,8*tip.s);
      }
      // One gust moves across the canopy in world coordinates. Longer petioles trail it, each blade twists on its own.
      const phase=clock*1.38-twig.tip[0]*.014-twig.tip[2]*.006;
      const wind=live?Math.sin(phase)+.43*Math.sin(phase*1.61+twig.at*3):0;
      // Draw all petioles in a single stroke behind their leaves.
      g.strokeStyle=art.day?'#734b30':'#d5a35f';g.lineWidth=Math.max(.65,tip.s*.94);g.globalAlpha=opacity*.77;g.beginPath();
      for(const spot of shoots){
        const {leaf,p,node,angle,reach,prev}=spot;
        const size=leaf.size,delay=leaf.p[1]*.13+size*9;
        const flutter=live?Math.sin(clock*(2+size)+delay):0;
        const drift=wind*4.3*reach*p.s;
        const u=spot.u=tip.x+(node.x-tip.x+drift)*bloom,v=spot.v=tip.y+(node.y-tip.y+drift*.38)*bloom;
        const a=angle+.17*wind+.24*flutter;
        const r=spot.span*bloom;
        spot.paintAngle=a;spot.s=Math.max(.59,p.s)*size*bloom;spot.flutter=flutter;
        const x=spot.x=u+Math.cos(a)*r,y=spot.y=v+Math.sin(a)*r;
        if(leaf===origin)from=spot;
        if(leaf===destination)to=spot;
        g.moveTo(prev?.u??tip.x,prev?.v??tip.y);g.lineTo(u,v);g.lineTo(x,y);
      }
      g.stroke();
      for(const {leaf,x,y,s,paintAngle:a,flutter} of leaves){
        const open=leaf.resolved;
        if(open)glow(g,x,y,(15+response*14)*s,opacity*(.56+.22*flutter+response*.33));
        g.globalAlpha=unit(opacity*(open?1:.95)+flutter*.065);
        const colour=dawn?(leaf.size>1.16?(!art.day?'#ff9747':'#cb431b'):leaf.size<.96?'#c53438':tint):inspect?silver:tint;
        blade(g,x,y,a,(dawn?17:open?17:15)*s,open,colour,dawn);
        if(open){
          g.fillStyle=light;
          star(g,x,y,s*(2.7+3.3*response+.75*flutter));
        }
      }
    }
  }
  if(live&&grow===1&&!quick)life?.petals(g,order,clock,art);
  if(from&&to&&grow===1)life?.moth(g,art,from,to,flight-leg,clock);
  const leader=unit((grow-.73)/.27);
  if(leader)glow(g,top.x,top.y,top.s*(40+15*Math.sin(clock*1.42)),leader*.92);
  if(art.lake&&!quick&&grow===1)art.lake.water(g,art,scene,base,clock);
  const random=seeded(251),r=base.s;
  // Insects lift off the water, hang in the updraught, then disappear before their next flight.
  for(let k=0;k<(quick?12:58);k++){
    const f=(random()+clock*(.024+.043*random()))%1;
    const x=base.x+(random()-.5)*740*r+Math.sin(19*f+k)*18*r;
    const y=base.y-f*(base.y-top.y)*.77+Math.sin(f*33+k)*6*r;
    const strength=Math.sin(Math.PI*f)*(.51+.46*Math.sin(23*f+k));
    glow(g,x,y,8*r,strength*.78);
    g.globalAlpha=strength;g.fillStyle=light;g.fillRect(x,y,1.6*r,1.6*r);
  }
  g.globalAlpha=1;
}
