import {mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, expect, it} from 'vitest';
import {writeEntries} from './entries.mjs';

const temporary=[];
const makeOutput=()=>{
  const root=mkdtempSync(join(tmpdir(),'tos-public-entry-'));temporary.push(root);
  const out=join(root,'dist-public-research');
  const template=stand=>`<!doctype html>
<html lang="en"><head>
<meta charset="UTF-8"><title>${stand?'Antiquity · Tree of Sophia':'Tree of Sophia'}</title>
<meta name="description" content="English description.">
<meta property="og:type" content="website"><meta property="og:site_name" content="Tree of Sophia">
<meta property="og:title" content="${stand?'Antiquity · Tree of Sophia':'Tree of Sophia'}">
<meta property="og:description" content="English description."><meta property="og:locale" content="en_US">
<meta property="og:image" content="https://treeofsophia.com/og/antiquity-en.jpg">
<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/favicon.svg?v=sophia">
<link rel="stylesheet" href="/cosmos.css"><script src="/theme.js"></script>
<script src="/cosmos.js" data-${stand?'stand="antiquity"':'cosmos="off"'}></script>
</head><body><div ${stand?'id="public-research" data-profile="antiquity"':'class="home-bar"'}></div>
<script type="module" src="/assets/optional-abcd1234.js"></script>
<script type="module" src="/src/${stand?'public-research/app.mjs':'home/home.mjs'}"></script></body></html>`;
  for(const [id,isStand] of [['home',false],['antiquity',true]]){
    mkdirSync(join(out,id),{recursive:true});writeFileSync(join(out,id,'index.html'),template(isStand));
  }
  return {root,out};
};
const stands=[{id:'antiquity',path:'/antiquity/',title:{en:'Antiquity',ru:'Античность',es:'Antigüedad',de:'Antike','zh-Hans':'古代哲学'},
  summary:{en:'Ancient philosophy.',ru:'Философия древности.',es:'Filosofía antigua.',de:'Antike Philosophie.','zh-Hans':'古代哲学。'}}];
afterEach(()=>{for(const path of temporary.splice(0))rmSync(path,{recursive:true,force:true});});

it('writes five localized entry documents, reciprocal alternates, metadata, and public sitemap paths',()=>{
  const {root,out}=makeOutput();
  const paths=writeEntries({repo:root,out,stands});
  expect(paths).toEqual(['/', '/?lang=ru','/?lang=es','/?lang=de','/?lang=zh-Hans',
    '/antiquity/','/antiquity/?lang=ru','/antiquity/?lang=es','/antiquity/?lang=de','/antiquity/?lang=zh-Hans']);

  const home=readFileSync(join(out,'home','index.html'),'utf8');
  expect(home).toContain('<html lang="en">');
  expect(home).toContain('<link rel="canonical" href="https://treeofsophia.com/"');
  expect(home).toContain('<h1 id="public-entry-title">The Tree and its bonsai</h1>');
  expect(home).toContain('href="/read/en/"');
  expect(home).toContain('href="/antiquity/"');
  expect(home).toContain('href="/manifest.webmanifest"');
  expect(home).toContain('href="/favicon.svg?v=sophia"');
  expect(home).toContain('https://treeofsophia.com/og/antiquity-en.jpg');
  expect(home).toContain('src="/src/home/home.mjs"');
  expect(home.match(/<script [^>]+data-entry-main>/g)).toEqual(['<script type="module" src="/src/home/home.mjs" data-entry-main>']);
  expect(home).toContain('<template id="entry-problem">');
  const helpers = [...home.matchAll(/data-entry-status[^>]*"(\/__research\/assets\/entry-status-[a-f0-9]+\.(?:css|js))"/g)];
  expect(helpers).toHaveLength(2);
  for (const [,url] of helpers) expect(readFileSync(join(out,url.slice('/__research/'.length))).length).toBeGreaterThan(0);
  expect(home.match(/data-public-entry-fallback/g)).toHaveLength(1);
  expect(home.match(/data-public-entry-jsonld/g)).toHaveLength(1);
  expect(JSON.parse(home.match(/<script type="application\/ld\+json" data-public-entry-jsonld>(.*?)<\/script>/s)[1]).inLanguage).toBe('en');

  const russian=readFileSync(join(out,'_entry','home','ru','index.html'),'utf8');
  expect(russian).toContain('<html lang="ru">');
  expect(russian).toContain('<title>Древо Софии</title>');
  expect(russian).toContain('href="https://treeofsophia.com/?lang=ru" data-public-entry-canonical');
  expect(russian).toContain('<h1 id="public-entry-title">Древо и его бонсай</h1>');
  expect(russian).toContain('href="/read/ru/"');
  expect(russian).toContain('href="/antiquity/?lang=ru"');
  expect(russian.match(/hreflang="/g)).toHaveLength(6);
  expect(russian).toContain('hreflang="zh-Hans" href="https://treeofsophia.com/?lang=zh-Hans"');
  expect(russian).toContain('<meta property="og:locale" content="ru_RU"');

  const chinese=readFileSync(join(out,'_entry','antiquity','zh-Hans','index.html'),'utf8');
  expect(chinese).toContain('<html lang="zh-Hans">');
  expect(chinese).toContain('<h1 id="public-entry-title">古代哲学</h1>');
  expect(chinese).toContain('<p class="entry-description">古代哲学。</p>');
  expect(chinese).toContain('href="https://treeofsophia.com/antiquity/?lang=zh-Hans" data-public-entry-canonical');
  expect(chinese).toContain('href="/read/zh-Hans/antiquity/"');
  expect(chinese).toContain('src="/src/public-research/app.mjs" data-entry-main>');
  expect(chinese).toContain('暂时遇到技术问题');
  expect(chinese).toContain('href="/read/zh-Hans/"');
  expect(JSON.parse(chinese.match(/<script type="application\/ld\+json" data-public-entry-jsonld>(.*?)<\/script>/s)[1]).inLanguage).toBe('zh-Hans');
});

it('is safe to run after a repeated postbuild call and rejects route traversal',()=>{
  const {root,out}=makeOutput();
  writeEntries({repo:root,out,stands});
  const before=readFileSync(join(out,'_entry','antiquity','de','index.html'),'utf8');
  writeEntries({repo:root,out,stands});
  const after=readFileSync(join(out,'_entry','antiquity','de','index.html'),'utf8');
  expect(after).toBe(before);
  expect(()=>writeEntries({repo:root,out,stands:[{...stands[0],id:'../bad'}]})).toThrow(/invalid public stand identity/);
  expect(()=>writeEntries({repo:root,out:'relative',stands})).toThrow(/absolute paths/);
});
