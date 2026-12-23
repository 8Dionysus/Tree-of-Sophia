// Make the sky interactive while the selected reader and its layout load.
// Keep this await in the entry module so entry-status observes failures too.
import {mountFlight} from './cosmos-flight.mjs';

const reader=import('./reader.mjs');
window.tosCosmos?.attach?.(mountFlight);

// Start the selected data and Rust runtime alongside the reader stylesheet.
// Both owners share in-flight promises. The reader still awaits and reports
// each failure through its normal startup path.
const stand=document.querySelector('#public-research')?.dataset.profile;
if(stand){
  void import('./bootstrap.mjs').then(module=>module.initializePublicReaderRules()).catch(()=>{});
  void import('./bonsai.mjs').then(module=>module.loadBonsai(stand)).catch(()=>{});
}
await reader;
