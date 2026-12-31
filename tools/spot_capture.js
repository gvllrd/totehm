/* ══ LA CAPTURE DE MÉDIA — copié de tools/spot_capture.js ══ */
/* Une photo n'a pas besoin de plus de 1 600 px dans un TOTEHM : JPEG, rien d'autre ne sort de l'appareil. */
async function emReduire(f){
  const url=URL.createObjectURL(f);
  try{
    const img=await new Promise((ok,ko)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=ko; i.src=url; });
    const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight)), c=document.createElement('canvas');
    c.width=Math.round(img.naturalWidth*k); c.height=Math.round(img.naturalHeight*k);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    return await new Promise(ok=>c.toBlob(ok,'image/jpeg',.86));
  }catch(_){ return null; }
  finally{ URL.revokeObjectURL(url); }
}

function apercuPrise(url,type,nom=''){
  const src=esc(url), visuel=/^image\//.test(type)?'<img src="'+src+'" alt="Selected photo">'
    :/^video\//.test(type)?'<video src="'+src+'" controls playsinline preload="metadata" aria-label="Selected video"></video>'
    :/^audio\//.test(type)?'<audio src="'+src+'" controls preload="metadata" aria-label="Selected audio"></audio>':'';
  return '<figure class="take-preview">'+visuel+(nom?'<figcaption>'+esc(nom)+'</figcaption>':'')+'</figure>';
}
function styleEtapeSpot(cle){
  if(cle==='habit') return 'take-grind';
  return ['when','where','access','together','duration'].includes(cle)?'take-space-time':'';
}
function contenuToucheSpot(mot,style){
  const contexte=style==='take-grind'
    ? '<span class="take-grind-context" aria-hidden="true"><i></i><i></i></span>'
    : '';
  return esc(mot)+contexte;
}
function styleChoixRefine(etape){
  if(etape==='media'||etape==='type') return 'refine-paper';
  return styleEtapeSpot(etape);
}
function toucheIntentionTotehm(z,attribut,on){
  return '<button type="button" class="int'+(on?' on':'')+'" '+attribut
    +' aria-pressed="'+on+'" style="--ic:'+z.color+'">'
    +'<span class="int-n">'+esc(z.name)+'</span>'
    +'<span class="int-p">'+esc(z.pillar)+'</span></button>';
}
function choixIntentionsRefine(intentions,choisies){
  return '<div class="ints sf-int-list" role="group" aria-label="Intentions">'
    +intentions.map(z=>toucheIntentionTotehm(z,'data-sf="int" data-v="'+z.id+'"',choisies.has(z.id))).join('')
    +'</div>';
}
function railRefine(etapes,actif,id,{spots=false,intentions=[]}={}){
  const classe=spots?'sf-nav spot-refine-rail':'sf-nav';
  const couleurs='<span class="refine-int-colors" aria-hidden="true">'
    +intentions.map(z=>'<i style="background:'+z.color+'"></i>').join('')+'</span>';
  const boutons=etapes.map(([cle,mot,style])=>
    '<button type="button" data-sf="etape" data-v="'+cle+'" aria-controls="'+id+'"'
    +' aria-pressed="'+(actif===cle)+'"'+(style?' class="'+style+'"':'')+'>'
    +contenuToucheSpot(mot,style)+(cle==='intentions'?couleurs:'')+'</button>');
  return '<nav class="'+classe+'" aria-label="Refine">'+boutons.join('')+'</nav>';
}
function railPrise(nom,etapes,actif,action,accessible,occupe=false){
  const a=etapes.findIndex(([k])=>k===actif);
  return '<nav class="sf-nav take-rail'+(etapes.length>4?' is-spot':'')+'" aria-label="'+nom+'">'
    +etapes.map(([k,mot,style],i)=>{
      const classes=[style,i<a?'is-done':''].filter(Boolean).join(' ');
      return '<button type="button" '+action+' data-v="'+k+'"'+(classes?' class="'+classes+'"':'')
        +(i===a?' aria-current="step"':'')+(occupe||!accessible(k)?' disabled':'')+'>'+contenuToucheSpot(mot,style)+'</button>';
    }).join('')+'</nav>';
}
function actionPrise(attribut,nom,secondaire=false,inactive=false){
  return '<button type="button" '+attribut+' class="'+(secondaire?'take-secondary':'take-primary')+'"'
    +(inactive?' disabled':'')+'>'+esc(nom)+'</button>';
}
function rendrePrise(p,croix,rail,etape,contenu){
  const phase=p.dataset.etapePrise!==etape;
  const actif=p.contains(document.activeElement)?document.activeElement:null;
  const cible=actif&&actif.dataset;
  p.dataset.etapePrise=etape;
  p.innerHTML=toucheFermer(croix)+rail+'<div class="take-stage'+(phase?' is-entering':'')
    +'" role="group" tabindex="-1">'+contenu+'</div>';
  const stage=p.querySelector('.take-stage');
  const onglet=p.querySelector('.take-rail [aria-current="step"]');
  if(onglet){
    onglet.id=p.id+'-current-step';
    stage.setAttribute('aria-labelledby',onglet.id);
  }
  if(phase){ p.scrollTop=0; stage.focus({preventScroll:true}); }
  else if(cible){
    const k=cible.nsi||cible.ns||cible.sf;
    if(k){
      const remplaçant=[...p.querySelectorAll('[data-nsi],[data-ns],[data-sf]')]
        .find(n=>(n.dataset.nsi||n.dataset.ns||n.dataset.sf)===k&&n.dataset.v===cible.v&&!n.disabled);
      remplaçant?.focus({preventScroll:true});
      if(remplaçant?.tagName==='TEXTAREA'||(remplaçant?.tagName==='INPUT'&&remplaçant.type==='text')){
        if(actif.selectionStart!=null) remplaçant.setSelectionRange(actif.selectionStart,actif.selectionEnd);
      }
    }
  }
  return stage;
}

/* ══ LA CAPTURE (PHOTO · VIDEO · IMPORT) · 15/10/2026 ═══════════════════════════════════════════════════
   Elle naît de l'élément touché et y retourne ; elle n'est plus une vue de l'atterrissage. Au doigt, l'appareil
   photo du téléphone (`capture`) ; sur ordinateur, la caméra (getUserMedia : une photo, ou une vidéo ≤ 60 s) ;
   IMPORT, un fichier (photo, vidéo, PDF, son, texte ; 50 Mo au plus). Rien n'est publié. */
function creerCapture(autorisee,voix=null){
  const root=$('cap'), inn=$('cap-in'), note=$('cap-note'), cam=$('cap-cam'), vid=$('cap-v'), shot=$('cap-shot'), tt=$('cap-t');
  const choix=$('cap-row'), revenir=$('cap-back');
  const fP=$('cap-f-photo'), fV=$('cap-f-video'), fF=$('cap-f-file');
  const diagC={ouvertures:0, envois:0};
  const vide={ouvrir(){}, fermer(){}, ouvert:()=>false, etat:()=>diagC};
  if(!root) return vide;
  const toucheInfo=inn.querySelector('[data-capaide]'), fiche=$('cap-aide');
  const pratique='Set a time and place to practise an Action with other members or your <strong>SUBSCRIBERS</strong>.';
  const textes={
    prise:['Illustrate an element of your TOTEHM with a photo, video or file.','Create a <strong>Totehm Spot</strong>. '+pratique],
    box:['Illustrate this element of your TOTEHM with a photo, video or file.'],
    spot:['Add a photo or video to your <strong>Totehm Spot</strong>.',pratique]
  };
  const contexte=()=>inn.closest('.ns-cap')?'spot':inn.closest('.sf-cap')?'box':'prise';
  const info=creerInfoHigher(inn,toucheInfo,fiche,{
    survol:true,placementCSS:true,avantOuvrir:()=>{ fiche.innerHTML=textes[contexte()].map(t=>'<p>'+t+'</p>').join(''); }
  });
  window.__totehm_cap_aide=()=>({ouvert:!fiche.hidden,ou:contexte(),texte:fiche.textContent});
  let opt=null, flux=null, rec=null, morceaux=[], mode='', t0=0, tick=0, occupe=false, retour=null, hote=null;
  let depuisCam=0, micro=null;
  const fichiers=new Map();
  const ACCEPT=fF.accept, ACCEPT_SPOT='image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime';
  const MAX=()=>opt&&opt.max||60;
  const doigt=()=>!window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  const peutCam=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)&&!doigt();
  const dire=t=>{ note.textContent=t||''; };
  function arreterCam(){
    info.fermer();
    depuisCam++;
    clearInterval(tick); tick=0; tt.textContent=''; shot.classList.remove('is-rec');
    if(micro){ micro.jeter(); micro=null; }
    if(rec){
      rec.onstop=null; rec.ondataavailable=null;
      if(rec.state!=='inactive'){ try{ rec.stop(); }catch(_){} }
    }
    rec=null; morceaux=[];
    if(flux){ flux.getTracks().forEach(t=>t.stop()); flux=null; }
    vid.srcObject=null; cam.classList.add('hide'); cam.classList.remove('is-voice'); mode=''; choix.hidden=false; revenir.hidden=true;
  }
  /* En ligne, la feuille se monte dans l'étape qui demande le média. La prise rapide la montre en modale. */
  function rendre(){
    if(!hote) return;
    hote=null; inn.classList.remove('is-inline'); root.insertBefore(inn,root.firstChild); fF.accept=ACCEPT;
  }
  function ouvrir(o){
    if(!autorisee()) return;
    fermer(); opt=o; dire(''); occupe=false; arreterCam();
    const parole=choix.querySelector('[data-capk="voice"]'); if(parole) parole.hidden=!(opt.voix&&voix&&voix.peut());
    if(!opt.tout) fF.accept=ACCEPT_SPOT;
    if(opt.hote){
      hote=opt.hote; hote.appendChild(inn); inn.classList.add('is-inline'); diagC.ouvertures++; return;
    }
    retour=document.activeElement; diagC.ouvertures++;
    root.classList.add('is-on'); root.setAttribute('aria-hidden','false');
    setTimeout(()=>{ if(opt===o) choix.querySelector('[data-capk]')?.focus({preventScroll:true}); },60);
  }
  function fermer(){
    if(hote){ arreterCam(); rendre(); opt=null; return; }
    if(!root.classList.contains('is-on')) return;
    arreterCam(); root.classList.remove('is-on'); root.setAttribute('aria-hidden','true'); opt=null; fF.accept=ACCEPT;
    if(retour?.isConnected) retour.focus({preventScroll:true});
    retour=null;
  }
  async function camera(m){
    const s=depuisCam;
    let nouveau;
    dire('opening camera…');
    try{ nouveau=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:1280}},audio:m==='video'}); }
    catch(e){ if(s===depuisCam){ console.error('[capture] camera',e&&e.name||e); dire('no camera · import a file'); } return; }
    if(!opt||s!==depuisCam){ nouveau.getTracks().forEach(t=>t.stop()); return; }
    flux=nouveau; mode=m; vid.srcObject=flux; cam.classList.remove('hide'); choix.hidden=true; revenir.hidden=false; dire('');
    shot.setAttribute('aria-label',m==='photo'?'Take the photo':'Record');
    shot.focus({preventScroll:true});
    try{ await vid.play(); }catch(_){}
  }
  /* UN VOCAL (`opt.voix` : une story, une vision) — la prise part au toucher ; le même bouton la termine. */
  async function parler(){
    const s=depuisCam, l=cam.querySelector('.voix-t')||cam.insertBefore(Object.assign(document.createElement('span'),{className:'voix-t'}),shot);
    l.innerHTML=voix.trous(0); dire('allow the microphone…');
    let m;
    try{ m=await voix.ecoute({niveau:n=>voix.onde(l,n),temps:t=>{ tt.textContent=voix.duree(t); },
      fini:(f,nom)=>{ if(s!==depuisCam) return; micro=null; if(f) envoyer(f,nom); else{ arreterCam(); dire('nothing heard · try again'); } }}); }
    catch(e){ if(s===depuisCam){ console.error('[capture] micro',e&&e.name||e); dire('no microphone · import a file'); } return; }
    if(!opt||s!==depuisCam){ m.jeter(); return; }
    micro=m; mode='voice'; cam.classList.remove('hide'); cam.classList.add('is-voice'); choix.hidden=true; revenir.hidden=false; dire('');
    shot.classList.add('is-rec'); shot.setAttribute('aria-label','Stop recording'); shot.focus({preventScroll:true});
  }
  async function envoyer(f,nom){
    if(!opt||occupe) return; occupe=true;
    const o=opt; dire('preparing…');
    let r;
    try{ r=await o.prendre(f,nom); }
    catch(e){ console.error('[capture]',e?.message||e); }
    if(o!==opt) return;
    occupe=false;
    if(r?.ok){ diagC.envois++; dire(''); fermer(); o.fini?.(); return; }
    dire(({type:'choose a supported file',size:'50 MB at most',media:'choose a photo or video',
      long:MAX()+' s at most',lourd:'48 MB at most'})[r?.why]||'could not prepare · try again');
  }
  root.addEventListener('click',e=>{ if(e.target===root) fermer(); });
  inn.addEventListener('click',async e=>{
    const b=e.target.closest('[data-capk]'); if(!b) return;
    const k=b.dataset.capk;
    if(occupe) return;
    if(k==='voice'){ if(voix){ arreterCam(); await parler(); } return; }
    if(k==='file'){ arreterCam(); dire(''); fichiers.set(fF,opt); fF.value=''; fF.click(); return; }
    if(peutCam()){ arreterCam(); await camera(k); return; }
    const f=k==='photo'?fP:fV; fichiers.set(f,opt); f.value=''; f.click();
  });
  [fP,fV,fF].forEach(f=>f.addEventListener('change',()=>{
    const actif=fichiers.get(f), x=f.files?.[0]; fichiers.delete(f);
    if(x&&(!actif||actif===opt)) envoyer(x,x.name);
  }));
  revenir.onclick=()=>{ if(!occupe){ arreterCam(); dire(''); choix.querySelector('[data-capk]')?.focus({preventScroll:true}); } };
  shot.addEventListener('click',()=>{
    if(micro&&!occupe){ micro.fin(); return; }
    if(!flux||occupe) return;
    if(mode==='photo'){
      const c=document.createElement('canvas'), w=vid.videoWidth||1280, h=vid.videoHeight||960;
      c.width=w; c.height=h; c.getContext('2d').drawImage(vid,0,0,w,h);
      const s=depuisCam;
      c.toBlob(b=>{ if(b&&s===depuisCam) envoyer(new File([b],'photo.jpg',{type:'image/jpeg'}),'photo.jpg'); },'image/jpeg',.9); return;
    }
    if(rec&&rec.state==='recording'){ rec.stop(); return; }
    const t=['video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(x=>window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(x))||'';
    try{ rec=new MediaRecorder(flux,t?{mimeType:t}:undefined); }catch(e){ console.error('[capture] recorder',e&&e.message||e); dire('try again'); return; }
    morceaux=[]; rec.ondataavailable=ev=>{ if(ev.data&&ev.data.size) morceaux.push(ev.data); };
    rec.onstop=()=>{ const ty=((rec&&rec.mimeType)||t||'video/webm').split(';')[0], b=new Blob(morceaux,{type:ty}), n='video.'+(ty==='video/mp4'?'mp4':'webm');
      clearInterval(tick); tick=0; tt.textContent=''; shot.classList.remove('is-rec'); shot.setAttribute('aria-label','Record');
      if(b.size) envoyer(new File([b],n,{type:ty}),n); };
    try{ rec.start(1000); }catch(e){ console.error('[capture] recorder',e?.message||e); dire('try again'); return; }
    t0=Date.now(); shot.classList.add('is-rec'); shot.setAttribute('aria-label','Stop recording');
    tt.textContent='0:00';
    tick=setInterval(()=>{ const s=Math.floor((Date.now()-t0)/1000); tt.textContent='0:'+String(s).padStart(2,'0'); if(s>=MAX()&&rec&&rec.state==='recording') rec.stop(); },250);
  });
  $('cap-x').onclick=fermer;
  /* Onglet caché : la caméra s'éteint (pas pendant un enregistrement, il finirait coupé). */
  document.addEventListener('visibilitychange',()=>{ if(document.hidden&&flux&&!(rec&&rec.state==='recording')){ arreterCam(); dire(''); } });
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!fiche.hidden){
      e.preventDefault(); e.stopImmediatePropagation();
      toucheInfo.focus({preventScroll:true}); info.fermer(); return;
    }
    if(!root.classList.contains('is-on')) return;
    if(e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); fermer(); return; }
    if(e.key==='Tab'){ const f=[...root.querySelectorAll('button:not(:disabled)')].filter(x=>x.getClientRects().length); if(!f.length) return;
      const i=f.indexOf(document.activeElement), j=e.shiftKey?(i<=0?f.length-1:i-1):(i<0||i===f.length-1?0:i+1); e.preventDefault(); f[j].focus(); return; }
    e.stopImmediatePropagation();                           /* la feuille est modale : rien ne navigue dessous */
  },{capture:true});
  return {ouvrir, fermer, ouvert:()=>root.classList.contains('is-on'), inline:()=>!!hote, dans:el=>!!(hote&&el&&el.contains(hote)),
          etat:()=>Object.assign({ouvert:root.classList.contains('is-on'), inline:!!hote, camera:!!flux}, diagC)};
}
/* ══ fin LA CAPTURE DE MÉDIA ══ */
