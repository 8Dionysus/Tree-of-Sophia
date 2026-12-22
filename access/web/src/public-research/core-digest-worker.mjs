import {digest} from './prepare.mjs';

self.onmessage=async event=>{
  try{self.postMessage(await digest(event.data));}
  catch{self.postMessage(null);}
};
