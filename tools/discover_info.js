/* ══ LA TOUCHE i DU DISCOVER — tools/discover_info.js ══ */
function creerInfoHigher(cadre,touche,fiche,{survol=false,placementCSS=false,avantOuvrir,ignorerClic}={}){
  touche.querySelector('.paper-key').innerHTML=
    '<svg class="higher-info-icon" viewBox="0 0 24 24" focusable="false"><text x="12" y="18" text-anchor="middle">i</text></svg>';
  let epinglee=false, sourisTouche=false, sourisFiche=false, focus=false, delai=0;
  function placer(){
    if(placementCSS||fiche.hidden) return;
    const c=cadre.getBoundingClientRect(), b=touche.getBoundingClientRect();
    const marge=12, largeur=fiche.offsetWidth, hauteur=fiche.offsetHeight;
    const gauche=b.left-c.left+(b.width-largeur)/2;
    const dessous=b.bottom-c.top+8, dessus=b.top-c.top-hauteur-8;
    fiche.style.left=Math.max(marge,Math.min(gauche,c.width-largeur-marge))+'px';
    fiche.style.top=Math.max(marge,Math.min(dessous+hauteur<=c.height-marge?dessous:dessus,c.height-hauteur-marge))+'px';
  }
  function peindre(){
    const visible=epinglee||sourisTouche||sourisFiche||focus;
    if(visible&&fiche.hidden) avantOuvrir?.();
    fiche.hidden=!visible;
    touche.setAttribute('aria-expanded',String(visible));
    placer();
  }
  function fermer(){
    clearTimeout(delai);
    epinglee=sourisTouche=sourisFiche=focus=false;
    peindre();
  }
  touche.addEventListener('click',e=>{
    e.stopPropagation();
    if(epinglee) fermer();
    else{ epinglee=true; peindre(); }
  });
  document.addEventListener('click',e=>{
    if(!fiche.hidden&&!fiche.contains(e.target)&&!ignorerClic?.(e.target)) fermer();
  });
  if(survol){
    for(const n of [touche,fiche]){
      for(const type of ['pointerenter','pointerleave']){
        n.addEventListener(type,e=>{
          if(e.pointerType!=='mouse') return;
          const entre=type==='pointerenter';
          if(n===touche) sourisTouche=entre; else sourisFiche=entre;
          clearTimeout(delai);
          if(entre) peindre(); else delai=setTimeout(peindre,120);
        });
      }
    }
    touche.addEventListener('focus',()=>{ focus=touche.matches(':focus-visible'); peindre(); });
    touche.addEventListener('blur',()=>{ focus=false; peindre(); });
  }
  return {placer,fermer};
}
/* ══ fin LA TOUCHE i DU DISCOVER ══ */
