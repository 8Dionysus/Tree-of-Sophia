// Optional, one-shot work only. A blocked module or a lost message must
// leave the synchronous renderer available. The caller can retire a job
// when its surface is replaced without starting the fallback.
export function workerTask(create,input,done,timeout){
  let worker,timer;
  function cancel(){
    clearTimeout(timer);
    worker?.terminate();worker=null;
  }
  function finish(value){
    if(!worker)return;
    cancel();done(value);
  }
  try{
    worker=create();
    worker.onmessage=event=>finish(event.data);
    worker.onmessageerror=()=>finish(null);
    worker.onerror=event=>{event.preventDefault();finish(null);};
    worker.postMessage(input);
    if(timeout)timer=setTimeout(()=>finish(null),timeout);
    return cancel;
  }catch{cancel();return null;}
}
