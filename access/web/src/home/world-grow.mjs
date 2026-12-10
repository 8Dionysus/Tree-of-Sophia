// The Tree as geometry (TOS-D-0100): one trunk, a branch for every stand in the order the Tree grew them, a twig for
// every ring of a stand's graft (works, agents, places…), and leaves in proportion to each ring, lit where the Tree
// already holds the identity and in bud where it would still have to be minted. Everything here is a function of the
// world's data and a seed, with no clock and no screen, so the page draws it and an agent computes it the same way.
//
// World coordinates follow the sky's camera (constructor/sky-camera.mjs): x to the right, y down, z toward the eye.

export const GROUND=210;
export const CROWN=[0,-262,0];
const GOLDEN=Math.PI*(3-Math.sqrt(5));

/** A small seeded generator, the same numbers for the same seed in every browser. */
export function seeded(seed){
  let state=seed>>>0;
  return ()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};
}
/** A text's seed: stands keep their shape whatever other stands grow beside them. */
export function seedOf(text){let h=2166136261;for(const char of String(text)){h^=char.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}

const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const norm=a=>{const l=Math.hypot(...a)||1;return scale(a,1/l);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

/** A point of a cubic curve at t in [0,1]. */
export function bezier([p0,p1,p2,p3],t){
  const u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;
  return [0,1,2].map(i=>a*p0[i]+b*p1[i]+c*p2[i]+d*p3[i]);
}
/** The curve's direction at t. */
export function tangent([p0,p1,p2,p3],t){
  const u=1-t;
  return norm([0,1,2].map(i=>3*u*u*(p1[i]-p0[i])+6*u*t*(p2[i]-p1[i])+3*t*t*(p3[i]-p2[i])));
}

/** The trunk's line: from the ground up to the crown, with the gentle lean of a tree that grew toward light. */
export function trunkCurve(top=CROWN[1]){
  const h=GROUND-top;
  return [[0,GROUND,0],[-16,GROUND-h*.36,6],[20,top+h*.3,-8],[0,top,0]];
}

/** The point of a rising curve at height y (y falls along it), found by halving. */
export function atHeight(curve,y){
  let low=0,high=1;
  for(let i=0;i<40;i++){const mid=(low+high)/2;if(bezier(curve,mid)[1]>y)low=mid;else high=mid;}
  return bezier(curve,(low+high)/2);
}

/** How many leaves a ring of `count` identities shows: every identity of a small ring, a measure of a large one. */
export function leafCount(count){
  return count<=0?0:Math.max(1,Math.min(48,Math.round(count<=9?count:9+2.2*Math.sqrt(count-9))));
}

/**
 * The Tree of a world: its trunk, roots, crown and a branch for each stand. A branch carries its stand's id, the curve
 * it grows along, its thickness, its tip (where its name stands) and its twigs, each twig with its ring and leaves.
 */
export function growTree(world){
  const stands=world?.stands??[],n=stands.length,base=trunkCurve();
  const grow=trunk=>stands.map((stand,index)=>{
    const t=n===1?.5:index/(n-1);
    // The earliest graft is lowest; each next branch turns by the golden angle, so any number of them leave each other light.
    const at=bezier(base,.18+.6*t)[1],from=atHeight(trunk,at);
    const turn=.55+index*GOLDEN,dir=[Math.cos(turn),0,Math.sin(turn)];
    const total=stand.total??0,length=Math.min(330,(150+42*Math.log10(1+total))*(1-.22*t));
    const lift=.36+.12*t;
    const curve=[from,add(from,add(scale(dir,length*.26),[0,-length*.13,0])),add(from,add(scale(dir,length*.74),[0,-length*lift*.55,0])),add(from,add(scale(dir,length),[0,-length*lift,0]))];
    const width=2.4+2.1*Math.log10(1+total);
    const random=seeded(seedOf(stand.id));
    const rings=(stand.rings??[]).filter(ring=>ring.resolved+ring.toMint>0);
    const twigs=rings.map((ring,j)=>{
      const count=ring.resolved+ring.toMint,at=.46+.5*(j+1)/(rings.length+1);
      const base=bezier(curve,at),along=tangent(curve,at);
      // A twig leaves its branch to one side and upward, alternating, as twigs do.
      const side=norm(cross(along,[0,-1,0])),swing=(j%2?1:-1)*(.7+.3*random());
      const direction=norm(add(add(scale(along,.55),scale(side,swing)),[0,-.55-.25*random(),0]));
      const reach=26+17*Math.log10(1+count),tip=add(base,scale(direction,reach));
      const leaves=[],shown=leafCount(count),lit=ring.resolved?Math.max(1,Math.round(shown*ring.resolved/count)):0;
      const crown=9+5.2*Math.sqrt(shown);
      for(let k=0;k<shown;k++){
        // Leaves fill a soft crown about the twig's tip: denser near its heart, the lit ones toward the light above.
        const r=crown*Math.cbrt(random()),theta=random()*Math.PI*2,phi=Math.acos(2*random()-1);
        const p=add(tip,[r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi)*.7-(k<lit?crown*.18:0),r*Math.sin(phi)*Math.sin(theta)]);
        leaves.push({p,resolved:k<lit,size:.8+.5*random()});
      }
      // The twig bows: it leaves along its branch and turns up toward its crown of leaves.
      const bow=[base,add(base,scale(add(scale(along,.8),scale(direction,.2)),reach*.4)),add(tip,[0,reach*.18,0]),tip];
      return {kind:ring.kind,resolved:ring.resolved,toMint:ring.toMint,from:base,tip,curve:bow,leaves};
    });
    const tip=curve[3];
    // The name hangs a little beyond the tip, outward, where no leaf of its own grows.
    return {id:stand.id,index,curve,width,tip,label:add(tip,add(scale(dir,26),[0,-10,0])),twigs};
  });
  // The crown rises above every branch: the Tree is more than any of its bonsai.
  let branches=grow(base);
  const highest=Math.min(CROWN[1],...branches.flatMap(branch=>[branch.label[1],...branch.twigs.flatMap(twig=>twig.leaves.map(leaf=>leaf.p[1]))]))-46;
  const crown=[0,highest,0],trunk=trunkCurve(highest);
  branches=grow(trunk);
  // Roots spread under the ground the trunk stands on; the path of initiation lies along them.
  const random=seeded(7),roots=[];
  for(let k=0;k<5;k++){
    const turn=k*1.31+.4,dir=[Math.cos(turn),0,Math.sin(turn)],length=70+40*random(),from=[0,GROUND,0];
    roots.push([from,add(from,add(scale(dir,length*.35),[0,6,0])),add(from,add(scale(dir,length*.7),[0,16,0])),add(from,add(scale(dir,length),[0,22+10*random(),0]))]);
  }
  return {trunk,roots,crown,branches};
}

/**
 * The stones of a path along the ground, one for each step, from the trunk outward in a slow spiral: walked stones
 * nearest the trunk, the next step after them, the rest still ahead.
 */
export function pathStones(count){
  return Array.from({length:count},(_,k)=>{const turn=2.1+k*.52,r=56+k*15;return [Math.cos(turn)*r,GROUND+4+k*1.2,Math.sin(turn)*r];});
}

/** Every point of the Tree, for framing: its trunk, crown and every branch tip and leaf. */
export function treePoints(tree){
  const points=[...tree.trunk,tree.crown];
  for(const branch of tree.branches){points.push(...branch.curve,branch.label);for(const twig of branch.twigs)points.push(twig.tip,...twig.leaves.map(leaf=>leaf.p));}
  return points;
}
