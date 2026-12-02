import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,rmSync,writeFileSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fetchLayers,layerSources,layersIssues,placeLayers,writeManifest} from './layers.mjs';

test('immutable project Git fallback is pinned and still verifies exact bytes',async()=>{
  const root=mkdtempSync(join(tmpdir(),'tos-layer-immutable-'));
  const originalFetch=globalThis.fetch;
  try{
    execFileSync('git',['init','--quiet',root]);
    const home=join(root,'bonsai','sample');mkdirSync(join(home,'tokens'),{recursive:true});
    const commit='a'.repeat(40),bytes=Buffer.from('exact layer bytes');
    writeFileSync(join(home,'layers.json'),JSON.stringify({schema:'tos.bonsai.layers.v1',gitObjectCommit:commit,paths:['tokens/'],entries:[]}));
    writeFileSync(join(home,'tokens','one.json'),bytes);
    const layers=writeManifest(home),entry=layers.entries[0];
    assert.deepEqual(layersIssues(layers),[]);
    assert.ok(layersIssues({...layers,gitObjectCommit:'main'}).includes('gitObjectCommit'));
    assert.ok(layersIssues({...layers,gitObjectCommit:[commit]}).includes('gitObjectCommit'));
    assert.throws(()=>layerSources(root,{}, {...layers,gitObjectCommit:'main'}),/invalid gitObjectCommit/);
    rmSync(join(home,'tokens','one.json'));
    let seen='';
    globalThis.fetch=async url=>{seen=String(url);return {ok:true,arrayBuffer:async()=>Buffer.from('wrong')}};
    const source=layerSources(root,{},layers).find(item=>item.name==='immutable-git');
    assert.deepEqual((await fetchLayers(home,{sources:[source]})).unresolved,['tokens/one.json']);
    assert.equal(seen,`https://raw.githubusercontent.com/8Dionysus/Tree-of-Sophia/${commit}/sha256/${entry.sha256}`);
    globalThis.fetch=async url=>String(url).includes('raw.githubusercontent.com')
      ? {ok:true,arrayBuffer:async()=>bytes} : {ok:false};
    const placed=await placeLayers(root,join(root,'output'));
    assert.equal(placed.files,1);
    assert.deepEqual(readFileSync(join(home,'tokens','one.json')),bytes);
    assert.deepEqual(readFileSync(join(root,'output','sha256',entry.sha256)),bytes);
  }finally{globalThis.fetch=originalFetch;rmSync(root,{recursive:true,force:true});}
});
