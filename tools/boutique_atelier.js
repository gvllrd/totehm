/* ══ LE JOYSTICK DE L’ATELIER — tools/boutique_atelier.js ══ */
function creerAtelier({canShow, ready, request, next, previous, busy}){
  const root=document.getElementById('stages'), track=document.getElementById('stages-roll');
  const joy=root.querySelector('.atelier-joy'), stick=joy.querySelector('.atelier-stick');
  const forward=document.getElementById('st-next');
  const panels=[...track.querySelectorAll('.stage')];
  const directions=[...joy.querySelectorAll('[data-direction]')];
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const coordinates={center:[0,0],up:[0,100],left:[100,0],right:[-100,0],down:[0,-100],review:[0,-200],done:[0,-300]};
  let current=root.dataset.center, turn=0;
  const panel=()=>panels.find(e=>e.dataset.s===current);
  const covered=()=>busy()||document.body.matches('.eco-modal,.is-dc');
  function paint(){
    const finished=current==='done';
    const full=finished||current===root.dataset.review;
    for(const el of panels){
      const active=el.dataset.s===current;
      const visible=active||(!finished&&el.dataset.s!=='done'&&canShow(el.dataset.s));
      el.classList.toggle('is-open',visible);
      el.classList.toggle('is-in',visible);
      el.inert=!active;
      el.setAttribute('aria-hidden',String(!active));
    }
    joy.hidden=full;
    for(const button of directions){
      button.toggleAttribute('data-complete',!!ready(button.dataset.atelierGo));
      if(button.dataset.atelierGo===current)button.setAttribute('aria-current','true');
      else button.removeAttribute('aria-current');
    }
    const to=full?null:next(current);
    forward.hidden=!to;
    forward.firstElementChild.textContent=to===root.dataset.review?'Review':'Next';
    root.classList.toggle('has-next',!!to);
  }
  function place(stage, animate=true){
    const from=panel(), focus=document.activeElement;
    current=stage;
    const to=panel(), [x,y]=coordinates[to.dataset.position];
    const fixed=!animate||reduced.matches;
    if(fixed)root.classList.add('is-sec');
    paint();
    track.style.setProperty('--atelier-x',x+'%');
    track.style.setProperty('--atelier-y',y+'%');
    if(fixed){void track.offsetWidth;root.classList.remove('is-sec');}
    if(from!==to&&(from?.contains(focus)||focus===forward||(joy.hidden&&joy.contains(focus))))to.focus({preventScroll:true});
  }
  function go(stage){
    if(!stage||stage===current||covered())return false;
    request(stage);
    return true;
  }
  root.addEventListener('click',e=>{
    const button=e.target.closest('[data-atelier-go]');
    if(button)go(button.dataset.atelierGo);
  });
  forward.onclick=()=>go(next(current));
  const scrolls=(t,dir)=>{
    const start=root.contains(t)&&t!==root?t:panel();
    for(let el=start;el instanceof Element&&el!==root;el=el.parentElement){
      if(el.scrollHeight<=el.clientHeight+2||!/(auto|scroll)/.test(getComputedStyle(el).overflowY))continue;
      if(dir>0?el.scrollTop+el.clientHeight<el.scrollHeight-1:el.scrollTop>1)return true;
    }
    return false;
  };
  const target=dir=>dir>0?next(current):previous(current);
  function turnPage(dir){
    if(performance.now()<turn)return;
    if(go(target(dir)))turn=performance.now()+(reduced.matches?80:440);
  }
  const local=t=>t?.closest?.('#viewer,.atelier-joy,input,textarea,select,[contenteditable]');
  root.addEventListener('wheel',e=>{
    const dir=Math.sign(e.deltaY);
    if(!dir||covered()||local(e.target)||Math.abs(e.deltaY)<=Math.abs(e.deltaX)||scrolls(e.target,dir)||!target(dir))return;
    e.preventDefault();
    if(Math.abs(e.deltaY)>=4)turnPage(dir);
  },{passive:false});
  let touch=null;
  root.addEventListener('touchstart',e=>{
    touch=null;
    if(covered()||e.touches.length!==1||local(e.target))return;
    const t=e.touches[0];
    touch={target:e.target,x:t.clientX,y:t.clientY,dy:0,dir:0};
  },{passive:true});
  root.addEventListener('touchmove',e=>{
    const t=e.touches[0];
    if(!touch||!t)return;
    touch.dy=t.clientY-touch.y;
    if(!touch.dir){
      const dx=t.clientX-touch.x;
      if(Math.max(Math.abs(dx),Math.abs(touch.dy))<8)return;
      const dir=-Math.sign(touch.dy);
      if(Math.abs(dx)>=Math.abs(touch.dy)||covered()||scrolls(touch.target,dir)||!target(dir)){touch=null;return;}
      touch.dir=dir;
    }
    if(e.cancelable)e.preventDefault();
  },{passive:false});
  root.addEventListener('touchend',()=>{
    const gesture=touch;touch=null;
    if(gesture?.dir&&Math.abs(gesture.dy)>36)turnPage(gesture.dir);
  },{passive:true});
  root.addEventListener('touchcancel',()=>{touch=null;},{passive:true});

  const arrow={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
  const directional=dir=>directions.find(b=>b.dataset.direction===dir);
  addEventListener('keydown',e=>{
    if(e.defaultPrevented||covered()||local(e.target)&&!joy.contains(e.target)||e.altKey||e.ctrlKey||e.metaKey)return;
    const dir={PageDown:1,PageUp:-1}[e.key];
    if(dir){
      if(!scrolls(e.target,dir)&&target(dir)){e.preventDefault();if(!e.repeat)turnPage(dir);}
      return;
    }
    if(!joy.contains(e.target)&&e.target.closest?.('#s-cloth,#el-list,#tz-papers'))return;
    const button=!joy.hidden&&directional(arrow[e.key]);
    if(button){e.preventDefault();if(!e.repeat)go(button.dataset.atelierGo);}
  });
  let drag=null, ignoreClick=false;
  function aim(dir){for(const b of directions)b.classList.toggle('is-aimed',b.dataset.direction===dir);}
  stick.addEventListener('pointerdown',e=>{
    if(e.button!==0||covered()||drag)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,dir:null};
    stick.setPointerCapture(e.pointerId);
    stick.classList.add('tenu');
  });
  stick.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y, scale=Math.min(1,14/(Math.hypot(dx,dy)||1));
    stick.style.setProperty('--mx',dx*scale+'px');
    stick.style.setProperty('--my',dy*scale+'px');
    drag.dir=Math.max(Math.abs(dx),Math.abs(dy))<8?null:Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
    aim(drag.dir);
  });
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    const dir=drag.dir;drag=null;
    stick.classList.remove('tenu');
    stick.style.removeProperty('--mx');stick.style.removeProperty('--my');
    aim(null);
    if(e.type==='pointerup'&&dir){
      ignoreClick=true;setTimeout(()=>{ignoreClick=false;},0);
      go(directional(dir)?.dataset.atelierGo);
    }
  }
  stick.addEventListener('pointerup',release);
  stick.addEventListener('pointercancel',release);
  stick.addEventListener('lostpointercapture',release);
  stick.onclick=()=>{if(!ignoreClick)go(root.dataset.center);};
  return {paint,place,panel};
}

function recapAtelier(host,rows){
  host.replaceChildren(...rows.map(([label,value,step,photo])=>{
    const div=document.createElement('div'), dt=document.createElement('dt'), dd=document.createElement('dd');
    const text=document.createElement('span'), edit=document.createElement('button');
    dt.textContent=label;text.textContent=value;
    if(photo){
      const img=document.createElement('img');img.src=photo;img.alt='';dd.append(img);
    }
    dd.append(text);
    edit.type='button';edit.textContent='Edit';edit.dataset.atelierGo=step;edit.setAttribute('aria-label','Edit '+label.toLowerCase());
    div.append(dt,dd,edit);
    return div;
  }));
}
/* ══ fin boutique_atelier.js ══ */
