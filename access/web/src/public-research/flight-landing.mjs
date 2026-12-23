// A single, bounded sample of the constructor's last visible frame. The two
// projections have different origins: the field fills the page and the sky
// may be beside a reading column. Never infer links from proximity.
export function constellation(scene,plate,seeds,width,height){
  const {origin,stars,links}=scene;
  const visible=stars.filter(s=>s.shown&&s.inView&&!s.dim);
  const limit=Math.min(seeds.length,Math.ceil(36+Math.min(width,height)/9));
  if(!visible.length||!limit)return null;
  // Do not let the first dense chapter take every star in the sample.
  const chosen=new Set(visible.filter(s=>s.selected).slice(0,limit));
  function sample(pool,target){
    const rest=pool.filter(s=>!chosen.has(s));
    const n=Math.min(rest.length,target-chosen.size);
    for(let i=0;i<n;i++)chosen.add(rest[Math.floor((i+.5)*rest.length/n)]);
  }
  sample(visible.filter(s=>s.major||s.labelBox),Math.floor(limit/3));
  sample(visible,limit);
  const byId=new Map(),edges=[];
  // Pair sky and field by azimuth so the branches converge without a tangle.
  const field=seeds.map(([u,v])=>[plate.left+u*plate.width,plate.top+v*plate.height])
    .filter(([x,y])=>x>=0&&x<width&&y>=0&&y<height);
  if(!field.length)return null;
  const bearing=(x,y)=>Math.atan2(y-height/2,x-width/2);
  field.sort((a,b)=>bearing(...a)-bearing(...b));
  const points=Array.from(chosen,s=>({
    id:s.id,tx:origin.x+s.x,ty:origin.y+s.y,r:s.major||s.selected?2.35:1.3,
    depth:Math.max(.65,Math.min(1.35,s.d??1))
  })).sort((a,b)=>bearing(a.tx,a.ty)-bearing(b.tx,b.ty));
  points.forEach((p,i)=>{
    [p.fromX,p.fromY]=field[Math.floor(i*field.length/points.length)];
    byId.set(p.id,p);
  });
  for(const link of links){
    if(link.shown&&byId.has(link.from)&&byId.has(link.to))edges.push([byId.get(link.from),byId.get(link.to)]);
  }
  return {points,edges};
}

// The trees' wood is authored as polylines beneath the graph. Their edges
// are intentionally quiet at rest. Use the same projection for both.
function branches(view,sky,scene){
  const lines=view.branchLines?.()??[];
  if(!lines.length||!sky.predict)return [];
  const points=[],paths=[];
  const step=Math.max(1,Math.ceil(lines.length/125));
  for(let i=0;i<lines.length;i+=step){
    const {points:line,weight}=lines[i];
    if(!line?.length)continue;
    const start=points.length;
    const stride=Math.max(1,Math.ceil((line.length-1)/20));
    for(let j=0;j<line.length-1;j+=stride)points.push(line[j]);
    points.push(line.at(-1));
    paths.push({start,end:points.length,width:Math.min(1.8,(weight??2)*.42)});
  }
  const projection=sky.predict({pose:scene.camera,points,ids:[]}).points;
  return paths.map(({start,end,width})=>({line:projection.slice(start,end),width}));
}

export function arrive(host,view,seeds){
  if(view?.root?.classList.contains('experience-space-inactive'))return;
  const sky=view?.sky?.();
  const plate=host.querySelector('.cosmos-plate');
  if(!sky?.scene||!plate||!seeds.length)return;
  const width=innerWidth,height=innerHeight;
  const scene=sky.scene({reach:false,labels:false,links:true});
  const pattern=constellation(scene,plate.getBoundingClientRect(),seeds,width,height);
  if(!pattern)return;
  const {points,edges}=pattern;
  const wood=branches(view,sky,scene);
  const names=scene.clusters.filter(c=>c.title&&c.box.right-c.box.left>32&&c.box.bottom-c.box.top>8).slice(0,8);
  const sheet=document.createElement('canvas');
  sheet.className='cosmos-stars';
  // No supersampling on large displays. The nebula and letters stay in the
  // compositor; only the moving dots and strokes need this temporary surface.
  const ratio=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1250000/(width*height)));
  sheet.width=Math.round(width*ratio);sheet.height=Math.round(height*ratio);
  const g=sheet.getContext('2d');
  if(!g)return;
  g.scale(ratio,ratio);
  const day=host.dataset.day==='true',color=getComputedStyle(host);
  const accent=day?color.getPropertyValue('--aura'):color.getPropertyValue('--tint');
  const ink=day?'#442819':'#fff3c8';
  const clamp=t=>Math.min(1,Math.max(t,0));
  const turn=parseFloat(color.getPropertyValue('--roll'))*Math.PI/180;
  host.append(sheet);
  let raf,start;
  // A viewport read during every frame can force the map to lay out all
  // its labels. Invalidate the sampled projection only on a real resize.
  function close(){
    window.removeEventListener('resize',resized);
    cancelAnimationFrame(raf);sheet.width=0;sheet.remove();
  }
  function resized(){if(innerWidth!==width||innerHeight!==height)close();}
  window.addEventListener('resize',resized);
  function frame(now){
    if(!sheet.isConnected)return close();
    // Anchor motion to the first presentation, not time spent preparing
    // the projection or decoding assets on this device.
    start??=now;
    const t=clamp((now-start)/800),fade=clamp(t*5)*clamp((1-t)*4);
    const u=clamp((t-.03)*1.52),ease=u*u*(3-2*u);
    g.clearRect(0,0,width,height);
    for(const p of points){
      const f=ease/(ease+(1-ease)*p.depth);
      const arc=(1-f)*f*turn*4;
      const dx=p.tx-p.fromX,dy=p.ty-p.fromY;
      p.x=p.fromX+dx*f-dy*arc;p.y=p.fromY+dy*f+dx*arc;
    }
    const grow=clamp((t-.38)*3.5);
    if(grow){
      g.strokeStyle=accent;g.lineWidth=1.05;g.globalAlpha=fade*.62;g.beginPath();
      for(const [a,b] of edges){
        g.moveTo(a.x,a.y);g.lineTo(a.x+(b.x-a.x)*grow,a.y+(b.y-a.y)*grow);
      }
      g.stroke();
      g.save();g.translate(scene.origin.x,scene.origin.y);
      g.lineCap='round';g.lineJoin='round';g.globalAlpha=fade*.78;
      for(const {line,width} of wood){
        g.lineWidth=width;g.beginPath();
        g.moveTo(line[0].x,line[0].y);
        const stop=grow*(line.length-1);
        for(let j=1;j<=stop;j++)g.lineTo(line[j].x,line[j].y);
        const i=Math.floor(stop),a=line[i],b=line[i+1];
        if(b)g.lineTo(a.x+(b.x-a.x)*(stop-i),a.y+(b.y-a.y)*(stop-i));
        g.stroke();
      }
      g.globalAlpha=fade*clamp((t-.55)*6)*.86;
      g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
      for(const {title,box} of names){
        const {left,right,top,bottom}=box;
        g.font=Math.min(15,Math.max(10,(bottom-top)*.69))+'px Sophia,serif';
        g.fillText(title,(left+right)/2,(top+bottom)/2,right-left);
      }
      g.restore();
    }
    for(const radius of [4,1.8,1]){
      g.fillStyle=radius>1?accent:ink;g.globalAlpha=fade*(radius===4?.14:radius>1?.34:1);g.beginPath();
      for(const p of points){
        const r=p.r*radius*(1+.32*Math.sin(t*Math.PI));
        g.moveTo(p.x+r,p.y);g.arc(p.x,p.y,r,0,Math.PI*2);
      }
      g.fill();
    }
    if(t<1)raf=requestAnimationFrame(frame);
  }
  // Keep the exact projection we sampled still while the luminous
  // branches are converging. The field is the only moving layer here.
  view.coverMap?.(true);
  raf=requestAnimationFrame(frame);
  return close;
}
