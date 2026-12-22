import {expect,it} from 'vitest';
import {crossings,skyAt} from './world-astronomy.mjs';
import {reference} from './world-places.mjs';
import {coordinates} from './world-orbit.mjs';

it('agrees with USNO upper-limb times to within a minute, including lunar parallax and a fractional zone',()=>{
  // USNO Complete Sun and Moon Data for One Day, https://aa.usno.navy.mil/api/rstt/oneday
  for(const [midnight,point,sun,moon] of [
    ['2026-12-14T00:00-06:00',[19.40,-99.15],['↑07:02','↓18:01'],['↑11:09','↓22:53']],
    ['2026-10-21T00:00+05:45',[27.72,85.32],['↑06:07','↓17:29'],['↓01:08','↑14:32']],
  ]){
    const start=Date.parse(midnight),actual=crossings(start,start+86400000,point);
    for(const [body,expected] of Object.entries({sun,moon})){
      expect(actual[body]).toHaveLength(expected.length);
      actual[body].forEach(({rise,ms},i)=>{
        const [hour,minute]=expected[i].slice(1).split(':').map(Number);
        expect(rise).toBe(expected[i].startsWith('↑'));
        expect(Math.abs((ms-start)/60000-(hour*60+minute))).toBeLessThan(1);
      });
    }
  }
});

it('keeps both bodies in the sky when visible and respects polar seasons at the same UTC offset',()=>{
  const noon=skyAt(Date.parse('2026-12-14T18:00Z'),[19.4,-99.15]);
  expect(noon.sun.limb).toBeGreaterThan(0);
  expect(noon.moon.limb).toBeGreaterThan(0);
  expect(noon.moon.lit).toBeCloseTo(.265,2);
  for(const month of ['06','12']){
    const start=Date.parse('2026-'+month+'-21T00:00+03:00'),end=start+86400000;
    const north=[68.97,33.08];
    expect(crossings(start,end,north).sun).toHaveLength(0);
    expect(skyAt(start,north).sun.limb>0).toBe(month==='06');
    expect(crossings(start,end,reference('Europe/Moscow',-180).point).sun).toHaveLength(2);
  }
});

it('uses named places, keeps an unknown zone approximate and validates manual input before rounding',()=>{
  expect(reference('Asia/Calcutta',-330)).toEqual(expect.objectContaining({point:reference('Asia/Kolkata',-330).point}));
  expect(reference('UTC',0)).toEqual({point:[0,0],zone:null});
  expect(coordinates(' 19,404 ','-99.15')).toEqual([19.4,-99.15]);
  for(const p of [['',1],[null,0],[90.001,0],[0,181],['10E1',0]])expect(coordinates(...p)).toBeNull();
});
