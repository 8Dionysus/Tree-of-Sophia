import {afterEach,expect,it,vi} from 'vitest';
import {Window} from 'happy-dom';

// A 2D context that takes every call the sky makes and draws nothing; measuring text gives each letter 6 px.
function quietContext(canvas){
  const image=(w=1,h=1)=>({width:w,height:h,data:new Uint8ClampedArray(Math.max(1,w*h*4))});
  const gradient={addColorStop(){}};
  return new Proxy({canvas},{get(target,key){
    if(key in target)return target[key];
    if(key==='measureText')return text=>({width:String(text).length*6});
    if(key==='createImageData'||key==='getImageData')return (a,b,c,d)=>typeof a==='number'&&typeof c==='number'?image(c,d):image(a,b);
    if(key==='createRadialGradient'||key==='createLinearGradient'||key==='createPattern')return ()=>gradient;
    if(key==='getTransform')return ()=>({a:1,b:0,c:0,d:1,e:0,f:0});
    return ()=>{};
  },set(target,key,value){target[key]=value;return true;}});
}

afterEach(()=>{vi.unstubAllGlobals();vi.resetModules();});

async function setup(){
  const window=new Window({url:'http://localhost/',width:1200,height:800});
  window.HTMLCanvasElement.prototype.getContext=function(){return quietContext(this);};
  const frames=[];
  for(const key of ['addEventListener','removeEventListener','performance','setTimeout','clearTimeout','window','document','navigator','getComputedStyle','HTMLElement','Element','Node','CSS','ResizeObserver','MutationObserver','matchMedia','devicePixelRatio','innerWidth','innerHeight'])if(window[key]!==undefined)vi.stubGlobal(key,key==='window'?window:window[key]);
  vi.stubGlobal('requestAnimationFrame',callback=>{frames.push(callback);return frames.length;});
  vi.stubGlobal('cancelAnimationFrame',()=>{});
  const {mountConstructorSky}=await import('./sky.mjs');
  const root=window.document.createElement('div');root.append(window.document.createElement('canvas'));window.document.body.append(root);
  Object.defineProperties(root,{clientWidth:{value:1200},clientHeight:{value:800}});
  return {window,root,mountConstructorSky,frames};
}

it('keeps a new star’s name quiet until a frame has placed it, so no names gather at the corner of the page',async()=>{
  const {root,mountConstructorSky}=await setup();
  const sky=mountConstructorSky(root,{onSelect(){},onMove(){}});
  sky.update({nodes:[{id:'a',title:'Edward Lear',position:[0,0,0],kind:'figure',prominent:true},{id:'b',title:'Oscar Wilde',position:[40,0,0],kind:'figure',prominent:true}],edges:[],clusters:[]});
  const stars=[...root.querySelectorAll('.tree-star')];
  expect(stars).toHaveLength(2);
  // Before any frame has run, every new name is quiet: none stands at the page's corner.
  for(const star of stars)expect(star.dataset.quiet).toBe('true');
  sky.dispose();
});

it('opens the star under the press once even when another star takes its place before release',async()=>{
  const {window,root,mountConstructorSky,frames}=await setup(),chosen=[];
  const sky=mountConstructorSky(root,{intro:'settled',onSelect:id=>chosen.push(id),onBackground:()=>chosen.push('sky'),touch:true,holdToMove:380,dragNodes:false,turnFromStars:true});
  const draw=now=>{for(const frame of frames.splice(0))frame(now);};
  const stars=()=>sky.scene({reach:false,labels:false,links:false}).stars;
  const update=side=>sky.update({bonsai:true,nodes:[{id:'a',position:[side*95,0,0]},{id:'b',position:[-side*95,0,0]}],edges:[]});
  update(1);sky.frame();draw(100);
  const canvas=root.querySelector('canvas'),button=root.querySelector('[data-node=a]');
  canvas.setPointerCapture=button.setPointerCapture=()=>{};
  const press=(node,type,{x,y},pointerType='mouse')=>node.dispatchEvent(new window.PointerEvent(type,{bubbles:true,button:0,pointerId:1,isPrimary:true,pointerType,clientX:x,clientY:y}));
  const a=stars()[0];
  press(canvas,'pointerdown',a);
  update(-1);
  for(let t=150;t<1900;t+=50)draw(t);
  expect(Math.abs(stars()[1].x-a.x)).toBeLessThan(2);
  press(canvas,'pointerup',a);
  expect(chosen).toEqual(['a']);
  // A parked button for A sits where B is now painted. A following
  // compatibility click must not activate A or open a second card.
  press(button,'pointerdown',a,'touch');press(button,'pointerup',a,'touch');
  button.dispatchEvent(new window.MouseEvent('click',{bubbles:true,detail:1}));
  expect(chosen).toEqual(['a','b']);
  press(canvas,'pointerdown',a);press(canvas,'pointermove',{x:a.x+12,y:a.y});press(canvas,'pointerup',a);
  press(canvas,'pointerdown',a);press(canvas,'pointercancel',a);press(canvas,'pointerup',a);
  expect(chosen).toEqual(['a','b']);
  button.click();expect(chosen).toEqual(['a','b','a']);
  sky.dispose();
});
