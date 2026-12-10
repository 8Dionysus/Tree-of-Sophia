// @vitest-environment happy-dom
import {describe,expect,it,vi} from 'vitest';
import {createFragments} from './fragments.mjs';
import {createMediaView} from './media-view.mjs';
import {readMedia} from '../../../../bonsai/lib/media.mjs';
import zarathustraMedia from '../../../../bonsai/zarathustra/media.json' with {type:'json'};

// A card says each thing once and describes only what it shows.
describe('a quiet card',()=>{
  it('leaves out a body that only repeats the card title',()=>{
    const fragments=createFragments({profile:'aesthetics',locale:()=> 'ru',t:key=>key});
    const card=document.createElement('div');
    expect(fragments.render(card,{ru:'Фридрих Шиллер'},{className:'body',unless:'Фридрих Шиллер'})).toBeNull();
    expect(fragments.render(card,{ru:' фридрих шиллер '},{className:'body',unless:'Фридрих Шиллер'})).toBeNull();
    expect(card.childElementCount).toBe(0);
    const said=fragments.render(card,{ru:'Поэт и философ, автор «Писем об эстетическом воспитании».'},{className:'body',unless:'Фридрих Шиллер'});
    expect(said?.textContent).toContain('Поэт и философ');
    expect(card.childElementCount).toBe(1);
  });

  it('keeps one line and the holder record for a picture that does not come',()=>{
    vi.stubGlobal('HTMLStyleElement',window.HTMLStyleElement);
    const view=createMediaView({t:key=>key,locale:()=> 'en'});
    const card=document.createElement('div');document.body.append(card);
    const items=readMedia(zarathustraMedia).forSubject(zarathustraMedia.uses[0].subject);
    view.render(card,items.slice(0,1));
    const figure=card.querySelector('figure.ps-media');
    expect(figure.dataset.missing).toBeUndefined();
    figure.querySelector('img').dispatchEvent(new window.Event('error'));
    expect(figure.dataset.missing).toBe('true');
    expect(figure.querySelector('.ps-media-missing')?.textContent).toBe('mediaMissing');
    // The stylesheet hides the rest of the caption on such a figure; the holder's record stays to be opened.
    expect(figure.querySelector('.ps-media-sources a[data-part="record"]')).not.toBeNull();
    vi.unstubAllGlobals();
  });
});
