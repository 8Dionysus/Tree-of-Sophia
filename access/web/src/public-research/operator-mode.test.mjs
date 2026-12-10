import {describe,expect,it,vi} from 'vitest';
import {Window} from 'happy-dom';
import {createOperatorMode,layersInTheWay,modeFromAddress,nextMode,OPERATOR_MODES} from './operator-mode.mjs';
import {mark} from './agent-hand.mjs';

function page(){
  const window=new Window({url:'http://localhost/antiquity/'});const document=window.document;
  document.body.innerHTML='<header id="research-bar"></header><section id="tree"><nav class="ps-lens-rail"></nav><section class="ps-controls"><button class="ps-controls-close">Понятно</button></section><aside class="ps-panel"><button aria-label="Schließen" data-layer-close>×</button></aside></section>';
  // happy-dom lays nothing out: each element gets a box from its data-box (left,top,right,bottom).
  const boxes={'ps-controls':[200,700,1200,850],'ps-controls-close':[230,790,290,820],'ps-panel':[960,80,1380,840],'ps-panel-close':[1290,95,1320,120]};
  window.HTMLElement.prototype.getBoundingClientRect=function(){
    const key=this.matches('.ps-panel button')?'ps-panel-close':[...this.classList].find(name=>boxes[name]);const [left,top,right,bottom]=boxes[key]??[0,0,10,10];
    return {left,top,right,bottom,width:right-left,height:bottom-top,x:left,y:top};
  };
  return {window,document};
}

describe('the operator mode',()=>{
  it('turns in a ring, forward and back',()=>{
    expect(OPERATOR_MODES).toEqual(['off','soft','full']);
    expect(nextMode('off')).toBe('soft');expect(nextMode('full')).toBe('off');expect(nextMode('off',-1)).toBe('full');expect(nextMode('nonsense')).toBe('soft');
  });
  it('reads the mode a page address asks for',()=>{
    expect(modeFromAddress('?operator=full')).toBe('full');expect(modeFromAddress('?x=1&operator=soft')).toBe('soft');
    expect(modeFromAddress('?operator=loud')).toBeNull();expect(modeFromAddress('')).toBeNull();
  });
  it('puts away hints and menus always, and a card only when it covers the point',()=>{
    const found=[{id:'controls',always:true,box:{left:0,top:0,right:10,bottom:10}},{id:'card',always:false,box:{left:900,top:0,right:1400,bottom:800}}];
    expect(layersInTheWay(found,null).map(layer=>layer.id)).toEqual(['controls']);
    expect(layersInTheWay(found,{x:1000,y:300}).map(layer=>layer.id)).toEqual(['controls','card']);
    expect(layersInTheWay(found,{x:500,y:300}).map(layer=>layer.id)).toEqual(['controls']);
  });
  it('opens in the mode the address asks for, and Alt+O turns it, naming it for a person only',()=>{
    const {window,document}=page(),refresh=vi.fn();
    const operator=createOperatorMode({doc:document,sky:()=>({refresh}),start:'full'});
    expect(operator.mode()).toBe('full');expect(document.documentElement.dataset.operator).toBe('full');
    expect(operator.state().hidden).toEqual(expect.arrayContaining(['#research-bar','.ps-lens-rail','.ps-controls']));
    document.dispatchEvent(new window.KeyboardEvent('keydown',{code:'KeyO',key:'o',altKey:true,bubbles:true}));
    expect(operator.mode()).toBe('off');expect(document.querySelector('.operator-note')?.textContent).toMatch(/Обычный вид/);
    document.querySelector('.operator-note').textContent='';
    document.dispatchEvent(mark(new window.KeyboardEvent('keydown',{code:'KeyO',key:'˚',altKey:true,shiftKey:true,bubbles:true})));
    expect(operator.mode()).toBe('full');expect(document.querySelector('.operator-note').textContent).toBe('');
    document.dispatchEvent(new window.KeyboardEvent('keydown',{code:'KeyO',key:'o',ctrlKey:true,altKey:true,bubbles:true}));
    expect(operator.mode()).toBe('full');
    expect(()=>operator.set('loud')).toThrow(TypeError);
    operator.dispose();expect(document.documentElement.dataset.operator).toBeUndefined();
  });
  it('tells the sky its obstacles changed once the full mode clears the chrome, and again when it comes back',async()=>{
    const {window,document}=page(),obstacles=vi.fn();window.addEventListener('tos-sky-obstacles',obstacles);
    const operator=createOperatorMode({doc:document,start:'full'});
    await new Promise(resolve=>setTimeout(resolve,420));
    expect('operatorClear' in document.documentElement.dataset).toBe(true);expect(obstacles).toHaveBeenCalledTimes(1);
    operator.set('off');expect(obstacles).toHaveBeenCalledTimes(2);
    operator.dispose();
  });
  it('finds the layers on screen with their closes, and the hand puts away those in the way',async()=>{
    const {window,document}=page();
    const hand={moveTo:vi.fn(async()=>{}),click:vi.fn(async()=>{document.querySelector('.ps-controls').hidden=true;}),press:vi.fn(async()=>{})};
    window.requestAnimationFrame=callback=>setTimeout(callback,0);
    const operator=createOperatorMode({doc:document,hand:()=>hand,start:'soft'});
    const seen=operator.clutter({around:{x:1000,y:400}});
    expect(seen.found.map(layer=>layer.id)).toEqual(['controls','card']);
    expect(seen.found[0].close).toEqual({x:260,y:805,width:30});
    expect(seen.inTheWay.map(layer=>layer.id)).toEqual(['controls','card']);
    const done=await operator.tidy({around:{x:500,y:400}});
    expect(hand.moveTo).toHaveBeenCalledWith({x:260,y:805},{width:30});
    expect(done).toEqual({closed:['controls'],left:[]});
    operator.dispose();
  });
});
