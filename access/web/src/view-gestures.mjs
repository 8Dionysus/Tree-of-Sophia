// Shared by the close view and the field. A pinch keeps the point under its
// midpoint and never turns into a click when one finger lifts.
export function viewGestures(node,{signal,accept=()=>true,pan,zoom}){
  const pointers=new Map();
  let moved=false;
  function pair(){
    const [a,b]=pointers.values();
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:a;
  }
  const on=(type,fn,options={})=>node.addEventListener(type,fn,{signal,...options});
  on('pointerdown',e=>{
    if(e.button!==0||!accept(e)||pointers.size>=2)return;
    moved=!!pointers.size;
    node.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  });
  on('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    const old=pair();
    if(!moved&&Math.hypot(e.clientX-old.x,e.clientY-old.y)<(e.pointerType==='touch'?8:4))return;
    moved=true;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const now=pair();
    if(old.d)zoom(now.d/old.d,old.x,old.y);
    pan(now.x-old.x,now.y-old.y,!!old.d);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(name,e=>pointers.delete(e.pointerId));
  on('click',e=>{
    if(moved&&e.detail&&accept(e)){e.preventDefault();e.stopImmediatePropagation();}
  },{capture:true});
  on('wheel',e=>{
    if(!accept(e))return;
    e.preventDefault();e.stopPropagation();
    const delta=e.deltaY*(e.deltaMode ? .12 : .002);
    zoom(Math.exp(-Math.max(-.45,Math.min(.45,delta))),e.clientX,e.clientY);
  },{passive:false});
  return ()=>{pointers.clear();moved=false;};
}
