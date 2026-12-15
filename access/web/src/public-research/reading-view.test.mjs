// @vitest-environment happy-dom
import {expect,it,vi} from 'vitest';
import {createReadingView} from './reading-view.mjs';
import {mountContextActions} from './context-actions.mjs';
import {loadChapter} from './bench/witnesses.mjs';
import {WORK} from './bench/place.mjs';

it('restores the argument only for the range sent to the workbench, even when words repeat',async()=>{
  const chapter=await loadChapter('I.01'),phrase='Beides';
  const unit=chapter.units.de.find(u=>u.raw.includes(phrase)&&u.raw.indexOf(phrase)!==u.raw.lastIndexOf(phrase));
  const quotes=[unit.raw.indexOf(phrase),unit.raw.lastIndexOf(phrase)].map(s=>({
    w:WORK,c:chapter.key,u:[unit.id,unit.id],s,e:s+phrase.length
  }));
  const chain={id:'path',admission:'map',title:'Argument',steps:quotes.map(cite=>({verb:'Step',cite}))};
  const host=document.createElement('div');
  document.body.append(host);
  const contextActions=mountContextActions(host,()=>'Actions');
  const bench={layPassage:vi.fn(async()=>({id:'passage'})),ctx:{open:vi.fn()}};
  const view=createReadingView({host,locale:()=>'en',core:{chains:[chain],records:{}},contextActions,bench});
  const find=selector=>host.querySelector(selector);
  const toBench=()=>[...host.querySelectorAll('.rm-witness button')].find(b=>b.textContent==='To workbench').click();
  try{
    await view.open({branch:chain.id});
    await vi.waitFor(()=>expect(find('.rm-stop')).toBeTruthy());
    host.querySelectorAll('.rm-stop')[1].click();
    toBench();
    await vi.waitFor(()=>expect(bench.ctx.open).toHaveBeenCalled());
    expect(bench.layPassage).toHaveBeenCalledWith({cite:quotes[1],language:'de'});
    await view.open({cite:{...quotes[1]}});
    expect(find('.rm-stop[aria-current] b').textContent).toBe('2');
    find('.rm-history').click();
    const rows=host.querySelectorAll('.rm-trail .rm-item');
    expect(rows).toHaveLength(2);
    expect(rows[0].querySelector('mark').textContent).toBe(phrase);
    expect(rows[0].textContent).not.toBe(rows[1].textContent);
    rows[1].click();
    expect(find('.rm-stop[aria-current] b').textContent).toBe('1');
    toBench();
    await vi.waitFor(()=>expect(bench.ctx.open).toHaveBeenCalledTimes(2));
    await view.open({cite:quotes[1]});
    expect(find('.rm-independent')).toBeTruthy();
    expect(find('.rm-stop')).toBeNull();
  }finally{contextActions.dispose();view.dispose();host.remove();}
});
