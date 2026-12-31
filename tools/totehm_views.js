/* ══ Commandes du sélecteur natif ══ */
const TOTEHM_VIEWS=(()=>{
  const names={stories:'My Story',objectives:'Objectives',habits:'Actions',repulsions:'Repulsions',visions:'My Vision'};
  const grindViews=['objectives','habits','repulsions'];
  const ids={stories:' id="bv-story"',visions:' id="bv-vision"'};
  const touch=view=>'<button type="button" class="k2 sf-key"'+(ids[view]||'')+' data-v="'+view+'" data-bv-view="'+view+'" aria-pressed="false"><span>'+names[view]+'</span></button>';
  function mount(host,{onView,onUnfold=()=>true,onOpen=()=>{}}={}){
    host.classList.add('totehm-views');
    host.innerHTML=`<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><filter id="selector-absorption" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feGaussianBlur id="selector-ink-wet" stdDeviation="0" result="wet"/>
        <feTurbulence type="fractalNoise" baseFrequency=".16 .34" numOctaves="2" seed="11" result="fibers"/>
        <feDisplacementMap id="selector-ink-fibers" in="wet" in2="fibers" scale="0" xChannelSelector="R" yChannelSelector="G"/>
      </filter></defs></svg>
      <div class="sfcmd sf-touch" role="group" aria-label="My TOTEHM">
        <div class="sfv sfv-sq sfv-s">${touch('stories')}</div>
        <div class="sfv sfv-sq sfv-g">
          <button type="button" class="k2 sf-key" id="tz-totem" aria-label="Unfold my TOTEHM" aria-expanded="false"><span class="sf-lg" aria-hidden="true"><svg class="gl g-rail"><use href="#lg-rail"/></svg><svg class="gl g-t"><use href="#lg-t"/></svg><svg class="gl g-wm"><use href="#lg-wm"/></svg></span></button>
          <button type="button" class="k2 sf-key" id="bv-grind-toggle" hidden aria-expanded="false"><span>My Strategic Action</span></button>
          <div class="sfpile" id="bv-grind-views" aria-label="Strategic Action views" role="group">${grindViews.map(touch).join('')}</div>
        </div>
        <div class="sfv sfv-sq sfv-v">${touch('visions')}</div>
      </div>`;
    const q=s=>host.querySelector(s), shape=q('.sfcmd'), logo=q('#tz-totem'), ink=q('.sf-lg');
    const sides=[q('.sfv-s'),q('.sfv-v')], layers=q('.sfpile'), grind=q('#bv-grind-toggle');
    const wet=q('#selector-ink-wet'), fibers=q('#selector-ink-fibers');
    const buttons=[...host.querySelectorAll('[data-bv-view]')];
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let opened=false, layered=false, chosen='', frame=0;
    function paint(){
      shape.classList.toggle('is-logo',!opened);
      shape.classList.toggle('is-split',opened);
      shape.classList.toggle('is-grind',opened&&layered);
      host.classList.toggle('is-grind-open',opened&&layered);
      host.classList.toggle('is-split',opened);
      sides.forEach(el=>{el.inert=!opened;});
      logo.inert=opened;
      logo.setAttribute('aria-expanded',String(opened));
      grind.hidden=!opened||layered;
      grind.setAttribute('aria-expanded',String(layered));
      layers.inert=!(opened&&layered);
      for(const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.bvView===chosen));
    }
    function phase(value){
      ink.style.opacity=1-Math.pow(value,1.35);
      ink.classList.toggle('is-diffusing',value>0&&value<1);
      wet.setAttribute('stdDeviation',(value*3.4).toFixed(2));
      fibers.setAttribute('scale',(Math.sin(value*Math.PI/2)*15).toFixed(2));
    }
    function set({open=false,layer=false,view=''}={}){
      cancelAnimationFrame(frame); frame=0;
      opened=open; layered=layer; chosen=view;
      phase(open?1:0); paint();
    }
    logo.addEventListener('click',e=>{
      if(opened||frame||onUnfold()===false) return;
      const keyboard=e.detail===0;
      if(reduced.matches){set({open:true,layer:layered,view:chosen}); onOpen(); if(keyboard)grind.focus(); return;}
      const start=performance.now();
      function tick(now){
        const p=Math.min(1,(now-start)/1050);
        phase(p);
        if(p>=.68&&!opened){ opened=true; paint(); onOpen(); if(keyboard)grind.focus(); }
        frame=p<1?requestAnimationFrame(tick):0;
      }
      frame=requestAnimationFrame(tick);
    });
    grind.addEventListener('click',e=>{
      layered=true; paint();
      if(e.detail===0) q('[data-bv-view="habits"]').focus();
    });
    for(const button of buttons) button.addEventListener('click',()=>{
      chosen=button.dataset.bvView; paint(); onView(chosen);
    });
    set();
    return {set,state:()=>({open:opened,layer:layered,view:chosen})};
  }
  return {mount,grindViews};
})();
/* ══ fin Commandes du sélecteur natif ══ */
