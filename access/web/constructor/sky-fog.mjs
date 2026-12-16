// The very same noise grid supplies the Constructor and the stand preparing its flight.
function cloudHash(x,y,seed){
  let n=Math.imul(x,374761393)+Math.imul(y,668265263)+seed;
  n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;
}
function cloudGrid(frequency,seed){
  // One extra column covers the horizontal warp and one covers interpolation.
  const stride=frequency+2,corners=new Float64Array(stride*(frequency+1));
  for(let y=0;y<=frequency;y++)for(let x=0;x<stride;x++)corners[y*stride+x]=cloudHash(x,y,seed);
  return {frequency,stride,corners};
}
function noise(x,y,{stride,corners}){
  const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  const point=iy*stride+ix,a=corners[point],b=corners[point+1],c=corners[point+stride],d=corners[point+stride+1];
  return(a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
}
function cloudTexture(color,seedValue){
  const c={width:320,height:240},data=new Uint8ClampedArray(c.width*c.height*4);
  const columns=Array.from({length:c.width},(_,x)=>{
    const nx=x/c.width;
    return {nx,bandCenter:.43+Math.sin(nx*4.4+seedValue)*.14,edge:Math.sin(Math.PI*nx)};
  });
  const octaves=[3,6,12,24].map((frequency,index)=>cloudGrid(frequency,Math.imul(seedValue+index,1442695041)));
  for(let y=0;y<c.height;y++){
    const ny=y/c.height,rowEdge=Math.sin(Math.PI*ny);
    for(let x=0;x<c.width;x++){
      const {nx,bandCenter,edge}=columns[x];
      const warp=noise(nx*3,ny*3,octaves[0])*.8;
      let f=0,amp=.55;
      for(const octave of octaves){const freq=octave.frequency;f+=noise(nx*freq+warp,ny*freq,octave)*amp;amp*=.5;}
      const band=Math.exp(-Math.pow((ny-bandCenter)/.23,2));
      const density=Math.max(0,f-.34)*band*(edge*rowEdge);
      const j=(y*c.width+x)*4;data[j]=color[0];data[j+1]=color[1];data[j+2]=color[2];data[j+3]=Math.min(130,Math.round(density*220));
    }
  }
  return {...c,data};
}

export function fogLayers(){
  return [cloudTexture([76,102,151],17),cloudTexture([111,91,136],53)];
}
