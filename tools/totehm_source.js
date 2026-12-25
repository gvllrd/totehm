/* ══ Élément de départ Totehmize ══ */
/* LA BOX DE DÉPART, sur totehm.space. La vue dit ce que la box devient : My Vision, abstraite et rêveuse, une œuvre (Artworks) ;
   My Story, une pièce de luxe (Luxury) ; My Grind, la vie de tous les jours, le streetwear de higher.boutique. Le TOTEHM s'ouvre
   donc sur la vue du mode ; les deux autres disent où elles mènent. La box choisie glisse dans son étui, avec ses mots liés, et les
   Spots et les médias du TOTEHM s'y lient. */
const TOTEHM_SOURCE=(()=>{
  const views={
    habits:['habit','#333366','Habits'],objectives:['objective','#36498c','Objectives'],repulsions:['repulsion','#743169','Repulsions'],
    stories:['story','#743169','My Story'],visions:['vision','#36498c','My Vision']
  };
  const HOME={artwork:'visions',luxury:'stories'},LETTER={vision:'v',story:'w'};
  const WORDS={habits:'how',objectives:'why',repulsions:'instead',stories:'learned from',visions:'sees'},TONE={objectives:'o',repulsions:'r',stories:'w',visions:'v'};
  const MAX=12;   // le serveur garde les douze photos les plus récentes d'une box
  const perKind=kind=>Object.keys(views).find(view=>views[view][0]===kind);
  /* La branche d'une box : le mode qui la reçoit, ou null pour le Grind. */
  const branch=kind=>Object.keys(HOME).find(mode=>views[HOME[mode]][0]===kind)||null;
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const boxHTML=(row,more='')=>{
    const view=perKind(row.kind)||'visions';
    return '<div class="dc-bx" style="--skin:'+views[view][1]+'"><div class="dc-vw">'+(perKind(row.kind)?views[view][2]:'')+'</div>'+TOTEHM_ELEMENT.render(row)+more+'</div>';
  };
  /* L'ÉTUI : la box y est glissée comme une feuille. Elle ne change pas ; c'est l'étui qui la tient. */
  const sheet=(row,items=[])=>'<div class="etui">'+boxHTML(row,TOTEHM_ELEMENT.selected(items))+'</div>';
  const day=at=>{const t=Date.parse(at);return Number.isFinite(t)?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(t):'';};

  function mount({sb,host,login,elsewhere=()=>{},changed=()=>{}}){
    const q=s=>host.querySelector(s);
    const paper=q('[data-source-paper]'),list=q('[data-source-list]'),edit=q('[data-source-editor]'),change=q('[data-source-change]');
    const note=q('[data-source-note]'),onward=q('[data-source-next]');
    let uid=null,rows=null,loading=null,project=null,view='',version=0,selectionVersion=0,own=null,owning=null,album=null,albumLoading=null;
    let slot='';const kept={},signed=new Map();   // une box par mode : passer d'Artworks à Luxury ne mélange rien
    const home=()=>HOME[slot];
    const picker=TOTEHM_VIEWS.mount(paper,{
      onUnfold(){if(!uid){login();return false;}return true;},
      /* Le TOTEHM déplié, la vue du mode s'avance d'elle-même. */
      onOpen(){view=home();load().then(paint);setTimeout(()=>{if(!paper.hidden&&picker.state().open)picker.set({open:true,view});},360);},
      onView(next){if(next!==home())away(next);view=home();picker.set({open:true,view});load().then(paint);}
    });
    host.style.setProperty('--perfo',getComputedStyle(paper).getPropertyValue('--perfo'));
    paper.addEventListener('click',e=>{if(e.target.closest('#bv-grind-toggle')){e.stopPropagation();away('habits');}},true);
    function away(next){elsewhere(branch(views[next][0]));}
    const quiet=(text,act)=>{const b=document.createElement('button');b.type='button';b.className='quiet';b.textContent=text;b.onclick=act;return b;};

    /* ── LES BOXES DE LA VUE ── */
    function paint(){
      if(!picker.state().open||!view||!uid||paper.hidden){list.replaceChildren();return;}
      if(!rows)return;
      const available=rows[view];
      list.replaceChildren(...available.map(row=>{
        const button=document.createElement('button');
        button.type='button';button.className='td-element bv-bx';
        button.dataset.tzKind=row.kind;button.dataset.tzRef=row.ref;
        button.innerHTML=boxHTML(row);
        button.onclick=()=>choose(row);
        return button;
      }));
      note.replaceChildren();
      if(!available.length){
        const add=document.createElement('a');add.className='quiet';add.href='https://www.totehm.com/totehm';add.textContent='Add it to my TOTEHM';
        note.append('Nothing saved in '+views[view][2]+' yet. ',add);
      }
    }
    async function load(refresh=false){
      if(!uid||(!refresh&&rows))return;
      if(loading&&!refresh)return loading;
      const run=++version;
      note.textContent='Opening your TOTEHM…';
      const promise=sb.rpc('my_totehm').then(({data,error})=>{
        if(run!==version)return;
        if(error){note.replaceChildren('Your TOTEHM could not be loaded. ',quiet('Try again',()=>load(true).then(()=>{const mine=kept[slot];return mine&&!project?preselect(mine.box,{remembered:mine}):paint();})));return;}
        rows=Object.fromEntries(Object.entries(views).map(([v,[kind]])=>{
          const seen=new Set(), items=Array.isArray(data?.[v])?data[v]:[];
          return [v,items.flatMap(item=>{
            const text=String(item.text||item.t||'').trim();
            const ref=kind==='habit'?text:String(item.id||'');
            if(!text||!ref||seen.has(ref))return [];
            seen.add(ref);return [{text,ref,kind,is:Array.isArray(item.is)&&item.is.length?item.is:item.i?[item.i]:[]}];
          })];
        }));
        note.textContent='';
      }).finally(()=>{if(run===version)loading=null;});
      loading=promise;
      return promise;
    }

    /* ── LES PHOTOS : celles de la box, puis tous les Spots et les médias du TOTEHM ── */
    const picked=x=>project.shots.includes(x.id)||project.links.some(l=>l.id===x.id);
    const count=()=>project.shots.length+project.links.length;
    const photo=x=>({id:String(x.id),kind:x.kind,bucket:x.bucket,path:x.path,txt:x.txt||'',at:x.at||''});
    function ownPhotos(refresh=false){
      if(owning&&!refresh)return owning;
      const p=project;
      const run=owning=sb.rpc('my_box_shots',{p_kind:p.box.kind,p_ref:p.box.ref}).then(({data,error})=>{
        if(error)throw error;
        const all=(Array.isArray(data)?data:[]).map(photo);
        if(project===p)own=all;
        return all;
      });
      run.catch(()=>{if(owning===run)owning=null;});
      return run;
    }
    function everyPhoto(){
      if(albumLoading)return albumLoading;
      const member=uid;
      const run=albumLoading=Promise.all([sb.rpc('my_spot_shots',{p_limit:120}),sb.rpc('element_media_list')]).then(([spots,media])=>{
        if(spots.error||media.error)throw spots.error||media.error;
        if(member!==uid)return [];
        return album=[
          ...(Array.isArray(spots.data)?spots.data:[]).filter(x=>x.path).map(x=>photo({...x,kind:'spot',bucket:'moments'})),
          ...(Array.isArray(media.data?.items)?media.data.items:[]).filter(x=>/^image\//.test(x.mime||'')).map(x=>photo({id:x.id,kind:'media',bucket:'element-media',path:x.path,txt:x.name,at:String(x.created_at||'').slice(0,10)}))];
      });
      run.catch(()=>{if(albumLoading===run)albumLoading=null;});
      return run;
    }
    function url(x){
      if(!x?.path||!['element-media','moments'].includes(x.bucket))return Promise.resolve('');
      const key=x.bucket+'/'+x.path;
      if(!signed.has(key))signed.set(key,sb.storage.from(x.bucket).createSignedUrl(x.path,3600).then(r=>r.data?.signedUrl||'').catch(()=>''));
      return signed.get(key);
    }
    /* Un Spot est rond, un média est perforé : les formes de totehm.com. L'image ne se charge qu'à l'écran. */
    const seen=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){seen.unobserve(e.target);url(e.target.photo).then(src=>{if(src)e.target.firstChild.src=src;});}},{rootMargin:'120px'});
    function picture(x){
      const el=document.createElement('span'),img=new Image();
      el.className='bp-image is-'+(x.kind==='spot'?'spot':'media');el.photo=x;img.alt='';el.append(img);seen.observe(el);
      return el;
    }
    const caption=x=>x.kind==='spot'?x.txt||'Spot':/^spot · /i.test(x.txt)?x.txt.slice(7):'';
    function strip(kind){
      const at=edit.querySelector('[data-lien="'+kind+'"]');if(!at)return;
      const row=at.querySelector('.lien-rang'),empty=at.querySelector('[data-empty]'),mine=(own||[]).filter(x=>x.kind===kind),known=new Set(mine.map(x=>x.id));
      const others=(album||[]).filter(x=>x.kind===kind&&!known.has(x.id));
      for(const x of others)known.add(x.id);
      const lost=project.links.filter(x=>x.kind===kind&&!known.has(x.id));   // un choix du brouillon reste visible, même si la liste ne le rend plus
      const all=[...mine,...lost,...others],waiting=(!own&&owning)||(!album&&albumLoading);
      row.replaceChildren(...[...row.querySelectorAll('.lien-add')],...all.map(x=>{
        const b=document.createElement('button'),name=document.createElement('small');
        b.type='button';b.className='lien';b.dataset.shot=x.id;b.setAttribute('aria-pressed',String(picked(x)));
        b.setAttribute('aria-label',[kind==='spot'?'Spot':'Photo',caption(x),day(x.at)].filter(Boolean).join(', '));
        name.textContent=caption(x);b.append(picture(x),name);
        b.onclick=()=>toggle(x,b);
        return b;
      }));
      empty.hidden=!!all.length;
      empty.textContent=waiting?'Loading…':kind==='spot'?'Your published Spots with a photo appear here.':'';
    }
    const say=text=>{const at=edit.querySelector('[data-lien-note]');if(at)at.textContent=text;};
    function toggle(x,b){
      const p=project,on=picked(x);
      if(!on&&count()>=MAX){say('A box carries up to '+MAX+' photos.');return;}
      if(on){p.shots=p.shots.filter(id=>id!==x.id);p.links=p.links.filter(l=>l.id!==x.id);}
      else if((own||[]).some(o=>o.id===x.id))p.shots.push(x.id);
      else p.links.push(photo(x));
      b.setAttribute('aria-pressed',String(!on));
      say(p.links.length?'What you link here is also saved in this box of your TOTEHM when you send.':'');
      changed();
    }
    /* Déposer une photo dans la box, comme sur totehm.com : le fichier dans mon dossier privé, puis son lien, revérifié par le serveur. */
    async function attach(blob,name,p=project){
      const member=uid,file=member+'/m-'+crypto.randomUUID()+'.jpg',jpeg=await HIGHER_PROJECT.jpeg(blob),store=sb.storage.from('element-media');
      const sent=await store.upload(file,jpeg,{contentType:'image/jpeg',upsert:false});
      if(sent.error)throw sent.error;
      const {data,error}=member===uid?await sb.rpc('element_media_add',{p_kind:LETTER[p.box.kind],p_ref:p.box.ref,p_path:file,p_mime:'image/jpeg',p_bytes:jpeg.size,p_name:name.slice(0,160)||null}):{error:new Error('member')};
      if(error||!data?.ok){await store.remove([file]).catch(()=>{});throw error||new Error(data?.why||'link');}
      const x=photo({id:data.id,kind:'media',bucket:'element-media',path:file,txt:name,at:new Date().toISOString().slice(0,10)});
      if(project===p&&own)own.unshift(x);
      albumLoading=null;
      return x;
    }
    async function add(file){
      const p=project;
      if(!file||!p)return;
      if(count()>=MAX){say('A box carries up to '+MAX+' photos.');return;}
      say('Adding your photo…');edit.querySelector('.lien-add').classList.add('is-reading');
      try{
        await ownPhotos();
        const x=await attach(file,'',p);
        p.shots.push(x.id);changed();
        if(project===p){strip('media');say('');}
      }catch(_){if(project===p)say('This photo could not be added. Choose a JPEG, PNG or WebP and try again.');}
      if(project===p)edit.querySelector('.lien-add')?.classList.remove('is-reading');
    }
    /* Avant l'envoi : ce qui vient d'ailleurs rejoint la box. Rend les photos que le serveur saura lire. */
    async function settle(){
      const p=project,member=uid,linked=p.links.length;
      for(const x of [...p.links]){
        const {data,error}=await sb.storage.from(x.bucket).download(x.path);
        if(error||!data)throw error||new Error('photo');
        const made=await attach(data,x.kind==='spot'?['Spot',x.txt,day(x.at)].filter(Boolean).join(' · '):x.txt,p);
        if(member!==uid)throw new Error('member');
        p.links=p.links.filter(l=>l!==x);p.shots.push(made.id);changed();
      }
      if(linked){const now=new Set((await ownPhotos(true)).map(x=>x.id));if(p.shots.some(id=>!now.has(id)))throw new Error('links');}
      return [...p.shots];
    }
    async function photos(){
      const p=project;
      let mine=own;
      if(p.shots.length&&!mine)mine=await ownPhotos().catch(()=>[]);
      return [...(mine||[]).filter(x=>p.shots.includes(x.id)),...p.links];
    }

    /* ── LA BOX CHOISIE ── */
    const ADD='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg>';
    async function compose(){
      const p=project;own=null;owning=null;
      const draw=matter=>{
        const groups=Object.entries(matter?.matter||{}).filter(([,xs])=>Array.isArray(xs)&&xs.length).map(([kind,xs])=>{
          const v=kind==='wisdom'?'stories':kind;
          return '<div class="dc-grp"><span class="grp-label">'+esc(WORDS[v]||v)+'</span>'+xs.map(x=>'<button type="button" class="dc-mi '+(TONE[v]||'')+'" data-word data-kind="'+esc(kind)+'" data-text="'+esc(x.text)+'" aria-pressed="'+p.matter.some(m=>m.kind===kind&&m.text===x.text)+'">'+esc(x.text)+'</button>').join('')+'</div>';
        }).join('');
        edit.querySelector('.etui').innerHTML=boxHTML({...p.box,text:matter?.text||p.box.text},groups);
        edit.querySelector('[data-words]').hidden=!groups;
      };
      edit.innerHTML='<div class="etui is-in"></div><p class="hint" data-words hidden>Tap the linked words you want to include.</p>'+
        '<div data-lien="spot" class="lien-part"><h3>Spots</h3><div class="lien-rang"></div><p class="hint" data-empty hidden></p></div>'+
        '<div data-lien="media" class="lien-part"><h3>Media</h3><div class="lien-rang"><label class="lien-add"><span class="k2 bq-paper-key">'+ADD+'</span><input type="file" accept="image/*" aria-label="Add a photo to this box"><small>Add</small></label></div><p class="hint" data-empty hidden></p></div>'+
        '<p class="tz-note" data-lien-note role="status"></p>';
      edit.querySelector('input[type=file]').onchange=e=>{const f=e.target.files[0];e.target.value='';add(f);};
      draw(null);
      const both=()=>{if(project===p&&edit.childElementCount){strip('spot');strip('media');}};
      const failed=()=>{if(project===p)edit.querySelector('[data-lien-note]').replaceChildren('Your Spots and media could not be loaded. ',quiet('Try again',()=>{say('');gather();}));};
      const gather=()=>{ownPhotos().then(both,failed);everyPhoto().then(both,failed);both();};
      gather();
      const {data,error}=await sb.rpc('my_box_matter',{p_kind:p.box.kind,p_ref:p.box.ref});
      if(project===p&&!error&&data?.text)draw(data);
    }
    edit.addEventListener('click',e=>{
      const b=e.target.closest('[data-word]');if(!b||!project)return;
      const {kind,text}=b.dataset,i=project.matter.findIndex(m=>m.kind===kind&&m.text===text);
      if(i<0&&project.matter.length>=60)return;
      if(i<0)project.matter.push({kind,text});else project.matter.splice(i,1);
      b.setAttribute('aria-pressed',String(i<0));changed();
    });
    function choose(row,{remembered=null,shot='',focus=true}={}){
      if(!uid)return;
      selectionVersion++;
      const current=project?.owner===uid&&project.box.ref===row.ref&&project.box.kind===row.kind;
      if(!current)project=remembered?{...remembered,box:row,links:[...remembered.links||[]]}:{...HIGHER_PROJECT.draft(uid,'box',row),links:[]};
      if(shot&&!project.shots.includes(shot))project.shots.push(shot);
      view=perKind(row.kind);
      picker.set({view});
      paper.hidden=true;change.hidden=edit.hidden=false;change.textContent='Change box';onward.hidden=false;
      list.replaceChildren();note.textContent='';
      compose();
      kept[slot]=project;changed();
      if(focus)host.focus({preventScroll:true});
    }
    change.onclick=()=>{
      if(!paper.hidden){
        paper.hidden=true;edit.hidden=onward.hidden=false;list.replaceChildren();note.textContent='';
        change.textContent='Change box';
        return;
      }
      paper.hidden=false;edit.hidden=onward.hidden=true;change.textContent='Keep this box';
      picker.set({view});
      paper.querySelector('#tz-totem').click();
    };
    async function preselect(want,options){
      if(!want||!uid)return false;
      const member=uid,run=selectionVersion;
      await load();
      if(member!==uid||run!==selectionVersion||!rows)return false;
      const row=branch(want.kind)===slot&&rows?.[perKind(want.kind)]?.find(item=>item.ref===String(want.ref));
      if(!row){note.textContent='The previous box is unavailable. Choose another.';return false;}
      choose(row,{...options,focus:false});return true;
    }
    /* Le jeton d'un lien de totehm.com : rend la box qu'il porte, sans la choisir. */
    async function redeem(token){
      if(!uid)return null;
      const member=uid,run=selectionVersion;
      const {data,error}=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(token)
        ?await sb.rpc('totehmization_redeem',{p_token:token}):{data:null};
      if(uid!==member)return null;
      if(!error){
        const url=new URL(location.href);
        url.searchParams.delete('request');history.replaceState(history.state,'',url.pathname+url.search+url.hash);
      }
      if(run!==selectionVersion)return null;
      return data?.kind&&data?.ref?{kind:data.kind,ref:data.ref}:null;
    }
    /* Le chantier nu : aucune box choisie, le TOTEHM replié. */
    function clear(){
      selectionVersion++;project=null;own=owning=null;view='';edit.replaceChildren();edit.hidden=onward.hidden=true;
      note.textContent='';list.replaceChildren();paper.hidden=false;change.hidden=true;picker.set();
    }
    function reset(){
      version++;rows=loading=album=albumLoading=null;signed.clear();for(const key of Object.keys(kept))delete kept[key];clear();
    }
    function swap(next){
      if(slot===next)return;
      slot=next;paper.dataset.home=home();clear();
      const mine=kept[next];
      if(mine&&mine.owner===uid)choose(mine.box,{remembered:mine,focus:false});
    }
    /* La demande est partie : sa box est rendue, l'autre mode garde la sienne. */
    function release(key=slot){delete kept[key];if(key===slot)clear();changed();}
    async function restore(saved){
      if(!uid)return;
      for(const [key,p] of Object.entries(saved||{}))if(p?.box&&p.owner===uid&&!kept[key]&&branch(p.box.kind)===key)kept[key]={...p,links:p.links||[],uploads:[]};
      const mine=kept[slot];
      if(mine&&!project&&!await preselect(mine.box,{remembered:mine})&&rows&&!project)delete kept[slot];   // un réseau muet ne coûte pas la box
    }
    const snapshot=()=>JSON.parse(JSON.stringify(kept));
    function user(member){
      if(uid!==member)reset();
      uid=member;
    }
    return {user,load,preselect,redeem,reset,swap,release,restore,snapshot,sheet,picture,selection:()=>project&&{project,photos,settle}};
  }
  return {mount,branch};
})();
/* ══ fin Élément de départ Totehmize ══ */
