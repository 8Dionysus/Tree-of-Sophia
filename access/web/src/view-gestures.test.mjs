// @vitest-environment happy-dom
import {expect,it,vi} from 'vitest';
import {touchControls} from './view-gestures.mjs';

it('keeps a delayed home tap through a drag request, but never follows a swipe',()=>{
  const home=document.createElement('a'),follow=vi.fn();
  home.addEventListener('click',follow);
  touchControls(home,'a',{preventDrag:true});
  function finger(type,x=12){
    const event=new Event(type,{bubbles:true,cancelable:true});
    const point={identifier:3,clientX:x,clientY:24};
    Object.assign(event,{touches:type==='touchend'?[]:[point],changedTouches:[point]});
    home.dispatchEvent(event);return event.defaultPrevented;
  }
  expect(finger('touchstart')).toBe(true);
  expect(finger('contextmenu')).toBe(true);
  expect(follow).not.toHaveBeenCalled();
  expect(finger('touchend')).toBe(true);
  finger('touchstart');finger('touchmove',38);finger('touchend');
  expect(follow).toHaveBeenCalledOnce();
  expect(finger('contextmenu')).toBe(false);
});

it('stops a late touch click on the layer underneath, until a new press begins',()=>{
  const control=document.createElement('button'),under=document.createElement('button'),follow=vi.fn();
  document.body.append(control,under);
  under.addEventListener('click',follow);
  touchControls(control,'button');
  const tap=()=>{
    const point={identifier:1,clientX:5,clientY:6};
    control.dispatchEvent(Object.assign(new Event('touchstart'),{touches:[point]}));
    control.dispatchEvent(Object.assign(new Event('touchend',{cancelable:true}),{touches:[],changedTouches:[point]}));
  };
  const nativeClick=()=>under.dispatchEvent(new PointerEvent('click',{bubbles:true,cancelable:true,pointerType:'touch',detail:1}));
  try{
    tap();nativeClick();expect(follow).not.toHaveBeenCalled();
    tap();under.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
    nativeClick();expect(follow).toHaveBeenCalledOnce();
  }finally{control.remove();under.remove();}
});

it('does not follow the row under a swipe that began on its description, even if WebView skipped touchmove',()=>{
  const sheet=document.createElement('aside'),text=document.createElement('label'),row=document.createElement('button'),follow=vi.fn();
  sheet.append(text,row);document.body.append(sheet);
  touchControls(sheet,'button');row.addEventListener('click',follow);
  const click=()=>row.dispatchEvent(new PointerEvent('click',{bubbles:true,cancelable:true,pointerType:'touch',detail:1}));
  const point=y=>({identifier:1,clientX:20,clientY:y});
  try{
    text.dispatchEvent(Object.assign(new Event('touchstart',{bubbles:true}),{touches:[point(629)]}));
    text.dispatchEvent(Object.assign(new Event('touchend',{bubbles:true}),{touches:[],changedTouches:[point(401)]}));
    click();expect(follow).not.toHaveBeenCalled();
    row.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));click();expect(follow).toHaveBeenCalledOnce();
  }finally{sheet.remove();}
});
