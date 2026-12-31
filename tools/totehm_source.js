/* ══ Élément de départ Totehmize ══ */
/* LA BOX DE DÉPART, sur totehm.space. Un mode, une vue : My Vision, abstraite et rêveuse, devient une œuvre (Artworks) ; My Story, une
   pièce de luxe (Luxury). Le TOTEHM s'ouvre sur cette vue-là et sur aucune autre. On y choisit une box, ou on l'écrit ici, sans passer
   par le TOTEHM : une feuille vierge glisse dans l'étui. Elle reste dans le brouillon et ne rejoint le TOTEHM, privée, qu'à l'envoi ou
   avec sa première photo. Les mots liés, les Spots et les médias du TOTEHM se lient à la box.
   Un objet (Object) part de l'une ou de l'autre : sa Story dit d'où il vient, sa Vision où il va. `lean` les échange, et la Card a ses
   propres photos : ici, seulement les mots. */
const TOTEHM_SOURCE=(()=>{
  const views={
    habits:['habit','#333366','Actions'],objectives:['objective','#36498c','Objectives'],repulsions:['repulsion','#743169','Repulsions'],
    stories:['story','#743169','My Story'],visions:['vision','#36498c','My Vision']
  };
  const HOME={artwork:'visions',luxury:'stories'},BOTH=['stories','visions'],LETTER={vision:'v',story:'w'};
  const WORDS={habits:'how',objectives:'why',repulsions:'instead',stories:'learned from',visions:'sees'},TONE={objectives:'o',repulsions:'r',stories:'w',visions:'v'};
  const MAX=12,LONG=300;   // le serveur garde les douze photos les plus récentes d'une box, et les 300 premiers signes de ses mots
  const MAKE={vision:'vision_create',story:'story_create'},AMEND={vision:'vision_rename',story:'story_rename'};
  const NOUN={vision:'Vision',story:'Story'},ASKS={vision:'What do you see that no one sees yet?',story:'What made you who you are?'};
  const ASKS_OBJECT={vision:'Where do you see it go?',story:'What did you live with it?'};
  const bare=value=>String(value??'').replace(/\s+/g,' ').trim();
  const perKind=kind=>Object.keys(views).find(view=>views[view][0]===kind);
  /* La branche d'une box : le mode qui la reçoit, ou null pour le Grind. */
  const branch=kind=>Object.keys(HOME).find(mode=>views[HOME[mode]][0]===kind)||null;
  const fits=(kind,mode)=>mode==='object'?BOTH.includes(perKind(kind)):branch(kind)===mode;
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const boxHTML=(row,more='')=>{
    const view=perKind(row.kind)||'visions';
    return '<div class="dc-bx" style="--skin:'+views[view][1]+'"><div class="dc-vw">'+(perKind(row.kind)?views[view][2]:'')+'</div>'+TOTEHM_ELEMENT.render(row)+more+'</div>';
  };
  /* L'ÉTUI : la box y est glissée comme une feuille. Elle ne change pas ; c'est l'étui qui la tient. */
  const sheet=(row,items=[])=>'<div class="etui">'+boxHTML(row,TOTEHM_ELEMENT.selected(items))+'</div>';
  const day=at=>{const t=Date.parse(at);return Number.isFinite(t)?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(t):'';};

  function mount({sb,host,login,changed=()=>{},enough=()=>false}){
    const q=s=>host.querySelector(s);
    const paper=q('[data-source-paper]'),blank=q('[data-source-blank]'),list=q('[data-source-list]'),edit=q('[data-source-editor]'),change=q('[data-source-change]');
    const note=q('[data-source-note]'),onward=q('[data-source-next]');
    let uid=null,rows=null,loading=null,project=null,view='',version=0,selectionVersion=0,own=null,owning=null,album=null,albumLoading=null;
    let slot='';const kept={},words={},signed=new Map();   // une box par mode : passer d'Artworks à Luxury ne mélange rien
    let tell=()=>{},lean='stories';
    const object=()=>slot==='object',home=()=>object()?lean:HOME[slot],asks=kind=>(object()?ASKS_OBJECT:ASKS)[kind];
    /* La flèche qui continue : une box choisie, ou ce qui en tient lieu (`enough` : la voix d'un objet). */
    const go=(on=!!project&&!edit.hidden)=>{onward.hidden=!(on||enough());};
    const picker=TOTEHM_VIEWS.mount(paper,{
      onUnfold(){if(!uid){login();return false;}return true;},
      /* Le TOTEHM se déplie sur la vue du mode, à sa place ; le clavier l'y suit. */
      onOpen(){view=home();load().then(paint);setTimeout(()=>{
        if(paper.hidden||!picker.state().open)return;
        const held=document.activeElement;picker.set({open:true,view});if(held===document.body||paper.contains(held))q('[data-bv-view='+view+']').focus({preventScroll:true});
      },360);},
      onView(){view=home();picker.set({open:true,view});load().then(paint);}
    });
    host.style.setProperty('--perfo',getComputedStyle(paper).getPropertyValue('--perfo'));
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
      note.textContent=available.length?'':'Nothing saved in '+views[view][2]+' yet. Write the first one here.';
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
      if(!written(p)){say('Write a few words first, then add your photo.');return;}
      if(count()>=MAX){say('A box carries up to '+MAX+' photos.');return;}
      say('Adding your photo…');edit.querySelector('.lien-add').classList.add('is-reading');
      try{
        await ensure(p);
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
      await ensure(p);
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

    /* ── ÉCRIRE ICI : la feuille vierge pose sa question, ou garde les mots déjà écrits ── */
    const written=p=>!p.written||bare(p.box.text).length>1;
    function invite(){
      if(!slot)return;
      const kind=views[home()][0],said=bare(words[slot]);
      blank.hidden=paper.hidden;blank.classList.toggle('is-said',!!said);
      blank.innerHTML=boxHTML({kind,text:said||asks(kind)});
      blank.setAttribute('aria-label',said?'Your words: '+said:'Write your '+NOUN[kind]);
    }
    blank.onclick=()=>{
      selectionVersion++;
      project={...HIGHER_PROJECT.draft(uid,'box',{text:words[slot]||'',ref:'',kind:views[home()][0],is:[]}),links:[],written:true};
      show();edit.querySelector('textarea').focus({preventScroll:true});
    };
    function page(p,sleeve){
      const kind=p.box.kind,field=document.createElement('textarea'),fate=edit.querySelector('[data-fate]');
      sleeve.innerHTML=boxHTML({...p.box,text:''});
      Object.assign(field,{className:'nm',rows:1,maxLength:LONG,placeholder:asks(kind),value:p.box.text,enterKeyHint:'done'});
      field.setAttribute('aria-label','Your '+NOUN[kind]);
      sleeve.querySelector('.nm').replaceWith(field);
      const grow=()=>{if(CSS.supports('field-sizing','content')||!field.scrollHeight)return;field.style.height='auto';field.style.height=field.scrollHeight+'px';};
      tell=()=>{
        const left=LONG-field.value.length,at=views[perKind(kind)][2];
        const line=left<=40?left+' characters left.':p.box.ref?'It is now in '+at+' in your TOTEHM, private.':
          object()?'It stays here until your Card is made. It then joins '+at+' in your TOTEHM, private.':
          uid?'It stays here until you send. It then joins '+at+' in your TOTEHM, private.':'It stays here until you send. Connect to link your Spots and photos to it.';
        if(fate.textContent!==line)fate.textContent=line;
      };
      field.oninput=()=>{p.box.text=words[slot]=field.value;grow();tell();changed();};
      field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();field.blur();}};
      field.onblur=()=>{const text=bare(field.value);if(text!==field.value){p.box.text=words[slot]=field.value=text;grow();tell();changed();}};
      new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))grow();}).observe(field);
      grow();tell();
    }
    /* La box écrite ici rejoint le TOTEHM quand il le faut. Les mêmes mots y sont déjà ? C'est cette box-là : un envoi repris n'en crée
       jamais deux. Retouchée ensuite, seule celle qui est née ici change. */
    async function ensure(p){
      if(!p.written)return;
      const member=uid,{kind,ref}=p.box,text=bare(p.box.text);
      if(ref&&p.said===text)return;
      if(ref){
        const {error}=await sb.rpc(AMEND[kind],{p_id:ref,p_text:text});
        if(error)throw error;
        p.said=text;return;
      }
      await load(true);
      if(member!==uid)throw new Error('member');
      if(!rows)throw new Error('box');
      const same=rows[perKind(kind)].find(row=>bare(row.text)===text);
      if(same){
        Object.assign(p.box,same);delete p.written;delete words[slot];
        if(project===p&&!edit.hidden)compose();
      }else{
        const {data,error}=await sb.rpc(MAKE[kind],{p_text:text});
        if(error||!data)throw error||new Error('box');
        if(member!==uid)throw new Error('member');
        Object.assign(p.box,{text,ref:String(data)});p.said=text;rows=null;
        if(project===p)tell();
      }
      changed();
    }

    /* ── LA BOX CHOISIE ── */
    const ADD='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg>';
    async function compose(){
      const p=project;own=p.box.ref?null:[];owning=null;tell=()=>{};
      const draw=matter=>{
        const groups=object()?'':Object.entries(matter?.matter||{}).filter(([,xs])=>Array.isArray(xs)&&xs.length).map(([kind,xs])=>{
          const v=WORDS[kind]?kind:'stories';   // la base garde un ancien nom de Story
          return '<div class="dc-grp" data-more><span class="grp-label">'+esc(WORDS[v]||v)+'</span>'+xs.map(x=>'<button type="button" class="dc-mi '+(TONE[v]||'')+'" data-word data-kind="'+esc(kind)+'" data-text="'+esc(x.text)+'" aria-pressed="'+p.matter.some(m=>m.kind===kind&&m.text===x.text)+'">'+esc(x.text)+'</button>').join('')+'</div>';
        }).join('');
        edit.querySelector('.etui').innerHTML=boxHTML({...p.box,text:matter?.text||p.box.text},groups);
        edit.querySelector('[data-words]').hidden=!groups;
      };
      edit.innerHTML='<div class="etui is-in"></div>'+(p.written?'<p class="hint" data-fate role="status"></p>':'<p class="hint" data-words data-more hidden>Tap the linked words you want to include.</p>')+
        '<div data-liens data-more></div><p class="tz-note" data-lien-note role="status"></p>';
      if(p.written)page(p,edit.querySelector('.etui'));else draw(null);
      if(uid&&!object())liens();
      if(p.written)return;
      const {data,error}=await sb.rpc('my_box_matter',{p_kind:p.box.kind,p_ref:p.box.ref});
      if(project===p&&!error&&data?.text)draw(data);
    }
    /* Les Spots et les médias du TOTEHM : dès que le membre est là. */
    function liens(){
      const p=project;
      edit.querySelector('[data-liens]').innerHTML='<div data-lien="spot" class="lien-part"><h3>Spots</h3><div class="lien-rang"></div><p class="hint" data-empty hidden></p></div>'+
        '<div data-lien="media" class="lien-part"><h3>Media</h3><div class="lien-rang"><label class="lien-add"><span class="k2 bq-paper-key">'+ADD+'</span><input type="file" accept="image/*" aria-label="Add a photo to this box"><small>Add</small></label></div><p class="hint" data-empty hidden></p></div>';
      edit.querySelector('input[type=file]').onchange=e=>{const f=e.target.files[0];e.target.value='';add(f);};
      const both=()=>{if(project===p&&edit.querySelector('[data-lien]')){strip('spot');strip('media');}};
      const failed=()=>{if(project===p)edit.querySelector('[data-lien-note]').replaceChildren('Your Spots and media could not be loaded. ',quiet('Try again',()=>{say('');gather();}));};
      const gather=()=>{if(p.box.ref)ownPhotos().then(both,failed);everyPhoto().then(both,failed);both();};
      gather();
    }
    edit.addEventListener('click',e=>{
      const b=e.target.closest('[data-word]');if(!b||!project)return;
      const {kind,text}=b.dataset,i=project.matter.findIndex(m=>m.kind===kind&&m.text===text);
      if(i<0&&project.matter.length>=60)return;
      if(i<0)project.matter.push({kind,text});else project.matter.splice(i,1);
      b.setAttribute('aria-pressed',String(i<0));changed();
    });
    function choose(row,{remembered=null,shot='',focus=true}={}){
      if(!uid&&!remembered?.written)return;
      selectionVersion++;
      const current=project?.owner===uid&&project.box.ref===row.ref&&project.box.kind===row.kind;
      if(!current)project=remembered?{...remembered,box:row,links:[...remembered.links||[]]}:{...HIGHER_PROJECT.draft(uid,'box',row),links:[]};
      if(shot&&!project.shots.includes(shot))project.shots.push(shot);
      if(project.written)words[slot]=project.box.text;
      show();
      if(focus)host.focus({preventScroll:true});
    }
    function show(){
      view=perKind(project.box.kind);
      picker.set({view});
      paper.hidden=blank.hidden=true;change.hidden=edit.hidden=false;change.textContent='Change box';go();
      if(object())lean=paper.dataset.home=view;
      list.replaceChildren();note.textContent='';
      compose();
      kept[slot]=project;changed();
    }
    change.onclick=()=>{
      if(!paper.hidden){
        paper.hidden=blank.hidden=true;edit.hidden=false;list.replaceChildren();note.textContent='';
        if(object())lean=paper.dataset.home=perKind(project.box.kind);
        go();change.textContent='Change box';changed();
        return;
      }
      if(!written(project)){release();return;}   // une feuille restée blanche ne se garde pas
      paper.hidden=false;edit.hidden=true;go();change.textContent='Keep this box';
      picker.set({view});invite();changed();
      if(uid)paper.querySelector('#tz-totem').click();
    };
    async function preselect(want,options){
      if(!want||!uid)return false;
      const member=uid,run=selectionVersion;
      await load();
      if(member!==uid||run!==selectionVersion||!rows)return false;
      const row=fits(want.kind,slot)&&rows?.[perKind(want.kind)]?.find(item=>item.ref===String(want.ref));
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
      selectionVersion++;project=null;own=owning=null;view='';tell=()=>{};edit.replaceChildren();edit.hidden=true;go();
      note.textContent='';list.replaceChildren();paper.hidden=false;change.hidden=true;picker.set();invite();
    }
    function reset(){
      version++;rows=loading=album=albumLoading=null;signed.clear();for(const all of [kept,words])for(const key of Object.keys(all))delete all[key];clear();
    }
    function swap(next){
      if(slot===next)return;
      slot=next;const mine=kept[next];
      if(object()&&mine)lean=perKind(mine.box.kind);
      paper.dataset.home=home();clear();
      if(mine&&(mine.owner||null)===uid)choose(mine.box,{remembered:mine,focus:false});
    }
    /* Un objet : sa Story, ou sa Vision. Les mots déjà écrits ici changent de vue ; une box du TOTEHM garde la sienne. */
    const fixed=()=>object()&&!!project&&!edit.hidden&&(!project.written||!!project.box.ref);
    function turn(next){
      if(!object()||lean===next||!BOTH.includes(next)||fixed())return;
      lean=paper.dataset.home=next;
      if(project&&!edit.hidden){project.box.kind=views[next][0];show();return;}
      if(picker.state().open){view=next;picker.set({open:true,view});load().then(paint);}else picker.set();
      note.textContent='';invite();changed();
    }
    /* La demande est partie : sa box est rendue, l'autre mode garde la sienne. */
    function release(key=slot){delete kept[key];delete words[key];if(key===slot)clear();changed();}
    /* Avant de savoir qui est là, seule revient une box écrite ici sans être connecté ; celles d'un membre attendent son retour. */
    async function restore(saved){
      for(const [key,p] of Object.entries(saved||{}))if(p?.box&&(p.owner||null)===uid&&(uid||p.written)&&!kept[key]&&fits(p.box.kind,key))kept[key]={...p,links:p.links||[],uploads:[]};
      const mine=kept[slot];
      if(!mine||project)return;
      if(mine.written)choose(mine.box,{remembered:mine,focus:false});
      else if(!await preselect(mine.box,{remembered:mine})&&rows&&!project)delete kept[slot];   // un réseau muet ne coûte pas la box
    }
    const snapshot=()=>JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(kept).filter(([,p])=>written(p)))));
    function user(member){
      if(uid===member)return;
      if(uid||!Object.keys(kept).length){reset();uid=member;return;}
      uid=member;   // écrite avant la connexion, la box suit son auteur ; rien ne bouge sous sa plume
      for(const p of Object.values(kept))p.owner=uid;
      tell();if(project&&!object())liens();
    }
    return {user,load,preselect,redeem,reset,swap,release,restore,snapshot,sheet,picture,turn,fixed,onward:()=>go(),lean:()=>lean,open:()=>!!project&&!edit.hidden,chosen:()=>!!project,selection:()=>project&&written(project)?{project,photos,settle}:null};
  }
  return {mount,branch,fits};
})();
/* ══ fin Élément de départ Totehmize ══ */
