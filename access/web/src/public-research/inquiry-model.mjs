// Drafts belong to the workbench. A saved step lives in the personal
// workspace, where it can be undone, exported and read without that bench.
import {putThought,sameSelection,updateThought} from './bench/model.mjs';
import {loadChapter} from './bench/witnesses.mjs';
import {fingerprintOf,passageAddress,witnessWords,wordsOf} from './bench/place.mjs';
import {readSelectedUnits} from './corpus-fragment-range.mjs';
import {referenceKey} from '../corpus-reader/model.mjs';
import {saveGroundedSteps} from './workspace-view.mjs';

export function draftAt(state,cite,draftId){
  const active=state.thoughts[draftId];
  if(active?.inquiry&&!active.saved)return active;
  return Object.values(state.thoughts).reverse().find(t=>t.inquiry&&!t.saved&&
    t.grounds.some(id=>sameSelection(state.fragments[id]?.cite,cite)));
}

export function collectGround(state,draftId,fragment,origin,question=''){
  const active=state.thoughts[draftId],added=state.fragments[fragment];
  if(!added||draftId&&(!active?.inquiry||active.saved))return {state,id:null};
  const grounds=active?.grounds??[];
  const existing=grounds.find(id=>sameSelection(state.fragments[id]?.cite,added.cite));
  if(existing)return {state,id:draftId};
  const inquiry=active?.inquiry??{role:'thesis',parentId:'',origins:[]};
  const next=putThought(state,{question,...active,grounds:[...grounds,fragment],
    inquiry:{...inquiry,origins:[...inquiry.origins,{...origin,fragment}]}});
  return next.id&&next.state.thoughts[next.id].grounds.includes(fragment)?next:{state,id:null};
}

export async function readGround(fragment,fragments,api){
  if(!fragment)throw new Error('Missing fragment');
  const {cite,fingerprint}=fragment;
  const chapter=await loadChapter(cite.c);
  if(fingerprint&&fingerprint!==fingerprintOf(witnessWords(fragment,chapter)))throw new Error('The words have changed.');
  const range=await fragments.sourceSelection(cite);
  const units=await readSelectedUnits(api.provider,range,{limit:range.selections.length});
  const address=passageAddress(cite,chapter);
  const sources=units.filter(unit=>unit.selection.text.trim()).map(unit=>({reference:unit.exactReference,title:address}));
  if(!sources.length)throw new Error('Empty selection');
  return {fragment,chapter,address,sources,words:wordsOf(cite,chapter),keys:sources.map(s=>referenceKey(s.reference))};
}

export async function saveBenchStep({thought,grounds,fragments,workspace,shelf,api,targetId,current}){
  if(!grounds.length||grounds.length!==thought.grounds.length)throw new Error('Missing evidence');
  const sources=[];
  for(const fragment of grounds)sources.push(...(await readGround(fragment,fragments,api)).sources);
  const {role='thesis',parentId}=thought.inquiry??{};
  const step={role,parentId,sources,body:thought.thesis.trim(),...(role==='thesis'?{title:thought.question.trim(),targetId}:{})};
  return saveGroundedSteps({api,workspace,shelf,steps:[step],current});
}

// A slow verification cannot mark a different draft as saved.
export function finishDraft(state,draft,id){
  const current=state.thoughts[draft.id];
  if(JSON.stringify(current)!==JSON.stringify(draft))return state;
  return updateThought(state,draft.id,()=>({saved:id}));
}
