// The sky's camera as mathematics: what the screen shows is a function of the space's points and the camera, and of
// nothing else. The sky draws with these functions, and an agent computes with the same ones, so where a star will
// stand after a turn can be known before the turn and checked after it (TOS-D-0092).
//
// A camera frame holds every number the projection reads:
//   yaw, pitch       the turn about the vertical axis and the tilt, radians
//   zoom, pan        the magnification and the screen shift in CSS pixels
//   center, fit      the world point at the middle of the free area and the scale the framing chose for the space
//   viewport         the free area of the screen, CSS pixels {left,right,top,bottom}
//   stretchX/Y       how a wide viewport widens the space in its own coordinates, and how a measured scale stretches rows
//   axes             '' for a space that turns, 'x' for a scale (zoom and pan along x only), 'xy' for a plane
//   focal            the distance of the eye: a point zz nearer the eye than the middle is drawn FOCAL/(FOCAL-zz) larger
//
// World → camera: the space is centred, scaled by fit and stretched, turned by yaw about y, then tilted by pitch about x.
// The camera depth `z` grows toward the eye; the perspective factor `d` is FOCAL/max(NEAR, FOCAL-z).

export const FOCAL=1250;
/** The nearest a point may come to the eye before the perspective stops growing it. */
export const NEAR=130;
/** The size the framing is laid out for: the base scale is the free area measured in these units. */
export const DESIGN=[880,540];

const clamp=(value,low,high)=>Math.min(high,Math.max(low,value));
const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;

/** The base scale of a free area, as the sky lays it: the area in design units, between .1 and 1.7. */
export function baseScale(viewport){
  return Math.max(.1,Math.min((viewport.right-viewport.left)/DESIGN[0],(viewport.bottom-viewport.top)/DESIGN[1],1.7));
}

/** How much a layout that turns is widened in a free area wider than the design proportion; a plane is never widened. */
export function widenFor(viewport,axes=''){
  if(axes==='xy')return 1;
  return clamp(((viewport.right-viewport.left)/Math.max(1,viewport.bottom-viewport.top))/(DESIGN[0]/DESIGN[1]),1,2.1);
}

/**
 * A camera frame from its numbers, with the turn's sines and cosines worked out once. Missing numbers take the
 * sky's rest: no turn, no zoom, no pan, the origin at the middle.
 */
export function cameraFrame(input={}){
  const viewport={left:finite(input.viewport?.left,0),right:finite(input.viewport?.right,1),top:finite(input.viewport?.top,0),bottom:finite(input.viewport?.bottom,1)};
  const axes=input.axes==='x'||input.axes==='xy'?input.axes:'';
  const yaw=finite(input.yaw,0),pitch=finite(input.pitch,0),focal=finite(input.focal,FOCAL);
  const pan=Array.isArray(input.pan)?{x:finite(input.pan[0],0),y:finite(input.pan[1],0)}:{x:finite(input.pan?.x,0),y:finite(input.pan?.y,0)};
  const center=[0,1,2].map(i=>finite(input.center?.[i],0));
  return {
    yaw,pitch,zoom:finite(input.zoom,1),pan,center,fit:finite(input.fit,1),viewport,axes,focal,
    base:finite(input.base,baseScale(viewport)),stretchX:finite(input.stretchX,widenFor(viewport,axes)),stretchY:finite(input.stretchY,1),
    cos:Math.cos(yaw),sin:Math.sin(yaw),pitchCos:Math.cos(pitch),pitchSin:Math.sin(pitch),
    mid:{x:(viewport.left+viewport.right)*.5,y:(viewport.top+viewport.bottom)*.5},
  };
}

/** A world point in the camera's coordinates before perspective: [rx, ry, z], z toward the eye. */
export function toCamera(frame,[x=0,y=0,z=0]){
  const {center,fit,stretchX,stretchY,cos:c,sin:s,pitchCos:cp,pitchSin:sp}=frame;
  x=(x-center[0])*fit*stretchX;y=(y-center[1])*fit*stretchY;z=(z-center[2])*fit;
  const rx=x*c-z*s,rz=x*s+z*c;
  return [rx,y*cp-rz*sp,y*sp+rz*cp];
}

/**
 * Where a world point is drawn. x, y: CSS pixels; z: camera depth (larger is nearer); d: the perspective factor;
 * s: the star scale; sX, sY, k, kY, stretchX: the factors the sky sizes stars, labels and drags with.
 */
export function projectPoint(frame,point){
  const [rx,ry,zz]=toCamera(frame,point),{base,fit,zoom,pan,mid,stretchX,stretchY,focal}=frame;
  const d=focal/Math.max(NEAR,focal-zz),scale=base*fit*zoom*d,scaleOnly=frame.axes==='x',zoomY=scaleOnly?1:zoom;
  return {x:mid.x+rx*base*zoom*d+pan.x,y:mid.y+ry*base*zoomY*d+(scaleOnly?0:pan.y),z:zz,d,s:scale,sX:scale*stretchX,sY:base*fit*zoomY*d*stretchY,k:base*zoom*d,kY:base*zoomY*d,stretchX};
}

/**
 * The world point drawn at a screen point at the given camera depth (the inverse of projectPoint).
 * A point is drawn at one screen place, but a screen place holds a whole ray of points; the depth chooses one.
 */
export function unprojectPoint(frame,{x,y},depth=0){
  const {base,fit,zoom,pan,mid,stretchX,stretchY,focal,center,cos:c,sin:s,pitchCos:cp,pitchSin:sp}=frame;
  const d=focal/Math.max(NEAR,focal-depth),scaleOnly=frame.axes==='x',zoomY=scaleOnly?1:zoom;
  const rx=(x-mid.x-pan.x)/(base*zoom*d),ry=(y-mid.y-(scaleOnly?0:pan.y))/(base*zoomY*d),zz=depth;
  // Undo the tilt, then the turn.
  const wy=ry*cp+zz*sp,rz=-ry*sp+zz*cp;
  const wx=rx*c+rz*s,wz=-rx*s+rz*c;
  return [wx/(fit*stretchX)+center[0],wy/(fit*stretchY)+center[1],wz/fit+center[2]];
}


/** The ray of a screen point: its origin at depth `near` and its unit direction into the space, in world units. */
export function screenRay(frame,point,{near=frame.focal-NEAR,far=-frame.focal}={}){
  const a=unprojectPoint(frame,point,near),b=unprojectPoint(frame,point,far),len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1;
  return {origin:a,direction:[(b[0]-a[0])/len,(b[1]-a[1])/len,(b[2]-a[2])/len]};
}

/** Whether a screen point lies inside a free area, with an optional margin. */
export function inViewport(viewport,{x,y},margin=0){
  return x>=viewport.left-margin&&x<=viewport.right+margin&&y>=viewport.top-margin&&y<=viewport.bottom+margin;
}
