// @vitest-environment happy-dom
import {expect,it,vi} from 'vitest';
import {mountFlight} from './cosmos-flight.mjs';

function setup(){
  const host=document.createElement('div');
  host.className='tos-cosmos';host.dataset.state='on';
  host.innerHTML='<div class="cosmos-field"><img class="cosmos-deep"></div><div class="cosmos-credit"><a href="https://example.org/">Credit</a></div>';
  document.body.append(host);
  const hold=vi.fn(),advance=vi.fn();
  const flight=mountFlight({host,deep:host.querySelector('.cosmos-deep'),stand:'zarathustra',locale:'en',inspect:false,still:()=>false,seeds:[],hold,advance,sound:{mode:'off'}});
  return {host,hold,advance,flight};
}

it('lets Space activate the focused flight control without changing another control',()=>{
  const {host,hold,advance,flight}=setup();
  const press=target=>flight.key({key:' ',target,repeat:false});
  try{
    expect(press(host.querySelector('[data-flight=pause]'))).toBe(true);
    expect(hold).toHaveBeenCalledExactlyOnceWith(true);
    expect(host.classList.contains('is-held')).toBe(true);
    expect(press(host.querySelector('[data-flight=in]'))).toBe(true);
    expect(host.querySelector('.cosmos-field').style.transform).toContain('scale(1.32)');
    expect(hold).toHaveBeenCalledTimes(1);
    expect(press(host.querySelector('.cosmos-credit a'))).toBe(true);
    expect(advance).not.toHaveBeenCalled();
    expect(press(host.querySelector('[data-flight=map]'))).toBe(true);
    expect(advance).toHaveBeenCalledOnce();
  }finally{flight.dispose();host.remove();}
});

it('holds the landing during a touch, ignores a cancelled tap and prevents a click through to the map',()=>{
  const {host,hold,advance,flight}=setup();
  const pause=host.querySelector('[data-flight=pause]'),map=host.querySelector('[data-flight=map]');
  const send=(el,type,x=8)=>{
    const event=new Event(type,{bubbles:true,cancelable:true});
    const finger={identifier:1,clientX:x,clientY:20};
    Object.assign(event,{touches:type==='touchend'?[]:[finger],changedTouches:[finger]});
    el.dispatchEvent(event);return event;
  };
  try{
    send(pause,'touchstart');
    expect(hold).toHaveBeenLastCalledWith(true);
    send(pause,'touchcancel');
    expect(hold).toHaveBeenLastCalledWith(false);
    send(map,'touchstart');send(map,'touchmove',30);send(map,'touchend');
    expect(advance).not.toHaveBeenCalled();
    send(pause,'touchstart');
    expect(send(pause,'contextmenu').defaultPrevented).toBe(true);
    send(pause,'touchend');
    expect(host.classList.contains('is-held')).toBe(true);
    expect(send(map,'touchstart').defaultPrevented).toBe(false);
    expect(send(map,'touchend').defaultPrevented).toBe(true);
    expect(advance).toHaveBeenCalledOnce();
  }finally{flight.dispose();host.remove();}
});
