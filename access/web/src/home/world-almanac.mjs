// The settings use the device's calendar for display only. The time slider walks actual minutes between
// two local midnights, so skipped and repeated hours take the right amount of space.
import {crossings} from './world-astronomy.mjs';
import {coordinates} from './world-orbit.mjs';

const labels={
  ru:['Время устройства','Просмотр','Сейчас','Солнце','Луна','Восход','Заход','Над горизонтом','За горизонтом','Место','По смещению UTC','Широта','Долгота','Применить','По часовому поясу','Определить место','Запомнить на устройстве','Введите широту от −90 до 90 и долготу от −180 до 180.','Место недоступно. Введите координаты.','Не удалось сохранить. Место выбрано до перезагрузки.'],
  en:['Device time','Preview','Now','Sun','Moon','Rise','Set','Above horizon','Below horizon','Location','UTC offset','Latitude','Longitude','Apply','Use time zone','Locate me','Remember on this device','Use latitude −90 to 90 and longitude −180 to 180.','Location unavailable. Enter coordinates.','Location set for this visit only. Storage unavailable.'],
  es:['Hora del dispositivo','Vista previa','Ahora','Sol','Luna','Salida','Puesta','Sobre el horizonte','Bajo el horizonte','Lugar','Desfase UTC','Latitud','Longitud','Aplicar','Usar zona horaria','Localizarme','Recordar en este dispositivo','Latitud de −90 a 90 y longitud de −180 a 180.','Ubicación no disponible. Introduce las coordenadas.','No se pudo guardar. El lugar se usará en esta visita.'],
  de:['Gerätezeit','Vorschau','Jetzt','Sonne','Mond','Aufgang','Untergang','Über dem Horizont','Unter dem Horizont','Ort','UTC-Versatz','Breitengrad','Längengrad','Übernehmen','Zeitzone nutzen','Ort bestimmen','Auf diesem Gerät merken','Breitengrad −90 bis 90, Längengrad −180 bis 180.','Ort nicht verfügbar. Koordinaten eingeben.','Ort nur für diesen Besuch gesetzt. Speichern fehlgeschlagen.'],
  'zh-Hans':['设备时间','预览','现在','太阳','月亮','升起','落下','地平线上','地平线下','地点','UTC 偏移','纬度','经度','应用','使用时区','定位','在此设备上记住','纬度须在 −90 至 90 之间，经度须在 −180 至 180 之间。','无法定位，请输入坐标。','保存失败。此地点仅在本次访问中有效。'],
};

export function almanac(dialog,locale,clock,make,paint){
  const [device,preview,now,sun,moon,rise,set,above,below,location,offset,lat,lon,apply,auto,find,remember,invalid,failed,unsaved]=labels[locale]??labels.en;
  const panel=make('section','view-time'),row=make('div','view-clock'),title=make('span',''),time=make('b','');
  const reset=make('button','view-now',now),slider=make('input','view-scrub');
  slider.type='range';slider.min=0;slider.setAttribute('aria-label',device);
  row.append(title,time,reset);
  const list=make('div','view-crossings'),phase=make('small','');
  const place=make('details','view-place'),summary=make('summary','');
  const form=make('form',''),fields=make('div','view-fields');
  const inputs=[lat,lon].map((name,i)=>{
    const label=make('label','',name),input=make('input','');
    input.autocomplete='off';input.placeholder=i?'−180…180':'−90…90';
    label.append(input);fields.append(label);return input;
  });
  const keep=make('label','view-remember'),check=make('input','');
  check.type='checkbox';keep.append(check,remember);
  const actions=make('div','view-actions'),save=make('button','view-apply',apply);
  const useZone=make('button','view-auto',auto),locate=make('button','view-locate',find);
  const message=make('div','view-message');message.setAttribute('role','status');
  useZone.type=locate.type='button';
  const policy=document.permissionsPolicy??document.featurePolicy;
  if(navigator.geolocation&&policy?.allowsFeature?.('geolocation')!==false)actions.append(locate);
  actions.append(useZone);fields.append(save);
  form.append(fields,keep,actions,message);place.append(summary,form);
  panel.append(row,slider,list,place);dialog.append(panel);

  let start,cache,format,first=true,request=0;
  function update({ms,point,zone,manual,stored,sky,preview:sample}){
    const day=new Date(ms);
    start=day.setHours(0,0,0,0);
    const end=new Date(day.getFullYear(),day.getMonth(),day.getDate()+1).getTime(),key=[start,end,...point].join('/');
    if(cache!==key){
      cache=key;
      format=new Intl.DateTimeFormat(locale,{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
      const events=crossings(start,end,point);
      slider.max=Math.round((end-start)/60000)-1;
      // The length of the golden part is the length of daylight, including days without a rise or a set.
      const night='#496398',light='#e3bc72';
      let color=(events.sun.length?!events.sun[0].rise:sky.sun.limb>0)?light:night;
      const stops=[color];
      for(const event of events.sun){
        const x=(event.ms-start)*100/(end-start);
        stops.push(color+' '+Math.max(0,x-3)+'%','#e58d66 '+x+'%');
        color=event.rise?light:night;
        stops.push(color+' '+Math.min(100,x+3)+'%');
      }
      stops.push(color);
      slider.style.setProperty('--sunlight','linear-gradient(90deg,'+stops.join(',')+')');
      list.replaceChildren();
      for(const id of ['sun','moon']){
        const line=make('div',''),name=make('span','',id==='sun'?sun:moon);
        line.append(name);
        if(!events[id].length)line.append(make('span','',sky[id].limb>0?above:below));
        for(const event of events[id]){
          const text=format.format(Math.round(event.ms/60000)*60000);
          const item=make('span','',(event.rise?'↑ ':'↓ ')+text);
          item.title=event.rise?rise:set;item.setAttribute('aria-label',item.title+' '+text);line.append(item);
        }
        if(id==='moon')name.append(phase);
        list.append(line);
      }
    }
    title.textContent=sample===null?device:preview;
    reset.disabled=sample===null;
    slider.value=Math.floor((ms-start)/60000);
    time.textContent=format.format(ms);slider.setAttribute('aria-valuetext',time.textContent);
    phase.textContent=' '+Math.round(sky.moon.lit*100)+'%';
    const where=zone?.split('/').pop().replaceAll('_',' ')??offset+' · '+point.join('°, ')+'°';
    summary.textContent=location+(manual?' · '+point.join('°, ')+'°':' ≈ '+where);
    if(first||!place.open){
      first=false;check.checked=stored;
      inputs.forEach((input,i)=>{input.value=point[i];});
    }
    paint(sky);
  }
  function setPlace(point){
    if(!point){message.textContent=invalid;return;}
    request++;locate.disabled=false;
    message.textContent='';place.open=false;
    const requested=check.checked;
    const saved=clock.locate(point,requested);
    if(requested&&!saved){place.open=true;message.textContent=unsaved;}
  }
  clock.inspect(update);
  slider.oninput=()=>clock.preview(start+Number(slider.value)*60000);
  reset.onclick=()=>clock.preview(null);
  form.onsubmit=e=>{e.preventDefault();setPlace(coordinates(...inputs.map(el=>el.value)));};
  useZone.onclick=()=>{request++;locate.disabled=false;message.textContent='';place.open=false;clock.locate(null,false);};
  locate.onclick=()=>{
    const ticket=++request;
    locate.disabled=true;message.textContent='…';
    const failure=()=>{
      if(ticket!==request)return;
      locate.disabled=false;message.textContent=failed;
    };
    try{
      navigator.geolocation.getCurrentPosition(({coords})=>{
        if(ticket===request&&dialog.open)setPlace(coordinates(coords.latitude,coords.longitude));
      },failure,{enableHighAccuracy:false,timeout:10000,maximumAge:300000});
    }catch{failure();}
  };
  return ()=>{request++;clock.inspect(null);};
}
