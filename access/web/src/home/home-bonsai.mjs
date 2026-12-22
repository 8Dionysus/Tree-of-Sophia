import {cards} from 'virtual:tos-world';

const ASSETS=import.meta.env.BASE_URL;

export const bonsaiUrl=id=>`${ASSETS}trees/${id}.svg`;

export function bonsaiTree(id){
  const holder=document.createElement('span'),image=document.createElement('img');
  holder.className='home-tree';image.alt='';image.decoding='async';
  const vector=bonsaiUrl(id);
  image.onerror=()=>{
    if(image.srcset){image.removeAttribute('srcset');image.src=vector;return;}
    image.onerror=null;image.src=`${ASSETS}tree-mark.svg`;holder.classList.add('is-mark');
  };
  holder.append(image);
  // The fold is inserted while drawing a frame. Let the compositor take
  // that frame before starting another image load, especially on Back.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const card=cards[id];
    if(card){
      image.srcset=`${card[0]} 2x, ${card[1]} 3x, ${vector} 4x`;
      image.src=card[0];
    }else image.src=vector;
  }));
  return holder;
}
