/* ══ Atelier · séquence Higher ══ */
const ATELIER_STEPS=(()=>{
  const positions={center:[0,0],up:[0,-1],left:[-1,0],right:[1,0],name:[0,1],down:[0,2],out:[0,3]};
  const path=['center','up','left','right','name','down'];
  function bind({current,active,VUE,sansDialogue,libre,accueilLibre,commencer,voisin,aller,close}){
    /* La liste sous le geste peut-elle encore défiler dans ce sens ? (`sens` > 0 : vers son bas) */
    function defile(t,sens){
      for(let n=t;n&&n.nodeType===1&&n!==document.body;n=n.parentElement){
        if(n.scrollHeight<=n.clientHeight+2||!/(auto|scroll)/.test(getComputedStyle(n).overflowY)) continue;
        if(sens>0?n.scrollTop+n.clientHeight<n.scrollHeight-1:n.scrollTop>1) return true;
      }
      return false;
    }
    addEventListener('keydown',e=>{
      if(e.key==='Escape'&&active()&&sansDialogue()){ e.preventDefault(); close(); return; }
      if(e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable]')) return;
      if(!active()){
        if(!e.repeat&&accueilLibre()&&['ArrowDown','PageDown'].includes(e.key)){
          e.preventDefault(); commencer();
        }
        return;
      }
      if(!libre()) return;
      const d={ArrowUp:-1,ArrowDown:1,ArrowLeft:-1,ArrowRight:1,PageUp:-1,PageDown:1}[e.key];
      if(!d||current()==='out') return;
      if(current()!=='center'&&['ArrowUp','ArrowDown'].includes(e.key)&&defile(VUE[current()],d)) return;
      e.preventDefault(); if(!e.repeat) aller(current()==='center'?1:d);
    });
    let sensR=0, sum=0, last=0, verrou=0;
    addEventListener('wheel',e=>{
      if(e.ctrlKey||(active()?(!libre()||current()==='out'):!accueilLibre())) return;
      const f=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1;
      const hor=Math.abs(e.deltaX)>Math.abs(e.deltaY), delta=(hor?e.deltaX:e.deltaY)*f;
      if(!delta||(!active()&&(hor||delta<0))) return;
      const d=!active()||current()==='center'?1:Math.sign(delta), now=performance.now();
      if(active()&&!hor&&defile(e.target,delta)){ sum=0; return; }
      if(active()&&!hor&&!(e.target instanceof Node&&VUE[current()].contains(e.target))&&defile(VUE[current()],delta)){
        e.preventDefault(); sum=0; VUE[current()].scrollBy(0,delta); return;
      }
      if(now<verrou){ verrou=now+200; return; }
      if(active()&&!voisin(d)) return;
      e.preventDefault();
      if(now-last>180||d!==sensR) sum=0;
      sensR=d; last=now; sum+=Math.min(160,Math.abs(delta));
      if(sum>=70){ sum=0; verrou=now+350; if(active()) aller(d); else commencer(); }
    },{passive:false});
    let p=null;
    addEventListener('touchstart',e=>{
      p=null;
      if((!libre()&&!accueilLibre())||e.touches.length!==1||e.target.closest?.('#tz-viewer,input,textarea,select')) return;
      const t=e.touches[0]; p={x:t.clientX,y:t.clientY,accueil:!active(),haut:defile(e.target,-1),bas:defile(e.target,1)};
    },{passive:true});
    addEventListener('touchcancel',()=>{ p=null; },{passive:true});
    addEventListener('touchend',e=>{
      const q=p,t=e.changedTouches[0]; p=null;
      if(!q||!t) return;
      const x=t.clientX-q.x,y=t.clientY-q.y;
      if(q.accueil){ if(y < -60&&Math.abs(y)>Math.abs(x)*1.3) commencer(); return; }
      if(!libre()) return;
      if(Math.abs(y)>60&&Math.abs(y)>Math.abs(x)*1.3){
        if(current()!=='center'&&(y>0?q.haut:q.bas)) return;
        aller(current()==='center'?1:y<0?1:-1);
      }else if(Math.abs(x)>60&&Math.abs(x)>Math.abs(y)*1.3) aller(current()==='center'?1:x<0?1:-1);
    },{passive:true});
  }
  return {positions,path,bind};
})();
/* ══ fin Atelier · séquence Higher ══ */
