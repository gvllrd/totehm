/* ══ LE TRACÉ DES BOUTONS PERFORÉS — tools/paper_ticket.js ══ */
function cheminBouton(w,h){
  // Proportions du Higher de 600 × 200. Seul le nombre de trous horizontaux varie.
  const unite=h/200, rayon=14*unite, pas=80*unite, marge=60*unite;
  const colonnes=Math.max(1,Math.floor((w-2*marge)/pas+1e-6)+1);
  const depart=(w-(colonnes-1)*pas)/2;
  const trou=(x,y)=>['M',x-rayon,y,'a',rayon,rayon,0,1,0,2*rayon,0,'a',rayon,rayon,0,1,0,-2*rayon,0,'Z'].join(' ');
  const chemins=['M0 0H'+w+'V'+h+'H0Z'];
  for(let i=0;i<colonnes;i++){
    const x=depart+i*pas;
    chemins.push(trou(x,0),trou(x,h));
  }
  for(const y of [70*unite,130*unite]) chemins.push(trou(0,y),trou(w,y));
  return chemins.join(' ');
}

function installerBoutonsPerfo(selecteur){
  const tracer=el=>{
    const w=el.clientWidth, h=el.clientHeight;
    if(w&&h) el.style.setProperty('--ticket-decoupe','path(evenodd, "'+cheminBouton(w,h)+'")');
  };
  const tailles=typeof ResizeObserver==='function'
    ? new ResizeObserver(l=>l.forEach(({target})=>tracer(target)))
    : null;
  const ajouter=el=>{
    el.classList.add('paper-ticket');
    if(tailles) tailles.observe(el);
    else tracer(el);
  };
  const parcourir=(el,sel,f)=>{
    if(el.nodeType!==1) return;
    if(el.matches(sel)) f(el);
    el.querySelectorAll(sel).forEach(f);
  };
  parcourir(document.body,selecteur,ajouter);
  new MutationObserver(l=>{
    for(const m of l){
      for(const el of m.removedNodes){
        if(!el.isConnected&&tailles) parcourir(el,'.paper-ticket',b=>tailles.unobserve(b));
      }
      for(const el of m.addedNodes){
        if(el.isConnected) parcourir(el,selecteur,ajouter);
      }
    }
  }).observe(document.body,{childList:true,subtree:true});
}
/* ══ fin paper_ticket.js ══ */
