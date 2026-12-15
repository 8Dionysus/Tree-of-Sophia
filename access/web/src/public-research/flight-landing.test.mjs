import {expect,test} from 'vitest';
import {constellation} from './flight-landing.mjs';

test('a flight lands in the visible map, including its offset, and traces only drawn links',()=>{
  const scene={origin:{x:120,y:30},stars:[
    {id:'a',x:100,y:200,shown:true,inView:true},
    {id:'b',x:42,y:5,shown:true,inView:true},
    {id:'c',x:30,y:4,shown:true,inView:false},
    {id:'d',x:32,y:7,shown:false,inView:true}
  ],links:[{from:'a',to:'b',shown:true},{from:'b',to:'a',shown:false},{from:'b',to:'c',shown:true}]};
  const field={left:-50,top:-20,width:500,height:400};
  const {points,edges}=constellation(scene,field,[[.3,.3],[.6,.6]],400,300);
  expect(points).toHaveLength(2);
  expect(edges).toHaveLength(1);
  expect(edges[0].map(p=>[p.id,p.tx,p.ty])).toEqual([['a',220,230],['b',162,35]]);
  expect(constellation(scene,field,[],400,300)).toBeNull();
});
