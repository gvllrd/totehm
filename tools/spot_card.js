/* ══ LES COMMANDES D'UN SPOT — tools/spot_card.js ══ */
function etiquetteTempsSpot(etat){
  const texte={was:'I was there',am:'I am here',will:'I will be here'}[etat];
  return texte?'<span class="sd-tag is-st" data-time="'+etat+'">'+texte+'</span>':'';
}

const ICONES_SPOT={
  go:'<path d="M3 4l10-2-2 10-3-5zM8 7l-4 5"/>',
  share:'<path d="M8 10V2m-3 3 3-3 3 3M3 7v6h10V7"/>',
  del:'<path d="M3 4.5h10m-7-2h4m-6 2 1 9h6l1-9M7 7v4m2-4v4"/>',
  pass:'<path d="M2 4h12v2a2 2 0 0 0 0 4v2H2v-2a2 2 0 0 0 0-4zM9 5.5v.5m0 1.5V8m0 1.5v.5"/>',
  ics:'<path d="M3 4h10v9H3zM5.5 2.5v3m5-3v3M3 7h10m-7 3h1m2 0h1"/>',
  take:'<path d="M8 14.5S3.5 10 3.5 6.6a4.5 4.5 0 0 1 9 0C12.5 10 8 14.5 8 14.5zM8 4.4v4.4M5.8 6.6h4.4"/>'
};
/* Le format des touches du TOTEHM déployé et de [FERMER] : `.k2r` + `.paper-key` (tools/paper_keys.css), le mot dessous. */
function toucheSpot(action,id,nom){
  const icone=ICONES_SPOT[action==='passes'?'pass':action];
  return '<button type="button" class="k2r spot-key" data-'+action+'="'+esc(String(id))+'">'
    +'<span class="k2k paper-key" aria-hidden="true"><svg viewBox="0 0 16 16" focusable="false">'+icone+'</svg></span>'
    +'<span class="k2l">'+esc(nom)+'</span></button>';
}
function nomToucheSpot(b,nom){
  const l=b.querySelector('.k2l')||b;
  l.textContent=nom;
}
function loupeSpot(){
  return '<button type="button" class="spot-loupe" data-spot-zoom aria-pressed="false" aria-label="Bigger">'
    +'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6M7.5 10h5M10 7.5v5"/></svg></button>';
}
function zoomSpot(b){
  const data=b.closest('.spot-data'), on=data.classList.toggle('is-zoom');
  b.setAttribute('aria-pressed',String(on));
  b.setAttribute('aria-label',on?'Smaller':'Bigger');
  b.querySelector('path').setAttribute('d','M15 15l6 6M7.5 10h5'+(on?'':'M10 7.5v5'));
}
/* LE SON D'UN SPOT : un mot de son auteur. Avec un lien, c'est une touche : il joue là, sous sa ligne (`tools/musique.js`). */
const sonSpot=(son,lien)=>{ const m=MUSIQUE.lire(lien), mot='<svg viewBox="0 0 14 12" aria-hidden="true"><rect width="2" height="12"/><rect x="4" width="2" height="12"/><rect x="8" width="2" height="12"/><rect x="12" width="2" height="12"/></svg><span>'+esc(son||'Its music')+'</span>';
  return m?'<button type="button" class="son" data-son-lien="'+esc(m.url)+'" aria-expanded="false" aria-label="Play '+esc(son||'its music')+'">'+mot+'</button>':'<span class="son">'+mot+'</span>'; };
function jouerSonSpot(b){
  const l=b.closest('.sd-row'), joue=l.nextElementSibling?.classList.contains('mus');
  if(joue) l.nextElementSibling.remove(); else{ l.insertAdjacentHTML('afterend',MUSIQUE.hote(b.dataset.sonLien,b.textContent)); MUSIQUE.monter(l.parentElement); }
  b.setAttribute('aria-expanded',String(!joue));
}
/* ══ fin LES COMMANDES D'UN SPOT ══ */
