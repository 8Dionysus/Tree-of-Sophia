// Yield between complete records. This gives input a turn during a cold
// flight, including in engines without the Prioritized Task Scheduling API.
export const yieldToPage=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));

export async function prepare(steps){
  let start=performance.now();
  for(;;){
    const next=steps.next();
    if(next.done)return next.value;
    if(performance.now()-start<8)continue;
    await yieldToPage();
    start=performance.now();
  }
}

// The saved graph namespace is SHA-256 of the original JSON, in insertion
// order. Frame just the large containers, keeping JSON.stringify as the
// encoder for each batch (including escapes, array holes and nulls).
function* sections(library){
  const {space,atlas}=library,core=space?.core;
  function* fields(object){
    yield '{';
    let comma='';
    for(const key of Object.keys(object)){
      const value=object[key];
      if(value===undefined||typeof value==='function'||typeof value==='symbol')continue;
      yield comma+JSON.stringify(key)+':';
      comma=',';
      if(Array.isArray(value)&&value.length>16){
        yield '[';
        for(let i=0;i<value.length;i+=16){
          if(i)yield ',';
          yield JSON.stringify(value.slice(i,i+16)).slice(1,-1);
        }
        yield ']';
      }else if(value&&(value===space||value===core||value===atlas||value===core?.records)){
        yield* fields(value);
      }else yield JSON.stringify(value);
    }
    yield '}';
  }
  yield* fields(library);
}

function* libraryBytes(library){
  const encoder=new TextEncoder(),buffers=[];
  let batch='',length=0;
  for(const part of sections(library)){
    batch+=part;
    if(batch.length<32768)continue;
    const bytes=encoder.encode(batch);
    length+=bytes.length;buffers.push(bytes);batch='';
    yield;
  }
  const tail=encoder.encode(batch);
  const result=new Uint8Array(length+tail.length);
  let offset=0;
  for(const buffer of buffers){result.set(buffer,offset);offset+=buffer.length;}
  result.set(tail,offset);
  return result;
}

export async function digest(library){
  const bytes=await prepare(libraryBytes(library));
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('');
}
