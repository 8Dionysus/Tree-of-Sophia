import {expect,test,vi} from 'vitest';
import {Window} from 'happy-dom';
import {createMediaView} from './media-view.mjs';
import {readMedia} from '../../../../bonsai/lib/media.mjs';
import zarathustraMedia from '../../../../bonsai/zarathustra/media.json' with {type:'json'};

// The viewer loads its code on opening; the test waits for that load to settle while the page's globals stand.
const settled=()=>import('openseadragon').catch(()=>null).then(()=>new Promise(resolve=>setTimeout(resolve,0)));

function setup(){
  const window=new Window({url:'http://localhost/zarathustra/'});
  vi.stubGlobal('document',window.document);
  vi.stubGlobal('HTMLStyleElement',window.HTMLStyleElement);
  const card=window.document.createElement('div');window.document.body.append(card);
  const view=createMediaView({t:key=>key,locale:()=> 'en'});
  const subject=zarathustraMedia.uses[0].subject,items=readMedia(zarathustraMedia).forSubject(subject);
  return {window,card,view,items};
}

test('closing the viewer gives focus back to the image that opened it',async()=>{
  const {window,card,view,items}=setup();
  view.render(card,items.slice(0,1));
  const open=card.querySelector('.ps-media-open');
  open.click();
  expect(window.document.querySelector('dialog.ps-media-viewer')).not.toBeNull();
  view.close();
  expect(window.document.activeElement).toBe(open);
  await settled();
  vi.unstubAllGlobals();
});

test('when the opening picture fails while the viewer is open, focus returns to its place on the card',async()=>{
  const {window,card,view,items}=setup();
  view.render(card,items.slice(0,1));
  const open=card.querySelector('.ps-media-open'),figure=open.parentElement;
  open.click();
  open.querySelector('img').dispatchEvent(new window.Event('error'));
  expect(open.isConnected).toBe(false);
  expect(figure.querySelector('.ps-media-missing')).not.toBeNull();
  view.close();
  expect(window.document.activeElement).toBe(figure);
  expect(window.document.querySelector('dialog.ps-media-viewer')).toBeNull();
  await settled();
  vi.unstubAllGlobals();
});

test('a small copy in a link strip that fails while open returns focus to its row',async()=>{
  const {window,card,view,items}=setup();
  view.renderStrip(card,[{label:null,items:items.slice(0,1)}]);
  const open=card.querySelector('.ps-media-thumb'),row=open.parentElement;
  open.click();
  open.querySelector('img').dispatchEvent(new window.Event('error'));
  view.close();
  expect(window.document.activeElement).toBe(row);
  await settled();
  vi.unstubAllGlobals();
});

test('the offline media wall uses packaged previews for every display size', async () => {
  vi.stubEnv('MODE', 'android');
  vi.resetModules();
  try {
    const {imageSources} = await import('./media-view.mjs');
    const image = {api: 'iiif', service: 'https://images.example.org/iiif/object'};
    const root = '/__research/iiif/images.example.org/iiif/object';
    for (const [box, normal, retina] of [
      [72, 160, 160], [110, 160, 320], [150, 160, 320], [160, 160, 320], [480, 480, 960],
    ]) {
      const src = `${root}/preview-${normal}.webp`;
      const srcset = normal === retina ? '' : `${src} 1x, ${root}/preview-${retina}.webp 2x`;
      expect(imageSources(image, {base: '/__research/', box})).toEqual({
        src, srcset, full: `${root}/image.dzi`, crossOrigin: null,
      });
    }
  } finally {
    vi.unstubAllEnvs();
  }
});

test('a carousel changes the picture and its holder together and wraps by keyboard',()=>{
  const {window,card,view}=setup();
  try{
    const items=readMedia(zarathustraMedia).forSubject('wheel');
    view.render(card,items);
    const first=card.querySelector('img').src,holder=card.querySelector('figcaption a').href;
    const next=card.querySelector('.ps-gallery-tools button:last-child');
    next.click();
    expect(card.querySelectorAll('figure')).toHaveLength(1);
    expect(card.querySelector('img').src).not.toBe(first);
    expect(card.querySelector('figcaption a').href).not.toBe(holder);
    next.dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));
    expect(card.querySelector('img').src).toBe(first);
    expect(card.querySelector('figcaption a').href).toBe(holder);
  }finally{vi.unstubAllGlobals();}
});
