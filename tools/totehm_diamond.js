/* ══ Commandes du losange Totehmize ══ */
const TOTEHM_DIAMOND=(()=>{
  // Mapping, distances and easing from Boutique fe83626.
  const positions={center:[0,0],up:[0,-1],left:[-1,0],right:[1,0],down:[0,1]};
  const glyph={up:'M3 10 L8 5 L13 10',left:'M10 3 L5 8 L10 13',right:'M6 3 L11 8 L6 13',down:'M3 6 L8 11 L13 6'};
  const opposite={up:'down',down:'up',left:'right',right:'left'};
  const arrows={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const scrolling=(node,delta)=>{
    for(let n=node;n instanceof HTMLElement&&n!==document.body;n=n.parentElement){
      if(n.scrollHeight<=n.clientHeight+2||!/(auto|scroll)/.test(getComputedStyle(n).overflowY)) continue;
      if(delta>0?n.scrollTop+n.clientHeight<n.scrollHeight-1:n.scrollTop>1) return true;
    }
    return false;
  };
  function mount({plan,nav,labels,active=()=>true,accessible=()=>true,open=()=>{},onView=()=>{}}){
    const roll=plan.querySelector('.td-roll');
    const panels=Object.fromEntries([...roll.querySelectorAll(':scope > [data-pos]')].map(el=>[el.dataset.pos,el]));
    let here='center',outgoing=null,release=0,settle=0;
    nav.classList.add('td-joy');
    const keys={};
    for(const direction of ['up','left','right','down']){
      const button=document.createElement('button');
      button.type='button';
      button.className='k2 td-key';
      button.dataset.dir=direction;
      button.setAttribute('aria-controls',panels[direction].id);
      button.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="'+glyph[direction]+'"/></svg><span></span>';
      button.querySelector('span').textContent=labels[direction];
      button.onclick=()=>move(direction);
      keys[direction]=button;
      nav.append(button);
    }
    const stick=document.createElement('button');
    stick.type='button';
    stick.className='td-stick k2j';
    stick.setAttribute('aria-label','Back to the centre');
    stick.innerHTML='<span class="k2j-c" aria-hidden="true"></span>';
    stick.setAttribute('aria-controls',panels.center.id);
    nav.append(stick);
    const neighbor=direction=>here==='center'?direction:direction===opposite[here]?'center':null;
    function paint(){
      for(const [key,panel] of Object.entries(panels)){
        panel.classList.toggle('is-shown',key===here||key===outgoing);
        panel.inert=key!==here;
        panel.setAttribute('aria-hidden',String(key!==here));
      }
      for(const [direction,key] of Object.entries(keys)){
        const back=here!=='center'&&direction===opposite[here];
        key.querySelector('span').textContent=back?'Element':labels[direction];
        key.setAttribute('aria-controls',panels[back?'center':direction].id);
        if(here===direction)key.setAttribute('aria-current','true');else key.removeAttribute('aria-current');
        key.setAttribute('aria-disabled',String(!neighbor(direction)&&here!==direction));
      }
      plan.dataset.view=here;
    }
    function go(destination,{animate=true,focus=true}={}){
      if(!positions[destination]) return;
      const before=here;
      const instant=!animate||reduced.matches;
      clearTimeout(settle);
      outgoing=before!==destination&&!instant?before:null;
      here=destination;
      const [x,y]=positions[here];
      plan.classList.toggle('is-instant',instant);
      paint();
      roll.style.setProperty('--kx',-x);
      roll.style.setProperty('--ky',-y);
      if(instant){ void roll.offsetWidth; plan.classList.remove('is-instant'); }
      else if(outgoing) settle=setTimeout(()=>{outgoing=null;paint();},440);
      if(focus&&before!==here) panels[here].focus({preventScroll:true});
      if(before!==here) onView(here);
    }
    const aim=direction=>Object.entries(keys).forEach(([d,key])=>key.classList.toggle('is-aimed',direction===d));
    function setStick(x,y){
      stick.style.setProperty('--mx',x+'px');
      stick.style.setProperty('--my',y+'px');
    }
    function rest(){setStick(0,0);stick.classList.remove('tenu');aim(null);}
    function move(direction){
      if(!accessible()) return false;
      const destination=neighbor(direction)||(here===direction?'center':null);
      if(!destination) return false;
      if(!active()) open();
      const [x,y]=positions[direction];
      aim(direction);setStick(x*15,y*15);
      clearTimeout(release);release=setTimeout(rest,240);
      go(destination);
      return true;
    }
    let pointer=null;
    stick.addEventListener('pointerdown',event=>{
      if(!accessible()||event.button>0||pointer) return;
      clearTimeout(release);
      pointer={id:event.pointerId,x:event.clientX,y:event.clientY,direction:null};
      stick.classList.add('tenu');
      stick.setPointerCapture(event.pointerId);
    });
    stick.addEventListener('pointermove',event=>{
      if(pointer?.id!==event.pointerId) return;
      const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;
      const ratio=Math.min(1,15/(Math.hypot(dx,dy)||1));
      setStick(dx*ratio,dy*ratio);
      pointer.direction=Math.max(Math.abs(dx),Math.abs(dy))<6?null:
        Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
      aim(neighbor(pointer.direction)?pointer.direction:null);
    });
    let dragged=false;
    stick.addEventListener('pointerup',event=>{
      if(pointer?.id!==event.pointerId) return;
      const direction=pointer.direction;
      pointer=null;rest();
      if(direction){
        dragged=true;
        setTimeout(()=>{dragged=false;},0);
        move(direction);
      }
    });
    stick.addEventListener('pointercancel',()=>{pointer=null;rest();});
    stick.onclick=()=>{
      if(dragged||!accessible()) return;
      if(!active()) open();
      go('center');
    };
    const guarded=target=>target?.closest?.('input,textarea,select,[contenteditable],[data-diamond-local]');
    window.addEventListener('keydown',event=>{
      if(!active()||!accessible()||event.defaultPrevented||event.repeat||guarded(event.target)||
        event.ctrlKey||event.metaKey||event.altKey) return;
      if(event.key==='Escape'&&here!=='center'){
        event.preventDefault();go('center');stick.focus({preventScroll:true});return;
      }
      const direction=arrows[event.key];
      if(!direction||!neighbor(direction)) return;
      if(event.target instanceof Node&&panels[here].contains(event.target)&&
        (direction==='down'||direction==='up')&&scrolling(event.target,direction==='down'?1:-1)) return;
      if(move(direction)) event.preventDefault();
    });
    let previous='', accumulated=0,last=0,lockedUntil=0;
    window.addEventListener('wheel',event=>{
      if(!active()||!accessible()||event.defaultPrevented||event.ctrlKey||guarded(event.target)) return;
      const x=event.deltaX,y=event.deltaY, horizontal=Math.abs(x)>Math.abs(y)*1.25;
      if(!horizontal&&Math.abs(y)<=Math.abs(x)*1.25) return;
      const direction=horizontal?(x>0?'left':'right'):(y>0?'up':'down');
      const now=performance.now();
      if(!neighbor(direction)||(!horizontal&&scrolling(event.target,y))){accumulated=0;return;}
      if(event.cancelable) event.preventDefault();
      if(now<lockedUntil){lockedUntil=now+260;return;}
      if(now-last>180||direction!==previous) accumulated=0;
      const factor=event.deltaMode===1?16:event.deltaMode===2?innerHeight:1;
      accumulated+=Math.min(160,Math.abs(horizontal?x:y)*factor);
      previous=direction;last=now;
      if(accumulated>=(horizontal?75:70)){
        accumulated=0;lockedUntil=now+350;move(direction);
      }
    },{passive:false});
    let gesture=null;
    window.addEventListener('touchstart',event=>{
      gesture=null;
      if(!active()||!accessible()||event.touches.length!==1||guarded(event.target)||nav.contains(event.target)||
        event.target.closest?.('button,a')) return;
      const {clientX:x,clientY:y}=event.touches[0];
      gesture={x,y,from:here,time:performance.now(),up:scrolling(event.target,-1),down:scrolling(event.target,1)};
    },{passive:true});
    window.addEventListener('touchcancel',()=>{gesture=null;},{passive:true});
    window.addEventListener('touchend',event=>{
      const start=gesture, touch=event.changedTouches[0];gesture=null;
      if(!start||!touch||!active()||!accessible()||start.from!==here||performance.now()-start.time>900) return;
      const dx=touch.clientX-start.x,dy=touch.clientY-start.y;
      if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.3) move(dx<0?'left':'right');
      else if(Math.abs(dy)>60&&Math.abs(dy)>Math.abs(dx)*1.3&&!(dy>0?start.up:start.down)) move(dy<0?'up':'down');
    },{passive:true});
    paint();
    return {go,view:()=>here};
  }
  return {mount};
})();
/* ══ fin Commandes du losange Totehmize ══ */
