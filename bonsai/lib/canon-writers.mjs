// The layouts the canon forms' applier writes (TOS-D-0097): each module in the layout its own builder writes, so a
// written change is a small diff a person reads with `git diff`. Pure; no Node imports.

const isCite=value=>value&&typeof value==='object'&&!Array.isArray(value)&&typeof value.w==='string'&&('u' in value||'loc' in value)
  &&Object.keys(value).every(key=>['w','c','u','s','e','loc'].includes(key));

/** The collection's own layout: indented by two, each citation of a place on one line (bonsai/review/anti/merge_antiquity.py). */
export function formatCollection(value){
  // The placeholder is a word the collection's own text does not hold, so an authored string is never taken for one.
  const all=JSON.stringify(value);
  let token='@@cite';
  while(all.includes(token))token=`@@cite${Math.random().toString(36).slice(2)}`;
  const inline=[];
  const mark=item=>{
    if(Array.isArray(item))return item.map(mark);
    if(item&&typeof item==='object'){
      if(isCite(item)){inline.push(JSON.stringify(item));return `${token}${inline.length-1}@@`;}
      return Object.fromEntries(Object.entries(item).map(([key,child])=>[key,mark(child)]));
    }
    return item;
  };
  const pattern=new RegExp(`"${token.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}(\\d+)@@"`,'g');
  return `${JSON.stringify(mark(value),null,2).replace(pattern,(_,index)=>inline[Number(index)])}\n`;
}

/** A module kept as plain JSON indented by two (media.json, the bonsai's language catalogues). */
export const formatIndented=value=>`${JSON.stringify(value,null,2)}\n`;

/** A module kept as JSON on one line (the first branches). */
export const formatCompact=value=>`${JSON.stringify(value)}\n`;
/** A module kept as JSON indented by one (a field, a population). */
export const formatIndentedOne=value=>`${JSON.stringify(value,null,1)}\n`;

/**
 * The layout a module's file is kept in, read from the file itself (TOS-D-0099): the one of the known layouts that
 * gives the file back byte for byte, or null. A module in no known layout is never rewritten: a written change must
 * stay a small diff a person reads.
 */
export function layoutOf(text,{formatObjects=null}={}){
  let value;
  try{value=JSON.parse(text);}catch{return null;}
  for(const layout of [formatCollection,formatIndented,formatIndentedOne,formatCompact,...(formatObjects?[formatObjects]:[])])if(layout(value)===text)return layout;
  return null;
}
