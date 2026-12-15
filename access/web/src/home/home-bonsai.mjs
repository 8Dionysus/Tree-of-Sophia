// Keep the small illustration isolated from page layout. Only the lens needs thousands of individual SVG leaves.
const ASSETS=import.meta.env.BASE_URL;

export const bonsaiUrl=id=>`${ASSETS}trees/${id}.svg`;

export function bonsaiTree(id){
  const holder=document.createElement('span'),image=document.createElement('img');
  holder.className='home-tree';image.alt='';image.decoding='async';
  image.onerror=()=>{image.onerror=null;image.src=`${ASSETS}tree-mark.svg`;holder.classList.add('is-mark');};
  holder.append(image);
  // Let the first frame of the turn reach the screen before the browser decodes the postcard.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{image.src=bonsaiUrl(id);}));
  return holder;
}
