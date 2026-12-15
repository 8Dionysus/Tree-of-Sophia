// The world's keys (TOS-D-0100), from the one registry (access/contracts/keymap.v1.json): arrows walk the branches
// in the order the Tree grew them, Enter goes in, O frames the whole Tree, = and − bring it nearer and farther. An
// agent presses the same chords (tos.keys.press) or calls tos.world.* for the same result. Alt+W, from any stand,
// returns to the world.
import keymap from '../../../contracts/keymap.v1.json' with {type:'json'};
import {bindingFor,keymapScopes} from '../keymap.mjs';

const act=(doc,action,by)=>doc.dispatchEvent(new CustomEvent('tos-action',{detail:{action,by}}));

/** The world's own keys on its page. */
export function mountWorldKeys({world,doc=document}){
  doc.documentElement.dataset.tosScope='world';
  const run={
    'tos.world.next':()=>world.step(1),
    'tos.world.previous':()=>world.step(-1),
    'tos.world.enter':()=>{const id=world.look().focused;if(id)return world.enter(id);},
    'tos.world.frame':()=>world.frame(),
    'tos.app.world':()=>world.frame(),
    'space.zoom-in':()=>world.zoomBy(1.22),
    'space.zoom-out':()=>world.zoomBy(1/1.22),
  };
  const onKey=event=>{
    if(event.defaultPrevented||event.repeat&&!/Arrow|Equal|Minus/.test(event.code))return;
    const binding=bindingFor(keymap,event,keymapScopes(doc));
    if(!binding||!run[binding.action])return;
    // Enter on the chosen stand's name is the link's own: it goes in through the same path. While a step is still
    // turning, the focus may lag on the name before; Enter then goes to the chosen branch, not to that name.
    if(binding.action==='tos.world.enter'){
      if(event.composedPath().some(node=>node.localName==='button'))return;
      const link=doc.activeElement?.closest?.('.world-link'),chosen=world.look().focused;
      if(link&&link.dataset.stand===chosen)return;
      // In the overview nothing is chosen: Enter on a name left focused from before opens nothing.
      if(!chosen){event.preventDefault();return;}
    }
    event.preventDefault();act(doc,binding.action,event.tosAgent?'agent':'person');void run[binding.action]();
  };
  doc.addEventListener('keydown',onKey);
  return ()=>doc.removeEventListener('keydown',onKey);
}

/** Alt+W on a stand: back to the world, with this stand's branch to be turned toward the eye there. */
export function mountWorldDoor({href,doc=document,go=url=>location.assign(url)}){
  const onKey=event=>{
    if(event.defaultPrevented)return;
    const binding=bindingFor(keymap,event,keymapScopes(doc));
    if(binding?.action!=='tos.app.world')return;
    event.preventDefault();act(doc,binding.action,event.tosAgent?'agent':'person');
    doc.dispatchEvent(new CustomEvent('tos-sound',{detail:{event:'door.open',by:event.tosAgent?'agent':'person'}}));
    go(href());
  };
  doc.addEventListener('keydown',onKey);
  return ()=>doc.removeEventListener('keydown',onKey);
}
