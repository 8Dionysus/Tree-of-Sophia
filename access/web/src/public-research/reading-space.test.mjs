// @vitest-environment happy-dom
import {expect,it,vi} from 'vitest';
import {readingIndex} from './reading-index.mjs';
import {loadChapter} from './bench/witnesses.mjs';
import {wordsOf,WORK} from './bench/place.mjs';
import {openReadingSpace} from './reading-space.mjs';

vi.mock('../../constructor/sky.mjs',()=>({mountConstructorSky:()=>({
  motion(){},setInk(){},update(){},select(){},frame(){},zoomBy(){},dispose(){}
})}));

it('switches the authored direction together with its endpoints and keeps the scope and grounds',async()=>{
  const book=await loadChapter('I.01'),unit=book.units.de[0];
  const cite=(s,e)=>({w:WORK,c:book.key,u:[unit.id,unit.id],s,e,q:unit.raw.slice(s,e)});
  const a=cite(0,5),b=cite(6,12),extra=cite(13,20),books=new Map([[book.key,book]]);
  const routes=[{id:'a',title:'First',steps:[{reading:'first step',cites:[a]}]},
    {id:'b',title:'Second',steps:[{reading:'second step',cites:[b]}]}];
  const index=readingIndex({routes,crossings:[{id:'x',kind:'comparison',reading:'summary',
    a:{id:'a',i:0},b:{id:'b',i:0},directions:{relation:'Условие',forward:'forward',backward:'backward',
      limit:'scope',evidence:[extra]}}]});
  vi.stubGlobal('Option',function(text,value){const option=document.createElement('option');option.textContent=text;option.value=value;return option;});
  const host=document.createElement('div');host.id='tree';document.body.append(host);
  const read=vi.fn(),view={order:'steps',rank:-1,hits:[],at:0,cross:{global:true,kind:'',row:0,pair:0}};
  const close=openReadingSpace({host,view,anchor:a,index,cards:[],rows:[],books,book:async()=>book,
    words:c=>wordsOf(c,book),address:c=>String(c.s),card:()=>null,say:(_ru,en)=>en,ranks:[],badge:'Study',
    leave(){},read,openCard(){}});
  const node=selector=>host.querySelector(selector);
  try{
    await vi.waitFor(()=>expect(node('.rs-sense')?.textContent).toBe('forward'));
    expect(node('[data-strand=a] h3').textContent).toBe('First');
    expect(node('.rs-limit p').textContent).toBe('scope');
    expect(node('.rs-other-direction summary').textContent).toBe('Reverse reading · B → A');
    node('.rs-direction').click();
    await vi.waitFor(()=>expect(node('.rs-sense')?.textContent).toBe('backward'));
    expect(node('[data-strand=a] h3').textContent).toBe('Second');
    expect(node('.rs-other-direction p').textContent).toBe('forward');
    expect(node('.rs-other-direction summary').textContent).toBe('Forward reading · B → A');
    expect(host.textContent).toContain('without reversing it');
    node('.rs-extra-cite').click();
    expect(read).toHaveBeenCalledWith(extra);
    // An imported relation is data, even when its name matches an object property.
    index.crossings[0].directions.relation='constructor';
    node('.rs-find').click();
    node('.rs-query').value='backward';
    node('.rs-query').dispatchEvent(new Event('input',{bubbles:true}));
    await vi.waitFor(()=>expect(node('.rs-sense')?.textContent).toBe('forward'));
  }finally{close();host.remove();vi.unstubAllGlobals();}
});
