// One floating action group for the whole stand. The owner describes the current
// evidence and actions on demand. Hover alone never changes the selection.
import {placeHint} from './space-hints.mjs';
import './context-actions.css';

const make=(tag,cls,text)=>{
  const node=document.createElement(tag);node.className=cls;
  if(text)node.textContent=text;
  return node;
};

/**
 * Attach to a button that already has its primary action. Its owner supplies
 * () => ({caption, title, detail, actions:[{label, count?, run}]}). Resolve
 * names, counts and exact targets together, only when the reader asks.
 * Append the returned node. Use split for a separate touch affordance.
 */
export function mountContextActions(root,actionsLabel){
  const records=new WeakMap(),life=new window.AbortController();
  const panel=make('div','ps-context');
  panel.setAttribute('popover','manual');
  panel.setAttribute('role','menu');
  let anchor,opener,origin,opening,leaving,press,held,via,waiting;
  const on=(node,name,fn)=>node.addEventListener(name,fn,{capture:true,signal:life.signal});
  const find=el=>el?.closest?.('[data-context-action]');
  const stopPress=()=>{clearTimeout(press?.timer);press=null;};
  const cancel=()=>{waiting=null;clearTimeout(opening);clearTimeout(leaving);};
  const watch=new window.MutationObserver(()=>{
    if(!anchor?.isConnected||!panel.isConnected||anchor.closest('dialog:not([open])'))hide();
  });
  function hide(restore=false){
    cancel();stopPress();
    if(!anchor)return;
    watch.disconnect();
    const last=opener;
    anchor.setAttribute('aria-expanded','false');
    last.setAttribute('aria-expanded','false');
    anchor=opener=via=null;
    panel.remove();panel.replaceChildren();
    if(restore&&last.isConnected)last.focus({preventScroll:true});
  }
  function show(node,source){
    hide();
    const record=records.get(node);
    if(!record?.target.isConnected||!node.getClientRects().length)return;
    const {title,detail,caption,actions}=record.describe();
    if(!actions?.length)return;
    opener=node;anchor=record.target;via=source;
    panel.setAttribute('aria-label',title);
    if(caption)panel.append(make('div','cx-caption',caption));
    panel.append(make('div','cx-title',title));
    if(detail)panel.append(make('div','cx-detail',detail));
    for(const action of actions){
      const button=make('button','cx-option',action.label);button.type='button';
      button.setAttribute('role','menuitem');button.tabIndex=-1;
      if(action.count!=null)button.append(' ',make('span','cx-count',String(action.count)));
      button.addEventListener('click',event=>{
        event.stopPropagation();hide(via==='keys');action.run();
      });
      panel.append(button);
    }
    // Keep the panel in the active modal's focus scope, above its scroll clips.
    (node.closest('dialog[open]')??root).append(panel);
    panel.showPopover?.();
    const box=node.getBoundingClientRect(),size=panel.getBoundingClientRect();
    origin=box;
    const spaceBelow=innerHeight-box.bottom;
    const side=spaceBelow>=size.height+16||box.top<spaceBelow?'bottom':'top';
    // On hover there must be a continuous pointer path into the menu, even
    // when a slow frame outlasts the leave delay.
    const {x,y}=placeHint(box,size,{width:innerWidth,height:innerHeight},side,source==='hover'?{gap:0}:undefined);
    panel.style.left=x+'px';panel.style.top=y+'px';
    panel.dataset.side=side;
    anchor.setAttribute('aria-expanded','true');opener.setAttribute('aria-expanded','true');
    watch.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
    if(source==='keys')panel.querySelector('button').focus({preventScroll:true});
  }
  // The short grace period bridges the gap between a chip and its actions.
  on(root,'pointerover',event=>{
    if(event.pointerType!=='mouse'||event.buttons||anchor&&via!=='hover')return;
    const target=find(event.target);
    if(panel.contains(event.target)||target===anchor){cancel();return;}
    if(!target||target===find(event.relatedTarget))return;
    // A new block can appear under a stationary cursor after a navigation.
    // Wait for actual movement before starting the hover delay.
    waiting={target};
  });
  on(root,'pointerout',event=>{
    if(event.pointerType!=='mouse'||anchor&&via!=='hover')return;
    const next=find(event.relatedTarget);
    if(next&&next===find(event.target)||panel.contains(event.relatedTarget))return;
    cancel();if(anchor)leaving=setTimeout(()=>hide(),180);
  });
  on(document,'pointerdown',event=>{
    held=null;
    if(panel.contains(event.target))return;
    if(opener===event.target&&opener.classList.contains('cx-more')&&via==='touch'){
      held=opener;hide();return;
    }
    hide();
    const target=find(event.target);
    if(!target||!records.has(target)||event.pointerType==='mouse'||event.button!==0||!event.isPrimary)return;
    press={x:event.clientX,y:event.clientY,timer:setTimeout(()=>{
      held=target;show(target,'touch');
    },410)};
  });
  on(root,'pointermove',event=>{
    if(waiting&&event.pointerType==='mouse'&&!event.buttons){
      // Crossing one row on the way to the next must not put a menu under
      // the pointer. Restart the dwell only after deliberate movement.
      const {target,x,y}=waiting;
      if(x===undefined||Math.hypot(event.clientX-x,event.clientY-y)>4){
        clearTimeout(opening);clearTimeout(leaving);
        waiting.x=event.clientX;waiting.y=event.clientY;
        opening=setTimeout(()=>{
          waiting=null;
          if(target.matches(':hover'))show(target,'hover');
        },anchor?180:290);
      }
    }
    if(press&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>9)stopPress();
  });
  on(document,'pointerup',stopPress);on(document,'pointercancel',stopPress);
  on(root,'click',event=>{
    if(event.detail&&held&&held.contains(event.target)){held=null;event.preventDefault();event.stopPropagation();}
  });
  on(root,'contextmenu',event=>{
    const target=find(event.target);if(!target||!records.has(target))return;
    event.preventDefault();event.stopPropagation();
    if(!held||held!==target)show(target,'pointer');
  });
  // Android Back dispatches cancel directly to the top dialog. A menu
  // inside it gets the first Back, just as it does for Escape.
  on(document,'cancel',event=>{
    if(!anchor||panel.closest('dialog[open]')!==event.target)return;
    event.preventDefault();event.stopPropagation();hide(via==='keys');
  });
  on(document,'keydown',event=>{
    const target=find(event.target);
    if(target&&records.has(target)&&(event.key==='ArrowDown'||event.key==='ContextMenu'||event.shiftKey&&event.key==='F10')){
      event.preventDefault();event.stopPropagation();show(target,'keys');return;
    }
    if(!anchor)return;
    if(event.key==='Escape'){
      event.preventDefault();event.stopPropagation();hide(via==='keys');return;
    }
    if(!panel.contains(event.target)){hide();return;}
    if(event.key==='Tab'){hide(true);return;}
    if(!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
    event.preventDefault();event.stopPropagation();
    const list=[...panel.querySelectorAll('button')],i=list.indexOf(event.target);
    const next=event.key==='Home'?0:event.key==='End'?list.length-1:i+(event.key==='ArrowDown'?1:-1);
    list[(next+list.length)%list.length].focus();
  });
  on(document,'focusin',event=>{
    if(anchor&&!panel.contains(event.target)&&event.target!==opener)hide();
  });
  on(document,'scroll',event=>{
    if(press){hide();return;}
    if(!anchor||panel.contains(event.target))return;
    // Focus can queue scroll after the menu has already been positioned.
    // Only dismiss if the opener actually moved.
    const box=opener.getBoundingClientRect();
    if(box.x!==origin.x||box.y!==origin.y)hide();
  });
  on(window,'resize',()=>hide());
  window.addEventListener('blur',()=>hide(),{signal:life.signal});
  function attach(target,describe,{split=false}={}){
    const record={target,describe};
    const bind=button=>{
      records.set(button,record);button.dataset.contextAction='';
      button.setAttribute('aria-haspopup','menu');button.setAttribute('aria-expanded','false');
      button.setAttribute('aria-keyshortcuts','ArrowDown Shift+F10');
    };
    bind(target);target.removeAttribute('title');
    if(!split)return target;
    const group=make('span','cx-split'),more=make('button','cx-more','⋯');
    more.type='button';more.setAttribute('aria-label',actionsLabel()+' · '+target.textContent);
    bind(more);
    more.addEventListener('click',event=>show(more,event.detail?'touch':'keys'));
    group.append(target,more);return group;
  }
  return {attach,hide,dispose(){hide();life.abort();}};
}
