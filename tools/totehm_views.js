/* ══ Commandes du sélecteur natif ══ */
const TOTEHM_VIEWS=(()=>{
  const names={stories:'My Story',objectives:'My Objectives',habits:'My Actions',repulsions:'My Repulsions',visions:'My Vision'};
  const grindViews=['objectives','habits','repulsions'];
  const ids={stories:' id="bv-story"',visions:' id="bv-vision"'};
  const touch=view=>'<button type="button" class="k2 sf-key"'+(ids[view]||'')+' data-v="'+view+'" data-bv-view="'+view+'" aria-pressed="false"><span>'+names[view]+'</span></button>';
  function mount(host,{onView,onUnfold=()=>true,onOpen=()=>{}}={}){
    host.classList.add('totehm-views');
    host.innerHTML=`<div class="sfcmd sf-touch" role="group" aria-label="My TOTEHM">
        <div class="sfv sfv-sq sfv-s">${touch('stories')}</div>
        <div class="sfv sfv-sq sfv-g">
          <button type="button" class="k2 sf-key" id="tz-totem" aria-label="Unfold my TOTEHM" aria-expanded="false"><span class="sf-lg" aria-hidden="true"><svg class="gl g-rail"><use href="#lg-rail"/></svg><svg class="gl g-t"><use href="#lg-t"/></svg><svg class="gl g-wm"><use href="#lg-wm"/></svg></span></button>
          <button type="button" class="k2 sf-key" id="bv-grind-toggle" hidden aria-expanded="false"><span>My Strategic Actions</span></button>
          <div class="sfpile" id="bv-grind-views" aria-label="Strategic Actions views" role="group">${grindViews.map(touch).join('')}</div>
        </div>
        <div class="sfv sfv-sq sfv-v">${touch('visions')}</div>
      </div>`;
    const q=s=>host.querySelector(s), shape=q('.sfcmd'), logo=q('#tz-totem');
    const sides=[q('.sfv-s'),q('.sfv-v')], layers=q('.sfpile'), grind=q('#bv-grind-toggle');
    const buttons=[...host.querySelectorAll('[data-bv-view]')];
    let opened=false, layered=false, chosen='';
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
    function set({open=false,layer=false,view=''}={}){ opened=open; layered=layer; chosen=view; paint(); }
    /* Le papier s'ouvre d'un coup : le T et le mot TOTEHM ne s'animent plus (Wah, 31/12). */
    logo.addEventListener('click',e=>{
      if(opened||onUnfold()===false) return;
      opened=true; paint(); onOpen(); if(e.detail===0) grind.focus();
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
