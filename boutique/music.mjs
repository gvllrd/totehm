/* TA MUSIQUE, UNE PAR INTENTION. Un lien Spotify, YouTube ou SoundCloud ; le lecteur est celui de la plateforme et ne charge qu'au toucher.
   Connecté, le lien vit dans le TOTEHM (`intention_sound_set`) ; sinon il reste sur cet appareil. */
const KEY='totehm_music';
export const INTENTIONS=Object.freeze(['fight','flow','enrich','love','express','focus','celebrate']);
export const COLORS=Object.freeze({fight:'#e24b4a',flow:'#e48b31',enrich:'#fcbe21',love:'#639922',express:'#1d9e75',focus:'#378add',celebrate:'#7f77dd'});
export const wordOf=id=>id[0].toUpperCase()+id.slice(1);

/* Rend {platform, url, src, height}, ou null : rien d'autre n'entre dans un cadre. */
export function readMusic(raw){
  let url;try{url=new URL(String(raw??'').trim());}catch{return null;}
  if(url.protocol!=='https:'||url.username||url.password)return null;
  const host=url.hostname.replace(/^(?:www|m|music)\./,'');
  if(host==='open.spotify.com'){
    const m=/^\/(?:intl-[a-z-]+\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]{10,40})\/?$/.exec(url.pathname);
    return m&&{platform:'Spotify',url:'https://open.spotify.com/'+m[1]+'/'+m[2],src:'https://open.spotify.com/embed/'+m[1]+'/'+m[2]+'?theme=0',height:152};
  }
  if(host==='youtube.com'||host==='youtu.be'){
    const id=host==='youtu.be'?url.pathname.slice(1):url.searchParams.get('v')||/^\/(?:shorts|live|embed)\/([^/]+)/.exec(url.pathname)?.[1];
    if(/^[\w-]{11}$/.test(id||''))return{platform:'YouTube',url:'https://www.youtube.com/watch?v='+id,src:'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1',height:0};
    const list=url.searchParams.get('list');
    return /^[\w-]{12,60}$/.test(list||'')?{platform:'YouTube',url:'https://www.youtube.com/playlist?list='+list,src:'https://www.youtube-nocookie.com/embed/videoseries?list='+list+'&autoplay=1&playsinline=1',height:0}:null;
  }
  if(host==='soundcloud.com'&&/^\/[\w-]+\/[\w-]+(?:\/[\w-]+)?\/?$/.test(url.pathname)){
    const clean='https://soundcloud.com'+url.pathname;
    return{platform:'SoundCloud',url:clean,src:'https://w.soundcloud.com/player/?url='+encodeURIComponent(clean)+'&auto_play=true&color=%23333366&visual=false',height:166};
  }
  return null;
}

export function musicFrame(music,label){
  const frame=document.createElement('iframe');
  frame.src=music.src;frame.title=label;frame.allow='autoplay; encrypted-media; picture-in-picture';
  frame.referrerPolicy='strict-origin-when-cross-origin';
  if(music.height)frame.style.height=music.height+'px';else frame.style.aspectRatio='16/9';
  return frame;
}

export function localMusic(){
  try{const saved=JSON.parse(localStorage.getItem(KEY)||'{}');return saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};}catch{return {};}
}
export function keepMusic(intention,url){
  const saved=localMusic();
  if(url)saved[intention]=url;else delete saved[intention];
  try{localStorage.setItem(KEY,JSON.stringify(saved));}catch{}
}
/* Les sons du TOTEHM, ou null si la lecture échoue. */
export async function totehmMusic(sb){
  const {data,error}=await sb.rpc('intention_sounds');
  if(error||!data||typeof data!=='object')return null;
  return Object.fromEntries(Object.entries(data).filter(([,sound])=>sound?.url).map(([id,sound])=>[id.toLowerCase(),{url:sound.url,kind:sound.kind||''}]));
}
export async function saveMusic(sb,intention,url,kind=''){
  const {error}=await sb.rpc('intention_sound_set',{p_intention:intention,p_kind:kind,p_url:url});
  return !error;
}
