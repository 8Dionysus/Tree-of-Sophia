import {describe,expect,it} from 'vitest';
import {FOCAL,cameraFrame,projectPoint,unprojectPoint,baseScale,widenFor,screenRay} from './sky-camera.mjs';

const viewport={left:166,right:1250,top:185,bottom:770};
const pose={yaw:.7,pitch:-.31,zoom:1.4,pan:{x:23,y:-11},center:[12,-40,30],fit:.62,viewport};

describe('the sky camera',()=>{
  it('projects as the sky always drew: centred, scaled, widened, turned, tilted, then seen in perspective',()=>{
    const frame=cameraFrame(pose),[x,y,z]=[140,-90,60],sx=widenFor(viewport),base=baseScale(viewport);
    let X=(x-12)*.62*sx,Y=(y+40)*.62,Z=(z-30)*.62;
    const rx=X*Math.cos(.7)-Z*Math.sin(.7),rz=X*Math.sin(.7)+Z*Math.cos(.7),ry=Y*Math.cos(-.31)-rz*Math.sin(-.31),zz=Y*Math.sin(-.31)+rz*Math.cos(-.31);
    const d=FOCAL/Math.max(130,FOCAL-zz);
    const p=projectPoint(frame,[x,y,z]);
    expect(p.x).toBeCloseTo((166+1250)/2+rx*base*1.4*d+23,9);
    expect(p.y).toBeCloseTo((185+770)/2+ry*base*1.4*d-11,9);
    expect(p.z).toBeCloseTo(zz,9);expect(p.d).toBeCloseTo(d,12);
  });
  it('is undone by unprojecting at the point’s own camera depth',()=>{
    const frame=cameraFrame(pose);
    for(const point of [[0,0,0],[140,-90,60],[-300,220,-410],[55,5,700]]){
      const p=projectPoint(frame,point),back=unprojectPoint(frame,p,p.z);
      back.forEach((v,i)=>expect(v).toBeCloseTo(point[i],8));
    }
  });
  it('keeps a scale’s rows level: zoom and pan act along x only',()=>{
    const frame=cameraFrame({...pose,yaw:0,pitch:0,axes:'x'}),flat=cameraFrame({...pose,yaw:0,pitch:0,axes:'x',zoom:1,pan:{x:0,y:0}});
    expect(projectPoint(frame,[10,50,0]).y).toBeCloseTo(projectPoint(flat,[10,50,0]).y,9);
    const seen=projectPoint(frame,[10,50,0]),back=unprojectPoint(frame,seen,seen.z);back.forEach((v,i)=>expect(v).toBeCloseTo([10,50,0][i],8));
  });
  it('draws what comes nearer larger, and every point of a screen ray at the same place',()=>{
    const frame=cameraFrame({viewport});
    expect(projectPoint(frame,[0,0,200]).d).toBeGreaterThan(projectPoint(frame,[0,0,-200]).d);
    const ray=screenRay(frame,{x:400,y:300});
    for(const t of [0,500,1500]){const at=projectPoint(frame,ray.origin.map((v,i)=>v+ray.direction[i]*t));expect(at.x).toBeCloseTo(400,6);expect(at.y).toBeCloseTo(300,6);}
  });
});
