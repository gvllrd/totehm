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
      if(p?.owner===owner&&p.id===id&&['box','media','spot'].includes(p.source))return p;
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
  async function upload(sb,owner,file,kind){
    const photo=await jpeg(file),id=crypto.randomUUID(),bucket='element-media';
    const path=owner+'/higher-projects/'+id+'.jpg';
    const {error}=await sb.storage.from(bucket).upload(path,photo,{contentType:'image/jpeg',upsert:false});
    if(error)throw error;
    return {id,kind,bucket,path,uploaded:true,txt:'Project photo'};
  }
  /* 01/12 — le RÔLE d'un bouton dit son dessin (les boutons du panneau de totehm.com, `tools/boutique_project.css`) :
     ce qui avance = `.take-primary`, les deux prises = `.cap-b` avec leurs icônes, le reste recule (du texte). */
  const ROLE={continue:'is-main',photos:'is-main',camera:'is-cap',library:'is-cap'};
  const ICONE={camera:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="4"/></svg>',
    library:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="M4 16l5-5 4 4 3-3 4 4"/></svg>'};
  const key=(action,label,extra='')=>'<button class="bp-key'+(ROLE[action]?' '+ROLE[action]:'')+'" type="button" data-bp="'+action+'" '+extra+'>'+(ICONE[action]||'')+label+'</button>';
  const photoMarkup=(x,i)=>'<span class="bp-image is-'+(x.kind==='spot'?'spot':'media')+'"><img alt="" data-bp-img="'+i+'"></span>';
  /* `start:'photos'` : le chantier d'une box rouvre sur ses photos — là où l'on touche [Continue] (le retour d'un atelier). */
  function editor(host,sb,p,{review=false,startUpload=false,start='',inlinePhotos=false,back,change,proceed,label,viewName=k=>k}={}){
    const events=new AbortController(),signal=events.signal, signed=new Map();
    let step=p.source==='box'?(start==='photos'?'photos':'box'):'photo',more=startUpload,busy=false,issue='',matter=null,photos=null,boxLoading=false,photoLoading=false;
    let gallery=[],renderedStep=null;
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
      if(!signal.aborted&&(inlinePhotos||step==='photos'))paint();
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
    function chooser(){
      if(!more)return key('pick-file',p.source==='box'?'+ Photo':p.primary?'Change photo':'+ Photo',busy?'disabled':'');
      return '<div class="bp-input-choices">'+
        key('camera','Take a photo',busy?'disabled':'')+key('library','Choose a photo',busy?'disabled':'')+
        '<input type="file" accept="image/*" capture="environment" data-bp-input="camera" hidden>'+
        '<input type="file" accept="image/*" data-bp-input="library" hidden></div>';
    }
    function confirmKey(){
      return proceed?key('continue',label?.()||'Continue',busy||!ready(p)?'disabled':''):'';
    }
    function images(){
      host.querySelectorAll('[data-bp-img]').forEach(img=>{
        const x=gallery[Number(img.dataset.bpImg)];
        if(!x?.path||!['element-media','moments'].includes(x.bucket))return;
        const id=x.bucket+'/'+x.path;
        if(!signed.has(id))signed.set(id,sb.storage.from(x.bucket).createSignedUrl(x.path,3600)
          .then(r=>r.data?.signedUrl||'').catch(()=> ''));
        signed.get(id).then(url=>{if(img.isConnected&&url)img.src=url;});
      });
    }
    function photoList(){
      gallery=[...p.uploads,...(photos||[])];
      return (gallery.length?'<div class="bp-photos">'+gallery.map((x,i)=>
        '<button type="button" class="bp-pic" data-bp="shot" data-index="'+i+'" aria-pressed="'+p.shots.includes(x.id)+'" aria-label="'+escape(x.txt||'Photo')+'">'+photoMarkup(x,i)+'</button>').join('')+'</div>':'')
        +(photoLoading?'<p class="bp-status">Loading photos…</p>':'')
        +(photos===false?key('retry-photos','Retry loading photos'):'')+chooser();
    }
    function paint(){
      const active=host.contains(document.activeElement)?document.activeElement:null;
      const focus=active?.dataset.bp;
      const index=active?.dataset.index, kind=active?.dataset.kind, text=active?.dataset.text;
      gallery=[];
      let title='',content='',actions='';
      if(step==='box'){
        title='Choose what goes in';
        content=boxHTML();
        if(inlinePhotos){
          content+=photoList();
          actions=confirmKey()+(back?key('back','Choose another element'):'');
        }else actions=(back?key('back','Back'):'')+key('photos',review?'Photos · '+p.shots.length:'Next · Photos');
      }else if(step==='photos'){
        title='Add photos';
        content=photoList();
        actions=key('box','Back to box')+confirmKey();
      }else{
        title=p.source==='spot'?'Your spot':'Your photo';
        if(p.primary){
          gallery=[p.primary];
          content='<figure class="bp-hero">'+photoMarkup(p.primary,0)
            +(p.primary.kind==='spot'&&!p.primary.uploaded?'<figcaption>'+escape(p.primary.txt)+'</figcaption>':'')+'</figure>';
        }
        if(p.primary?.uploaded&&p.source==='spot'){
          content+='<label class="bp-place-label">Place<input type="text" class="bp-place" maxlength="100" autocomplete="off" data-bp-place value="'+escape(p.primary.place)+'"></label>';
        }
        if(p.box)content+=key('include','Include the box','aria-pressed="'+p.includeBox+'"')+(p.includeBox?boxHTML():'');
        if(!p.primary||more||review)content+=chooser();
        actions=(back?key('back','Back'):'')+confirmKey();
      }
      host.innerHTML='<div class="bp-content'+(step!==renderedStep?' is-entering':'')+'"><h2 tabindex="-1">'+title+'</h2>'+content+
        '<p class="bp-status" role="status">'+escape(issue)+'</p><div class="bp-actions">'+actions+'</div></div>';
      renderedStep=step;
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
      }else if(action==='include'){
        p.includeBox=!p.includeBox;changed();loadBox();paint();
      }else if(action==='photos'){
        step='photos';loadPhotos();paint();host.querySelector('h2').focus({preventScroll:true});
      }else if(action==='box'){
        step='box';paint();host.querySelector('h2').focus({preventScroll:true});
      }else if(action==='retry-box'){matter=null;loadBox();paint();}
      else if(action==='retry-photos'){photos=null;loadPhotos();paint();}
      else if(action==='pick-file'){more=true;paint();host.querySelector('[data-bp="camera"]').focus();}
      else if(action==='camera'||action==='library'){host.querySelector('[data-bp-input="'+action+'"]').click();}
      else if(action==='back')back?.();
      else if(action==='continue'&&ready(p)&&!busy)proceed?.(p);
    },{signal});
    host.addEventListener('input',e=>{
      if(!e.target.matches('[data-bp-place]')||!p.primary)return;
      p.primary.place=e.target.value;
      const b=host.querySelector('[data-bp="continue"]');
      if(b)b.disabled=!ready(p)||busy;
      changed();
    },{signal});
    host.addEventListener('change',async e=>{
      if(!e.target.matches('[data-bp-input]')||!e.target.files?.length||busy)return;
      if(p.source==='box'&&(p.shots.length>=MAX_PHOTOS||p.uploads.length>=MAX_PHOTOS)){status('You can include up to 24 photos.');return;}
      const file=e.target.files[0];
      busy=true;issue='Adding your photo…';paint();changed();
      try{
        const x=await upload(sb,p.owner,file,p.source==='spot'?'spot':'media');
        if(signal.aborted)return;
        if(p.source==='box'){p.uploads.unshift(x);p.shots.unshift(x.id);}
        else{p.primary=x;p.box=null;p.includeBox=false;p.matter=[];}
        more=false;issue='';
      }catch(_){issue='Could not add this photo. Try another image.';}
      finally{
        busy=false;
        if(!signal.aborted){changed();paint();host.querySelector('[data-bp-place]')?.focus({preventScroll:true});}
      }
    },{signal});
    loadBox();if(inlinePhotos||step==='photos')loadPhotos();paint();
    return {stop,focus:()=>host.querySelector('h2').focus({preventScroll:true}),refresh:paint,status,busy:()=>busy};
  }
  return {draft,remember,read,ready,publicCopy,payload,editor};
})();
/* ══ fin TOTEHMISATION JS ══ */
