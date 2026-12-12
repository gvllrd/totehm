export function createMarketPaperView(){
 const parking=document.createElement('div');
 let viewer,preview,loading,home,animation;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const touchOnly=matchMedia('(pointer:coarse) and (any-hover:none)').matches;
 const hidePreview=(slot,hidden)=>{if(slot)slot.toggleAttribute('data-preview-hidden',hidden);};
 function hydrate(root){
  const slots=[...root.querySelectorAll('[data-paper-preview]')];
  if(!slots.length)return;
  for(const slot of slots){
   if(slot.querySelector('img'))continue;
   const image=new Image();
   image.alt='The original TOTEHM Paper';
   image.src='/assets/gallery/totehmpaper.png';
   slot.append(image);
  }
  if(touchOnly)return;
  loading??=import('./premium-case-view.mjs').then(async({mountPremiumCase})=>{
   viewer=mountPremiumCase(parking,{interactive:false,fitHost:true});
   if(!await viewer.ready)throw new Error('Paper textures unavailable');
   preview=viewer.snapshot();
   return true;
  }).catch(()=>false);
  loading.then(ready=>{
   if(!ready)return;
   for(const slot of slots){
    const image=slot.querySelector('img');
    image.alt='TOTEHM Paper in its original glass case';
    image.src=preview;
   }
  });
 }

 function move(source,target){
  if(!viewer||!preview||!target)return Promise.resolve();
  const canvas=viewer.canvas;
  const from=source?.getBoundingClientRect(),to=target.getBoundingClientRect();
  animation?.cancel();
  canvas.id='market-paper-canvas';
  target.append(canvas);
  if(!from?.width||!to.width||reduced.matches)return Promise.resolve();
  const scale=from.width/to.width;
  const transform=`translate(${from.left-to.left}px,${from.top-to.top}px) scale(${scale})`;
  animation=canvas.animate([{transform},{transform:'none'}],{duration:570,easing:'cubic-bezier(.32,.08,.28,1)'});
  return animation.finished.catch(()=>{});
 }
 function open(source,target){
  if(!target)return;
  home=source;
  if(preview){hidePreview(source,true);move(source,target);}
  else{
   hydrate(target.parentElement);
   loading?.then(ready=>{
    if(ready&&target.isConnected){hidePreview(source,true);move(source,target);}
   });
  }
 }
 async function close(target){
  const source=home;
  home=null;
  if(!viewer||!target?.contains(viewer.canvas)){hidePreview(source,false);return;}
  hidePreview(target,true);
  if(source?.isConnected){
   // The final destination is behind the dialog. Lift its canvas above the
   // scrim until the same frame can return to the market shelf.
   const layer=document.createElement('div');
   const rect=source.getBoundingClientRect();
   layer.className='case-return';
   Object.assign(layer.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
   document.body.append(layer);
   await move(target,layer);
   source.append(viewer.canvas);
   layer.remove();
   hidePreview(source,false);
  }
  parking.append(viewer.canvas);
 }
 function reset(){
  hidePreview(home,false);home=null;
  animation?.cancel();
  if(viewer)parking.append(viewer.canvas);
 }
 return{hydrate,open,close,reset};
}
