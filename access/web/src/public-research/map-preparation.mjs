import {workerTask} from '../worker-task.mjs';
import {digest} from './prepare.mjs';

// Lighting is independent of the corpus. Do not hold up the first map if
// the renderer is already ready to paint.
let fog,cancel;
export function warmFog(){
  if(cancel||fog||typeof Worker==='undefined')return;
  cancel=workerTask(()=>new Worker(new URL('./fog-worker.mjs',import.meta.url),{type:'module'}),
    null,result=>{fog=result;cancel=null;});
}
export function preparedFog(){
  cancel?.();cancel=null;
  const layers=fog;fog=null;
  return layers;
}

// JSON omits the loader function. Do not clone the corpus provider or
// send the reader's storage to the worker.
export async function coreDigest(input){
  if(typeof Worker!=='undefined'){
    const result=await new Promise(resolve=>{
      const stop=workerTask(()=>new Worker(new URL('./core-digest-worker.mjs',import.meta.url),{type:'module'}),
        {...input,space:{...input.space,loadCollection:undefined}},resolve,5000);
      if(!stop)resolve(null);
    });
    if(typeof result==='string'&&/^[a-f0-9]{64}$/.test(result))return result;
  }
  return digest(input);
}
