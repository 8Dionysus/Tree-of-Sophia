// @vitest-environment happy-dom
import {expect,it,vi} from 'vitest';
import {createReadingView} from './reading-view.mjs';
import {mountContextActions} from './context-actions.mjs';
import {loadChapter} from './bench/witnesses.mjs';
import {WORK} from './bench/place.mjs';

it('opens a card at the cited words and keeps the preceding place in its reading history',async()=>{
  const chapter=await loadChapter('I.07');
  const unit=chapter.units.de.find(u=>u.raw.includes('ihm zum Wesen'));
  const whole={w:WORK,c:chapter.key,u:[unit.id,unit.id]};
  const s=unit.raw.indexOf('ihm zum Wesen'),part={...whole,s,e:s+3};
  const host=document.createElement('div');
  document.body.append(host);
  const contextActions=mountContextActions(host,()=>'Actions');
  const core={records:{figure:{title:'Figure',cite:whole,reading:{grounds:[part]}}}};
  const view=createReadingView({host,locale:()=>'en',core,contextActions});
  const mark=()=>host.querySelector('.rm-original mark')?.textContent;
  try{
    await view.open({object:'figure'});
    await vi.waitFor(()=>expect(mark()).toContain('ihm zum Wesen'));
    host.querySelector('.rm-reader').close();
    await vi.waitFor(()=>expect(mark()).toBeUndefined());
    await view.open({object:'figure',passage:part});
    expect(mark()).toBe('ihm');
    expect(host.querySelector('.rm-stop[aria-current] b').textContent).toBe('2');
    host.querySelector('.rm-reader').close();
    await vi.waitFor(()=>expect(mark()).toBeUndefined());
    await view.open({object:'figure',passage:{...part}});
    host.querySelector('.rm-bar [aria-label="Back"]').click();
    expect(mark()).toContain('ihm zum Wesen');
  }finally{contextActions.dispose();view.dispose();host.remove();}
});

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
