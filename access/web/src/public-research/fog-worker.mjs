import {fogLayers} from '../../constructor/sky-fog.mjs';

self.onmessage=()=>{
  const fog=fogLayers();
  self.postMessage(fog,fog.map(layer=>layer.data.buffer));
};
