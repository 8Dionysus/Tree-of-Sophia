// A short phrase in the Tree's tuning. The audio clock keeps the voices in
// time while the reader builds the map. No samples or audio task per frame.
import contract from '../../../contracts/sound.v1.json' with {type:'json'};
import {pitch, volumeGain} from '../sound.mjs';

const phrases={
  zarathustra:[0,4,7,8,11],
  antiquity:[0,3,4,2,7],
  aesthetics:[2,4,8,7,9],
  population:[4,8,6,3,7]
};
export function score(stand,sound,changed){
  const Audio=window.AudioContext??window.webkitAudioContext;
  const degrees=phrases[stand]??phrases.zarathustra;
  let ctx,bus,enabled=false,previous=-1,playing=false;
  let mode;
  try{mode=sessionStorage.getItem('tos.flight.music');}catch{}
  const report=()=>changed(enabled&&ctx?.state==='running');
  function note(degree,delay,level,position,length=.95){
    if(!bus||document.hidden)return;
    const at=ctx.currentTime+delay;
    const pan=ctx.createStereoPanner?.();
    if(pan){pan.pan.value=Math.max(-1,Math.min(1,position));pan.connect(bus);}
    // A soft fundamental and two partials with successively shorter decay.
    const hz=pitch(contract.tuning,degree);
    for(const [ratio,weight] of [[1,1],[2,.23],[3.004,.09]]){
      const osc=ctx.createOscillator(),env=ctx.createGain(),end=at+length/Math.sqrt(ratio);
      osc.frequency.value=hz*ratio;
      env.gain.setValueAtTime(0,at);
      env.gain.linearRampToValueAtTime(level*weight,at+.035);
      env.gain.exponentialRampToValueAtTime(.0001,end);
      osc.connect(env).connect(pan??bus);
      osc.start(at);osc.stop(end+.01);
    }
  }
  function silence(){
    if(!bus)return;
    const old=bus;
    old.gain.setTargetAtTime(0,ctx.currentTime,.019);
    setTimeout(()=>old.disconnect(),130);
    bus=null;
  }
  function resume(flying){
    playing=flying;
    silence();
    if(!enabled||document.hidden)return;
    bus=ctx.createGain();bus.gain.value=volumeGain(sound?.volume??contract.defaults.volume);
    bus.connect(ctx.destination);
    previous=-1;
    if(playing){
      note(degrees[0],0,.43,-.44,1.65);
      note(degrees[1],.18,.34,.38,1.25);
      note(degrees[2],.47,.22,0,1.42);
    }else note(degrees[1],0,.26,0);
  }
  function set(on,flying,explicit=false){
    if(explicit)try{sessionStorage.setItem('tos.flight.music',on?'on':'off');}catch{}
    enabled=on&&!!Audio;
    if(!enabled){silence();report();return;}
    try{
      if(!ctx){ctx=new Audio({latencyHint:'interactive'});ctx.onstatechange=report;}
      if(ctx.state==='suspended')void ctx.resume().catch(report);
      resume(flying);
    }catch{enabled=false;}
    report();
  }
  return {
    available:!!Audio,
    start(flying){
      if(sound?.mode!=='off'&&(mode==='on'||(!mode&&sound?.mode==='full')))set(true,flying);
    },
    toggle(flying){set(!(enabled&&ctx?.state==='running'),flying,true);},
    resume,silence,
    move(x,zoom){
      if(!bus||ctx.currentTime-previous<.115)return;
      previous=ctx.currentTime;
      note(degrees[Math.max(0,Math.min(4,Math.floor(zoom+1.5*x)))],0,.25,x,.67);
    },
    land(){if(bus){note(degrees[3],0,.27,.3);note(degrees[4],.19,.25,-.18);note(7,.24,.22,0);}},
    dispose(){
      enabled=false;silence();
      if(ctx){ctx.onstatechange=null;const closing=ctx;setTimeout(()=>void closing.close().catch(()=>{}),135);}
    }
  };
}
