// @vitest-environment happy-dom
import {expect,it,vi} from 'vitest';
import {createReadingView} from './reading-view.mjs';
import {mountContextActions} from './context-actions.mjs';
import {loadChapter} from './bench/witnesses.mjs';
import {WORK} from './bench/place.mjs';

vi.mock('../../constructor/sky.mjs',()=>({mountConstructorSky:()=>({
  motion(){},setInk(){},update(){},select(){},frame(){},zoomBy(){},dispose(){}
})}));

it('opens a comparison address at the German words and keeps route following separate',async()=>{
  const book=await loadChapter('I.01'),unit=book.units.de[0];
  const cite=(s,e)=>({w:WORK,c:book.key,u:[unit.id,unit.id],s,e});
  const a=cite(0,5),b=cite(6,12);
  const chains=[['a',a],['b',b]].map(([id,c])=>({id,admission:'map',title:id,
    steps:[{id:'step',verb:'Step',sense:'Reading',cite:c}]}));
  const crossings=[{id:'x',kind:'comparison',reading:'Both',a:{id:'a',step:'step'},b:{id:'b',step:'step'}}];
  vi.stubGlobal('Option',function(text,value){const option=document.createElement('option');option.textContent=text;option.value=value;return option;});
  const host=document.createElement('div');host.id='tree';document.body.append(host);
  const contextActions=mountContextActions(host,()=>'Actions');
  const view=createReadingView({host,locale:()=>'en',core:{chains,records:{}},crossings,contextActions});
  const node=selector=>host.querySelector(selector),reader=()=>node('.rm-reader');
  try{
    await view.open({branch:'a'});
    await vi.waitFor(()=>expect(node('.rm-chart .rm-project')).toBeTruthy());
    node('.rm-chart .rm-project').click();
    await vi.waitFor(()=>expect(node('.rm-space .rs-cross')).toBeTruthy());
    node('.rm-space .rs-cross').click();
    await vi.waitFor(()=>expect(node('.rs-strand[data-strand=b] .rs-open-step')).toBeTruthy());
    node('.rs-strand[data-strand=b] .rs-open-step').click();
    await vi.waitFor(()=>expect(reader().dataset.pane).toBe('text'));
    expect(node('.rm-original mark').textContent).toBe(unit.raw.slice(6,12));
    node('.rm-bar [aria-label="Back"]').click();
    await vi.waitFor(()=>expect(node('.rs-strand[data-strand=b] .rs-buttons .rs-action')).toBeTruthy());
    node('.rs-strand[data-strand=b] .rs-buttons .rs-action').click();
    await vi.waitFor(()=>expect(node('.rm-space .rs-name')?.textContent).toBe('b'));
    expect(reader().dataset.pane).toBe('thought');
  }finally{contextActions.dispose();view.dispose();host.remove();vi.unstubAllGlobals();}
});
