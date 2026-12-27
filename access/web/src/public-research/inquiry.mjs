// The reading column stays mounted below the sheet. Escape, Android Back
// and the close button return to the very same quotation.
import {touchControls} from '../view-gestures.mjs';
import {putThought,sameSelection,updateThought} from './bench/model.mjs';
import {locateQuotation,passageAddress,wordsOf} from './bench/place.mjs';
import {loadChapter} from './bench/witnesses.mjs';
import {chapterName,readingLanguages} from './fragments.mjs';
import {localeValue} from './locale.mjs';
import {readingChecks,readingOverlap,readingVisit} from './link-reading.mjs';
import {resolveSourceLocator} from './source-address.mjs';
import {referenceKey} from '../corpus-reader/model.mjs';
import {stepLimit} from './workspace-view.mjs';
import {collectGround,draftAt,finishDraft,readGround,saveBenchStep} from './inquiry-model.mjs';
import {thoughtThreads} from './personal-kind.mjs';
import {inquiryWord} from './inquiry-words.mjs';
import './inquiry.css';

const el=(tag,cls,text)=>{
  const node=document.createElement(tag);
  node.className=cls;
  if(text)node.textContent=text;
  return node;
};
const button=(title,cls,act)=>{
  const b=el('button',cls,title);b.type='button';b.addEventListener('click',act);return b;
};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

// A reload can cancel a queued Web Lock even after the dialog has closed.
// Only uncommitted text lives in this tab. Never replay it over an edit
// already committed in another tab or over a different selection.
const recoveryKey='tos.inquiry.pending.zarathustra';
function readPending(draft){
  try{
    const pending=JSON.parse(sessionStorage.getItem(recoveryKey));
    if(same(pending?.before,draft)&&typeof pending.question==='string'&&typeof pending.thesis==='string')return pending;
  }catch{}
  return null;
}
function keepPending(before,question,thesis){
  const ticket=JSON.stringify({before,question,thesis});
  try{sessionStorage.setItem(recoveryKey,ticket);}catch{}
  return ()=>{
    try{if(sessionStorage.getItem(recoveryKey)===ticket)sessionStorage.removeItem(recoveryKey);}catch{}
  };
}

export function mountInquiry({shell,locale,api,workspace,shelf,fragments,bench,index,coreView,returnToCard,
  openPublicAddress,pickDraft,active,visibility,notify,showStep}){
  const t=key=>inquiryWord(key,locale());
  const {store}=bench;
  const update=op=>store.update(op,{history:false});
  const dialog=el('dialog','ps-dialog iq');
  touchControls(dialog,'button');
  const bar=el('div','iq-bar'),content=el('div','iq-content'),status=el('p','iq-status'),foot=el('div','iq-foot');
  const leave=()=>{if(writing)pickDraft('');dialog.close();};
  const all=button('','iq-all',()=>void showList()),close=button('×','iq-close',leave);
  const dock=el('span','iq-dock');dock.dataset.appDock='';
  bar.tabIndex=-1;bar.autofocus=true;
  bar.append(all,dock,close);status.setAttribute('role','status');dialog.append(bar,content,status,foot);
  let writing=null,seed=null,trigger=null,turn=0;
  const report=(message,error=false)=>{status.textContent=message;status.dataset.error=String(error);};
  const savedDraft=()=>report(t(store.error?'localError':store.persistent?'drafting':'tab'),!!store.error);
  const savedThought=id=>Object.values(store.state.thoughts).find(t=>t.saved===id);
  const originOf=(draft,id)=>draft?.inquiry?.origins.find(o=>o.fragment===id);
  const getThreads=()=>thoughtThreads(workspace.getState());
  const flush=()=>writing?.flush();
  const hidden=()=>{if(document.hidden)void flush();};
  document.addEventListener('visibilitychange',hidden);
  window.addEventListener('pagehide',flush);
  window.addEventListener('tos-android-inactive',flush);
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  dialog.addEventListener('cancel',()=>{if(writing)pickDraft('');});
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    turn++;void flush();writing=null;visibility(false);
    if(trigger?.isConnected)trigger.focus({preventScroll:true});
    seed=trigger=null;content.replaceChildren();foot.replaceChildren();
  });
  function start(list=false){
    turn++;writing=null;
    content.replaceChildren();foot.replaceChildren();report('');
    all.textContent=(list?'':'‹ ')+t('inquiries');all.disabled=list;
    close.setAttribute('aria-label',t('close'));
    dialog.setAttribute('aria-label',t('inquiries'));
    if(!dialog.open){shell.append(dialog);visibility(true);dialog.showModal();}
    bar.focus({preventScroll:true});content.scrollTop=0;
    return turn;
  }
  const checked=async op=>{
    const at=turn;
    try{return await op();}catch{if(turn===at)report(t('stale'),true);}
  };
  function header(text){
    const title=el('h2','iq-title',text);content.append(title);
    return title;
  }
  function reading(origin){
    if(!origin?.token||origin.revision!==index.revision)return null;
    const item=index.get(origin.item);
    if(!item?.record||item.kind!=='relation')return null;
    return coreView.linkReadings(item.record);
  }
  async function visit(origin,cite,at){
    if(!origin||origin.revision!==index.revision)return false;
    if(origin.token){
      const data=reading(origin),step=data&&readingVisit(data,origin.token);
      if(!step)return false;
      const chapter=await loadChapter(step.cite.c);
      if(!sameSelection(locateQuotation(step.cite,chapter)??step.cite,cite))return false;
    }
    return at===turn&&dialog.open&&returnToCard(origin,cite);
  }
  async function showSource(fragment,origin){
    const at=turn,{cite}=fragment;
    await flush();
    if(!await visit(origin,cite,at)){
      if(turn!==at||!dialog.open)return;
      await fragments.showChapter(cite.c,cite);
    }
    if(turn===at)dialog.close();
  }
  function sourceRow(list,{fragment,chapter,address,words},origin,tag,remove){
    const row=el('div','iq-source'),top=el('div','iq-source-head');
    const jump=button(address+' · '+chapterName(chapter,locale())+'\u00a0↗','iq-address',
      ()=>void checked(()=>showSource(fragment,origin?.token&&alternate?{...origin,original:quote.lang==='de'}:origin)));
    jump.title=t(origin?'card':'source');
    top.append(jump);
    if(remove){
      const x=button('×','iq-remove',remove);x.setAttribute('aria-label',t('remove')+' · '+address);top.append(x);
    }
    row.append(top);
    if(tag||origin?.context)row.append(el('div','iq-tag',[tag,origin?.context?t('passage'):''].filter(Boolean).join(' · ')));
    const {primary,alternate}=readingLanguages(locale());
    const lang=primary.find(l=>l!=='de');
    const text=lang&&wordsOf(fragment.cite,chapter,lang);
    const quote=el('blockquote','iq-words');
    const toggle=button('','iq-toggle',()=>paint(quote.lang!=='de'));
    const paint=de=>{
      quote.lang=de?'de':lang;quote.textContent=de?words:text;
      toggle.textContent=de?t('translation')+' · '+lang?.toUpperCase():t('exactWords');
      toggle.setAttribute('aria-pressed',String(de));
    };
    paint(!text||origin?.original||!alternate&&primary[0]==='de');row.append(quote);
    if(text)row.append(toggle);
    list.append(row);
  }

  // A route is a convenience. Reopen a saved step through a card only
  // if its resolved selectors still agree with the saved shelf records.
  async function savedSources(list,step){
    const draft=savedThought(step.id);
    const refs=await Promise.all(step.proposal.sourceRefs.map(locator=>resolveSourceLocator(locator,shelf,api.provider)));
    if(!list.isConnected)return;
    const remaining=new Map(refs.map((r,i)=>[r.status==='exact'?referenceKey(r.reference):i,{...r,locator:step.proposal.sourceRefs[i]}]));
    const label=keys=>{
      if(!step.parent)return '';
      // Compare only this line of reasoning. A response on another branch
      // does not make a passage part of the current argument.
      const cited=[];
      for(let prior=step.parent;prior;prior=prior.parent){
        if(keys.every(k=>prior.proposal.sourceRefs.includes(remaining.get(k)?.locator)))cited.unshift(prior.number);
      }
      return cited.length?cited.map(n=>t('from')+' '+n).join(' · '):t('fresh');
    };
    for(const id of draft?.grounds??[]){
      if(!list.isConnected)break;
      const ground=await readGround(store.state.fragments[id],fragments,api).catch(()=>null);
      if(!ground||!ground.keys.every(k=>remaining.has(k)))continue;
      sourceRow(list,ground,originOf(draft,id),label(ground.keys));
      for(const key of ground.keys)remaining.delete(key);
    }
    for(const [key,{status,reference,recordId}] of remaining){
      if(status!=='exact'){list.append(el('p','iq-warning',t('stale')));continue;}
      const address={documentId:reference.target.workId,versionId:reference.versionId,revision:reference.target.textLayerSha256,unitId:reference.unitId,reference};
      const title=recordId&&(await shelf.get(recordId))?.title;
      const row=el('div','iq-source');
      row.append(button((title||t('source'))+' ↗','iq-address',()=>void checked(async()=>{
        await openPublicAddress(address);dialog.close();
      })));
      if(step.parent)row.append(el('div','iq-tag',label([key])));
      const page=await api.provider.window({...address,limit:1});
      const unit=page.units?.find(u=>u.id===reference.unitId);
      if(unit&&page.revision===address.revision)row.append(el('blockquote','iq-words',Array.from(unit.text).slice(reference.selector.start,reference.selector.end).join('')));
      list.append(row);
    }
  }

  async function checksFor(draft){
    const origins=draft?.inquiry?.origins;
    const origin=origins?.find(o=>o.token)??origins?.[0];
    if(!origin||origin.revision!==index.revision)return [];
    if(origin.token){
      const data=reading(origin);
      return data?readingChecks(data,origin.token).map(step=>({...step,data,item:origin.item})):[];
    }
    const cite=store.state.fragments[origin.fragment]?.cite;
    if(!cite)return [];
    const chapter=await loadChapter(cite.c),found=[];
    for(const {id,kind,record} of index.references(origin.item)){
      if(kind!=='relation'||record.admission!=='map')continue;
      const data=coreView.linkReadings(record);
      const match=readingOverlap(data,cite,chapter);
      if(match){
        const name=id=>localeValue(index.get(id)?.title,locale());
        const pair=[name(record.from),name(record.to)].filter(Boolean).join(' → ');
        found.push({...match,data,item:id,pair});
      }
    }
    return found.sort((a,b)=>a.rank-b.rank||a.span-b.span).slice(0,2);
  }
  function excerpt(cite,chapter){
    const lang=readingLanguages(locale()).primary[0],text=wordsOf(cite,chapter,lang);
    const line=el('p','iq-extract',text||wordsOf(cite,chapter));
    line.lang=text?lang:'de';return line;
  }
  function comparisons(container,draft,canUse){
    const section=el('section','iq-checks');section.hidden=true;container.append(section);
    void checked(async()=>{
      const checks=await checksFor(draft);
      if(!section.isConnected||!checks.length)return;
      section.append(el('h3','iq-label',t('compare')));
      for(const check of checks){
        const chapter=await loadChapter(check.cite.c);
        if(!section.isConnected)return;
        const exact=locateQuotation(check.cite,chapter),cite=exact??check.cite;
        const origin={item:check.item,revision:index.revision,token:check.token,context:!!(check.cite.q&&!exact)};
        const current=canUse?store.state.thoughts[writing.id]:draft;
        const used=current?.grounds.some(id=>sameSelection(store.state.fragments[id]?.cite,cite));
        const {data}=check;
        const claim=check.side?data.counter.text:data.reason;
        const other=check.side?data.counter.label||t('counter'):t(data.review?'review':'why');
        const why=check.near?t(check.near):check.other?other:t('same');
        const argument=(check.near||check.other)&&claim;
        if(used&&!argument)continue;
        const row=el('div','iq-check');
        row.append(button(why+' · '+passageAddress(cite,chapter)+'\u00a0↗','iq-address',()=>void checked(()=>showSource({cite},origin))));
        if(argument){
          if(check.near)row.append(el('span','iq-label',check.pair+(data.review||check.side?' · '+other:'')));
          const words=el('p','iq-extract',argument);
          if(check.side&&data.counter.lang)words.lang=data.counter.lang;
          row.append(words);
        }
        if(!used&&!check.shared&&(!check.near||!argument))row.append(excerpt(cite,chapter));
        if(canUse)addChoice(row,cite,origin);
        section.append(row);section.hidden=false;
      }
    });
  }
  function addChoice(row,cite,origin){
    const act=button('+ '+t('take'),'iq-take',()=>void checked(async()=>{
      const at=turn;
      await flush();
      if(at===turn)await collect({cite,origin},writing.id);
    }));
    const draft=store.state.thoughts[writing.id];
    if(draft?.grounds.some(id=>sameSelection(store.state.fragments[id]?.cite,cite))){
      act.disabled=true;act.textContent='✓ '+t('added');
    }
    row.append(act);
  }
  function describe(step){
    const label=t(step.role);
    if(!step.parent)return label;
    return label+' '+t(step.role==='objection'?'on':'after')+' '+step.parent.number;
  }
  async function begin(role='thesis',parentId=''){
    const at=turn;let draftId;
    await update(state=>{
      const result=putThought(state,{inquiry:{role,parentId,origins:[]}});
      draftId=result.id;return result.state;
    });
    if(at!==turn)return;
    if(draftId)edit(draftId);
    else report(t('full'),true);
  }
  function showThread(id,justSaved=false){
    const step=getThreads().steps.get(id);
    if(!step)return void showList();
    start();
    const root=step.thread[0].thought;
    if(!root.body.startsWith(root.title))header(root.title);
    const trail=el('div','iq-trail');
    content.append(trail);
    let selected;
    for(const row of step.thread){
      const here=row===step;
      const part=el('section','iq-step');
      part.dataset.role=row.role;
      const head=button('','iq-step-head',()=>{if(!here)showThread(row.id);});
      head.append(el('span','iq-number',String(row.number)),el('span','iq-step-label',describe(row)));
      head.setAttribute('aria-expanded',String(here));
      if(here)head.setAttribute('aria-current','step');
      part.append(head);trail.append(part);
      if(!here)continue;
      selected=part;
      const body=el('p','iq-statement',row.thought.body);
      part.append(body);
      const detail=el('div','iq-detail');part.append(detail);
      const list=el('div','iq-sources');detail.append(list);
      if(row.role==='revision'){
        let earlier=row.parent;
        while(earlier?.role==='objection')earlier=earlier.parent;
        if(earlier){
          const before=button('','iq-before',()=>showThread(earlier.id));
          before.append(el('span','iq-label',t('before')+' · '+t('step')+' '+earlier.number),el('span','',earlier.thought.body));
          part.insertBefore(before,body);body.prepend(el('span','iq-label',t('now')));
        }
      }
      void checked(()=>savedSources(list,row));
      comparisons(detail,savedThought(row.id),false);
    }
    const reply=role=>()=>{
      const draft=Object.values(store.state.thoughts).find(d=>!d.saved&&d.inquiry?.parentId===id&&d.inquiry.role===role);
      if(draft)edit(draft.id);else void checked(()=>begin(role,id));
    };
    const show=showStep(id);
    if(show)foot.append(button(t('onTree'),'iq-on-tree',()=>{dialog.close();show();}));
    foot.append(button(t('object'),'iq-object',reply('objection')),button(t('reviseStep'),'iq-revise',reply('revision')));
    report(t(justSaved?'saved':'private'));
    if(selected.offsetTop>content.clientHeight/2)content.scrollTop=selected.offsetTop;
  }

  async function showList(){
    const at=turn;
    await flush();
    if(at!==turn)return;
    if(writing)pickDraft('');
    start(true);
    const {threads,steps}=getThreads(),pending=Object.values(store.state.thoughts).filter(d=>d.inquiry&&!d.saved);
    const list=el('div','iq-library');content.append(list);
    const entry=(tag,body,open)=>{
      const b=button('','iq-entry',open);
      b.append(el('span','iq-label',tag),el('span','iq-entry-text',body));list.append(b);
    };
    for(const draft of pending.reverse()){
      const role=draft.inquiry.role,parent=steps.get(draft.inquiry.parentId);
      entry(t('draft')+' · '+t(role),draft.question||draft.thesis||parent?.thought.body||store.state.fragments[draft.grounds[0]]?.label||t('thesis'),()=>edit(draft.id));
    }
    for(const thread of threads.reverse()){
      const last=thread.at(-1);
      entry(t('step')+' '+last.number+' · '+describe(last),thread[0].thought.title,()=>showThread(last.id));
    }
    if(!list.childElementCount)list.append(el('p','iq-help',t('first')));
    foot.append(button('+ '+t('start'),'iq-save',()=>void checked(()=>seed?collect(seed):begin())));
    report(t('private'));
  }

  async function collect({cite,origin},id=''){
    const at=turn;
    const placed=await bench.layPassage({cite,language:'de'});
    if(at!==turn)return;
    let draftId;
    if(placed)await update(state=>{
      const next=collectGround(state,id,placed.id,origin,api.getQuestion?.()??'');
      draftId=next.id;return next.state;
    });
    if(at!==turn)return;
    if(draftId)edit(draftId);
    else if(dialog.open)report(t('full'),true);else notify(t('full'));
  }

  function edit(id){
    const draft=store.state.thoughts[id];
    if(!draft?.inquiry||draft.saved)return;
    const at=start();
    pickDraft(id);
    const {role,parentId}=draft.inquiry,parent=parentId&&getThreads().steps.get(parentId);
    const title=header(t(role));
    title.dataset.role=role;
    if(parent){
      const before=button('','iq-before',()=>void checked(async()=>{
        await flush();if(turn===at)showThread(parentId);
      }));
      before.append(el('span','iq-label',t('step')+' '+parent.number+' · '+describe(parent)),el('span','',parent.thought.body));
      content.append(before);
    }
    const recover=readPending(draft);
    const question=el('input','iq-question'),body=el('textarea','iq-body');
    question.type='text';question.placeholder=t('question');question.setAttribute('aria-label',question.placeholder);
    question.value=recover?.question??draft.question;question.maxLength=512;
    body.placeholder=t(({thesis:'claim',objection:'challenge',revision:'rethink'})[role]);
    body.setAttribute('aria-label',body.placeholder);
    body.value=recover?.thesis??draft.thesis;body.maxLength=stepLimit(role);body.rows=3;
    if(role==='thesis')content.append(question);
    content.append(body);
    const section=el('div','iq-grounds'),list=el('div','iq-sources');
    const choose=button('+ '+t(draft.grounds.length?'another':'choose'),'iq-choose',()=>dialog.close());
    section.append(el('h3','iq-label',t('evidence')+' · '+draft.grounds.length),choose);
    content.append(section,list);
    const save=button(t(role==='thesis'?'save':'saveStep'),'iq-save',()=>void submit());
    const exit=button(t('close'),'iq-back',leave);foot.append(exit,save);
    let timer=null,dirty=false,writingToStore=Promise.resolve(),expected=draft,busy=false,release;
    const available=()=>{save.disabled=busy||!body.value.trim()||!draft.grounds.length||!!(parentId&&!parent);};
    const sync=()=>{
      clearTimeout(timer);
      if(!dirty)return writingToStore;
      dirty=false;
      const fields={thesis:body.value,question:question.value},clear=release;
      writingToStore=Promise.resolve(update(state=>{
        if(!same(expected,state.thoughts[id])){expected=null;return state;}
        const next=updateThought(state,id,()=>fields);
        expected=next.thoughts[id];return next;
      })).then(()=>{
        if(!store.error)clear?.();
        if(turn===at&&!busy){
          if(!expected)report(t('conflict'),true);
          else if(!dirty)savedDraft();
        }
      });
      return writingToStore;
    };
    writing={id,flush:sync};
    function onInput(){
      if(expected)release=keepPending(expected,question.value,body.value);
      dirty=true;available();clearTimeout(timer);timer=setTimeout(sync,220);report(t('draft'));
    }
    for(const field of [question,body]){
      field.addEventListener('input',onInput);
      field.addEventListener('change',sync);
    }
    available();savedDraft();
    if(recover)onInput();
    if(parentId&&!parent)report(t('changed'),true);
    if(!draft.grounds.length)list.append(el('p','iq-help',t('need')));
    for(const source of draft.grounds){
      const row=el('div','iq-row');list.append(row);
      const remove=()=>void checked(async()=>{
        await sync();
        if(at!==turn||!expected)return;
        await update(state=>same(expected,state.thoughts[id])?updateThought(state,id,d=>({grounds:d.grounds.filter(g=>g!==source)})):state);
        if(at===turn)edit(id);
      });
      void checked(async()=>{
        const fragment=store.state.fragments[source],origin=originOf(draft,source);
        try{
          const ground=await readGround(fragment,fragments,api);
          if(at===turn)sourceRow(row,ground,origin,'',remove);
        }catch{
          if(at===turn)row.append(el('p','iq-warning',t('stale')),button(t('remove'),'iq-discard',remove));
        }
      });
    }
    if(parent){
      const prior=savedThought(parentId);
      if(prior){
        for(const source of prior.grounds){
          const fragment=store.state.fragments[source];
          if(!fragment||draft.grounds.some(g=>sameSelection(store.state.fragments[g]?.cite,fragment.cite)))continue;
          const line=el('div','iq-reuse'),origin=originOf(prior,source);
          content.append(line);
          void checked(async()=>{
            const {cite}=fragment,chapter=await loadChapter(cite.c);
            if(turn!==at)return;
            line.append(button(t('from')+' '+parent.number+' · '+passageAddress(cite,chapter)+' ↗',
              'iq-address',()=>void checked(()=>showSource(fragment,origin))),excerpt(cite,chapter));
            addChoice(line,cite,origin);
          });
        }
        comparisons(content,prior,true);
      }
    }else comparisons(content,draft,true);
    const remove=button(t('discard'),'iq-discard',()=>{
      const cancel=button(t('cancel'),'iq-back',()=>{actions.replaceChildren(remove);remove.focus();});
      const yes=button(t('confirm'),'iq-discard',()=>void checked(async()=>{
        await sync();
        if(at!==turn||!expected)return;
        await update(state=>{
          if(!same(expected,state.thoughts[id]))return state;
          const thoughts={...state.thoughts};delete thoughts[id];
          return {...state,thoughts};
        });
        if(at===turn){pickDraft('');await showList();}
      }));
      actions.replaceChildren(yes,cancel);cancel.focus();
    });
    const actions=el('div','iq-actions');actions.append(remove);content.append(actions);
    async function submit(){
      if(busy||save.disabled)return;
      busy=true;available();content.inert=true;report(t('checking'));
      try{
        await sync();
        if(!expected||turn!==at)throw new Error();
        const thought=expected;
        const current=()=>at===turn&&dialog.open&&same(store.state.thoughts[id],thought);
        const grounds=thought.grounds.map(g=>store.state.fragments[g]);
        const origin=thought.inquiry.origins[0];
        const targetId=origin?.revision===index.revision?index.get(origin.item)?.materialId??origin.item:undefined;
        const saved=await saveBenchStep({thought,grounds,fragments,workspace,shelf,api,targetId,current});
        await update(state=>finishDraft(state,thought,saved));
        if(active()===id)pickDraft('');
        if(at===turn)showThread(saved,true);
      }catch(error){
        if(at===turn)report(t(!expected||error.code==='workspace-conflict'?'conflict':error instanceof TypeError?'stale':'fail'),true);
      }finally{busy=false;content.inert=false;available();}
    }
  }
  return {
    async open(request,source){
      trigger=source;
      if(request.saved)return showThread(request.saved);
      if(request.list)return showList();
      seed=request;
      const draft=draftAt(store.state,request.cite,active());
      if(!draft){
        const {steps}=getThreads();
        const old=Object.values(store.state.thoughts).reverse().find(d=>steps.has(d.saved)&&
          d.grounds.some(g=>sameSelection(store.state.fragments[g]?.cite,request.cite)));
        if(old)return showThread(old.saved);
      }
      return collect(request,draft?.id);
    },
    isOpen:()=>dialog.open,
    dispose(){
      turn++;void flush();
      document.removeEventListener('visibilitychange',hidden);
      window.removeEventListener('pagehide',flush);
      window.removeEventListener('tos-android-inactive',flush);
      dialog.remove();
    },
  };
}
