// @vitest-environment happy-dom
import {describe,expect,it,vi} from 'vitest';
vi.mock('../../../../bonsai/aesthetics/fragments.json',()=>({default:{
  provenance:{translation_packets:{work:{en:{page_sources:{p:[{page:'p. 126',url:'https://example.org/p126'},{page:'p. 127',url:'https://example.org/p127'}]}}}}},
  works:{work:{original:'de',author:{en:'Author'},title:{en:'Work'},witnesses:{de:{rights:{basis:'public-domain'}},en:{rights:{basis:'short-quotation'},edition:'Edition'}}}},
  places:{work:{p:{label:{en:'Page'},texts:{de:'Ein Satz.',en:'A sentence across pages.'},links:{en:'https://example.org/p126'},refs:[['en','Edition, pp. 126–127']]}}}
}}));
import {createFragments} from './fragments.mjs';
describe('Aesthetics multi-page source',()=>{
  it('links each distinct checked source page without inventing an address',async()=>{
    const figure=createFragments({profile:'aesthetics',locale:()=> 'en',t:key=>key}).fragment({w:'work',loc:'p'});document.body.append(figure);
    for(let i=0;i<100&&figure.hasAttribute('aria-busy');i++)await new Promise(resolve=>setTimeout(resolve,5));
    const links=[...figure.querySelectorAll('figcaption a')];expect(links.some(a=>a.href==='https://example.org/p126')).toBe(true);
    expect(links.some(a=>a.href==='https://example.org/p127'&&a.textContent.includes('p. 127'))).toBe(true);
    expect(links.filter(a=>a.href==='https://example.org/p126')).toHaveLength(1);figure.remove();
  });
});
