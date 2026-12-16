// @vitest-environment happy-dom
import {expect,it,vi} from 'vitest';
import {mountFlight} from './cosmos-flight.mjs';

it('lets Space activate the focused flight control without changing another control',()=>{
  const host=document.createElement('div');
  host.className='tos-cosmos';host.dataset.state='on';
  host.innerHTML='<div class="cosmos-field"><img class="cosmos-deep"></div><div class="cosmos-credit"><a href="https://example.org/">Credit</a></div>';
  document.body.append(host);
  const hold=vi.fn(),advance=vi.fn();
  const flight=mountFlight({host,deep:host.querySelector('.cosmos-deep'),stand:'zarathustra',locale:'en',inspect:false,still:()=>false,seeds:[],hold,advance,sound:{mode:'off'}});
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
