/* ══ LE MICRO — tools/voix.js ══ copié dans chaque page (jamais importé). Wah (31/12) : « possibilité d'ajouter dans Story et vision des
   vocaux au lieu d'écrire » · « possibilité d'ajouter une note vocal […] dans les Totehm Object Card ». Une prise : le micro, son niveau,
   son temps, puis un fichier que tous les téléphones relisent. Cinq minutes au plus. Le titre d'une voix sans mot : « Voice · 0:42 ».
   Et sa rangée à l'écran (`tools/voix.css`) : les trous du papier, l'icône, le souffle muet qui ouvre le son d'un iPhone. */
const MICRO=(()=>{
  const MAX=300, AUTO=/^Voice · \d+:[0-5]\d$/;
  const TYPES=['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'];
  const FIN={'audio/mp4':'m4a','audio/webm':'weba','audio/ogg':'ogg','audio/mpeg':'mp3'};
  /* un souffle muet : joué DANS le geste, il laisse un iPhone jouer la voix quand son adresse signée arrive */
  const MUET='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  const ICO='<svg viewBox="0 0 12 12" aria-hidden="true"><path class="lec" d="M3 1.2v9.6L10.6 6z"/><path class="pau" d="M2.4 1.4h2.7v9.2H2.4zM6.9 1.4h2.7v9.2H6.9z"/><path class="arr" d="M2.4 2.4h7.2v7.2H2.4z"/></svg>';
  const TROUS=22, trous=part=>Array.from({length:TROUS},(_,i)=>'<i'+(i<Math.round(part*TROUS)?' class="on"':'')+'></i>').join('');
  /* la voix entre par la droite : chaque perforation s'étire sur le vrai niveau du micro */
  const onde=(l,n)=>{ if(!l||!l.firstChild) return; const p=l.firstChild; p.style.setProperty('--v',n.toFixed(2)); l.appendChild(p); };
  const peut=()=>!!(window.MediaRecorder&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
  const duree=s=>{ s=Math.max(0,Math.round(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };
  const auto=t=>AUTO.test(String(t||''));
  const secondes=t=>{ const m=auto(t)&&/(\d+):(\d\d)$/.exec(t); return m?+m[1]*60+ +m[2]:0; };
  /* Rend {fin, jeter, secondes} ; `fini(fichier, titre, secondes)` reçoit null si rien n'est audible. */
  async function ecoute({niveau,temps,fini}){
    const flux=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    const t=TYPES.find(x=>MediaRecorder.isTypeSupported(x)), bouts=[], ondes=new Uint8Array(512), taire=()=>flux.getTracks().forEach(p=>p.stop());
    let rec, ctx=null, an=null, s=0, clos=false;
    try{ rec=new MediaRecorder(flux,t?{mimeType:t,audioBitsPerSecond:64000}:undefined); rec.start(1000); }catch(e){ taire(); throw e; }
    try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); an=ctx.createAnalyser(); an.fftSize=512; ctx.createMediaStreamSource(flux).connect(an); ctx.resume(); }catch(_){ an=null; }
    const t0=performance.now(), tic=setInterval(()=>{ s=(performance.now()-t0)/1000;
      let p=0; if(an){ an.getByteTimeDomainData(ondes); for(const v of ondes) p=Math.max(p,Math.abs(v-128)); }
      niveau(Math.min(1,p/64)); temps(s); if(s>=MAX) fin(); },90);
    const ranger=()=>{ clearInterval(tic); taire(); if(ctx) ctx.close().catch(()=>{}); };
    rec.ondataavailable=e=>{ if(e.data&&e.data.size) bouts.push(e.data); };
    rec.onstop=()=>{ ranger(); const type=(rec.mimeType||t||'audio/webm').split(';')[0], b=new Blob(bouts,{type});
      fini(b.size&&s>=.6?new File([b],'voice.'+(FIN[type]||'weba'),{type}):null,'Voice · '+duree(Math.max(1,s)),Math.max(1,Math.round(s))); };
    function fin(){ if(clos) return; clos=true; s=(performance.now()-t0)/1000; if(rec.state!=='inactive') rec.stop(); }
    flux.getAudioTracks().forEach(p=>{ p.onended=fin; });
    return {fin, jeter(){ clos=true; rec.onstop=null; if(rec.state!=='inactive') rec.stop(); ranger(); }, secondes:()=>clos?s:(performance.now()-t0)/1000};
  }
  return {MAX,FIN,MUET,ICO,TROUS,trous,onde,peut,duree,auto,secondes,ecoute};
})();
/* ══ fin LE MICRO ══ */
