import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect,test} from 'vitest';
import {strFromU8,unzipSync} from 'fflate';
import {buildBooks} from './books.mjs';

const corpusRoot=fileURLToPath(new URL('../../public/public-corpus/',import.meta.url));
const sha256=value=>createHash('sha256').update(value).digest('hex');
const sourceJson=path=>JSON.parse(readFileSync(`${corpusRoot}/${path}`,'utf8'));
const readUnits=version=>version.pages.flatMap(page=>sourceJson(page.path).units);
const noticeFor=version=>({title:'Source and edition details',credit:version.attribution,details:['Source text was retained in its supplied order for this test.'],sources:[{url:version.sourceUrl,label:version.label}],modified:'2026-12-12T00:00:00Z'});
const decodeXMLText=value=>value.replace(/&#13;/gu,'\r').replace(/&#9;/gu,'\t').replace(/&gt;/gu,'>').replace(/&lt;/gu,'<').replace(/&amp;/gu,'&');

// Source-only checkouts have the manifest, while the public build hydrates its hashed assets.
const hydrated=existsSync(corpusRoot+sourceJson('manifest.json').documents[0].manifest.path);
const withCorpus=test.runIf(hydrated);

function extractedUnits(content){
  const out=[],matcher=/<p id="unit-(\d+)"[^>]*>([\s\S]*?)<\/p>|<h[2-6] id="unit-(\d+)"[^>]*>([\s\S]*?)<\/h[2-6]>/gu;
  for(const match of content.matchAll(matcher))out.push({ordinal:Number(match[1]??match[3]),text:decodeXMLText(match[2]??match[4])});
  return out;
}
function textHasEveryUnit(txt,units){
  const value=strFromU8(txt);let offset=0;
  for(const unit of units){
    if(!unit.text)continue;
    const at=value.indexOf(unit.text,offset);
    if(at<0)return false;
    offset=at+unit.text.length;
  }
  return true;
}
function verifyStoredMimetype(epub){
  const view=new DataView(epub.buffer,epub.byteOffset,epub.byteLength);
  expect(view.getUint32(0,true)).toBe(0x04034b50);
  expect(view.getUint16(8,true)).toBe(0);
  const nameLength=view.getUint16(26,true),extraLength=view.getUint16(28,true);
  const name=strFromU8(epub.subarray(30,30+nameLength));
  expect(name).toBe('mimetype');
  expect(strFromU8(epub.subarray(30+nameLength+extraLength,30+nameLength+extraLength+20))).toBe('application/epub+zip');
}

withCorpus('builds deterministic EPUB and TXT for all public-corpus versions without dropping or reordering source units',()=>{
  const manifest=sourceJson('manifest.json');
  let versionCount=0,unitCount=0,checkedPdm=false;
  let firstResult=null;
  const gutenberg=[];
  for(const docEntry of manifest.documents){
    const document=sourceJson(docEntry.manifest.path);
    for(const version of document.versions){
      const units=readUnits(version),joined=units.map(unit=>unit.text).join('');
      expect(units.length).toBe(version.unitCount);
      expect(sha256(joined)).toBe(version.revision);
      const result=buildBooks({document,version,units,notice:noticeFor(version)});
      const files=unzipSync(result.epub),content=strFromU8(files['EPUB/content.xhtml']),packageXml=strFromU8(files['EPUB/package.opf']),nav=strFromU8(files['EPUB/nav.xhtml']);
      const recovered=extractedUnits(content);
      expect(recovered).toHaveLength(units.length);
      for(let i=0;i<units.length;i++){
        expect(recovered[i].ordinal).toBe(units[i].ordinal);
        expect(recovered[i].text).toBe(units[i].text);
      }
      expect(textHasEveryUnit(result.txt,units)).toBe(true);
      expect(packageXml).toContain(version.revision);
      expect(packageXml).toContain(version.license.label);
      for(const entry of version.structure)expect(nav).toContain(`content.xhtml#unit-${String(units.find(unit=>unit.id===entry.unitId).ordinal).padStart(6,'0')}`);
      verifyStoredMimetype(result.epub);
      if(version.id==='gutenberg-7205-de'||version.id==='gutenberg-1998-common-en'){
        const first=version.structure.length?units.findIndex(unit=>unit.id===version.structure[0].unitId):0;
        expect(first).toBeGreaterThan(0);
        expect(content).toContain('<section id="intro"');
        expect(content).toContain(version.language==='de'?'<h2>Einführung</h2>':'<h2>Introduction</h2>');
        for(const unit of units.slice(0,first))expect(recovered[unit.ordinal-1].text).toBe(unit.text);
        gutenberg.push({document,version,units,result});
      }
      if(version.license.url==='https://creativecommons.org/publicdomain/mark/1.0/'){
        expect(packageXml).toContain(version.license.label);
        expect(packageXml).not.toContain('CC BY-SA 4.0');
        checkedPdm=true;
      }
      if(!firstResult)firstResult={document,version,units,result};
      versionCount++;
      unitCount+=units.length;
    }
  }
  expect(versionCount).toBeGreaterThanOrEqual(manifest.documents.length);
  expect(unitCount).toBeGreaterThanOrEqual(versionCount);
  expect(checkedPdm).toBe(true);
  expect(gutenberg).toHaveLength(2);
  const repeated=buildBooks({...firstResult,notice:noticeFor(firstResult.version)});
  expect(repeated.epub).toEqual(firstResult.result.epub);
  expect(repeated.txt).toEqual(firstResult.result.txt);
},120000);

withCorpus('rejects incomplete and reordered units before making a reading copy',()=>{
  const manifest=sourceJson('manifest.json'),docEntry=manifest.documents[0],document=sourceJson(docEntry.manifest.path),version=document.versions[0],units=readUnits(version),notice=noticeFor(version);
  expect(()=>buildBooks({document,version,units:units.slice(0,-1),notice})).toThrow('Expected');
  const reordered=[units[1],units[0],...units.slice(2)];
  expect(()=>buildBooks({document,version,units:reordered,notice})).toThrow('out of order');
  const changedText=units.map((unit,index)=>index===0?{...unit,text:`${unit.text} altered`}:unit);
  expect(()=>buildBooks({document,version,units:changedText,notice})).toThrow('does not match version.revision');
});
