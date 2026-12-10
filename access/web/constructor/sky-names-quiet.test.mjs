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

it('keeps a new star’s name quiet until a frame has placed it, so no names gather at the corner of the page',async()=>{
  const window=new Window({url:'http://localhost/',width:1200,height:800});
  window.HTMLCanvasElement.prototype.getContext=function(){return quietContext(this);};
  const frames=[];
  for(const key of ['addEventListener','removeEventListener','performance','setTimeout','clearTimeout','window','document','navigator','getComputedStyle','HTMLElement','Element','Node','CSS','ResizeObserver','MutationObserver','matchMedia','devicePixelRatio','innerWidth','innerHeight'])if(window[key]!==undefined)vi.stubGlobal(key,key==='window'?window:window[key]);
  vi.stubGlobal('requestAnimationFrame',callback=>{frames.push(callback);return frames.length;});
  vi.stubGlobal('cancelAnimationFrame',()=>{});
  const {mountConstructorSky}=await import('./sky.mjs');
  const root=window.document.createElement('div');root.append(window.document.createElement('canvas'));window.document.body.append(root);
  const sky=mountConstructorSky(root,{onSelect(){},onMove(){}});
  sky.update({nodes:[{id:'a',title:'Edward Lear',position:[0,0,0],kind:'figure',prominent:true},{id:'b',title:'Oscar Wilde',position:[40,0,0],kind:'figure',prominent:true}],edges:[],clusters:[]});
  const stars=[...root.querySelectorAll('.tree-star')];
  expect(stars).toHaveLength(2);
  // Before any frame has run, every new name is quiet: none stands at the page's corner.
  for(const star of stars)expect(star.dataset.quiet).toBe('true');
  sky.destroy?.();
});
