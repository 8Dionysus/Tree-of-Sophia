import {afterEach,expect,test,vi} from 'vitest';
import {mountCognitiveSession} from './cognitive-session.mjs';

class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.listeners={};this.attributes={};this.dataset={};this.value='';this.textContent='';}
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=[...items];}
  setAttribute(key,value){this.attributes[key]=value;}
  addEventListener(key,fn){this.listeners[key]=fn;}
  get childElementCount(){return this.children.length;}
}
const all=root=>[root,...root.children.flatMap(all)];
const text=root=>all(root).map(item=>item.textContent).join(' ');
const active=[];
afterEach(()=>{for(const session of active.splice(0))session.destroy();vi.unstubAllGlobals();});
function fixture(onHelpChange=()=>{}){
  vi.stubGlobal('document',{createElement:tag=>new Element(tag)});vi.stubGlobal('location',{href:'http://localhost/zarathustra/'});
  const saved=new Map(),copy=value=>value===undefined?undefined:structuredClone(value);
  let revision=0;
  const notebook={
    getPreference:async key=>copy(saved.get(key)),
    getRevision:async()=>revision,
    setPreference:async(key,value,options)=>{
      if(options&&JSON.stringify(options.expectedValue)!==JSON.stringify(saved.get(key)))throw Object.assign(new Error('conflict'),{code:'conflict'});
      saved.set(key,copy(value));revision++;
    },
    exportPacket:vi.fn(async()=>({revision,preferences:[...saved].map(([key,value])=>({key,value:copy(value)}))})),
  };
  let question='Первый вопрос',questionReady=true,saveAllowed=true;
  const api={getQuestion:()=>question,ensureCurrentQuestion:async()=>questionReady,setQuestion:vi.fn(async value=>{if(!saveAllowed)return false;question=value;return true;})};
  const counter={ru:'Лев сначала говорит «нет»',en:'The lion first says no',grounds:[{w:'also-sprach-zarathustra',c:'I.02',u:['tos.text-unit.sid-a','tos.text-unit.sid-a']}]};
  const index={revision:'r1',get:id=>['one','source'].includes(id)?{id,title:{ru:id},kind:id==='source'?'passage':'conception'}:id==='link'?{id,title:{ru:'связь'},kind:'relation',record:{assessment:{verdict:'revise',counter_reading:counter}}}:null,inspect:id=>index.get(id)};
  const mount=(tabApi=api)=>{const root=new Element('div'),session=mountCognitiveSession({root,notebook,index,api:tabApi,profile:'test',getSelection:()=> 'one',onHelpChange});active.push(session);return {root,session};};
  return {saved,api,index,mount,notebook,setReady:value=>{questionReady=value;},setSaveAllowed:value=>{saveAllowed=value;}};
}

test('simultaneous first visits share one active session and one header',async()=>{
  const f=fixture(),tabs=[f.mount(),f.mount(),f.mount()];
  const headers=await Promise.all(tabs.map(t=>t.session.ready));
  expect(new Set(headers.map(h=>h.id)).size).toBe(1);
  expect([...f.saved.keys()].filter(k=>k.includes(':session:'))).toHaveLength(1);
});

test('queues research requests while preserving navigation as a separate trace, and resumes exact replies',async()=>{
  const f=fixture(),first=f.mount();await first.session.ready;
  await first.session.record('open',{id:'one'});await first.session.record('mode');
  const thought=await first.session.record('thought',{text:'Моя обоснованная мысль.'});
  const next=await first.session.dispatch('next-event',{timeout_ms:0});expect(next.event.id).toBe(thought.id);
  const log=all(first.root).find(item=>item.className==='cognitive-log'),trace=all(first.root).find(item=>item.className==='cognitive-trace');
  expect(text(log)).toContain('Моя обоснованная мысль.');expect(text(log)).not.toContain('Открыт предмет');expect(text(trace)).toContain('Открыт предмет');expect(text(trace)).not.toContain('Ожидает ответа');
  const response={event_id:thought.id,question_revision:thought.question_revision,index_revision:thought.index_revision,actor:'agent',kind:'feedback',body:'Ответ по выбранному месту.',source_ids:['source'],next_step:'Проверить контекст.'};
  const delivered=await first.session.dispatch('respond',response);expect(delivered.replayed).toBe(false);
  first.session.destroy();active.splice(active.indexOf(first.session),1);
  const reopened=f.mount();await reopened.session.ready;expect((await reopened.session.context()).session_id).toBe(thought.session_id);
  expect((await reopened.session.dispatch('next-event',{timeout_ms:0})).event).toBeNull();
  expect((await reopened.session.dispatch('respond',response)).replayed).toBe(true);
  await expect(reopened.session.dispatch('respond',{...response,next_step:'Другой следующий шаг.'})).rejects.toThrow('already preserved');
  const second=await reopened.session.record('thought',{text:'Следующая мысль.'});expect((await reopened.session.dispatch('next-event',{timeout_ms:0})).event.id).toBe(second.id);
});

test('saves the question through its existing owner and retains an unsaved draft on conflict',async()=>{
  const f=fixture(),{root,session}=f.mount();await session.ready;
  const question=all(root).find(item=>item.attributes['aria-label']==='Вопрос исследования'),save=all(root).find(item=>item.tagName==='button'&&item.textContent==='Сохранить вопрос');
  question.value='Новый вопрос';question.listeners.input();save.listeners.click();
  await vi.waitFor(()=>expect(text(root)).toContain('Вопрос сохранён.'));expect(f.api.setQuestion).toHaveBeenCalledWith('Новый вопрос');
  const event=(await session.dispatch('next-event',{timeout_ms:0})).event;expect(event.type).toBe('question');expect(event.question).toBe('Новый вопрос');expect(event.question_revision).toBe(1);
  f.setSaveAllowed(false);question.value='Несохранённый черновик';question.listeners.input();save.listeners.click();
  await vi.waitFor(()=>expect(text(root)).toContain('Вопрос не сохранён'));expect(question.value).toBe('Несохранённый черновик');
  f.setReady(false);await expect(session.record('thought',{text:'Не сохранять поверх конфликта.'})).rejects.toThrow('конфликт');
  expect([...f.saved.values()].filter(value=>value?.schema==='tos_cognitive_event_v1')).toHaveLength(1);
});

test('skips stale replies and proceeds to the next request',async()=>{
  const f=fixture(),{session}=f.mount();await session.ready;
  const thought=await session.record('thought',{text:'First'});
  await f.api.setQuestion('Changed');const later=await session.record('question',{text:'Changed'});
  const reply={event_id:thought.id,question_revision:thought.question_revision,index_revision:thought.index_revision,body:'Historical reply'};
  expect((await session.dispatch('respond',reply)).response.stale).toBe(true);
  expect((await session.dispatch('next-event',{timeout_ms:0})).event.id).toBe(later.id);
});

test('two tabs see persisted events and responses',async()=>{
  const f=fixture(),human=f.mount();await human.session.ready;const agent=f.mount();await agent.session.ready;
  const thought=await human.session.record('thought',{text:'Across tabs'});
  expect((await agent.session.dispatch('next-event',{timeout_ms:0})).event.id).toBe(thought.id);
  await agent.session.dispatch('respond',{event_id:thought.id,question_revision:thought.question_revision,index_revision:thought.index_revision,body:'Reply across tabs'});
  await vi.waitFor(()=>expect(text(human.root)).toContain('Reply across tabs'),{timeout:2500});
});

test('polling reads the notebook revision without exporting an unchanged journal',async()=>{
  vi.useFakeTimers();
  try{
    const f=fixture(),{session}=f.mount();await session.ready;
    await vi.advanceTimersByTimeAsync(3100);
    expect(f.notebook.exportPacket).toHaveBeenCalledTimes(1);
  }finally{vi.useRealTimers();}
});

test('a second tab reads the question another tab saved before it answers',async()=>{
  const f=fixture(),human=f.mount();await human.session.ready;
  let shown=f.api.getQuestion();const tabApi={...f.api,getQuestion:()=>shown,refreshQuestion:vi.fn(async()=>{shown=f.api.getQuestion();return true;})};
  const agent=f.mount(tabApi);await agent.session.ready;
  await f.api.setQuestion('Новый вопрос');const asked=await human.session.record('question',{text:'Новый вопрос'});
  const next=await agent.session.dispatch('next-event',{timeout_ms:0});
  expect(next.event.id).toBe(asked.id);expect(next.context.question).toBe('Новый вопрос');expect(next.context.question_revision).toBe(asked.question_revision);
  const reply=await agent.session.dispatch('respond',{event_id:asked.id,question_revision:asked.question_revision,index_revision:asked.index_revision,body:'Ответ на новый вопрос'});
  expect(reply.response.stale).toBe(false);
  expect((await agent.session.dispatch('context')).question).toBe('Новый вопрос');
});

test('keeps a thought draft when paused',async()=>{
  const f=fixture(),{root,session}=f.mount();await session.ready;await session.dispatch('pause');
  const answer=all(root).find(item=>item.attributes['aria-label']==='Моя мысль или ответ агенту'),form=all(root).find(item=>item.tagName==='form');
  answer.value='Keep this';form.listeners.submit({preventDefault(){}});
  await vi.waitFor(()=>expect(all(root).find(item=>item.tagName==='button'&&item.textContent==='Отправить мысль').disabled).toBe(false));
  expect(answer.value).toBe('Keep this');
});


test('propagates assistance selector changes to the learning map',async()=>{
 const onHelpChange=vi.fn(),f=fixture(onHelpChange),{root,session}=f.mount();await session.ready;
 const level=all(root).find(item=>item.tagName==='select');level.value='heavy';level.listeners.change();
 await vi.waitFor(()=>expect(onHelpChange).toHaveBeenCalledWith('heavy'));
});

test('the agent takes the role the person chooses; an opponent receives the link\'s recorded counter-reading',async()=>{
  const f=fixture(),{root,session}=f.mount();await session.ready;
  expect((await session.context({id:'link'})).role.id).toBe('guide');
  expect((await session.context({id:'link'})).counter_reading).toBeUndefined();
  const role=all(root).filter(item=>item.tagName==='select')[1];
  expect(role.children.map(option=>option.value)).toEqual(['guide','opponent']);
  role.value='opponent';role.listeners.change();
  await vi.waitFor(async()=>expect((await session.context({id:'link'})).role.id).toBe('opponent'));
  const context=await session.context({id:'link'});
  expect(context.counter_reading).toMatchObject({en:'The lion first says no',grounds:[{c:'I.02'}]});
  expect(context.task).toContain('counter-reading');
  expect((await session.context({id:'one'})).counter_reading).toBeUndefined();
});
