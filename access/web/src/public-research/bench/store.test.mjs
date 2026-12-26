import {expect,test} from 'vitest';
import {activeBench,openSubject,putFragment,trayAdd,updateThought} from './model.mjs';
import {collectGround,draftAt,finishDraft} from '../inquiry-model.mjs';
import {benchKey,createBenchStore} from './store.mjs';

const memory=()=>{const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,String(value)),map};};

test('the store writes each change with a new revision and reads it back',()=>{
  const storage=memory(),store=createBenchStore({profile:'zarathustra',storage});
  store.update(state=>openSubject(state,{kind:'node',id:'material:x'}).state);
  expect(store.state.revision).toBe(1);
  const again=createBenchStore({profile:'zarathustra',storage});
  expect(Object.keys(activeBench(again.state).windows)).toHaveLength(1);
  store.dispose();again.dispose();
});

test('the way back and forward',()=>{
  const store=createBenchStore({profile:'zarathustra',storage:memory()});
  store.update(state=>trayAdd(state,{kind:'node',id:'a'}));
  store.update(state=>trayAdd(state,{kind:'node',id:'b'}));
  store.undo();expect(activeBench(store.state).tray).toHaveLength(1);
  store.redo();expect(activeBench(store.state).tray).toHaveLength(2);
  store.dispose();
});

test('a tray undo keeps the inquiry and the original offsets behind two translations',()=>{
  const profile='zarathustra',storage=memory(),store=createBenchStore({profile,storage});
  const cite={w:'also-sprach-zarathustra',c:'III.13',u:['p','p'],s:5,e:12,revision:'v1'};
  const origin={item:'link',revision:'a',token:'1-x'};
  let id;
  for(const [language,s] of [['de',5],['ru',5],['de',1]]){
    const fragment=putFragment(store.state,{cite:{...cite,s},witness:{language}});
    store.update(()=>fragment.state);
    store.update(state=>{
      const result=collectGround(state,id,fragment.id,origin);
      id=result.id;return result.state;
    },{history:false});
  }
  const draft=draftAt(store.state,cite);
  expect(draft.grounds).toHaveLength(2);
  store.update(s=>updateThought(s,id,()=>({thesis:'Edited'})),{history:false});
  expect(finishDraft(store.state,draft,'late')).toBe(store.state);
  store.undo();
  const copy=createBenchStore({profile,storage});
  const saved=copy.state.thoughts[id];
  expect(saved.thesis).toBe('Edited');
  expect(saved.grounds.map(k=>copy.state.fragments[k].cite.s)).toEqual([5,1]);
  expect(saved.inquiry.origins.map(o=>o.fragment)).toEqual(saved.grounds);
  expect(draftAt(copy.state,{...cite,revision:'v2'})).toBeUndefined();
  store.dispose();copy.dispose();
});

test('a change made in another tab first is kept: the operation runs again on it',()=>{
  const storage=memory(),one=createBenchStore({profile:'zarathustra',storage}),two=createBenchStore({profile:'zarathustra',storage});
  one.update(state=>trayAdd(state,{kind:'node',id:'a'}));
  two.update(state=>trayAdd(state,{kind:'node',id:'b'}));
  const stored=JSON.parse(storage.map.get(benchKey('zarathustra')));
  expect(stored.benches[0].tray.map(item=>item.subject.id)).toEqual(['a','b']);
  one.dispose();two.dispose();
});

test('an unreadable stored bench gives way to an empty one and says why',()=>{
  const storage=memory();storage.setItem(benchKey('antiquity'),'{"schema":"other"}');
  const store=createBenchStore({profile:'antiquity',storage});
  expect(store.state.benches).toHaveLength(1);expect(store.error).toBeTruthy();
  store.dispose();
});

test('stale undo preserves an edit saved in a second tab before its storage event',()=>{
  const storage=memory(),profile='zarathustra';
  const first=createBenchStore({profile,storage}),second=createBenchStore({profile,storage});
  first.update(state=>trayAdd(state,{kind:'node',id:'a'}));
  second.update(state=>trayAdd(state,{kind:'node',id:'b'}));
  first.undo();
  const saved=JSON.parse(storage.getItem(benchKey(profile)));
  expect(saved.revision).toBe(2);
  expect(activeBench(saved).tray.map(entry=>entry.subject.id)).toEqual(['a','b']);
  expect(first.canUndo()).toBe(false);
  first.dispose();second.dispose();
});
