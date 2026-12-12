/* ══ TOTEHMISATION · copié de tools/boutique_project.js ══ */
const HIGHER_PROJECT=(()=>{
  const KEY='higher-project:', MAX_PHOTOS=24;
  const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const SKIN={story:'#743169',vision:'#36498c',objective:'#36498c',habit:'#333366',repulsion:'#743169'};
  const INT={fight:'#E24B4A',flow:'#e48b31',enrich:'#fcbe21',love:'#639922',express:'#1D9E75',focus:'#378ADD',celebrate:'#7F77DD'};
  const LABEL={habits:'how',objectives:'why',repulsions:'instead',stories:'learned from',visions:'sees'};
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  function draft(owner,source,box=null,primary=null){
    return {id:crypto.randomUUID(),owner,source,box,primary,includeBox:source==='box',matter:[],shots:[],uploads:[]};
  }
  function remember(p){
    try{sessionStorage.setItem(KEY+p.id,JSON.stringify(p));return true;}catch(_){return false;}
  }
  function read(id,owner){
    if(!owner||!UUID.test(id||''))return null;
    try{
      const p=JSON.parse(sessionStorage.getItem(KEY+id));
      if(p?.owner===owner&&p.id===id&&p.source==='box'&&p.box){
        const local=new Set(p.uploads.map(x=>x.id));
        return {...p,shots:p.shots.filter(id=>!local.has(id)),uploads:[]};
      }
    }catch(_){}
    return null;
  }
  function ready(p){
    if(p.source==='box')return !!p.box;
    return !!p.primary&&(p.source!=='spot'||!p.primary.uploaded||(p.primary.place||'').trim().length>=2);
  }
  function publicCopy(p){
    return p&&!p.includeBox?'Only you can decode this photo project.':'Anyone who types this name will read this element.';
  }
  function payload(p){
    const box=p.includeBox&&p.box?{kind:p.box.kind,ref:p.box.ref}:null;
    const selected=new Set(p.shots);
    return {
      box,
      pick:{matter:box?p.matter:[],shots:p.source==='box'?p.shots:[]},
      project:{source:p.source,
        primary:p.primary?{id:p.primary.id,uploaded:!!p.primary.uploaded,place:p.primary.place}:undefined,
        uploads:p.source==='box'?p.uploads.filter(x=>selected.has(x.id)).map(x=>({id:x.id})):[]}
    };
  }
  async function jpeg(file){
    const url=URL.createObjectURL(file);
    const img=new Image();
    try{
      img.src=url;
      await img.decode();
      const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=canvas.getContext('2d',{alpha:false});
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const photo=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.86));
      if(!photo)throw new Error('image');
      return photo;
    }finally{URL.revokeObjectURL(url);}
  }
  const key=(action,label,extra='')=>'<button class="bp-key" type="button" data-bp="'+action+'" '+extra+'>'+label+'</button>';
  const photoMarkup=(x,i)=>'<span class="bp-image is-'+(x.kind==='spot'?'spot':'media')+'"><img alt="" data-bp-img="'+i+'"></span>';
  function editor(host,sb,p,{change,proceed,photosReady,selectPhotos=true,viewName=k=>k}={}){
    const events=new AbortController(),signal=events.signal, signed=new Map();
    let issue='',matter=null,photos=null,boxLoading=false,photoLoading=false;
    let gallery=[];
    host.hidden=false;
    function stop(){events.abort();host.replaceChildren();host.hidden=true;}
    function status(txt){issue=txt;const node=host.querySelector('.bp-status');if(node)node.textContent=txt;}
    function isPicked(kind,text){return p.matter.some(x=>x.kind===kind&&x.text===text);}
    function changed(){change?.(p);}
    async function loadBox(){
      if(!p.box||!p.includeBox||matter||boxLoading)return;
      boxLoading=true;
      try{
        const {data,error}=await sb.rpc('my_box_matter',{p_kind:p.box.kind,p_ref:p.box.ref});
        if(error||!data?.text)throw error||new Error('missing box');
        matter=data;
      }catch(_){matter=false;}
      boxLoading=false;
      if(!signal.aborted)paint();
    }
    async function loadPhotos(){
      if(!p.box||photos||photoLoading)return;
      photoLoading=true;
      try{
        const {data,error}=await sb.rpc('my_box_shots',{p_kind:p.box.kind,p_ref:p.box.ref});
        if(error)throw error;
        photos=Array.isArray(data)?data:[];
      }catch(_){photos=false;}
      photoLoading=false;
      if(!signal.aborted){paint();photosReady?.();}
    }
    function boxHTML(){
      const box=p.box;
      if(!box)return '';
      const tick=(box.is||[]).filter(i=>INT[i]).map(i=>'<i style="background:'+INT[i]+'"></i>').join('');
      const groups=Object.entries(matter?.matter||{}).filter(([,xs])=>Array.isArray(xs)&&xs.length).map(([kind,xs])=>{
        const view=viewName(kind);
        return '<div class="bp-group"><span class="bp-group-label">'+escape(LABEL[view]||view)+'</span>'+
          xs.map(x=>'<button type="button" class="bp-mini '+escape(view)+'" data-bp="mini" data-kind="'+escape(kind)+'" data-text="'+escape(x.text)+'" aria-pressed="'+isPicked(kind,x.text)+'">'+escape(x.text)+'</button>').join('')+'</div>';
      }).join('');
      return '<div class="bp-box" style="--skin:'+(SKIN[box.kind]||'#333366')+'">'+(tick?'<span class="bp-tick">'+tick+'</span>':'')
        +'<div class="bp-text">'+escape(matter?.text||box.text)+'</div>'
        +(groups?'<div class="bp-groups">'+groups+'</div>':'')+'</div>'
        +(boxLoading?'<p class="bp-status">Reading the box…</p>':'')
        +(matter===false?key('retry-box','Retry loading the box'):'');
    }
    function photoUrl(x){
      if(!x?.path||!['element-media','moments'].includes(x.bucket))return Promise.resolve('');
      const id=x.bucket+'/'+x.path;
      if(!signed.has(id))signed.set(id,sb.storage.from(x.bucket).createSignedUrl(x.path,3600)
        .then(r=>r.data?.signedUrl||'').catch(()=> ''));
      return signed.get(id);
    }
    function images(){
      host.querySelectorAll('[data-bp-img]').forEach(img=>{
        photoUrl(gallery[Number(img.dataset.bpImg)]).then(url=>{if(img.isConnected&&url)img.src=url;});
      });
    }
    function photoList(){
      gallery=photos||[];
      return (gallery.length?'<div class="bp-photos">'+gallery.map((x,i)=>
        '<button type="button" class="bp-pic" data-bp="shot" data-index="'+i+'" aria-pressed="'+p.shots.includes(x.id)+'" aria-label="'+escape(x.txt||'Photo')+'">'+photoMarkup(x,i)+'</button>').join('')+'</div>':'')
        +(photoLoading?'<p class="bp-status">Loading photos…</p>':'')
        +(photos===false?key('retry-photos','Retry loading photos'):'');
    }
    function paint(){
      const active=host.contains(document.activeElement)?document.activeElement:null;
      const focus=active?.dataset.bp;
      const index=active?.dataset.index, kind=active?.dataset.kind, text=active?.dataset.text;
      gallery=[];
      const continuer='<button type="button" class="k2 bq-paper-key tz-advance" data-bp="continue" aria-label="Continue with this Totehm element"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5h10l-5 8Z" transform="rotate(-90 8 8)"/></svg></button>';
      host.innerHTML='<div class="bp-content"><h2 class="visually-hidden" tabindex="-1">Choose what goes in</h2>'+boxHTML()+(selectPhotos?photoList():'')+
        '<p class="bp-status" role="status">'+escape(issue)+'</p><div class="bp-actions">'+continuer+'</div></div>';
      images();
      if(focus) [...host.querySelectorAll('[data-bp="'+focus+'"]:not(:disabled)')]
        .find(n=>n.dataset.index===index&&n.dataset.kind===kind&&n.dataset.text===text)?.focus({preventScroll:true});
    }
    function toggle(values,index,value){
      if(index>=0)values.splice(index,1);else values.push(value);
    }
    host.addEventListener('click', e=>{
      const b=e.target.closest('[data-bp]'); if(!b||!host.contains(b))return;
      const action=b.dataset.bp;
      if(action==='mini'){
        const {kind,text}=b.dataset,index=p.matter.findIndex(x=>x.kind===kind&&x.text===text);
        if(index<0&&p.matter.length>=60)return;
        toggle(p.matter,index,{kind,text});b.setAttribute('aria-pressed',String(index<0));changed();
      }else if(action==='shot'){
        const x=gallery[Number(b.dataset.index)];if(!x)return;
        const i=p.shots.indexOf(x.id);
        if(i<0&&p.shots.length>=MAX_PHOTOS){status('You can include up to 24 photos.');return;}
        toggle(p.shots,i,x.id);b.setAttribute('aria-pressed',String(i<0));status('');changed();
      }else if(action==='retry-box'){matter=null;loadBox();paint();}
      else if(action==='retry-photos'){photos=null;loadPhotos();paint();}
      else if(action==='continue'&&ready(p))proceed?.(p);
    },{signal});
    loadBox();if(selectPhotos) loadPhotos();paint();
    return {stop,focus:()=>host.querySelector('h2').focus({preventScroll:true}),status,photoUrl,
      selectedPhotos:()=> (photos||[]).filter(photo=>p.shots.includes(photo.id))};
  }
  return {draft,remember,read,ready,publicCopy,payload,editor,jpeg};
})();
/* ══ fin TOTEHMISATION JS ══ */
