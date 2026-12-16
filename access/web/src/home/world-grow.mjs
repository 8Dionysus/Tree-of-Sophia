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
  return [a*p0[0]+b*p1[0]+c*p2[0]+d*p3[0],
          a*p0[1]+b*p1[1]+c*p2[1]+d*p3[1],
          a*p0[2]+b*p1[2]+c*p2[2]+d*p3[2]];
}
/** The curve's direction at t. */
export function tangent([p0,p1,p2,p3],t){
  const u=1-t;
  return norm([0,1,2].map(i=>3*u*u*(p1[i]-p0[i])+6*u*t*(p2[i]-p1[i])+3*t*t*(p3[i]-p2[i])));
}

/** The trunk's line: from the ground up to the crown, with the gentle lean of a tree that grew toward light. */
export function trunkCurve(top=CROWN[1]){
  const h=GROUND-top;
  return [[0,GROUND,0],[-147,GROUND-h*.39,58],[121,top+h*.32,-55],[0,top,0]];
}

/** The parameter of a rising curve at height y, shared by the graft and its travelling light. */
function timeAtHeight(curve,y){
  let low=0,high=1;
  for(let i=0;i<40;i++){const mid=(low+high)/2;if(bezier(curve,mid)[1]>y)low=mid;else high=mid;}
  return (low+high)/2;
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
  // The highest limb belongs to Zarathustra. Exchange heights only: dates, azimuth, colour and walking order stay put.
  const summit=stands.findIndex(stand=>stand.id==='zarathustra');
  const grow=trunk=>stands.map((stand,index)=>{
    const tier=index===summit?n-1:index===n-1&&summit>=0?summit:index;
    const t=n===1?.5:tier/(n-1);
    const at=timeAtHeight(trunk,bezier(base,.15+.59*t)[1]),from=bezier(trunk,at);
    const turn=.55+index*GOLDEN,dir=[Math.cos(turn),0,Math.sin(turn)];
    const total=stand.total??0,length=Math.min(374,(206+58*Math.log10(1+total))*(1-.13*t));
    // Slight lateral sweep leaves a visible bow even when looking along the branch.
    const lift=.20+.13*t,curl=scale([-dir[2],0,dir[0]],length*(tier%2?.23:-.23));
    const curve=[from,add(from,add(scale(dir,length*.28),[0,-length*.34,0])),add(from,add(scale(dir,length*.67),curl)),add(from,add(scale(dir,length),[0,-length*lift,0]))];
    const width=6+3.5*Math.log10(1+total);
    const random=seeded(seedOf(stand.id));
    const rings=(stand.rings??[]).filter(ring=>ring.resolved+ring.toMint>0);
    const twigs=rings.map((ring,j)=>{
      const count=ring.resolved+ring.toMint,at=.26+.68*(j+1)/(rings.length+.5);
      const base=bezier(curve,at),along=tangent(curve,at);
      // A twig leaves its branch to one side and upward, alternating, as twigs do.
      const side=norm(cross(along,[0,-1,0])),swing=(j%2?1:-1)*(.37+.25*random());
      const direction=norm(add(add(scale(along,.8),scale(side,swing)),[0,-.55-.25*random(),0]));
      const reach=38+26*Math.log10(1+count),tip=add(base,scale(direction,reach));
      const leaves=[],shown=leafCount(count),lit=ring.resolved?Math.max(1,Math.round(shown*ring.resolved/count)):0;
      // A new shoot spirals out from the bud. Alternate leaves attach at successive nodes on that shoot.
      const shoots=Math.ceil(shown/6),phase=random()*Math.PI*2;
      for(let q=0;q<shoots;q++){
        const angle=phase+q*GOLDEN,u=[Math.cos(angle),0,Math.sin(angle)],v=[-u[2],0,u[0]];
        const amount=Math.ceil((shown-q)/shoots),tilt=random()*.73;
        const stem=add(scale(u,(12+amount*7)*(1-tilt*.6)),[0,-(tilt-.12)*(24+amount*6),0]);
        for(let k=0;k<amount;k++){
          const t=(k+1)/amount;
          const node=add(tip,add(scale(stem,t),[0,22*t*(1-t),0]));
          const axis=norm(add(add(scale(u,k===amount-1?1.6:.42),scale(v,(k%2?-1:1)*(.56+random()))),[0,random()-.7,0]));
          const p=add(node,scale(axis,9+6*random()));
          leaves.push({node,p,first:k===0,resolved:k*shoots+q<lit,size:.88+.48*random()});
        }
      }
      // The twig bows: it leaves along its branch and turns up toward its crown of leaves.
      const bow=[base,add(base,scale(add(scale(along,.8),scale(direction,.2)),reach*.4)),add(tip,[0,reach*.18,0]),tip];
      return {at,kind:ring.kind,resolved:ring.resolved,toMint:ring.toMint,from:base,tip,curve:bow,leaves};
    });
    const tip=curve[3];
    // The name hangs a little beyond the tip, outward, where no leaf of its own grows.
    return {id:stand.id,index,tier,at,curve,width,tip,label:add(tip,add(scale(dir,26),[0,-10,0])),twigs};
  });
  // The crown rises above every branch: the Tree is more than any of its bonsai.
  let branches=grow(base);
  // Extend only the free leader. Moving each graft up as well would push the upper leaves past it.
  const highest=Math.min(CROWN[1],...branches.flatMap(branch=>branch.twigs.flatMap(twig=>twig.leaves.map(leaf=>leaf.p[1]))))-88;
  const trunk=trunkCurve(highest),crown=trunk[3];
  branches=grow(trunk);
  // Roots spread under the ground the trunk stands on; the path of initiation lies along them.
  const random=seeded(7),roots=[];
  for(let k=0;k<11;k++){
    const turn=k*1.31+.4,dir=[Math.cos(turn),0,Math.sin(turn)],length=62+72*random(),from=bezier(trunk,.036+.071*random());
    const base=[0,GROUND,0];
    roots.push([from,add(base,add(scale(dir,length*.21),[0,19,0])),add(base,scale(dir,length*.64)),add(base,add(scale(dir,length),[0,17+10*random(),0]))]);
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
