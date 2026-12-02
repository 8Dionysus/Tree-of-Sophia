// @vitest-environment happy-dom
import {describe,expect,it,vi} from 'vitest';
const {note}=vi.hoisted(()=>({note:{marker:'10',after:'einem Hinweis',printed:'483',label:{ru:'Примечание 10, с. 483',en:'Note 10, p. 483'},url:'https://example.org/book.pdf#page=36',source_sha256:'a'.repeat(64),leaf:36}}));
vi.mock('../../../../bonsai/aesthetics/fragments.json',()=>({default:{
  works:{work:{original:'de',author:{ru:'Автор',en:'Author'},title:{ru:'Труд',en:'Work'},witnesses:{de:{rights:{basis:'public-domain'},url:'https://example.org/book.pdf'}}}},
  places:{work:{p:{label:{ru:'Страница',en:'Page'},texts:{de:'Ein Satz mit einem Hinweis.'},source_notes:{de:[note]}},
    shared:{label:{ru:'Страница',en:'Page'},texts:{de:'Der eine dieser Akzente liegt auf dem Kultwert, der andere auf dem Ausstellungswert des Kunstwerkes.'},source_notes:{de:[
      {marker:'10',after:'Kunstwerkes',printed:'482',label:{ru:'Примечание 10, с. 482',en:'Note 10, p. 482'},url:'https://publish.fid-media.de/server/api/core/bitstreams/1b632316-369e-4e27-9c32-eb241720857c/content#page=13',source_sha256:'c77f16661cdac7f1015428a9c41ecac2ac990e8e7cd5014ea34e3c1f20753d4d',leaf:13},
      {marker:'11',after:'Kunstwerkes',printed:'483',label:{ru:'Примечание 11, с. 483',en:'Note 11, p. 483'},url:'https://publish.fid-media.de/server/api/core/bitstreams/1b632316-369e-4e27-9c32-eb241720857c/content#page=14',source_sha256:'c77f16661cdac7f1015428a9c41ecac2ac990e8e7cd5014ea34e3c1f20753d4d',leaf:14}
    ]}}}}
}}));
import {createFragments} from './fragments.mjs';
import {externalPlacesIssues} from '../../../../bonsai/lib/fragments.mjs';

describe('Aesthetics source note context',()=>{
  it('keeps two distinct source leaves at the same printed anchor',async()=>{
    const figure=createFragments({profile:'aesthetics',locale:()=> 'en',t:key=>key}).fragment({w:'work',loc:'shared'});document.body.append(figure);
    for(let i=0;i<100&&figure.hasAttribute('aria-busy');i++)await new Promise(resolve=>setTimeout(resolve,5));
    const links=[...figure.querySelectorAll('.ps-fragment-note')];expect(links.map(link=>link.textContent)).toEqual(['↗ Note 10, p. 482','↗ Note 11, p. 483']);
    expect(links.map(link=>new URL(link.href).hash)).toEqual(['#page=13','#page=14']);
    expect(links.every(link=>link.previousSibling.textContent.includes('Kunstwerkes'))).toBe(true);figure.remove();
  });
  it('shows and copies the note anchor and its exact source leaf',async()=>{
    const writeText=vi.fn().mockResolvedValue();Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}});
    const figure=createFragments({profile:'aesthetics',locale:()=> 'en',t:key=>key}).fragment({w:'work',loc:'p'});document.body.append(figure);
    for(let i=0;i<100&&figure.hasAttribute('aria-busy');i++)await new Promise(resolve=>setTimeout(resolve,5));
    expect(figure.querySelector('blockquote').textContent).toBe('Ein Satz mit einem Hinweis.');
    const link=figure.querySelector('.ps-fragment-note');expect(link.textContent).toContain('Note 10, p. 483');expect(link.href).toBe(note.url);
    expect(link.previousSibling.textContent).toContain('einem Hinweis');figure.querySelector('.ps-fragment-copy').click();
    expect(writeText.mock.calls[0][0]).toContain('einem Hinweis');expect(writeText.mock.calls[0][0]).toContain(note.url);figure.remove();
  });
  it('rejects a note with a changed anchor or source leaf',()=>{
    const module={schema:'external-fragments-v1',works:{w:{title:{ru:'Труд',en:'Work'},original:'de',witnesses:{de:{edition:'Edition',attribution:'Author',url:'https://example.org/book.pdf',rights:{basis:'public-domain'}}}}},places:{w:{p:{label:{ru:'Место',en:'Place'},texts:{de:'Ein Satz mit einem Hinweis.'},source_notes:{de:[{...note,after:'absent'}]}}}}};
    expect(externalPlacesIssues(module)).toContain('w p has invalid source-note context');
    module.places.w.p.source_notes.de[0]={...note,url:'https://example.org/book.pdf#page=35'};
    expect(externalPlacesIssues(module)).toContain('w p has invalid source-note context');
  });
  it('does not show a note whose anchor is outside the displayed excerpt',async()=>{
    const figure=createFragments({profile:'aesthetics',locale:()=> 'en',t:key=>key}).fragment({w:'work',loc:'p',s:0,e:8});document.body.append(figure);
    for(let i=0;i<100&&figure.hasAttribute('aria-busy');i++)await new Promise(resolve=>setTimeout(resolve,5));
    expect(figure.querySelector('blockquote').textContent).toBe('Ein Satz');expect(figure.querySelector('.ps-fragment-note')).toBeNull();figure.remove();
  });
  it.each([['ru','Примечание 10'],['en','Note 10'],['es','Nota 10'],['de','Anmerkung 10'],['zh-Hans','注释 10']])('labels the source note in %s',async(locale,label)=>{
    const figure=createFragments({profile:'aesthetics',locale:()=>locale,t:key=>key}).fragment({w:'work',loc:'p'});document.body.append(figure);
    for(let i=0;i<100&&figure.hasAttribute('aria-busy');i++)await new Promise(resolve=>setTimeout(resolve,5));
    expect(figure.querySelector('.ps-fragment-note')?.textContent).toContain(label);figure.remove();
  });
});
