import {paintSky} from './world-sky.mjs';
import {lakefront} from './world-lake.mjs';

self.onmessage=({data:{w,h,sea,day,ratio,lake}})=>{
  try{
    const plate=new OffscreenCanvas(w,sea);
    const result=paintSky(plate,h,day,ratio,lake?{lakefront}:null,()=>new OffscreenCanvas(1,1));
    const land=plate.transferToImageBitmap(),water=result.water?.transferToImageBitmap();
    const {skyline}=result;
    self.postMessage({land,water,skyline},[land,skyline.buffer,...(water?[water]:[])]);
  }catch{self.postMessage(null);}
};
