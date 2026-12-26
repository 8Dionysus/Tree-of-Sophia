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

// Under load Android can queue its compatibility click before JS cancels
// touchend. Its target may already be the next card. A new press always wins.
function clearTouchClick(){
  window.removeEventListener('click',blockTouchClick,true);
  window.removeEventListener('pointerdown',clearTouchClick,true);
}
function blockTouchClick(event){
  if(!event.detail||!(event.pointerType==='touch'||event.sourceCapabilities?.firesTouchEvents))return;
  event.preventDefault();event.stopImmediatePropagation();clearTouchClick();
}
function guardTouchClick(){
  window.addEventListener('click',blockTouchClick,true);
  window.addEventListener('pointerdown',clearTouchClick,true);
}

// A busy WebView can omit click after a valid tap, or deliver it to the
// page behind a disappearing control. Only take over the final, unmoved
// touch. Native scrolling, pinch, mouse and keyboard keep their own paths.
export function touchControls(root,selector,{signal,hold,preventDrag=false}={}){
  let press=null;
  const cancel=()=>{const control=press?.control;press=null;if(control)hold?.(false);};
  const within=touch=>touch&&touch.identifier===press.id&&Math.hypot(touch.clientX-press.x,touch.clientY-press.y)<8;
  root.addEventListener('touchstart',event=>{
    cancel();
    if(event.touches.length!==1||event.defaultPrevented)return;
    // A swipe can start on plain text and end over another row. WebView
    // sometimes synthesizes a click there even without an intervening move.
    const target=event.target.closest(selector);
    const control=target?.matches(':disabled')?null:target;
    const touch=event.touches[0];
    if(control&&preventDrag&&event.cancelable)event.preventDefault();
    press={control,id:touch.identifier,x:touch.clientX,y:touch.clientY};
    if(control)hold?.(true);
  },{passive:!preventDrag,signal});
  root.addEventListener('touchmove',event=>{
    if(press&&(event.touches.length!==1||!within(event.touches[0]))){guardTouchClick();cancel();}
  },{passive:true,signal});
  for(const type of ['touchcancel','pointercancel'])root.addEventListener(type,cancel,{passive:true,signal});
  root.addEventListener('contextmenu',event=>{
    // Android can report a long press while a stationary tap waits in the
    // event queue. Only a control that actually offers a menu hands it over.
    if(!press?.control)return;
    if(press.control.matches('[aria-haspopup=menu]'))cancel();
    else event.preventDefault();
  },{signal});
  root.addEventListener('touchend',event=>{
    if(!press)return;
    const {control}=press,touch=event.changedTouches[0];
    try{
      if(event.touches.length||!within(touch)){guardTouchClick();return;}
      if(!control||event.defaultPrevented)return;
      if(event.cancelable)event.preventDefault();
      guardTouchClick();
      if(!root.contains(control)||control.matches(':disabled'))return;
      // A positive detail keeps the card's return position out of keyboard focus mode.
      control.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1,clientX:touch.clientX,clientY:touch.clientY}));
    }finally{cancel();}
  },{passive:false,signal});
}
