/* ══ PASSAGE · copié de tools/boutique_passage.js ══ */
/* 30/11/2026 — Wah : « la transition entre les 3 vues de totehmisation et les deux autres html streetwear et luxury
   ne se fait pas bien. Ça manque de fluidité. » Mesuré avant : la sélection restait figée, puis 0,5 à 0,7 s d'ÉCRAN
   NOIR, puis le vêtement tombait d'un coup — et [Back] rechargeait l'accueil sur la pochette.
   LE PASSAGE EST UN TOUR DE PAGE (Wah, 30/11) : `tools/boutique_passage.css` dessine le tour ; ce bloc décide QUAND
   il tourne et dans quel SENS. Il ne tourne que sur un passage VOULU — la page qu'on quitte le note dans l'onglet
   (`partir`, `retour`, ou `pageswap` pour le « précédent » du navigateur) — sinon la nouvelle page l'annule. Elle
   le FIGE (`tp-attend`) jusqu'à ce qu'elle se dise prête (`pret`, ses images visibles comprises), jamais plus de
   2,5 s. Sans transition entre documents (navigateur ancien) : la navigation d'avant.
   ⚠️ Script CLASSIQUE dans <head> : `pagereveal` part au premier rendu, avant les modules de la page. */
const PASSAGE=(()=>{
  const CLE='higher-passage',DEPART='higher-passage-depart',ATTENTE_MAX=2500,IMAGES_MAX=900,FRAIS=15000;
  const ATELIERS=/^\/(streetwear|luxury)$/,racine=document.documentElement;
  const diag={tours:0,sens:null,annules:0,attente_ms:null,relache:null,relache_t:null,animations:[]};
  let pret=false,attend=false,garde=0,debut=0;
  const lire=k=>{try{return JSON.parse(sessionStorage.getItem(k)||'null');}catch(_){return null;}};
  const ecrire=(k,v)=>{try{if(v==null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,JSON.stringify(v));}catch(_){}};
  const chemin=u=>{try{const x=new URL(u,location.href);
    return x.origin===location.origin?x.pathname.replace(/\.html$/,'').replace(/\/index$/,'/'):null;}catch(_){return null;}};
  const visible=i=>{const r=i.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight;};
  function relacher(cause){
    if(!attend)return;
    attend=false;clearTimeout(garde);
    diag.attente_ms=Math.round(performance.now()-debut);diag.relache=cause;diag.relache_t=Date.now();
    racine.classList.remove('tp-attend');
  }
  addEventListener('pagereveal',e=>{
    const m=lire(CLE);ecrire(CLE,null);
    const vt=e.viewTransition;if(!vt)return;
    if(!m||!/^(monte|descend)$/.test(m.sens)||!(Date.now()-m.t<FRAIS)){
      diag.annules++;
      vt.ready.catch(()=>{});
      vt.skipTransition();
      return;
    }
    diag.tours++;diag.sens=m.sens;
    racine.classList.add('tp-'+m.sens);
    if(!pret){attend=true;debut=performance.now();racine.classList.add('tp-attend');garde=setTimeout(()=>relacher('delai'),ATTENTE_MAX);}
    vt.ready.then(()=>{diag.animations=document.getAnimations()
      .filter(a=>String(a.effect?.pseudoElement||'').startsWith('::view-transition-')).map(a=>a.animationName);}).catch(()=>{});
    vt.finished.finally(()=>{relacher('fin');racine.classList.remove('tp-monte','tp-descend');});
  });
  /* Le « précédent » du navigateur tourne la page lui aussi : vers l'accueil, elle descend ; vers un atelier, elle monte. */
  addEventListener('pageswap',e=>{
    if(!e.viewTransition||lire(CLE))return;
    const vers=chemin(e.activation?.entry?.url||'')||'',ici=chemin(location.href)||'';
    if(vers==='/cloths'&&ATELIERS.test(ici))ecrire(CLE,{sens:'descend',t:Date.now()});
    else if(ATELIERS.test(vers)&&ici==='/cloths')ecrire(CLE,{sens:'monte',t:Date.now()});
  });
  /* Le diagnostic : des compteurs et des noms d'animation, jamais une donnée de membre. */
  window.__totehm_passage=()=>({...diag,attend});
  return {
    tourne:'onpagereveal' in window&&!!window.CSS?.supports?.('view-transition-name','a'),
    /* La page est prête à être vue : ses images VISIBLES d'abord (0,9 s au plus), puis le tour part. */
    async pret(hote){
      if(pret)return;
      pret=true;
      if(attend&&hote){
        const imgs=[...hote.querySelectorAll('img')].filter(i=>i.getAttribute('src')&&!i.complete&&visible(i));
        if(imgs.length)await Promise.race([Promise.all(imgs.map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,IMAGES_MAX))]);
      }
      requestAnimationFrame(()=>requestAnimationFrame(()=>relacher('pret')));
    },
    /* Quitter en tournant la page. `depart` ({from, project}) : où revenir, sélection intacte. */
    partir(sens,url,depart){
      ecrire(CLE,{sens,t:Date.now()});
      if(depart)ecrire(DEPART,{...depart,t:Date.now()});
      location.href=url;
    },
    /* Revenir d'un atelier à la vue de l'accueil d'où vient CE projet : le « précédent » si l'accueil est juste
       derrière (la page revient telle quelle), sinon son adresse, qui rouvre la vue et le projet. */
    retour(){
      const d=lire(DEPART),projet=new URLSearchParams(location.search).get('project');
      if(!d?.from||!projet||d.project!==projet)return false;
      ecrire(CLE,{sens:'descend',t:Date.now()});
      let ref=null;try{ref=document.referrer?new URL(document.referrer):null;}catch(_){}
      if(ref&&ref.origin===location.origin&&ref.pathname==='/cloths'&&history.length>1)history.back();
      else location.replace(d.from);
      return true;
    }
  };
})();
/* ══ fin boutique_passage.js ══ */
