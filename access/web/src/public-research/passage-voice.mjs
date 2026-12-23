// Only the displayed selection is voiced. Recorded chapter tracks are keyed by complete
// sentences and cannot stand in for a shorter selection or a different witness.
import {copyLocale,localeText} from './locale.mjs';

let current;
export function stopPassageVoice(within){
  if(!current||(within&&!within.contains(current.button)))return;
  const active=current;
  active.stop();
}

export function listenButton(text,language,locale,cls=''){
  const button=document.createElement('button');
  const say=(ru,en)=>copyLocale(locale)==='ru'?ru:localeText(en,locale);
  button.type='button';
  button.className=cls;
  button.dataset.voice=language;
  const reset=()=>{
    button.setAttribute('aria-pressed','false');
    button.textContent='▷ '+say('Слушать','Listen')+' · '+language.toUpperCase();
    button.title=say('Озвучить выделенные слова на устройстве','Read the selected words on this device');
  };
  const unavailable=()=>{
    reset();
    button.textContent=say('Нет местного голоса','No local voice')+' · '+language.toUpperCase();
    button.title=say('Проверьте голоса этого языка в системе','Check system voices for this language');
  };
  reset();
  // Ask for the voice list now. Some browsers populate it asynchronously.
  const speech=globalThis.speechSynthesis;
  speech?.getVoices?.();
  button.addEventListener('click',()=>{
    const playing=current?.button===button;
    stopPassageVoice();
    if(playing)return;
    const voice=speech?.getVoices?.().find(v=>v.localService&&v.lang.split(/[-_]/)[0].toLowerCase()===language);
    if(!voice||!globalThis.SpeechSynthesisUtterance||!text.trim()){unavailable();return;}
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang=voice.lang;
    utterance.voice=voice;
    const observer=new MutationObserver(()=>{
      if(!button.isConnected||button.closest('[hidden]'))stopPassageVoice(button);
    });
    const finish=failed=>{
      if(current?.button!==button)return;
      current=null;
      observer.disconnect();
      window.removeEventListener('pagehide',leave);
      window.removeEventListener('tos-android-inactive',leave);
      utterance.onend=utterance.onerror=null;
      if(failed)unavailable();else reset();
    };
    const leave=()=>stopPassageVoice(button);
    current={button,stop(){finish(false);speech.cancel();}};
    observer.observe(document.body,{subtree:true,childList:true,attributeFilter:['hidden']});
    window.addEventListener('pagehide',leave);
    window.addEventListener('tos-android-inactive',leave);
    utterance.onend=()=>finish(false);
    utterance.onerror=()=>finish(true);
    button.setAttribute('aria-pressed','true');
    button.textContent='■ '+say('Остановить','Stop');
    try{speech.speak(utterance);}catch{finish(true);}
  });
  return button;
}
