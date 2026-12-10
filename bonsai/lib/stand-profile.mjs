// The quest journal's map of a stand (TOS-D-0099). The journal of proposals, its canon forms and «Принять» are the
// project's mechanics, not one stand's: what a proposal may join, name or reframe is read from the kinds of module a
// bonsai has, by the shapes declared in access/contracts/stand-anchors.v1.json, and never from the stand's name.
//
// An anchor is an entry of a module that has an ID and cites exact places of texts: a reading of a collection, a
// conception of a field, a concept or a figure of a philosophical core. A link proposal joins two places; the two
// anchors that cite them are where the stand draws it. A titled entry is one whose title the title form may change.
//
// Pure (no Node imports): the act desk reads the same map on the device.

import SHAPES from '../../access/contracts/stand-anchors.v1.json' with {type:'json'};
import {isPlace,placeOf,samePlace,covers} from './accepted-links.mjs';

export const STAND_ANCHORS=SHAPES;
export const LINK_MODULES=SHAPES.links.modules;
export const ACCEPTED_MODULE=SHAPES.links.accepted;

/** The values a path reaches: `a.b.*.c`, where `*` walks every item of a list or value of an object; `*` alone walks the whole entry. */
export function valuesAt(value,path){
  if(path==='*')return [value];
  let nodes=[value];
  for(const key of path.split('.')){
    nodes=nodes.flatMap(node=>key==='*'?(Array.isArray(node)?node:node&&typeof node==='object'?Object.values(node):[]):node?.[key]===undefined?[]:[node[key]]);
  }
  return nodes;
}

/** Every exact place under a value: a place itself, a list of places, or (for `*`) any place nested anywhere in it. */
export function placesIn(value,deep=false){
  const found=[];
  const walk=(node,depth)=>{
    if(isPlace(node)){found.push(node);return;}
    if(Array.isArray(node)){for(const item of node)walk(item,depth);return;}
    if(deep&&node&&typeof node==='object')for(const child of Object.values(node))walk(child,depth+1);
  };
  walk(value,0);
  return found;
}

/** The places an entry cites by its shape's paths. */
export const citesOf=(entry,shape)=>shape.cites.flatMap(path=>placesIn(path==='*'?entry:valuesAt(entry,path),path==='*'||path.endsWith('*')));

/** The entries of a list as `{id, entry}`, each `entry` the module's own object: a list keyed by ID gives each its key. */
export function entriesOf(module,name){
  const value=module?.[name];
  if(Array.isArray(value))return value.filter(entry=>typeof entry?.id==='string'&&entry.id).map(entry=>({id:entry.id,entry}));
  return value&&typeof value==='object'?Object.entries(value).filter(([,entry])=>entry&&typeof entry==='object'&&!Array.isArray(entry)).map(([id,entry])=>({id,entry})):[];
}
/** The field a titled shape changes: `title`, unless the shape names another (a person's `name`). */
export const titleField=shape=>shape?.field??'title';

/**
 * The map of a stand: its anchors, its titled entries, where it keeps accepted links, and which forms it can take.
 * `modules` are the bonsai's modules by ID (`core` is the loaded core: {concepts, figures, …}); `manifest` its bonsai.json.
 */
export function standProfile({stand,manifest=null,modules={}}){
  const own=manifest?.journal??{};
  const anchorShapes=[...SHAPES.anchors,...(own.anchors??[])],titledShapes=[...SHAPES.titled,...(own.titled??[])];
  const anchors=[],titled=[],seen=new Set();
  for(const shape of anchorShapes){
    for(const {id,entry} of entriesOf(modules[shape.module],shape.list)){
      const cites=citesOf(entry,shape);
      if(!cites.length||seen.has(id))continue;
      seen.add(id);
      anchors.push({id,module:shape.module,list:shape.list,shape,entry,cites,
        locator:shape.locator?entry[shape.locator]??null:null,title:entry.title??null});
    }
  }
  for(const shape of titledShapes)for(const {id,entry} of entriesOf(modules[shape.module],shape.list)){
    const words=entry[titleField(shape)];
    if(!words||typeof words!=='object'||Array.isArray(words))continue;
    titled.push({id,module:shape.module,list:shape.list,shape,entry,field:titleField(shape)});
  }
  const declared=new Set((manifest?.modules??[]).map(module=>module.id));
  const links=LINK_MODULES.find(id=>declared.has(id)||modules[id])??null;
  const works=new Set([...anchors.flatMap(anchor=>anchor.cites.map(cite=>cite.w)),...Object.keys(modules.alignment?.works??{}),
    ...Object.keys(modules.fragments?.works??{})].filter(Boolean));
  const forms=[...(anchors.length&&links?['link']:[]),...(titled.length?['title']:[]),...(anchors.some(anchor=>anchor.shape.fragment)?['fragment']:[]),...(modules.media?.uses?.length?['caption']:[])];
  return {stand,anchors,titled,links,works,forms,modules};
}

/** The anchors that cite a place, the exact citations first; with `hint` only that anchor, when it cites the place. */
export function anchorsOfPlace(profile,place,hint=null){
  const exact=[],near=[];
  for(const anchor of profile.anchors){
    if(hint&&anchor.id!==hint)continue;
    if(anchor.cites.some(cite=>samePlace(cite,place)))exact.push(anchor.id);
    else if(anchor.cites.some(cite=>covers(cite,place)))near.push(anchor.id);
  }
  return [...exact,...near];
}

/** The two anchors a link joins, or the reason it joins none: each end's anchor cites its place, and the two differ. */
export function anchorPair(profile,link){
  const from=anchorsOfPlace(profile,link.from,link.readings?.[0]),to=anchorsOfPlace(profile,link.to,link.readings?.[1]);
  for(const [name,list,hint,place] of [['from',from,link.readings?.[0],link.from],['to',to,link.readings?.[1],link.to]])
    if(!list.length)return {reason:`${name} ${JSON.stringify(placeOf(place))} is not cited by ${hint?`the entry ${hint}`:`any entry of the stand ${profile.stand}`}`};
  for(const a of from)for(const b of to)if(a!==b)return {from:a,to:b};
  return {reason:'both places belong to one entry only'};
}

/** An entry of the stand by ID, and its step when named: where a title or a fragment lives. */
export function entryOf(profile,id,step=null,{titled=false}={}){
  const found=titled?profile.titled.find(item=>item.id===id):profile.anchors.find(item=>item.id===id)??profile.titled.find(item=>item.id===id);
  if(!found)return null;
  const field=titleField(found.shape);
  if(step===undefined||step===null)return {...found,field,node:found.entry};
  const node=(found.shape.steps?found.entry[found.shape.steps]??[]:[]).find(item=>item.id===step);
  return node?{...found,field,node}:null;
}

/** An entry of a module found again by its place in the module, in another copy of the same module. */
export function sameEntry(module,found,step=null){
  const again=entriesOf(module,found.list).find(item=>item.id===found.id)?.entry;
  if(!again||step===undefined||step===null)return again??null;
  return (found.shape.steps?again[found.shape.steps]??[]:[]).find(item=>item.id===step)??null;
}

const NOT_STANDS=new Set(['act','tos','http','https','urn','doi','note','journal','corpus','source','work','agent','layer']);
/** The stand an address names: `<stand>:…`, or `place:<stand>:…`. */
export function addressStand(address){
  const parts=String(address??'').split(':');
  if(parts.length<2)return null;
  const name=parts[0]==='place'?parts[1]:parts[0];
  return /^[a-z][a-z0-9-]*$/.test(name??'')&&!NOT_STANDS.has(name)?name:null;
}

const FORM_TARGET={link:'link',title:'title',caption:'caption',fragment:'fragment'};

/**
 * The stand a proposal belongs to, among `profiles` (by stand): the stand it names (`change.<form>.stand`), else
 * the stand its targets or grounds are addressed in (`<stand>:…`), else the one stand whose data holds what it
 * changes — both places of a link, the entry of a title or a fragment, the image of a caption. Null when none does,
 * or when the data leaves two stands and the proposal names neither.
 */
export function standOfProposal(record,profiles,{known=[]}={}){
  const change=record?.body?.change??{},stands=Object.keys(profiles);
  const key=Object.keys(FORM_TARGET).find(name=>change[name]&&typeof change[name]==='object');
  const named=key?change[key].stand:null;
  if(typeof named==='string'&&named)return stands.includes(named)?named:null;
  // An address names its stand (`<stand>:…`, `place:<stand>:…`), whether or not this checkout follows that stand: a
  // proposal addressed to another stand is that stand's, and is not taken here.
  const addressed=[...new Set([...(record?.targets??[]),...(record?.grounds??[])].map(addressStand).filter(Boolean))]
    .filter(stand=>stands.includes(stand)||known.includes(stand)||!NOT_STANDS.has(stand));
  if(addressed.length===1)return stands.includes(addressed[0])?addressed[0]:null;
  const pool=addressed.length?addressed.filter(stand=>stands.includes(stand)):stands;
  const holds=pool.filter(stand=>{
    const profile=profiles[stand];
    if(key==='link')return isPlace(change.link.from)&&isPlace(change.link.to)&&anchorsOfPlace(profile,change.link.from).length&&anchorsOfPlace(profile,change.link.to).length;
    if(key==='title'||key==='fragment')return Boolean(entryOf(profile,change[key].reading,change[key].step));
    if(key==='caption'){const use=change.caption.use;return (profile.modules.media?.uses??[]).some(item=>item.subject===use?.subject&&item.image===use?.image&&item.role===use?.role);}
    return false;
  });
  return holds.length===1?holds[0]:null;
}

/** Problems of a stand's accepted module: every link joins two places the stand cites, on two of its entries. */
export function acceptedModuleIssues(module,profile,checkPlace=()=>[]){
  const problems=[];
  for(const [index,link] of (module?.links??[]).entries()){
    for(const end of ['from','to'])for(const issue of checkPlace(link[end]))problems.push(`links[${index}].${end}: ${issue}`);
    const pair=anchorPair(profile,link);
    if(pair.reason)problems.push(`links[${index}]: ${pair.reason}`);
  }
  return problems;
}
