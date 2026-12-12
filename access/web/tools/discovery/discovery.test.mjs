import {afterEach,expect,test,vi} from 'vitest';
import {Window} from 'happy-dom';
import {html} from './html.mjs';
import {passage} from './corpus.mjs';
import {copyStatus,copyScope,sourceLink,teiSource,comparisonScans,libraryViewer} from './downloads.mjs';
import {sourceOffset} from '../../src/public-research/source-offset.mjs';
import {articleHref,editionHref,publicRange} from '../../src/corpus-reader/public-links.mjs';

afterEach(()=>vi.unstubAllGlobals());

test('HTML line-ending preprocessing keeps the edition’s exact code points at quote offsets',()=>{
  const original='🌳\r\nText & &#13;\r<end>\n';
  const window=new Window();
  try{
    // Apply HTML input stream preprocessing before the DOM decodes character references.
    window.document.body.innerHTML=`<p>${html(original)}</p>`.replace(/\r\n?/g,'\n');
    expect(window.document.body.textContent).toBe(original);
  } finally { window.close(); }
});

test('a reading copy stays bound to its approved text, scope, terms and credit',()=>{
  const url='https://creativecommons.org/licenses/by-sa/4.0/';
  const sourceUrl='https://github.com/owner/repo/blob/'+'f'.repeat(40)+'/data/book.xml';
  const e={upstreamDigest:'2'.repeat(64),document:{id:'work',title:'Work',author:'Writer'},
    version:{id:'example',revision:'a',sourceUrl,license:{url},attribution:'Translator and source'},
    selected:{packetSha256:'packet',rightsSha256:'record',coverageLimit:'Chapter I'},
    rights:{redistribution_posture:'authorized_with_conditions',derivative_posture:'allowed_with_conditions',
      visibility:'public_payload',jurisdictions_reviewed:['US'],assessment_status:'licensed',license_uri:url,source_refs:[url,sourceUrl]}};
  const choice={scope:copyScope(e),mode:'cc-by-sa',teiBasis:'header',teiCredit:'Source editor',teiHeaderSha256:'1'.repeat(64)};
  expect(copyStatus(e,choice)).toBe('cc-by-sa');
  expect(copyStatus({...e,upstreamDigest:'3'.repeat(64)},choice)).toBe('needs-review');
  expect(copyStatus(e,{...choice,teiBasis:'edition'})).toBe('needs-review');
  const archived={...choice,teiBasis:'repository',teiNotice:teiSource(sourceUrl).terms};
  expect(copyStatus(e,archived)).toBe('needs-review');
  expect(copyStatus(e,{...archived,delivery:'reviewed-countries'})).toBe('cc-by-sa');
  expect(copyStatus(e,{...archived,delivery:'reviewed-countries',teiNotice:'https://example.org/'})).toBe('needs-review');
  expect(copyStatus(e,undefined)).toBe('needs-review');
  expect(copyStatus(e,{...choice,teiHeaderSha256:null})).toBe('needs-review');
  for(const [name,field] of [['version','revision'],['version','attribution'],['selected','coverageLimit'],
    ['selected','rightsSha256'],['rights','visibility'],['rights','derivative_posture']]){
    expect(copyStatus({...e,[name]:{...e[name],[field]:'changed'}},choice)).toBe('needs-review');
  }
  expect(teiSource(sourceUrl).file).toBe('https://raw.githubusercontent.com/owner/repo/'+'f'.repeat(40)+'/data/book.xml');
  expect(teiSource(sourceUrl.replace('f'.repeat(40),'main'))).toBeNull();
  expect(sourceLink('https://www.gutenberg.org/files/1998/1998-0.txt')).toBe('https://www.gutenberg.org/ebooks/1998');
});

test('a scan stays with its edition and volume and a library link preserves its locator',()=>{
  const base='https://en.wikisource.org/wiki/';
  const edition={version:{id:'v',revision:'a',sourceUrl:base+'Book'},document:{id:'work'},selected:{}};
  const page={index:base+'Index:One_book.djvu',url:base+'Page:One_book.djvu/12',leaf:12};
  const choice={scope:copyScope(edition),scans:[page]};
  expect(comparisonScans(edition,choice)).toEqual([{...page,label:'One book.djvu'}]);
  expect(comparisonScans({...edition,version:{...edition.version,revision:'b'}},choice)).toEqual([]);
  const alternate={url:'https://example.org/other-print',label:'Other edition',kind:'other-print'};
  expect(comparisonScans(edition,{...choice,scans:[alternate]})).toEqual([alternate]);
  expect(()=>comparisonScans(edition,{...choice,scans:[{...alternate,kind:'unclassified'}]})).toThrow(/print identification/);
  const other={...page,index:base+'Index:Other_book.djvu'};
  expect(()=>comparisonScans(edition,{...choice,scans:[other]})).toThrow(/volume mismatch/);
  expect(libraryViewer('http://www.archive.org/stream/book#page/149/mode/2up')).toEqual(
    {url:'https://archive.org/stream/book#page/149/mode/2up',label:'Internet Archive'});
  expect(libraryViewer('https://archive.org.example.org/details/book')).toBeNull();
});

test('a quote keeps intermediate units, Unicode boundaries and the exact edition',()=>{
  const units=['a𐅝b','c','de'].map((text,i)=>({text,id:String(i),ordinal:i+1}));
  const edition={document:{id:'w'},version:{id:'v',revision:'now'},units};
  const map=new Map(units.map(unit=>[unit.id,{edition,unit}]));
  const cite={u:['0','2'],s:1,e:1,versionId:'v',revision:'now'};
  expect(passage(map,cite).span).toBe('𐅝b\nc\nd');
  expect(passage(map,{...cite,revision:'previous'})).toBeNull();
  expect(passage(map,{...cite,u:['2','0']})).toBeNull();
  expect(sourceOffset(units[0].text,3,true)).toBe(2);
  expect(()=>sourceOffset(units[0].text,2,true)).toThrow(/splits/);
});

test('agent addresses use the published range only, without sending selected text or a draft',async()=>{
  const path='/read/text/v/quote/'+'c'.repeat(64)+'/';
  const range={documentId:'doc',versionId:'v',revision:'current',
    selections:[{unitId:'u',start:2,raw:'personal text'},{unitId:'end',end:4}]};
  const index={schema:'tos.discovery.edition.v1',versionId:'v',workId:'doc',revision:'current',
    units:[{id:'u',quotes:[{start:2,last:'end',end:4,path}]}]};
  const fetch=vi.fn(async()=>Response.json(index));
  vi.stubGlobal('fetch',fetch);
  expect((await publicRange(range)).quote).toBe(path);
  expect(await publicRange({...range,revision:'old'})).toBeNull();
  expect(editionHref({id:'v',retainedSnapshot:true})).toBeNull();
  expect(editionHref({id:'../v'})).toBeNull();
  expect(await articleHref('antiquity','my private note','ru')).toBeNull();
  expect(fetch.mock.calls).toEqual([['/read/index/v.json'],['/read/index/v.json'],['/read/index/reference-antiquity.json']]);
});
