/* OBJECT, LE TROISIÈME MODE DE TOTEHM.SPACE (Wah, 31/12 : « on a 3 modes : Customisation on luxury, Artworks, Object Certification » ;
   « il faudrait les informations de l'objet dont tu dois configurer le questionnaire » ; « possibilité d'ajouter une note vocal et des
   vidéos »). Un objet que le membre possède : il le montre, lui rend sa Story (d'où il vient) ou sa Vision (où il va), écrite ou dite,
   puis son intention et sa musique. Il en sort une TOTEHM Card, plein écran (`totehm-card.js`), qui se compose sous ses yeux.
   Tout membre fait la sienne. La TOTEHM Certification s'y ajoute avec le TOTEHM Paper : elle dit qui raconte et quand, jamais que la
   maison a fabriqué l'objet. Même interface que `TOTEHM_ORDER.mount`, mêmes pièces (`TOTEHM_ORDER.kit`), mêmes huit étapes.
   `edit(card)` rouvre une Card : on y ajoute plus tard une voix, un film, un lieu. Certifiée, elle garde son nom et se scelle de nouveau.
   Le serveur (`totehm_card_save`) fait foi ; les fichiers vont dans le dossier privé du membre (`totehm-cards`). */
globalThis.TOTEHM_OBJECT=(()=>{
  /* Chaque objet, et son mot dans une phrase. */
  const ONE={Watch:'watch',Bag:'bag',Clothing:'garment',Shoes:'shoes',Jewel:'jewel',Instrument:'instrument',Vehicle:'vehicle',Trophy:'trophy',Book:'book',Camera:'camera',Artwork:'artwork',Other:'object'};
  const ADD='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg>',ALONE='Only me',ALL='Anyone with its name';
  const BUCKET='totehm-cards',FILM=25*1048576,FILMS={'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'};
  /* Sans Paper, trois photos ; avec lui, neuf fichiers dont trois films : les plafonds de `totehm_card_save`. */
  const FREE=3,MOST=9,REELS=3;
  /* UNE PHOTO est refaite ici, en JPEG de 2000 px au plus : tous les téléphones l'ouvrent, et elle ne dit plus où elle a été prise. */
  async function photo(file){
    const src=URL.createObjectURL(file),img=new Image();img.src=src;
    try{
      await img.decode();
      const k=Math.min(1,2000/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(img.naturalWidth*k));canvas.height=Math.max(1,Math.round(img.naturalHeight*k));
      const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.86));
      if(!blob)throw new Error('image');
      return {file:blob,width:canvas.width,height:canvas.height,type:'image',key:crypto.randomUUID()+'.jpg'};
    }finally{URL.revokeObjectURL(src);}
  }
  /* UN FILM part tel quel, sauf le lieu qu'un téléphone écrit dedans : ses chiffres deviennent des zéros. */
  async function film(file){
    const type=FILMS[file.type]?file.type:({mov:'video/quicktime',mp4:'video/mp4',m4v:'video/mp4',webm:'video/webm'})[file.name?.split('.').pop().toLowerCase()];
    if(!type)throw new Error('film');
    if(file.size>FILM)throw new Error('size');
    const bytes=new Uint8Array(await file.arrayBuffer());
    for(const m of new TextDecoder('latin1').decode(bytes).matchAll(/[+-]\d{2}\.\d{3,8}[+-]\d{3}\.\d{3,8}(?:[+-]\d{1,5}(?:\.\d{1,5})?)?\//g))
      for(let i=m.index;i<m.index+m[0].length;i++)if(bytes[i]>47&&bytes[i]<58)bytes[i]=48;
    const blob=new Blob([bytes],{type}),src=URL.createObjectURL(blob),v=document.createElement('video');
    try{
      v.muted=true;v.preload='metadata';
      await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(new Error('film'));v.src=src;v.load();});
      if(!v.videoWidth)throw new Error('film');
      return {file:blob,width:v.videoWidth,height:v.videoHeight,type:'video',key:crypto.randomUUID()+'.'+FILMS[type]};
    }finally{v.removeAttribute('src');URL.revokeObjectURL(src);}
  }

  function mount({sb,kit,plan,path,source,vault,login,go,changed=()=>{},onSuccess,onRequests,author=()=>({}),talk,side}){
    const {SOIN,PAPER_PAGE,epoch,esc,engravable,say,line,tiles,within}=kit,{INT}=TCARD;
    const P=Object.fromEntries(path.filter(step=>step!=='element').map(step=>[step,plan.querySelector('[data-pos="'+step+'"] [data-order="object"]')]));
    const blank=()=>({media:[],voice:null,shown:ALONE});
    let data=blank(),uid,busy=false,pending=0,revision=0,paper=null,cards=null,shut=false,sounds=null;
    const files=new Map();   // clé du fichier (« voice » pour la voix) → {file, src, type, saved…}
    /* Un fichier déjà dans une Card reste sur le serveur : son adresse se signe quand on le montre, et il ne part que si la Card change. */
    const links=new Map(),kept=path=>{const l=links.get(path);if(l&&Date.now()-l.at<3e6)return l.url;
      const url=sb.storage.from(BUCKET).createSignedUrl(path,3600).then(r=>r.data?.signedUrl||'').catch(()=>'').then(u=>{if(!u)links.delete(path);return u;});links.set(path,{url,at:Date.now()});return url;};
    const from=f=>f?.src||(f?.kept?()=>kept(f.saved):''),hold=(path,type,as)=>{const key=String(path).split('/').pop();files.set(as||key,{key,type,saved:path,kept:true,src:''});return key;};
    const editing=()=>!!(data.id||data.request);
    const text=key=>String(data[key]??'').trim(),touch=()=>changed('object'),detailed=()=>plan.classList.contains('is-detailed');
    const one=()=>ONE[data.what]||'object',vision=()=>view()==='vision';
    const view=()=>{const s=source.selection();return s?s.project.box.kind:source.lean()==='visions'?'vision':'story';};
    const title=()=>(text('title')||[text('maker')||'My',text('model')||one()].join(' ')).slice(0,80);
    const oath=(key,words,more='')=>`<button type="button" class="jure" role="checkbox" aria-checked="false" data-oui="${key}"><i aria-hidden="true"></i><span>${words}${more&&`<small>${more}</small>`}</span></button>`;

    P.piece.innerHTML=`<h2>Which object?</h2><p class="hint">One you own, with something to say.</p>
      ${tiles('what','Object','object',Object.keys(ONE))}${line('title','What do you call it?',80)}`;
    P.photo.innerHTML=`<h2>Show it</h2>${SOIN}
      <div class="snap" data-slot="object"><button type="button" class="snap-view" data-camera aria-label="Take a photo of it">${TOTEHM_ART.camera}<b>Take its photo</b><span data-vue></span></button>
        <div class="snap-acts"><button type="button" data-gallery>Import from gallery</button><button type="button" data-remove hidden>Remove</button></div>
        <input type="file" accept="image/*" capture="environment" hidden><input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" hidden></div>
      <div data-more data-dit hidden>${line('caption','A few words on this one',120)}<button type="button" class="quiet" data-first>Make it the first photo</button></div>
      <div class="lien-part" data-suite hidden><div class="lien-rang" data-rang role="group" aria-label="Its photos and films"></div></div>
      <p class="tz-note" data-photo-note role="status"></p>`;
    P.direction.innerHTML=`<h2>Its intention</h2><div class="une-carte" data-card></div>
      <div class="tiles is-swatch is-int" data-tiles="intention" role="group" aria-label="Intention">${Object.entries(INT).map(([id,[name,colour]])=>`<button type="button" class="tile" data-value="${id}" aria-pressed="false" style="--light:${colour}"><span>${name}</span></button>`).join('')}</div>
      <h2>Its music</h2><p class="hint" data-from></p>${line('music','Paste its link',300)}
      <div class="un-air" data-air hidden>${line('track','Title',120)}${line('by','Artist',120)}<div data-lecteur></div><button type="button" class="quiet" data-listen>Listen</button></div>`;
    P.taste.innerHTML=`<h2 data-exact></h2>${SOIN}<p class="hint">Nothing here is required.</p>${line('maker','Made by',120)}${line('year','Year',40)}
      <div data-more>${line('model','Model',120)}${line('material','Material',120)}${line('size','Size',120)}${line('number','Serial number',120)}<p class="hint">Others never read more than its last three characters.</p></div>`;
    P.artist.innerHTML=`<h2 data-where></h2>${SOIN}<p class="hint">One place is enough, or none.</p>${line('place','A place',120)}<div data-more>${line('day','The day',120)}${line('people','With whom',120)}</div>`;
    P.name.innerHTML=`<h2>Give it its name</h2><label class="nom"><svg viewBox="0 0 440 200" aria-hidden="true"><path d="${TCARD.paper(440,200,14,[60,140,220,300,380],[70,130])}"/></svg>
        <span><b data-epoch></b><input data-key="signature" name="signature" aria-label="Its name" maxlength="14" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></span></label>
      <p class="tz-note" data-available role="status"></p><p class="hint" data-adresse></p>`;
    P.review.innerHTML=`<form novalidate><h2>Your TOTEHM Card</h2>${SOIN}<div class="une-carte is-grande" data-card></div><p class="hint">Tap it to open it full screen.</p><div class="atelier-report" data-more></div>
      <h2>Who sees it?</h2>${tiles('shown','Who sees it','',[ALONE,ALL],{cls:'is-pair'})}${oath('exhibitions','Open to exhibitions','TOTEHM may ask you to show it. Nothing leaves without your yes.')}
      <div class="due" data-due><a href="${PAPER_PAGE}?for=object" aria-label="TOTEHM Paper">${TOTEHM_ART.paper()}</a><p></p></div>
      ${oath('mine','<span data-serment></span>')}
      <p class="tz-note" data-right role="status"></p>
      <button type="submit" class="cta">Make its TOTEHM Card</button><button type="button" class="quiet" data-see-requests hidden>Open My TOTEHM Cards</button>
      <output class="tz-note" role="status" aria-live="polite"></output></form>`;
    new IntersectionObserver(([e])=>{if(e.isIntersecting)e.target.classList.add('is-seen');},{threshold:.35}).observe(P.review.querySelector('[data-due]'));
    const panels=Object.values(P),all=selector=>panels.flatMap(p=>[...p.querySelectorAll(selector)]),input=key=>all('[data-key="'+key+'"]')[0];
    const form=P.review.querySelector('form'),cta=form.querySelector('[type=submit]'),note=form.querySelector('output'),report=form.querySelector('.atelier-report');

    /* ── L'ÉCRAN DIT CE QUE `data` CONTIENT ── */
    const growing=el=>{if(CSS.supports('field-sizing','content'))return;el.style.height='auto';el.style.height=el.scrollHeight+'px';};
    function paint(){
      for(const group of all('[data-tiles]')){
        const picked=data[group.dataset.tiles];group.classList.toggle('is-answered',!!picked);
        for(const b of group.children){const on=b.dataset.value===picked;b.classList.toggle('is-on',on);b.setAttribute('aria-pressed',String(on));}
      }
      for(const el of all('[data-key]')){
        const v=el.dataset.key==='caption'?seen()?.text??'':data[el.dataset.key]??'';
        if(document.activeElement!==el&&el.value!==String(v))el.value=v;
        if(el.matches('textarea'))growing(el);
      }
      for(const b of all('[data-oui]'))b.setAttribute('aria-checked',String(!!data[b.dataset.oui]));
      P.review.querySelector('[data-oui=exhibitions]').hidden=data.shown!==ALL&&!detailed();
      P.taste.querySelector('[data-exact]').textContent='Your '+one()+', exactly';
      P.artist.querySelector('[data-where]').textContent=vision()?'Where is it going?':'Where has it been?';
      P.review.querySelector('[data-serment]').textContent='Certify it: it is mine, and this is its true '+(vision()?'Vision.':'Story.');
      const m=text('music')&&MUSIQUE.lire(text('music'));P.direction.querySelector('[data-air]').hidden=!m;
      P.direction.querySelector('[data-from]').textContent=data.tuned?'From your TOTEHM.':'Spotify, YouTube or SoundCloud. It plays behind your '+(vision()?'Vision.':'Story.');
      if(!m||player.dataset.of!==m.url)silence();
    }

    /* ── LA CARTE : la même que tout le monde ouvrira, composée ici. ── */
    const heard=()=>!data.voice?null:{seconds:data.voice.seconds,src:data.voice.path?()=>signed(data.voice.path):from(files.get('voice'))};
    const signed=path=>sb.storage.from('element-media').createSignedUrl(path,3600).then(r=>r.data?.signedUrl||'');
    const words=()=>{const t=String(source.selection()?.project.box.text||'').trim();return MICRO.auto(t)?'':t;};
    const tune=()=>{const m=MUSIQUE.lire(text('music'));return m?{url:m.url,title:text('track'),artist:text('by')}:null;};
    function record(){
      const v=view(),me=author(),name=text('signature')||engravable(title());
      return {name:name?prefix()+name:'',kind:data.kind||'object',intention:data.intention||'',view:v,words:words(),title:title(),year:text('year'),owner:me.name||'',ownerUrl:me.url||'',voice:heard(),music:tune(),
        media:data.media.map(m=>({type:m.type,src:from(files.get(m.key)),alt:m.text||title(),text:m.text||''})),facts:TCARD.factsOf(data,v),drawing:TOTEHM_ART.draw('object',data.what||'Other'),
        certified:data.sealed||paper&&data.mine?{text:'Certified by its owner, with the TOTEHM Paper.'}:null,note:editing()?'A preview. Its Card has not changed yet.':'A preview. Nothing has been sent.'};
    }
    function pose(step){
      const host=P[step].querySelector('[data-card]'),card=TCARD.face(record(),{label:'Open your TOTEHM Card, full screen'});
      card.onclick=()=>{silence();quiet();TCARD.open(record(),card);};host.replaceChildren(card);colour(card);
    }
    /* Sans intention, le papier est noir et l'objet sans couleur. On en choisit une : la même carte la prend, et l'objet revient à la vie. */
    function colour(card=P.direction.querySelector('.tcf')){
      const int=INT[data.intention];if(!card)return;
      card.classList.toggle('is-made',!int);card.style.setProperty('--int',int?int[1]:'#16161a');card.querySelector('.tcf-top i').textContent=int?int[0]:'';
    }

    /* ── SES PHOTOS ET SES FILMS : un viseur montre celui qu'on regarde, la rangée les tient tous. ── */
    const snap=P.photo.querySelector('.snap'),eye=snap.querySelector('.snap-view'),shot=eye.querySelector('[data-vue]'),ask=eye.querySelector('b'),row=P.photo.querySelector('[data-rang]'),tell=P.photo.querySelector('[data-photo-note]');
    const [camera,gallery]=snap.querySelectorAll('input');let looking='';
    const seen=()=>data.media.find(m=>m.key===looking)||data.media[0];
    const picture=(m,big)=>{const f=files.get(m.key),el=document.createElement(m.type==='video'?'video':'img'),end=m.type==='video'&&!big?'#t=.1':'';if(m.type==='video'){el.muted=el.loop=el.playsInline=true;el.preload='metadata';if(big)el.autoplay=true;}else el.alt='';
      if(f?.src)el.src=f.src+end;else if(f?.kept)kept(f.saved).then(src=>{if(src)el.src=src+end;});return el;};
    const more=document.createElement('label');more.className='lien-add';
    more.innerHTML='<span class="k2 bq-paper-key">'+ADD+'</span><input type="file" multiple accept="image/*,video/mp4,video/quicktime,video/webm" aria-label="Add photos or films"><small>Add</small>';
    function show(){
      const now=seen();looking=now?.key||'';
      snap.classList.toggle('has-photo',!!now);ask.hidden=!!now;shot.replaceChildren(...(now?[picture(now,true)]:[]));
      snap.querySelector('[data-remove]').hidden=!now;snap.querySelector('[data-gallery]').textContent=now?'Replace from gallery':'Import from gallery';
      eye.setAttribute('aria-label',!now?'Take a photo of it':now.type==='video'?'Play or pause this film':'Retake this photo');
      const n=data.media.length,many=n>1;
      P.photo.querySelector('[data-suite]').hidden=!n;P.photo.querySelector('[data-dit]').hidden=!n;P.photo.querySelector('[data-first]').hidden=!many||now===data.media[0]||now?.type==='video';
      more.hidden=n>=MOST;more.querySelector('small').textContent=many?'Add':'Photo or film';
      row.replaceChildren(more,...(many?data.media:[]).map((m,i)=>{
        const b=document.createElement('button'),frame=document.createElement('span');b.type='button';b.className='lien';b.dataset.media=m.key;b.setAttribute('aria-current',String(m===now));
        b.setAttribute('aria-label',(m.type==='video'?'Film ':'Photo ')+(i+1)+(m.text?', '+m.text:''));frame.className='bp-image is-media';frame.append(picture(m));b.append(frame);return b;
      }));
      paint();
    }
    /* `at` : la place à prendre (une photo refaite) ; sans elle, le fichier s'ajoute. */
    async function add(list,at=-1){
      const version=revision;let said='';pending++;snap.classList.add('is-reading');more.classList.add('is-reading');tell.textContent=list.length>1?'Preparing your files…':'One moment…';
      for(const file of list){
        const moving=/^video\//.test(file.type)||/\.(mov|mp4|m4v|webm)$/i.test(file.name||'');
        if(at<0&&data.media.length>=MOST){said='Nine at most. Remove one to add another.';break;}
        if(moving&&!data.media.some(m=>m.type!=='video')){said='Its photo first, then its films.';continue;}
        if(moving&&data.media.filter(m=>m.type==='video').length>=REELS){said='Three films at most.';continue;}
        try{
          const made=await within(moving?film(file):photo(file),30000);if(version!==revision)return;
          made.src=URL.createObjectURL(made.file);files.set(made.key,made);vault?.put('object','m-'+made.key,made);
          const item={key:made.key,type:made.type,text:''};
          if(at>=0){const old=data.media[at];item.text=old?.text||'';data.media.splice(at,1,item);drop(old);}else data.media.push(item);
          looking=made.key;
        }catch(error){if(version!==revision)return;said=moving?error?.message==='size'?'This film is over 25 MB. Choose a shorter one.':'This film cannot be opened here. Choose an MP4.':'This photo cannot be opened. Choose a JPEG, PNG or WebP.';}
      }
      pending--;snap.classList.remove('is-reading');more.classList.remove('is-reading');show();
      tell.textContent=said;if(!said)allowed();touch();
    }
    function drop(m){if(!m)return;const f=files.get(m.key);if(f?.src)URL.revokeObjectURL(f.src);files.delete(m.key);vault?.del('object','m-'+m.key);if(f?.saved&&!f.kept)sb.storage.from(BUCKET).remove([f.saved]);}
    /* Ce que le Paper ouvre se dit ici, avant l'envoi. */
    const beyond=()=>paper===false&&(data.media.some(m=>m.type==='video')?'Films come with the TOTEHM Paper.':data.media.length>FREE?'Three photos without the TOTEHM Paper. Nine with it, and films.':'')||'';
    function allowed(){
      const why=beyond();tell.replaceChildren(why);
      if(why){const a=document.createElement('a');a.className='quiet';a.href=PAPER_PAGE+'?for=object';a.textContent='Discover the TOTEHM Paper';tell.append(document.createElement('br'),a);}
    }
    eye.onclick=()=>{const v=shot.querySelector('video');if(!v)camera.click();else if(v.paused)v.play();else v.pause();};
    snap.querySelector('[data-gallery]').onclick=()=>gallery.click();
    snap.querySelector('[data-remove]').onclick=()=>{
      const now=seen(),i=data.media.indexOf(now);data.media.splice(i,1);drop(now);
      /* La première est toujours une photo : c'est l'objet. */
      const first=data.media.findIndex(m=>m.type!=='video');if(first>0)data.media.unshift(...data.media.splice(first,1));
      looking=data.media[Math.min(i,data.media.length-1)]?.key||'';show();allowed();touch();eye.focus({preventScroll:true});
    };
    P.photo.querySelector('[data-first]').onclick=()=>{const now=seen();data.media.splice(data.media.indexOf(now),1);data.media.unshift(now);show();touch();};
    for(const el of [camera,gallery])el.onchange=()=>{const list=[...el.files];el.value='';if(list.length)add(list.slice(0,1),data.media.length?data.media.indexOf(seen()):-1);};
    more.querySelector('input').onchange=e=>{const list=[...e.target.files];e.target.value='';if(list.length)add(list);};
    row.addEventListener('click',e=>{const b=e.target.closest('[data-media]');if(b){looking=b.dataset.media;show();row.querySelector('[aria-current=true]')?.focus({preventScroll:true});}});

    /* ── SA VOIX, à la place des mots ou avec eux : celle qu'on dit ici, ou celle de la box choisie. ── */
    const sound=new Audio();let take=null,taking=false,run=0,echoed='',mute='',drawn='';sound.preload='none';
    const quiet=()=>{if(!sound.paused)sound.pause();};
    const strip=(cls,left,action,label,end='')=>'<span class="voix'+cls+'"><button type="button" class="voix-k" data-voix="'+action+'" aria-label="'+label+'">'+MICRO.ICO+'</button><span class="voix-t" aria-hidden="true">'+MICRO.trous(0)+'</span><span class="voix-d"'+(cls?' role="timer"':'')+'>'+left+'</span>'+end+'</span>';
    function voices(){
      if(taking)return;
      const v=data.voice,state=JSON.stringify([v,mute,source.chosen()]);side.hidden=source.fixed();side.setAttribute('aria-checked',String(source.lean()==='visions'));
      if(state===drawn)return;   // on écrit, on écoute : la rangée ne se redessine que si elle change
      drawn=state;
      talk.innerHTML=(v?strip('',v.seconds?MICRO.duree(v.seconds):'','joue','Play the voice'+(v.seconds?', '+MICRO.duree(v.seconds):''),'<button type="button" class="voix-x" data-voix="ote" aria-label="Remove this voice">&times;</button>')
        :MICRO.peut()?'<button type="button" class="quiet" data-voix="dire">'+(source.chosen()?'Say it too':'Say it instead')+'</button>':'')+(mute?'<p class="tz-note" role="status">'+mute+'</p>':'');
    }
    async function speak(){
      if(taking)return;
      taking=true;mute=drawn='';quiet();talk.innerHTML=strip(' is-rec','0:00','fin','Stop and keep my voice');
      const bar=talk.querySelector('.voix-t'),clock=talk.querySelector('.voix-d'),n=++run,ended=()=>{taking=false;take=null;voices();source.onward();touch();};
      try{
        const got=await MICRO.ecoute({niveau:v=>MICRO.onde(bar,v),temps:s=>{const d=MICRO.duree(s);if(clock.textContent!==d)clock.textContent=d;},
          fini(file,_,seconds){if(n!==run)return;if(file)keep(file,seconds);else mute='Nothing heard. Try again.';ended();}});
        if(n!==run||!taking)return got.jeter();
        take=got;source.onward();
      }catch(e){if(n!==run)return;mute=e?.name==='NotFoundError'?'No microphone here.':'Allow the microphone, then try again.';ended();}
    }
    function keep(file,seconds){
      forget();const f={file,src:URL.createObjectURL(file),type:'audio',seconds,key:crypto.randomUUID()+'.'+(MICRO.FIN[file.type]||'weba')};
      files.set('voice',f);vault?.put('object','voice',f);data.voice={key:f.key,seconds};delete sound.dataset.of;
    }
    function forget(){const f=files.get('voice');quiet();if(f){URL.revokeObjectURL(f.src);files.delete('voice');vault?.del('object','voice');if(f.saved&&!f.kept)sb.storage.from(BUCKET).remove([f.saved]);}data.voice=null;}
    function hush(){run++;take?.jeter();take=null;taking=false;quiet();}
    async function listen(){
      const v=data.voice,of=v?.path||v?.key;if(!v)return;
      if(!sound.paused)return sound.pause();
      if(sound.dataset.of!==of){
        sound.dataset.of=of;
        const f=v.path?null:files.get('voice');
        if(v.path||f?.kept){sound.src=MICRO.MUET;sound.play().catch(()=>{});const src=await (v.path?signed(v.path):kept(f.saved));if(sound.dataset.of!==of||data.voice!==v)return;if(!src){delete sound.dataset.of;mute='This voice could not be played.';voices();return;}sound.src=src;}
        else sound.src=f?.src||'';
      }
      sound.play().catch(e=>{if(e?.name==='AbortError')return;delete sound.dataset.of;mute='This voice could not be played.';voices();});
    }
    function follow(){
      const bar=talk.querySelector('.voix:not(.is-rec)');if(!bar||!sound.src||sound.src===MICRO.MUET)return;
      const T=isFinite(sound.duration)&&sound.duration>0?sound.duration:data.voice?.seconds||0,on=!sound.paused,part=T&&!sound.ended?Math.min(1,sound.currentTime/T):0,left=sound.ended||!sound.currentTime?data.voice?.seconds:sound.currentTime;
      bar.classList.toggle('is-joue',on);bar.querySelector('.voix-k').setAttribute('aria-label',on?'Pause':'Play the voice');
      bar.querySelectorAll('.voix-t i').forEach((i,n)=>i.classList.toggle('on',n<Math.round(part*MICRO.TROUS)));bar.querySelector('.voix-d').textContent=left?MICRO.duree(left):'';
    }
    for(const e of ['play','pause','timeupdate','ended'])sound.addEventListener(e,follow);
    talk.addEventListener('click',e=>{
      const act=e.target.closest('[data-voix]')?.dataset.voix;
      if(act==='dire')speak();else if(act==='fin')take?.fin();else if(act==='joue')listen();
      else if(act==='ote'){data.silent=data.voice?.ref||'';forget();mute='';voices();source.onward();touch();}
    });
    side.onclick=()=>{source.turn(source.lean()==='visions'?'stories':'visions');heed();touch();};
    /* La box choisie apporte sa voix et son intention ; une autre box reprend les siennes. */
    async function heed(){
      const box=source.selection()?.project.box,ref=box?.ref?String(box.ref):'',is=(box?.is||[]).find(i=>INT[i]);
      if(data.voice?.path&&data.voice.ref!==ref){quiet();data.voice=null;}
      if(!data.intention||data.given){if(is){data.intention=is;data.given=true;}else if(data.given){delete data.intention;delete data.given;}attune();}
      voices();source.onward();paint();
      if(!uid||!ref||data.voice||taking||data.silent===ref||echoed===ref)return;
      echoed=ref;const {data:got}=await sb.rpc('element_media_list',{p_kind:box.kind==='vision'?'v':'w',p_ref:ref}),now=source.selection()?.project.box;
      const m=(Array.isArray(got?.items)?got.items:[]).find(x=>/^audio\//.test(x?.mime||'')&&x.path);
      if(!m||data.voice||taking||String(now?.ref||'')!==ref)return;
      data.voice={path:m.path,ref,seconds:MICRO.secondes(m.name)||MICRO.secondes(box.text)};voices();source.onward();touch();
    }

    /* ── SA MUSIQUE : celle que le TOTEHM donne à cette intention, tant que le membre n'en colle pas une autre. ── */
    const player=P.direction.querySelector('[data-lecteur]'),listenKey=P.direction.querySelector('[data-listen]');let naming='';
    function silence(){if(!player.firstChild)return;player.replaceChildren();delete player.dataset.of;listenKey.textContent='Listen';}
    listenKey.onclick=()=>{
      if(player.firstChild)return silence();
      const m=MUSIQUE.lire(text('music'));if(!m)return;
      quiet();player.innerHTML=MUSIQUE.hote(m.url,'Its music');MUSIQUE.monter(player);player.dataset.of=m.url;listenKey.textContent='Stop';
    };
    function attune(){
      if(data.tuned===false)return;   // le membre a choisi : sa musique, ou le silence
      const s=sounds?.[data.intention],m=s?.url&&MUSIQUE.lire(s.url);
      if(m){if(data.music!==m.url)Object.assign(data,{music:m.url,track:String(s.kind||'').slice(0,120),by:'',tuned:true});named();}
      else if(data.tuned){for(const k of ['music','track','by','tuned'])delete data[k];}
    }
    /* Le titre et l'artiste, demandés à la plateforme de la musique ; sans réponse, le membre les écrit. */
    const OEMBED={Spotify:'https://open.spotify.com/oembed?url=',YouTube:'https://www.youtube.com/oembed?format=json&url=',SoundCloud:'https://soundcloud.com/oembed?format=json&url='};
    async function named(){
      const m=MUSIQUE.lire(text('music'));if(!m||naming===m.url)return;
      naming=m.url;
      try{
        const r=await fetch(OEMBED[m.platform]+encodeURIComponent(m.url),{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)}),d=r.ok?await r.json():{};
        if(MUSIQUE.lire(text('music'))?.url!==m.url)return;
        const by=String(d.author_name||'').slice(0,120),name=String(d.title||'').replace(by?' by '+by:/$^/,'').slice(0,120);
        if(name&&!text('track'))data.track=name;if(by&&!text('by'))data.by=by;
        paint();touch();
      }catch(_){}
    }

    /* ── SON NOM ── */
    const stage=P.name.querySelector('.nom'),available=P.name.querySelector('[data-available]'),ruler=document.createElement('canvas').getContext('2d');
    let checked=null,timer=0,signing=0,base='',rank=1;
    /* Une Card qu'on rouvre garde son nom, époque comprise. Certifiée, ou gravé sur une pièce faite ici, il ne change plus. */
    const same=()=>!!data.named&&text('signature')===data.named.split('.').slice(1).join('.'),prefix=()=>same()?data.named.split('.')[0]+'.':epoch(),fixed=()=>!!data.named&&(!!data.sealed||(data.kind||'object')!=='object');
    const answer=(message,ok=false)=>{available.classList.toggle('ok',ok);available.textContent=message;P.name.querySelector('[data-adresse]').textContent=ok?'It opens its Card: totehm.space/'+prefix()+text('signature'):'';};
    function fit(){
      const raw=text('signature');ruler.font='400 100px Quantico,sans-serif';
      const wide=ruler.measureText(prefix()+raw).width/100+.12,size=Math.min(40,(stage.clientWidth||340)*.8/wide);
      stage.style.setProperty('--corps',size.toFixed(1)+'px');input('signature').style.width=(raw?ruler.measureText(raw).width/100+.1:.3)+'em';
    }
    function sign(){
      P.name.querySelector('[data-epoch]').textContent=prefix();fit();
      const raw=text('signature'),now=++signing;checked=null;clearTimeout(timer);input('signature').readOnly=fixed();
      if(same()){checked=true;return answer(fixed()?data.sealed?'Its name is sealed with it.':'Its name is engraved on the piece.':'It keeps its name.',true);}
      if(raw.length<2)return answer(raw?'At least 2 characters.':'Write the name of your '+one()+'.');
      answer('Checking…');
      timer=setTimeout(async()=>{
        const {data:free,error}=await sb.rpc('name_available',{candidate:epoch()+raw});if(now!==signing)return;
        checked=error?null:free===true;
        if(checked===false&&raw===data.proposed&&rank<9){rank++;data.signature=data.proposed=numbered();paint();sign();return;}
        answer(error?'This name could not be checked. Try again.':checked?epoch()+raw+' is available.':'This name is already taken.',checked===true);touch();
      },380);
    }
    const numbered=()=>rank===1?base:base.slice(0,14-String(rank).length).replace(/-+$/,'')+rank;
    function propose(){
      const now=text('signature'),next=engravable(text('title')||text('model')||title());
      if(!next||now&&(now!==data.proposed||next===base))return;
      base=next;rank=1;data.signature=data.proposed=base;paint();sign();touch();
    }
    new ResizeObserver(fit).observe(stage);document.fonts?.load('400 20px Quantico').then(fit,()=>{});

    /* ── LES GESTES ── */
    for(const root of panels){
      root.addEventListener('click',e=>{
        const b=e.target.closest('[data-tiles] [data-value]'),yes=e.target.closest('[data-oui]');
        if(yes){data[yes.dataset.oui]=!data[yes.dataset.oui];if(yes.dataset.oui==='mine')pose('review');paint();touch();return;}
        if(!b)return;
        const key=b.closest('[data-tiles]').dataset.tiles;
        data[key]=b.dataset.value;
        if(key==='intention'){delete data.given;attune();colour();}
        paint();touch();
        if(key==='what'&&b.dataset.value==='Other'&&!text('title'))input('title').focus({preventScroll:true});
      });
      root.addEventListener('input',e=>{
        const el=e.target,key=el.dataset.key;if(!key)return;
        if(key==='signature')el.value=el.value.toLowerCase().replace(/^\d+\./,'').replace(/[^a-z0-9_-]/g,'');
        if(key==='caption'){const now=seen();if(now)now.text=el.value;}else data[key]=el.value;
        if(key==='signature')sign();
        if(key==='music'){data.tuned=false;const m=MUSIQUE.lire(el.value);if(m){if(naming&&naming!==m.url)data.track=data.by='';named();}}
        paint();touch();
      });
      root.addEventListener('keydown',e=>{
        if(e.key!=='Enter'||!e.target.matches('input,textarea'))return;
        e.preventDefault();e.target.blur();
        if(e.target.dataset.key==='signature')plan.querySelector('[data-pos=name] .tz-advance').click();
      });
    }

    /* ── CE QU'IL MANQUE, étape par étape ── */
    function validate(step,sending=false){
      if(step==='piece')return !data.what?'Choose your object.':data.what==='Other'&&text('title').length<2?'Say what it is.':text('title').length===1?'At least 2 characters.':'';
      if(step==='photo')return pending?'One moment, your photo is almost ready.':!data.media.length?'Show it. One photo is enough.':beyond()?(data.media.some(m=>m.type==='video')?'Remove the film':'Keep three photos')+', or continue with your TOTEHM Paper.':'';
      if(step==='element'){if(take&&take.secondes()>=.6){take.fin();return '';}return source.selection()||data.voice?'':source.chosen()?'Write a few words first, or say them.':'Write its '+(vision()?'Vision':'Story')+', or say it.';}
      if(step==='direction')return !INT[data.intention]?'Choose its intention.':text('music')&&!MUSIQUE.lire(text('music'))?'Paste a link from Spotify, YouTube or SoundCloud.':'';
      if(step==='name')return !/^[a-z0-9_-]{2,14}$/.test(text('signature'))?'Use 2 to 14 letters, numbers, underscores or hyphens.':
        checked===true||sending&&checked===null?'':checked===false?'This name is already taken.':'Checking this name. One moment.';
      return '';
    }

    /* ── LE RÉCAPITULATIF ── */
    let rightsRun=0;
    /* Ce que le membre peut faire, dit par le serveur ; sans réponse, rien n'est affirmé. */
    async function rights(){
      const due=form.querySelector('[data-due]'),right=form.querySelector('[data-right]'),n=++rightsRun,see=form.querySelector('[data-see-requests]');
      const set=(state,words='')=>{due.dataset.due=state;right.textContent=words;cta.hidden=shut||full();cta.textContent=!uid?'Connect and make its Card':data.id?'Save its TOTEHM Card':'Make its TOTEHM Card';see.hidden=!full();
        form.querySelector('[data-oui=mine]').hidden=state!=='owned'||!!data.sealed;
        due.lastElementChild.textContent=data.sealed?'It is certified. What you change here is sealed with today’s date.':state==='owned'?'Your TOTEHM Paper certifies it: who tells this '+(vision()?'Vision':'Story')+', and when.':'The signed TOTEHM Paper adds the TOTEHM Certification: who tells this '+(vision()?'Vision':'Story')+', and when. It opens films too. €500, once and for good.';};
      const full=()=>!data.id&&!!cards&&cards.length>=(paper?100:FREE);
      if(uid===undefined){set('wait');cta.hidden=true;return;}   // la session n'est pas encore lue
      if(!uid){paper=null;cards=null;shut=false;set('guest','Connect to make your Card. Your answers stay here.');return;}
      const {data:mine,error}=await sb.rpc('totehm_card_mine');if(n!==rightsRun)return;
      const before=paper;shut=error?.code==='PGRST202';
      if(shut)set('missing','TOTEHM Cards open soon. Your answers stay here.');
      else if(error||!mine)set('unknown','Your TOTEHM Paper could not be checked. Your Card can still be made.');
      else{paper=mine.paper===true;cards=Array.isArray(mine.cards)?mine.cards:[];set(paper?'owned':'missing',full()?paper?'A hundred Cards already. Remove one to make another.':'Three Cards already. The TOTEHM Paper opens a hundred.':'');}
      if(before!==paper){pose('review');allowed();}
    }
    function review(){
      const cell=(step,label,rows,main,art='')=>{
        const c=document.createElement('div'),v=document.createElement('div'),b=document.createElement('button');c.className='tz-slot is-wide';c.dataset.slot=step;v.className='tz-review-value';b.type='button';b.className='tz-review-edit';b.setAttribute('aria-label','Edit '+label);b.onclick=()=>go(step);
        c.innerHTML=(art?'<i class="slot-art">'+art+'</i>':'')+'<span class="tz-review-label">'+label+'</span>';
        if(main)v.append(main);for(const [name,value] of rows||[]){if(!value)continue;const p=document.createElement('p'),h=document.createElement('span');p.className='spec-row';h.textContent=name;p.append(h,value);v.append(p);}
        if(!v.childNodes.length){v.classList.add('is-empty');v.textContent='Left open';}
        c.append(v,b);report.append(c);return v;
      };
      const s=source.selection(),v=view(),facts=Object.fromEntries(TCARD.factsOf(data,v)),of=list=>list.map(k=>[k,facts[k]]),n=data.media.filter(m=>m.type!=='video').length,reels=data.media.length-n;
      report.replaceChildren();
      cell('piece','Object',null,title(),TOTEHM_ART.draw('object',data.what));
      cell('photo','Photos and films',null,[n&&n+(n>1?' photos':' photo'),reels&&reels+(reels>1?' films':' film')].filter(Boolean).join(', '));
      const box=cell('element',v==='vision'?'Its Vision':'Its Story',null,s||!data.voice?'':'Said, '+MICRO.duree(data.voice.seconds));if(s){box.classList.remove('is-empty');box.innerHTML=source.sheet(s.project.box,[]);}
      const t=tune();cell('direction','Its intention',[['Music',t&&([t.title,t.artist].filter(Boolean).join(', ')||'Linked')]],INT[data.intention]?.[0]||'');
      cell('taste','What it is',of(['Made by','Model','Year','Material','Size','Serial number']));cell('artist',v==='vision'?'Where it goes':'Where it has been',[...of([v==='vision'?'Where it goes':'Where it has been']).map(([,x])=>['Place',x]),...of(['The day','With'])]);
      cell('name','Its name',null,text('signature')?prefix()+text('signature'):'').classList.add('tz-review-name');
      report.toggleAttribute('data-more',!editing());   // une Card qu'on rouvre montre d'emblée ce qui se change
      note.replaceChildren();paint();pose('review');rights();
    }
    form.querySelector('[data-see-requests]').onclick=()=>onRequests?.();
    function fail(message,step){note.textContent=message;note.scrollIntoView({block:'nearest'});if(step)go(step,message);}

    /* ── L'ENVOI : chaque fichier une fois, la Card ensuite, sa certification à la fin. Jamais de fausse confirmation. ── */
    async function deposit(f){
      const file=uid+'/'+f.key;
      if(f.saved!==file){
        const {error}=await sb.storage.from(BUCKET).upload(file,f.file,{contentType:f.file.type});
        if(error&&!/exist|duplicate/i.test(String(error.message||error.error||'')))throw error;
        f.saved=file;
      }
      return file;
    }
    /* La voix d'une box reste dans la box ; la Card en garde sa copie. */
    async function spoken(){
      if(!data.voice.path)return files.get('voice');
      const old=files.get('voice');if(old?.from===data.voice.path)return old;
      const {data:file,error}=await sb.storage.from('element-media').download(data.voice.path);if(error||!file)throw error||new Error('voice');
      const type=file.type.split(';')[0],f={file:new Blob([file],{type}),from:data.voice.path,type:'audio',key:crypto.randomUUID()+'.'+(MICRO.FIN[type]||'m4a')};
      files.set('voice',f);return f;
    }
    const FAULT={signin:['Connect again, then make your Card.'],name_taken:['This name is already taken.','name'],bad_name:['Choose another name.','name'],title_required:['Name your object.','piece'],intention_required:['Choose its intention.','direction'],
      box_required:['Write its Story or its Vision, or say it.','element'],words_long:['Its words are too long for a Card.','element'],invalid_media:['One file did not arrive whole. Add it again.','photo'],photo_required:['Show it. One photo is enough.','photo'],
      name_sealed:['Its name is sealed. It cannot change.','name'],not_found:['This Card could not be found. Open My TOTEHM Cards.'],already:['This piece already has its Card. Open My TOTEHM Cards.'],
      invalid_music:['Paste a link from Spotify, YouTube or SoundCloud.','direction'],paper_required:['Films, and more than three photos, come with the TOTEHM Paper.','photo'],too_many:['Nine photos and films at most, three of them films.','photo'],full:['Your Cards are full. Remove one, then try again.']};
    form.onsubmit=async e=>{
      e.preventDefault();if(busy)return;
      if(!uid){login();return;}
      for(const step of path){const message=validate(step,true);if(message)return fail(message,step);}
      const member=uid,version=revision,valid=()=>uid===member&&version===revision,name=text('signature'),full=prefix()+name,certify=paper===true&&!!data.mine&&!data.sealed,edited=!!data.id,was=data.was;
      busy=cta.disabled=true;plan.setAttribute('aria-busy','true');note.textContent='Checking its name…';
      const done=async card=>{
        let certified=!!card.certified;
        if(certify&&!certified&&card.id){note.textContent='Certifying it…';const {data:sealed}=await sb.rpc('totehm_card_certify',{p_id:card.id,p_mine:true});if(sealed?.certified){card=sealed;certified=true;}}
        if(!valid())return;
        /* Ce que la Card ne montre plus quitte le dossier du membre, maintenant que la Card le sait. */
        const now=new Set([...card.media||[],card.voice].map(x=>x?.path)),gone=(was?.files||[]).filter(x=>!now.has(x));
        if(gone.length)sb.storage.from(BUCKET).remove(gone);
        clear(true);onSuccess({card,certified,wanted:certify,written,edited});
      };
      let asked=false,written=false,sent=null;
      try{
        const free=same()?{data:true}:await sb.rpc('name_available',{candidate:full});if(!valid())return;
        if(free.error)throw free.error;
        if(free.data!==true){checked=false;answer('This name is already taken.');fail('This name is already taken.','name');return;}
        const media=[];
        for(const [i,m] of data.media.entries()){
          note.textContent=m.type==='video'?'Sending your film…':'Sending your photo'+(data.media.length>1?', '+(i+1)+' of '+data.media.length:'')+'…';
          media.push({path:await deposit(files.get(m.key)),text:m.text||''});if(!valid())return;
        }
        let voice=null;
        if(data.voice){note.textContent='Sending your voice…';voice={path:await deposit(await spoken()),seconds:String(Math.min(999,Math.round(data.voice.seconds||0)))};if(!valid())return;}
        /* Des mots que la Card portait déjà restent les siens : rien ne s'écrit de nouveau dans le TOTEHM. */
        const s=source.selection(),said=words(),told=!!was&&!!s&&!s.project.box.ref&&said===was.words;let ref=told?was.ref:null;written=!!s&&!s.project.box.ref&&!told;
        if(s&&!told){note.textContent='Keeping its '+(vision()?'Vision':'Story')+' in your TOTEHM…';await within(s.settle(),90000);if(!valid())return;ref=s.project.box.ref?String(s.project.box.ref):null;}
        note.textContent='Making your Card…';asked=true;
        const facts=Object.fromEntries(['what','maker','model','year','material','size','number','place','day','people'].map(k=>[k,text(k)]).filter(([,v])=>v));
        sent={...(data.id&&{id:data.id}),...(data.request&&{request:data.request}),name,title:title(),intention:data.intention,view:view(),box_ref:ref,words:said||null,voice,music:tune(),media,facts,shown:data.shown===ALL,exhibitions:!!data.exhibitions};
        const {data:made,error}=await sb.rpc('totehm_card_save',{p_card:sent});
        if(!valid())return;
        if(error)throw error;
        if(made?.id)return await done(made);
        fail(...(FAULT[made?.error]||['Your Card was not made. Check your answers and try again.']));if(made?.error==='paper_required'||made?.error==='full')rights();
      }catch(error){
        if(!valid())return;
        if(!asked)return fail(error?.message==='links'?'Too many photos for this box. Remove one and try again.':'Nothing was sent. Check your connection and try again.');
        if(error?.code==='PGRST202')return rights();
        /* La réponse s'est perdue : on relit mes Cards avant de dire quoi que ce soit. */
        note.textContent='Confirming your Card…';
        const {data:mine,error:lost}=await sb.rpc('totehm_card_mine');if(!valid())return;
        const alike=c=>!edited||c.title===sent.title&&c.intention===sent.intention&&(c.words||null)===sent.words&&!!c.voice===!!sent.voice&&c.shown===sent.shown&&(c.media||[]).map(m=>m.path+(m.text||'')).join()===sent.media.map(m=>m.path+m.text.trim()).join();
        const found=!lost&&mine?.cards?.find(c=>edited?c.id===sent.id:c.name===full);
        if(found&&alike(found))return await done(found);
        fail(lost?'We could not confirm your Card. Open My TOTEHM Cards before making it again.':edited?'Your Card did not change. Try again.':'Your Card was not made. Try again.');form.querySelector('[data-see-requests]').hidden=!lost;
      }finally{busy=cta.disabled=false;plan.removeAttribute('aria-busy');}
    };

    /* ── LE BROUILLON : les réponses dans la session, les fichiers dans le coffre. ── */
    function clear(sent=false){
      hush();silence();
      for(const [key,f] of files){if(f.src)URL.revokeObjectURL(f.src);vault?.del('object',key==='voice'?'voice':'m-'+key);if(f.saved&&!f.kept&&!sent)sb.storage.from(BUCKET).remove([f.saved]);}
      files.clear();data=blank();revision++;rightsRun++;pending=0;looking=echoed=mute=naming=base='';rank=1;delete sound.dataset.of;
      snap.classList.remove('is-reading');more.classList.remove('is-reading');tell.replaceChildren();note.replaceChildren();report.replaceChildren();
      show();voices();sign();
    }
    async function restore(saved){
      data={...blank(),...saved,media:[...saved?.media||[]]};const version=revision;
      if(!INT[data.intention])delete data.intention;
      pending++;
      const back=await Promise.all([...data.media.map(m=>m.path?null:'m-'+m.key),...(data.voice?.key&&!data.voice.kept?['voice']:[])].map(role=>role&&vault.get('object',role)));
      if(version!==revision)return;
      if(data.voice?.kept)hold(data.voice.kept,'audio','voice');
      pending--;data.media=data.media.filter((m,i)=>{if(m.path){hold(m.path,m.type);return true;}const f=back[i];if(!f)return false;files.set(m.key,{...f,type:m.type,src:URL.createObjectURL(f.file)});return true;});
      if(data.voice?.key&&!data.voice.kept){const f=back.at(-1);if(f?.key===data.voice.key)files.set('voice',{...f,src:URL.createObjectURL(f.file)});else data.voice=null;}
      show();voices();sign();source.onward();
      if(!P.review.closest('.tzv').inert)review();else if(!P.direction.closest('.tzv').inert)pose('direction');
    }
    /* ROUVRIR UNE CARD : ses réponses reviennent à leur place. Sans `id`, c'est une pièce faite ici, livrée, qui n'a pas encore la sienne. */
    function edit(card){
      clear();
      const f=card.facts||{},media=(card.media||[]).map(m=>({key:hold(m.path,m.type),type:m.type,path:m.path,text:m.text||''}));
      data={...blank(),...Object.fromEntries(['maker','model','year','material','size','number','place','day','people'].map(k=>[k,f[k]||''])),
        ...(card.id?{id:card.id}:{request:card.request_id}),kind:card.kind,named:card.name,sealed:!!card.certified,what:ONE[f.what]?f.what:'Other',title:card.title||'',signature:card.name.split('.').slice(1).join('.'),
        media,intention:card.intention||'',shown:card.shown?ALL:ALONE,exhibitions:!!card.exhibitions,...((card.id||card.music)&&{tuned:false,music:card.music?.url||'',track:card.music?.title||'',by:card.music?.artist||''}),
        was:{words:card.words||'',ref:card.box_ref||null,files:[...media.map(m=>m.path),...(card.voice?[card.voice.path]:[])]}};
      if(card.voice)data.voice={key:hold(card.voice.path,'audio','voice'),kept:card.voice.path,seconds:Number(card.voice.seconds)||0};else if(card.box_ref)data.silent=String(card.box_ref);
      source.turn(card.view==='vision'?'visions':'stories');attune();show();voices();sign();touch();
    }
    clear();
    return {
      reset(){clear();touch();},edit,editing,review,validate,propose,heed,busy:()=>busy,voiced:()=>!!data.voice||taking,
      check:(step,sending)=>{const m=validate(step,sending);return m?[m]:null;},
      right:()=>{if(!busy)rights();},
      soin(){if(!P.review.closest('.tzv').inert)paint();},
      /* Chaque étape s'ouvre à jour ; en la quittant, la voix qu'on enregistre est gardée et la musique se tait. */
      arrive(step){
        if(step!=='element'&&take)take.fin();
        if(step!=='direction')silence();
        quiet();
        if(step==='element')voices();
        if(step==='direction'){attune();paint();pose('direction');}
        if(step==='photo')allowed();
        if(['taste','artist'].includes(step))paint();
      },
      user(next){
        if(uid&&next!==uid)clear();
        uid=next;paper=cards=sounds=null;rightsRun++;if(!uid)return;
        sb.rpc('intention_sounds').then(({data:got})=>{if(uid!==next)return;sounds=got&&typeof got==='object'?got:{};attune();paint();});
        sb.rpc('totehm_card_mine').then(({data:mine})=>{if(uid!==next||!mine)return;paper=mine.paper===true;cards=Array.isArray(mine.cards)?mine.cards:[];allowed();});
      },
      snapshot:()=>JSON.parse(JSON.stringify(data)),restore,photo(){},
      started:()=>editing()||data.media.length>0||!!data.voice||['what','title','maker','model','year','material','size','number','place','day','people','music','signature'].some(k=>text(k)&&!(k==='signature'&&text(k)===data.proposed)&&!(k==='music'&&data.tuned))
    };
  }
  return {mount,ONE};
})();
