// @vitest-environment happy-dom
import {expect,it,vi} from 'vitest';
import {loadChapter} from './bench/witnesses.mjs';
import {locateQuotation,WORK} from './bench/place.mjs';
import {createFragments} from './fragments.mjs';
import {createCoreView} from './core-view.mjs';
import {appendReading,readingChecks,readingGrounds,readingOverlap,readingVisit} from './link-reading.mjs';
import {createReadingView} from './reading-view.mjs';
import {mountContextActions} from './context-actions.mjs';

it('keeps two quotations from one paragraph distinct across readings, book order and return',async()=>{
  const chapter=await loadChapter('I.07');
  const unit=chapter.units.de.find(u=>u.raw.includes('ihm zum Wesen'));
  const place={w:WORK,c:chapter.key,u:[unit.id,unit.id]};
  const who={...place,q:'ihm'},what={...place,q:'die Ausnahme'};
  const locale=()=>'ru',host=document.createElement('div');
  document.body.append(host);
  const fragments=createFragments({locale,t:key=>key}),contextActions=mountContextActions(host,()=>'Actions');
  const map=createReadingView({host,locale,core:{records:{}},contextActions});
  const reading={
    reason:'A',places:[who],counter:{text:'B',places:readingGrounds(who,what,{...what,q:'die  Ausnahme'})},
    link:{id:'question',title:'A / B',context:()=>({})}
  };
  const card=()=>appendReading(host,reading,fragments,locale);
  const mark=()=>host.querySelector('.ps-grounded [lang=de] mark')?.textContent;
  try{
    const view=card();
    await vi.waitFor(()=>expect(host.querySelector('.ps-fragment-swap')).toBeTruthy());
    host.querySelector('.ps-fragment-swap').click();
    expect(mark()).toBe('ihm');
    host.querySelector('.ps-reading-options button:last-child').click();
    await vi.waitFor(()=>expect(mark()).toBe('ihm'));
    const steps=host.querySelectorAll('.ps-ground-step');
    expect(steps.length).toBe(2);
    expect(steps[0].hasAttribute('data-shared')).toBe(true);
    expect(steps[1].hasAttribute('data-shared')).toBe(false);
    steps[1].click();
    await vi.waitFor(()=>expect(mark()).toBe('die Ausnahme'));
    const saved=view.snapshot();
    expect(saved.token).toMatch(/^1-[0-9a-f]{8}$/);
    const visit=readingVisit(reading,saved.token);
    expect(visit).toMatchObject({cite:what,i:1,side:1,total:2,original:false});
    const match=readingOverlap(reading,locateQuotation(what,chapter),chapter);
    expect(match).toMatchObject({near:'overlap',token:saved.token});
    expect(readingOverlap({places:[who]},locateQuotation(what,chapter),chapter)?.near).toBe('paragraph');
    expect(readingChecks(reading,saved.token)).toMatchObject([{cite:who,other:false,shared:false}]);
    expect(readingChecks(reading,'unknown')).toEqual([]);
    expect((await fragments.visitWords(visit)).translation).toBeTruthy();
    expect((await fragments.visitWords(readingVisit(reading,saved.token+'-de'))).translation).toBe('');
    expect(readingVisit({...reading,counter:null},saved.token)).toBeNull();
    expect(readingVisit({...reading,counter:{text:'B',places:[what,what]}},saved.token)).toBeNull();
    const shared=readingVisit({...reading,places:[what]},saved.token.replace(/^1-/,'0-'));
    expect(shared).toMatchObject({side:0,sameLabel:false});
    expect(readingVisit({places:[what],counter:{text:'B',places:[what]}},saved.token).sameLabel).toBe(true);
    await map.open({ground:view.current,passage:view.current.cite},()=>false);
    expect(map.isOpen()).toBe(false);
    await map.open({ground:view.current,passage:view.current.cite});
    const order=()=>[...host.querySelectorAll('.rm-stop b')].map(b=>b.textContent);
    expect(order()).toEqual(['1','2']);
    const bookOrder=[...host.querySelectorAll('.rm-main button')].find(b=>b.textContent==='Порядок книги');
    bookOrder.click();
    expect(order()).toEqual(['2','1']);
    expect(host.querySelector('.rm-original mark').textContent).toBe('die Ausnahme');
    host.querySelectorAll('.rm-stop')[1].click();
    host.querySelector('.rm-reader').close();
    await vi.waitFor(()=>expect(mark()).toBe('ihm'));
    host.querySelector('.ps-link-reading').remove();
    const back=card();
    expect(back.restore(saved)).toBe(true);
    await vi.waitFor(()=>expect(mark()).toBe('die Ausnahme'));
    expect(back.restore({token:'1-invalid'})).toBe(false);
    expect(back.current.i).toBe(1);
  }finally{map.dispose();contextActions.dispose();fragments.dispose();host.remove();}
});

it('keeps a whole passage address inside one step and recognises the same words in narrower grounds',async()=>{
  const chapter=await loadChapter('I.07'),units=chapter.units.de,q='die Ausnahme';
  const unit=units.find(u=>u.raw.includes(q));
  const passage={w:WORK,c:chapter.key,u:[units[0].id,units.at(-1).id]};
  const quote={...passage,q},narrow={...quote,u:[unit.id,unit.id]};
  const locale=()=>'de',fragments=createFragments({locale,t:key=>key}),host=document.createElement('div');
  const link={context:()=>({})};
  document.body.append(host);
  try{
    const old=appendReading(host,{places:[passage],link},fragments,locale).snapshot();
    host.replaceChildren();
    const basis={places:[quote,passage],counter:{text:'B',places:[narrow]},link};
    const reader=appendReading(host,basis,fragments,locale);
    const toggle=()=>host.querySelector('.ps-fragment-context');
    await vi.waitFor(()=>expect(toggle()).toBeTruthy());
    expect(reader.current.places).toEqual([quote]);
    expect(host.querySelector('.ps-ground-step').hasAttribute('data-shared')).toBe(true);
    const exact=reader.snapshot();
    expect(readingVisit(basis,old.token)).toMatchObject({whole:true,i:0,total:1});
    toggle().click();
    expect(reader.snapshot()).toEqual(old);
    await vi.waitFor(()=>expect(host.querySelector('.ps-fragment-text mark')?.textContent).toBe(q));
    expect(host.querySelector('.ps-fragment-text').textContent.length).toBeGreaterThan(720);
    toggle().click();
    expect(reader.snapshot()).toEqual(exact);
    expect(reader.restore(old)).toBe(true);
    expect(reader.current.places).toEqual([passage]);
    host.querySelector('.ps-reading-options button:last-child').click();
    expect(reader.current.places).toEqual([narrow]);
  }finally{fragments.dispose();host.remove();}
});

it('compares a late chapter for other steps without replacing the selected passage',async()=>{
  const chapter=await loadChapter('I.07'),units=chapter.units.de,q='die Ausnahme';
  const unit=units.find(u=>u.raw.includes(q));
  const quote={w:WORK,c:chapter.key,u:[units[0].id,units.at(-1).id],q};
  const narrow={...quote,u:[unit.id,unit.id]};
  const next=await loadChapter('III.13'),id=next.units.de[0].id,other={w:WORK,c:next.key,u:[id,id]};
  const loads=[],host=document.createElement('div');
  const fragments={fragment(cite,{ground}){loads.push(ground);return document.createElement('figure');}};
  const reader=appendReading(host,{places:[quote,other],counter:{text:'B',places:[narrow]},
    link:{context:()=>({})}},fragments,'en');
  const [first,second]=host.querySelectorAll('.ps-ground-step');
  second.click();
  loads[1].resolved(other,next);
  const chosen=reader.current,caption=host.querySelector('.ps-ground-meta').textContent;
  expect(first.title).not.toMatch(/Only in|Both readings/i);
  loads[0].resolved(quote,chapter);
  expect(first.hasAttribute('data-shared')).toBe(true);
  expect(first.getAttribute('aria-label')).toContain('In both readings');
  expect(second.hasAttribute('data-shared')).toBe(false);
  expect(reader.current).toBe(chosen);
  expect(host.querySelector('.ps-ground-meta').textContent).toBe(caption);
});

it('shows the words cited by a node inside their paragraph and passes the same words to its reading map',async()=>{
  const chapter=await loadChapter('I.07'),q='die Ausnahme';
  const unit=chapter.units.de.find(u=>u.raw.includes('ihm zum Wesen'));
  const cite={w:WORK,c:chapter.key,u:[unit.id,unit.id],q};
  const card=document.createElement('div'),locale=()=>'ru',cardPassage=vi.fn();
  card.className='ps-column';card.innerHTML='<article class="ps-core-card" data-core-id="figure"></article>';
  const fragments=createFragments({locale,t:key=>key,cardPassage});
  const core={records:{figure:{essence:{formula:{cite}}}}};
  try{
    const view=createCoreView({core,fragments,locale});
    view.brief(card.firstChild,'figure');
    await vi.waitFor(()=>expect(card.querySelector('.ps-fragment-swap')).toBeTruthy());
    card.querySelector('.ps-fragment-swap').click();
    const quote=card.querySelector('[lang=de]');
    expect(quote.textContent).toContain('ihm zum Wesen');
    expect(quote.querySelector('mark')?.textContent).toBe(q);
    const [id,place]=cardPassage.mock.lastCall;
    expect(id).toBe('figure');
    expect(unit.raw.slice(place.s,place.e)).toBe(q);
    card.firstChild.replaceChildren();
    view.brief(card.firstChild,'figure');
    await vi.waitFor(()=>expect(card.querySelector('[lang=de] mark')?.textContent).toBe(q));
  }finally{fragments.dispose();}
});

it('does not choose one occurrence of repeated words without a source offset',async()=>{
  const chapter=await loadChapter('I.01'),q='Beides';
  const unit=chapter.units.de.find(u=>u.raw.includes(q)&&u.raw.indexOf(q)!==u.raw.lastIndexOf(q));
  const cite={w:WORK,c:chapter.key,u:[unit.id,unit.id],q};
  const locale=()=>'de',fragments=createFragments({locale,t:key=>key});
  try{
    const figure=fragments.fragment(cite,{formula:true});
    await vi.waitFor(()=>expect(figure.querySelector('.ps-ground-uncertain q')?.textContent).toBe(q));
    expect(figure.querySelector('mark')).toBeNull();
    expect(figure.querySelector('.ps-fragment-text').textContent.split(q).length).toBeGreaterThan(2);
  }finally{fragments.dispose();}
});
