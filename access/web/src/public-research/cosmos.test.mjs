import {expect,test} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');

test('every stand page has the sky between pages in its first frame, and the home page keeps it ready',()=>{
  for(const page of ['zarathustra','antiquity','aesthetics','population']){
    const html=read(`../../${page}/index.html`);
    // In the head, after the theme and the sky's style: the page that arrives is never painted without its sky.
    expect(html).toMatch(new RegExp(`<script src="/theme.js"></script>[\\s\\S]*<link rel="stylesheet" href="/cosmos.css" />\\s*<link rel="stylesheet" href="/cosmos-flight.css" />\\s*<script src="/cosmos.js" data-stand="${page}"></script>\\s*</head>`));
  }
  const home=read('../../home/index.html');
  expect(home).toContain('<link rel="stylesheet" href="/cosmos.css" />');
  expect(home).toContain('<script src="/cosmos.js" data-cosmos="off"></script>');
});

test('the sky keeps to the site policy: no inline style, its mark by a relative address, its galaxies beside it',()=>{
  const script=read('../../public/cosmos.js'),style=read('../../public/cosmos-flight.css');
  expect(script).not.toMatch(/createElement\(['"]style/);
  expect(style).toContain('url(tree-mark.svg)');
  expect(existsSync(new URL('../../public/cosmos/weic2209a.jpg',import.meta.url))).toBe(true);
  expect(style).not.toMatch(/url\(\//);
  // Each near galaxy the sky names, and the atlas of the crowd, is drawn once and served beside the script.
  const plates=[...script.matchAll(/\{name:'([a-z]+)'/g)].map(match=>match[1]).concat('atlas');
  expect(plates).toEqual(['whirlpool','barred','sunflower','sombrero','hoag','atlas']);
  for(const name of plates)expect(existsSync(new URL(`../../public/cosmos/${name}.webp`,import.meta.url))).toBe(true);
});

test('one tap opens one deep field for the chosen stand, even when motion is paused',async()=>{
  const {Window}=await import('happy-dom');
  const page=(id,carry)=>{
    const w=new Window({url:'https://localhost/'+(id||'home')+'/?lang=ru'}),doc=w.document;
    const script=doc.createElement('script');
    if(id)script.dataset.stand=id;else script.dataset.cosmos='off';
    Object.defineProperty(doc,'currentScript',{value:script});
    if(carry)w.sessionStorage.setItem('tos.cosmos.carry',carry);
    w.eval(read('../../public/cosmos.js'));
    return w;
  };
  const home=page();
  let reader;
  try{
    home.document.documentElement.dataset.siteTheme='noon';
    home.tosCosmos.carry('zarathustra',true);
    expect(home.document.querySelector('.tos-cosmos')).toBeNull();
    reader=page('zarathustra',home.sessionStorage.getItem('tos.cosmos.carry'));
    const cover=reader.document.querySelector('.tos-cosmos');
    expect(reader.tosCosmos.handoff).toBe(true);
    expect(cover.dataset.tree).toBe('zarathustra');
    expect(cover.dataset.day).toBe('true');
    expect(cover.classList.contains('is-still')).toBe(true);
    expect(cover.querySelector('.cosmos-deep').src).toContain('cosmos/weic2209a.jpg');
    expect(cover.querySelector('.cosmos-plate-name').href).toBe('https://esawebb.org/images/weic2209a/');
    expect(cover.querySelector('.cosmos-attribution').textContent).toContain('NASA, ESA, CSA, and STScI');
    expect(cover.querySelector('.cosmos-licence').href).toBe('https://creativecommons.org/licenses/by/4.0/');
    expect(cover.querySelector('.cosmos-notice').href).toContain('/cosmos/weic2209a.txt');
    expect(cover.querySelectorAll('.cosmos-hero')).toHaveLength(5);
    expect(cover.querySelectorAll('canvas').length).toBeLessThanOrEqual(1);
    expect(reader.sessionStorage.getItem('tos.cosmos.carry')).toBeNull();
    // A request to go straight to the map while paused during loading
    // still dismisses the field when the first frame becomes available.
    reader.tosCosmos.attach(({hold,advance})=>{hold(true);advance();});
    reader.tosCosmos.done();
    expect(cover.dataset.state).toBe('off');
    expect(cover.childElementCount).toBe(0);
  }finally{await home.happyDOM.abort();await reader?.happyDOM.abort();}
});
