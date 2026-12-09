// @vitest-environment happy-dom
import {describe,expect,it,vi} from 'vitest';
import {createFragments} from './fragments.mjs';

const settle=async figures=>{for(let i=0;i<200&&figures.some(figure=>figure.hasAttribute('aria-busy'));i++)await new Promise(resolve=>setTimeout(resolve,5));};
const shownNotes=root=>[...root.querySelectorAll('.ps-fragment-wait[data-note="translation"]')].filter(note=>!note.hidden);

describe('Antiquity places without a translation',()=>{
  it('say so once in a card, keep their names, and offer no copy of words not shown',async()=>{
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:vi.fn().mockResolvedValue()}});
    const fragments=createFragments({profile:'antiquity',locale:()=> 'ru',t:key=>key});
    // A card in the reading column: places of several forms, each form in its own box, one of them with a Russian text.
    const column=document.createElement('div');column.className='ps-column';document.body.append(column);
    const figures=[{w:'outlines',loc:'I.1'},{w:'outlines',loc:'I.2'},{w:'de-anima',loc:'I.1 402a6-7'},{w:'outlines',loc:'I.3'}].map(cite=>{
      const box=document.createElement('div');box.className='ps-authored';const figure=fragments.fragment(cite);box.append(figure);column.append(box);return figure;});
    await settle(figures);
    const waiting=figures.filter(figure=>figure.dataset.untranslated==='true');
    expect(waiting).toHaveLength(3);
    // The sentence is said once, at the first waiting place, for all of them.
    expect(shownNotes(column)).toHaveLength(1);
    expect(waiting[0].contains(shownNotes(column)[0])).toBe(true);
    expect(shownNotes(column)[0].textContent).toBe('fragmentTranslationUnavailableMany');
    for(const figure of waiting){
      expect(figure.querySelector('.ps-fragment-source')?.textContent).toMatch(/I\.\d/);
      expect(figure.querySelector('.ps-fragment-copy')).toBeNull();
      expect(figure.querySelector('.ps-fragment-swap')?.textContent).toBe('fragmentOriginal');
    }
    // The place with a Russian text quotes it and offers its copy.
    expect(figures[2].querySelector('blockquote')?.lang).toBe('ru');
    expect(figures[2].querySelector('.ps-fragment-copy')).not.toBeNull();
    // The first place turned to its original shows the Greek and its copy; the sentence moves to the next waiting place.
    waiting[0].querySelector('.ps-fragment-swap').click();
    expect(waiting[0].dataset.untranslated).toBeUndefined();
    expect(waiting[0].querySelector('blockquote')?.lang).toBe('grc');
    expect(waiting[0].querySelector('.ps-fragment-copy')).not.toBeNull();
    expect(shownNotes(column)).toHaveLength(1);
    expect(waiting[1].contains(shownNotes(column)[0])).toBe(true);
    expect(shownNotes(column)[0].textContent).toBe('fragmentTranslationUnavailableMany');
    waiting[1].querySelector('.ps-fragment-swap').click();
    expect(shownNotes(column)[0].textContent).toBe('fragmentTranslationUnavailable');
    expect(waiting[2].contains(shownNotes(column)[0])).toBe(true);
    column.remove();
  });
});
