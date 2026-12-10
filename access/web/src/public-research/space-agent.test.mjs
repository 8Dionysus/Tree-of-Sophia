import {describe,expect,it} from 'vitest';
import {compactScene,createSpaceAgent,sceneDiff} from './space-agent.mjs';

const camera={yaw:0,pitch:0,zoom:1,pan:{x:0,y:0},center:[0,0,0],fit:1,viewport:{left:0,right:800,top:0,bottom:600},base:1,stretchX:1,stretchY:1,axes:'',focal:1250};
const star=(id,x,y,z,extra={})=>({id,label:id.toUpperCase(),kind:'concept',world:[0,0,0],x,y,z,d:1,r:3,shown:true,inView:true,dim:false,major:false,selected:false,reach:{kind:'self'},...extra});
const scene=(stars,more={})=>({frame:1,size:{width:800,height:600},origin:{x:0,y:0},camera,selected:null,selectedLink:null,stars,order:[...stars].sort((a,b)=>b.z-a.z).map(s=>s.id),links:[],clusters:[],...more});

describe('the eyes of the space',()=>{
  it('see the stars in sight as rows, nearest first, and leave out the rest',()=>{
    const view=compactScene(scene([star('a',10,10,-5),star('b',20,20,40),star('c',30,30,0,{inView:false}),star('d',5,5,0,{reach:{kind:'star',id:'b'}})]));
    expect(view.columns[0]).toBe('id');
    expect(view.rows.map(row=>row[0])).toEqual(['b','d','a']);
    expect(view.rows.find(row=>row[0]==='d')[8]).toBe('star:b');
    expect(view.counts).toMatchObject({stars:4,inSight:3,rows:3});
  });
  it('see the dots a view draws as small stars marked dot, and name a dot a pointer would reach',()=>{
    const view=compactScene(scene([star('a',10,10,0,{reach:{kind:'dot',id:'m'}}),star('m',12,10,0,{kind:'dot',dot:true,r:1.5})]));
    const flags=view.columns.indexOf('flags'),reach=view.columns.indexOf('reach');
    expect(view.rows.find(row=>row[0]==='m')[flags]).toBe('dot');
    expect(view.rows.find(row=>row[0]==='a')[reach]).toBe('dot:m');
  });
  it('weigh each star by its rank, its drawn name and its links, and name the weightiest',()=>{
    const links=[{from:'a',to:'b'},{from:'a',to:'c'},{from:'a',to:'d'}].map((l,i)=>({id:`l${i}`,kind:'x',shown:true,label:null,...l}));
    const view=compactScene(scene([star('a',10,10,0,{major:true,labelBox:{}}),star('b',20,20,1),star('c',30,30,2)],{links}));
    expect(view.columns.slice(-2)).toEqual(['degree','weight']);
    const a=view.rows.find(row=>row[0]==='a');expect(a[10]).toBe(3);expect(a[11]).toBeCloseTo(.45+.25+.3*3/8,2);
    expect(view.top[0]).toBe('a');
  });
  it('order by distance to a point when asked',()=>{
    const view=compactScene(scene([star('a',10,10,0),star('b',400,300,50)]),{near:{x:390,y:290}});
    expect(view.rows[0][0]).toBe('b');
  });
  it('tell what entered, left and moved, and how the camera turned',()=>{
    const before=scene([star('a',10,10,0),star('b',20,20,0),star('c',30,30,0,{inView:false})]);
    const after=scene([star('a',10,11,0),star('b',60,20,4),star('c',30,30,0)],{frame:2,camera:{...camera,yaw:.5,zoom:2},selected:'b'});
    const diff=sceneDiff(before,after);
    expect(diff.entered).toEqual(['c']);expect(diff.left).toEqual([]);
    expect(diff.moved).toEqual([['b',40,0,4]]);
    expect(diff.camera).toMatchObject({yaw:.5,zoom:2});expect(diff.selected).toEqual({from:null,to:'b'});
  });
  it('refuse to turn a measured layout, where a drag would pan it instead, and make no stroke',async()=>{
    const sky={scene:()=>scene([]),camera:()=>({measured:{axes:'xy'},steer:{turnPerPixel:.01,pitchRange:[-1,1]},target:{pitch:0},now:{viewport:camera.viewport},frame:1})};
    const agent=createSpaceAgent({sky:()=>sky,doc:{},watchRest:false});
    await expect(agent.turn({yaw:1})).rejects.toThrow(/measured/);
  });
});
