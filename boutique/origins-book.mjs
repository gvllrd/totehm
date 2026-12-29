import {createOriginsCoverCanvas} from './origins-cover.mjs';
import {ORIGINS} from './gallery-artworks.mjs';
const TITLES=ORIGINS.map(art=>art.title);
const STILL=n=>'/assets/gallery/book-origins/'+String(n).padStart(2,'0')+'.jpg';
const TOTAL=ORIGINS.length,END=TOTAL+1;   // la dernière page du livre : le logo
const FILES=ORIGINS.map(art=>art.videoFile);
const BUILD='origins-plays-itself';
const TURN_DURATION=680;
const TURN_POSTER_TIMEOUT=500;

// A whole trackpad inertia burst belongs to one turn. The quiet interval is
// measured from the LAST wheel event, rather than from the accepted page turn.
export function createPageGestures({move=()=>false,busy=()=>false,quiet=240,threshold=30}={}){
 let lastWheel=-Infinity,claimed=false,accumulated=0;
 const counts={wheelBursts:0,wheelTurns:0,swipeTurns:0,keyTurns:0};
 function wheel(delta,now){
  if(!Number.isFinite(delta)||!Number.isFinite(now)||!delta)return false;
  if(now-lastWheel>quiet){claimed=false;accumulated=0;counts.wheelBursts++;}
  lastWheel=now;if(claimed)return false;
  if(busy()){claimed=true;accumulated=0;return false;}
  accumulated+=delta;if(Math.abs(accumulated)<threshold)return false;
  claimed=true;const accepted=move(accumulated>0?1:-1,'wheel');accumulated=0;if(accepted)counts.wheelTurns++;return!!accepted;
 }
 function swipe(dx,dy,duration){
  if(busy()||![dx,dy,duration].every(Number.isFinite))return false;
  const delta=Math.abs(dx)>Math.abs(dy)?dx:dy,distance=Math.abs(delta);
  if(distance<20||distance<42&&distance/Math.max(1,duration)<.35)return false;
  const accepted=move(delta<0?1:-1,'swipe');if(accepted)counts.swipeTurns++;return!!accepted;
 }
 function key(direction,repeat=false){if(repeat||busy()||![1,-1].includes(direction))return false;const accepted=move(direction,'key');if(accepted)counts.keyTurns++;return!!accepted;}
 return{wheel,swipe,key,diagnostics:()=>({...counts,wheelClaimed:claimed,quietMs:quiet})};
}

export function createOriginsReader({base}={}){
 const $=id=>document.getElementById(id),book=$('book'),deck=$('deck'),left=$('left-page'),right=$('right-page'),cover=$('open-book'),sheet=$('turn-sheet'),face=$('turn-face');
 const sharedCover=createOriginsCoverCanvas({onChange:canvas=>{cover.style.backgroundImage='url('+canvas.toDataURL('image/png')+')';}});cover.classList.add('uses-original-cover');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),videos=[],loaded=Array(TOTAL).fill(false),leafPosters=new Map();
 let current=0,opened=false,turning=false,turnAnimation=null,turnTimer=0,pendingPage=null,generation=0,pointer=null,hidden=document.hidden,paused=false,resume=false,lastSource='initial',turns=0,mediaErrors=0,suppressPlayUntil=0;
 for(let i=0;i<TOTAL;i++){
  const n=i+1,page=document.createElement('div');page.className='work-page';page.id='work-'+n;page.hidden=true;page.setAttribute('aria-label',TITLES[i]);
  const video=document.createElement('video');video.id='vid'+i;video.muted=true;video.defaultMuted=true;video.loop=true;video.playsInline=true;video.preload='none';video.poster=STILL(n);video.setAttribute('playsinline','');video.setAttribute('aria-label',TITLES[i]);
  video.addEventListener('playing',()=>{if(!opened||current!==n||hidden||paused||turning){video.pause();return;}syncPlay();});video.addEventListener('pause',syncPlay);video.addEventListener('error',()=>{mediaErrors++;syncPlay();});page.append(video);const play=document.createElement('button');play.type='button';play.className='artwork-play';play.setAttribute('aria-controls',video.id);play.setAttribute('aria-label','Play '+TITLES[i]);play.innerHTML='<span>Tap to play the artwork</span>';play.addEventListener('click',()=>togglePlayback());page.append(play);right.append(page);videos.push(video);
  const label=document.createElement('div');label.className='book-meta gl';label.id='gl'+i;label.hidden=true;
  label.innerHTML='<h2 class="gl-t"></h2><p class="gl-a">wahigher</p>';
  label.querySelector('.gl-t').textContent=TITLES[i];left.append(label);
 }
 function loadVideo(index){if(index<0||index>=TOTAL||loaded[index])return;loaded[index]=true;videos[index].preload='auto';videos[index].src=base+FILES[index];videos[index].load();}
 function leafPoster(n){
  if(!leafPosters.has(n)){
   const image=new Image(),asset={image,ready:false,decoded:null};
   image.alt='';image.decoding='sync';
   const loaded=typeof image.decode==='function'?null:new Promise((resolve,reject)=>{
    image.addEventListener('load',resolve,{once:true});image.addEventListener('error',reject,{once:true});
   });
   image.src=videos[n-1].poster;
   asset.decoded=(loaded??image.decode()).then(()=>asset.ready=image.naturalWidth>0,()=>{
    if(leafPosters.get(n)===asset)leafPosters.delete(n);
    return false;
   });
   leafPosters.set(n,asset);
  }
  return leafPosters.get(n);
 }
 function preload(){
  [current-1,current,current-2].forEach(loadVideo);
  if(reduced.matches){leafPosters.clear();return;}
  const neighbours=[current-1,current,current+1].filter(n=>n>0&&n<=videos.length);
  for(const n of leafPosters.keys())if(!neighbours.includes(n))leafPosters.delete(n);
  neighbours.forEach(leafPoster);
 }
 function paintLeaf(image){
  face.classList.toggle('turn-intro',!image);
  if(image)face.replaceChildren(image);
  else face.textContent='ORIGINS';
 }
 function pauseAll(){for(const video of videos)video.pause();syncPlay();}
 function syncPlay(){const playing=opened&&!!videos[current-1]&&!videos[current-1].paused;for(let i=0;i<videos.length;i++){const active=!!playing&&current===i+1,button=$('work-'+(i+1)).querySelector('.artwork-play');button.disabled=turning;button.setAttribute('aria-label',(active?'Pause ':'Play ')+TITLES[i]);button.setAttribute('aria-pressed',String(active));button.querySelector('span').textContent=active?'Tap to pause the artwork':'Tap to play the artwork';button.classList.toggle('is-playing',active);}}
 function playCurrent(){
  if(!opened||!videos[current-1]||hidden||paused||turning)return;const n=current,revision=generation;loadVideo(n-1);
  const promise=videos[n-1].play();promise?.catch(()=>{if(revision===generation&&current===n)syncPlay();});syncPlay();
 }
 function togglePlayback(){if(!videos[current-1]||turning||!opened||performance.now()<suppressPlayUntil)return;const video=videos[current-1];if(video.paused){paused=false;playCurrent();}else video.pause();syncPlay();}
 function update(){
  book.classList.toggle('is-open',opened);book.classList.toggle('is-turning',turning);document.body.classList.toggle('is-turning',turning);book.querySelector('.book-spread').inert=!opened;$('book-cover').inert=opened;cover.setAttribute('aria-expanded',String(opened));
  $('intro-left').hidden=current!==0;$('intro-right').hidden=current!==0;
  $('end-left').hidden=$('end-right').hidden=current!==END;
  for(let i=0;i<TOTAL;i++){$('work-'+(i+1)).hidden=current!==i+1;$('gl'+i).hidden=current!==i+1;$('work-'+(i+1)).classList.toggle('is-current',current===i+1);}
  $('counter').textContent=opened&&videos[current-1]?String(current):'';
  $('nav-up').disabled=!opened||current===0||turning;$('nav-down').disabled=opened&&current===END||turning;$('nav-down-label').textContent=opened?'':'Open';
  $('book-close').hidden=!opened;$('book-close').disabled=turning;$('book-begin').disabled=turning;$('book-state').textContent=!opened?'Origins. Closed book.':current===0?'Origins. How the logo was created.':current===END?'The TOTEHM logo.':TITLES[current-1]+', by wahigher. Work '+current+'.';syncPlay();
 }
 function finishTurn(revision){
  if(revision!==generation||!turning)return;
  clearTimeout(turnTimer);turnTimer=0;turning=false;sheet.hidden=true;face.replaceChildren();
  current=pendingPage;pendingPage=null;
  const animation=turnAnimation;turnAnimation=null;animation?.cancel();update();preload();playCurrent();   // la page est posée : l'œuvre part
 }
 function animateLeaf(revision,forward,image){
  if(revision!==generation||!turning)return;
  clearTimeout(turnTimer);turnTimer=0;
  paintLeaf(image);sheet.hidden=false;
  if(forward)current=pendingPage;
  update();
  // The same decoded image stays on the leaf. Reflect it at the edge-on
  // position so it reads correctly on the back, without a second 3D layer.
  const pose=(angle,back)=>`perspective(1900px) rotateY(${angle}deg) translateX(${back?'100%':'0%'}) scaleX(${back?-1:1})`;
  const poses=forward?[[0,false],[-90,false],[-90,true],[-180,true]]:[[-180,true],[-90,true],[-90,false],[0,false]];
  turnAnimation=sheet.animate(poses.map(([angle,back],index)=>({offset:[0,.5,.5,1][index],transform:pose(angle,back)})),{duration:TURN_DURATION,easing:'cubic-bezier(.25,.65,.25,1)',fill:'both'});
  turnAnimation.finished.then(()=>finishTurn(revision),()=>finishTurn(revision));
  turnTimer=setTimeout(()=>finishTurn(revision),TURN_DURATION+220);
 }
 function turnPage(next,{animate=true,source='button'}={}){
  if(turning||!Number.isInteger(next)||next<0||next>END||next===current)return false;
  pauseAll();for(const video of videos){if(video.readyState>=1)try{video.currentTime=0;}catch{}}
  const previous=current;lastSource=source;turns++;const revision=++generation;
  if(opened&&animate&&!reduced.matches&&typeof sheet.animate==='function'){
   turning=true;pendingPage=next;
   const forward=next>previous,leaf=forward?previous:next;
   if(leaf===0)animateLeaf(revision,forward,null);
   else{
    const asset=leafPoster(leaf);
    if(asset.ready)animateLeaf(revision,forward,asset.image);
    else{
     update();
     turnTimer=setTimeout(()=>finishTurn(revision),TURN_POSTER_TIMEOUT);
     asset.decoded.then(ready=>{if(ready)animateLeaf(revision,forward,asset.image);else finishTurn(revision);});
    }
   }
  }else{current=next;update();preload();if(!reduced.matches)playCurrent();}
  return true;
 }
 function openBook(){if(opened||turning)return false;opened=true;lastSource='cover';generation++;update();preload();return true;}
 function closeBook(){if(!opened||turning)return false;pauseAll();for(const video of videos){if(video.readyState>=1)try{video.currentTime=0;}catch{}}opened=false;generation++;update();return true;}
 const move=(direction,source)=>{if(!opened){const accepted=direction>0?openBook():false;if(accepted)lastSource=source;return accepted;}return turnPage(current+direction,{source});};
 const gestures=createPageGestures({move,busy:()=>turning});
 cover.disabled=false;cover.addEventListener('click',openBook);$('book-begin').addEventListener('click',()=>turnPage(1));$('nav-down').addEventListener('click',()=>move(1,'button'));$('nav-up').addEventListener('click',()=>move(-1,'button'));$('book-close').addEventListener('click',closeBook);
 document.addEventListener('wheel',event=>{
  if(event.ctrlKey||event.target.closest('input,textarea,select,[contenteditable=true]'))return;event.preventDefault();
  const unit=event.deltaMode===1?16:event.deltaMode===2?innerHeight:1,delta=(Math.abs(event.deltaY)>=Math.abs(event.deltaX)?event.deltaY:event.deltaX)*unit;gestures.wheel(delta,performance.now());
 },{passive:false});
 deck.addEventListener('pointerdown',event=>{const artwork=event.target.closest('.artwork-play');if(pointer||event.button!==0||!artwork&&event.target.closest('button,a,input,textarea,select'))return;pointer={id:event.pointerId,x:event.clientX,y:event.clientY,time:event.timeStamp,artwork:!!artwork};(artwork||deck).setPointerCapture?.(event.pointerId);});
 deck.addEventListener('pointerup',event=>{if(!pointer||event.pointerId!==pointer.id)return;const p=pointer;pointer=null;const dx=event.clientX-p.x,dy=event.clientY-p.y;if(p.artwork&&Math.hypot(dx,dy)>10)suppressPlayUntil=performance.now()+400;gestures.swipe(dx,dy,event.timeStamp-p.time);});
 deck.addEventListener('pointercancel',()=>{pointer=null;});
 document.addEventListener('keydown',event=>{
  if(event.target.closest('input,textarea,select,[contenteditable=true]')||event.altKey||event.metaKey||event.ctrlKey)return;
  const direction=['ArrowDown','ArrowRight','PageDown'].includes(event.key)?1:['ArrowUp','ArrowLeft','PageUp'].includes(event.key)?-1:0;
  if(direction){event.preventDefault();gestures.key(direction,event.repeat);}
  if(event.key==='Escape')closeBook();
 });
 function cancelTurn(){if(!turning)return;const revision=generation;turnAnimation?.cancel();finishTurn(revision);}
 reduced.addEventListener('change',()=>{if(reduced.matches)cancelTurn();preload();});
 // On quitte la page : l'œuvre s'arrête. On revient : elle reprend, sauf si le lecteur l'avait mise en pause.
 const sleep=()=>{if(!paused)resume=turning||!!videos[current-1]&&!videos[current-1].paused;paused=true;pauseAll();};
 const wake=()=>{hidden=document.hidden;if(hidden)return;paused=false;if(resume)playCurrent();else syncPlay();};
 document.addEventListener('visibilitychange',()=>{hidden=document.hidden;if(hidden){sleep();cancelTurn();}else wake();});
 addEventListener('blur',sleep);addEventListener('focus',wake);addEventListener('pagehide',()=>{sleep();cancelTurn();});
 addEventListener('pageshow',event=>{if(event.persisted)wake();});
 const query=new URLSearchParams(location.search),requested=query.get('work')||'',embedded=window.parent!==window&&query.get('embedded')==='1';
 if(embedded){document.body.classList.add('reader-embedded');document.querySelector('.reader-header a').textContent='Back';window.addEventListener('totehm:reader-open',()=>requestAnimationFrame(()=>requestAnimationFrame(openBook)),{once:true});}
 if(/^[0-9]{1,2}$/.test(requested)&&Number(requested)>=1&&Number(requested)<=TOTAL){opened=true;turnPage(Number(requested),{animate:false,source:'deep-link'});}else if(query.get('open')==='1'&&!embedded)openBook();
 update();
 window.__totehm_origins=()=>({build:BUILD,book:true,work:current,total:TOTAL,sharedCover:true,playsAfterTurn:true,opened,turning,page:current,playing:videos.filter(v=>!v.paused).length,loaded:loaded.filter(Boolean).length,mediaErrors,reducedMotion:reduced.matches,visible:!hidden,turns,lastSource,gestures:gestures.diagnostics(),videoFiles:FILES.slice()});
 return{open:openBook,close:closeBook,goTo:turnPage,diagnostics:window.__totehm_origins};
}
