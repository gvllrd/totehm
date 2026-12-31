/* ══ LA MUSIQUE D'UNE INTENTION — tools/musique.js ══ copiée dans chaque page (jamais importée). Wah (31/12) : « il faut que la musique
   intentionnelle puisse être mise dans toutes les boxes » · « on doit pouvoir appeler et jouer la musique dans le spot ». Un lien Spotify,
   YouTube ou SoundCloud ouvre le lecteur de sa plateforme, au toucher seulement ; aucun autre lien n'entre dans un cadre (la Boutique lit les
   mêmes : `boutique/music.mjs`, `tests/node/musique.mjs`). La page dessine `hote(url, mot)` là où la musique joue, puis `monter(racine)`
   y pose le lecteur ; l'hôte retiré de la page, la musique s'arrête. */
const MUSIQUE=(()=>{
  const diag={posees:0};
  function lire(brut){
    let u; try{ u=new URL(String(brut==null?'':brut).trim()); }catch(_){ return null; }
    if(u.protocol!=='https:'||u.username||u.password) return null;
    const h=u.hostname.replace(/^(?:www|m|music)\./,'');
    if(h==='open.spotify.com'){
      const m=/^\/(?:intl-[a-z-]+\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]{10,40})\/?$/.exec(u.pathname);
      return m&&{platform:'Spotify',url:'https://open.spotify.com/'+m[1]+'/'+m[2],src:'https://open.spotify.com/embed/'+m[1]+'/'+m[2]+'?theme=0',height:152};
    }
    if(h==='youtube.com'||h==='youtu.be'){
      const id=h==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||(/^\/(?:shorts|live|embed)\/([^/]+)/.exec(u.pathname)||[])[1];
      if(/^[\w-]{11}$/.test(id||'')) return {platform:'YouTube',url:'https://www.youtube.com/watch?v='+id,src:'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1',height:0};
      const l=u.searchParams.get('list')||'';
      return /^[\w-]{12,60}$/.test(l)?{platform:'YouTube',url:'https://www.youtube.com/playlist?list='+l,src:'https://www.youtube-nocookie.com/embed/videoseries?list='+l+'&autoplay=1&playsinline=1',height:0}:null;
    }
    if(h==='soundcloud.com'&&/^\/[\w-]+\/[\w-]+(?:\/[\w-]+)?\/?$/.test(u.pathname)){
      const url='https://soundcloud.com'+u.pathname;
      return {platform:'SoundCloud',url,src:'https://w.soundcloud.com/player/?url='+encodeURIComponent(url)+'&auto_play=true&color=%23333366&visual=false',height:166};
    }
    return null;
  }
  const attr=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  const hote=(url,mot)=>{ const m=lire(url); return m?'<span class="mus" data-mus="'+attr(m.url)+'" data-mot="'+attr(mot||'Music')+'"></span>':''; };
  function monter(racine){
    (racine||document).querySelectorAll('[data-mus]').forEach(h=>{
      if(h.firstChild) return;
      const m=lire(h.dataset.mus); if(!m) return;
      const c=document.createElement('iframe');
      c.src=m.src; c.title=h.dataset.mot+' · '+m.platform; c.allow='autoplay; encrypted-media; picture-in-picture'; c.referrerPolicy='strict-origin-when-cross-origin';
      if(m.height) c.style.height=m.height+'px'; else c.style.aspectRatio='16/9';
      h.appendChild(c); diag.posees++;
    });
  }
  return {lire,hote,monter,etat:()=>({...diag})};
})();
window.__totehm_musique=()=>MUSIQUE.etat();
/* ══ fin LA MUSIQUE D'UNE INTENTION ══ */
