// All angles in degrees, longitude east-positive. The clock supplies an instant, never a wall time or zone offset.
// Solar approximation and standard upper-limb horizon from the US Naval Observatory
// https://aa.usno.navy.mil/faq/sun_approx and https://aa.usno.navy.mil/faq/RST_defs
// Lunar elements and main perturbations after P. Schlyter, https://stjarnhimlen.se/comp/ppcomp.html
const rad=Math.PI/180;
const sin=a=>Math.sin(a*rad),cos=a=>Math.cos(a*rad);
const atan=(y,x)=>Math.atan2(y,x)/rad,asin=x=>Math.asin(x)/rad;

export function skyAt(ms,[latitude,longitude]){
  const j=ms/86400000-10957.5; // days from J2000.0
  const oblique=23.4393-.0000003563*j,local=280.46061837+360.98564736629*j+longitude;
  const s=sin(latitude),c=cos(latitude);
  function horizontal(lon,lat,distance=Infinity){
    const x=cos(lat)*cos(lon),y=cos(lat)*sin(lon)*cos(oblique)-sin(lat)*sin(oblique);
    const z=sin(lat)*cos(oblique)+cos(lat)*sin(lon)*sin(oblique);
    const meridian=x*cos(local)+y*sin(local);
    const east=y*cos(local)-x*sin(local),north=z*c-meridian*s;
    // Topocentric parallax matters particularly for the Moon, by nearly a degree at the horizon.
    const altitude=atan(z*s+meridian*c-1/distance,Math.hypot(east,north));
    const radius=distance===Infinity?16/60:asin(.2725/distance);
    return {altitude,azimuth:(atan(east,north)+360)%360,limb:altitude+34/60+radius};
  }
  const anomaly=357.529+.98560028*j,mean=280.459+.98564736*j;
  const solar=mean+1.915*sin(anomaly)+.020*sin(2*anomaly);
  const sun=horizontal(solar,0);

  const d=j+1.5,node=125.1228-.0529538083*d,perigee=318.0634+.1643573223*d;
  const m=(115.3654+13.0649929509*d)%360,e=.0549;
  let eccentric=m*rad;
  for(let i=0;i<3;i++)eccentric-=(eccentric-e*Math.sin(eccentric)-m*rad)/(1-e*Math.cos(eccentric));
  const vx=Math.cos(eccentric)-e,vy=Math.sqrt(1-e*e)*Math.sin(eccentric);
  const u=atan(vy,vx)+perigee,f=perigee+m,a=node+f-mean;
  const lon=node+atan(sin(u)*cos(5.1454),cos(u))
    -1.274*sin(m-2*a)+.658*sin(2*a)-.186*sin(anomaly)-.059*sin(2*m-2*a)
    -.057*sin(m-2*a+anomaly)+.053*sin(m+2*a)+.046*sin(2*a-anomaly)+.041*sin(m-anomaly)
    -.035*sin(a)-.031*sin(m+anomaly)-.015*sin(2*f-2*a)+.011*sin(m-4*a);
  const lat=asin(sin(u)*sin(5.1454))-.173*sin(f-2*a)-.055*sin(m-f-2*a)
    -.046*sin(m+f-2*a)+.033*sin(f+2*a)+.017*sin(2*m+f);
  const distance=60.2666*Math.hypot(vx,vy)-.58*cos(m-2*a)-.46*cos(2*a);
  const moon=horizontal(lon,lat,distance);
  moon.lit=(1-cos(lon-solar)*cos(lat))/2;
  // Direction of the Sun on the tangent plane of the Moon, measured from the local vertical.
  const delta=sun.azimuth-moon.azimuth;
  moon.tilt=atan(cos(sun.altitude)*sin(delta),
    sin(sun.altitude)*cos(moon.altitude)-cos(sun.altitude)*sin(moon.altitude)*cos(delta));
  return {sun,moon};
}

// Only needed when opening the almanac. Search the actual civil interval, including 23/25-hour days.
// A near-grazing passage gets a finer search, and a polar day or night can legitimately have no crossings.
export function crossings(start,end,place){
  const events={sun:[],moon:[]};
  let t=start,prev=skyAt(t,place);
  while(t<end){
    const near=Math.min(Math.abs(prev.sun.limb),Math.abs(prev.moon.limb))<.3;
    const next=Math.min(t+(near?1:10)*60000,end),value=skyAt(next,place);
    for(const id of ['sun','moon']){
      const rise=prev[id].limb<0;
      if(rise===(value[id].limb<0))continue;
      let lo=t,hi=next;
      while(hi-lo>1000){
        const mid=(lo+hi)/2;
        if((skyAt(mid,place)[id].limb<0)===rise)lo=mid;
        else hi=mid;
      }
      events[id].push({rise,ms:(lo+hi)/2});
    }
    t=next;prev=value;
  }
  return events;
}
