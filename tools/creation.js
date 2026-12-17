/* ══ Demande artistique ══ */
const TOTEHM_ORDER=(()=>{
  const brands=['Hermès','Louis Vuitton','Gucci'];
  const formats=['Small painting','Medium painting','Large painting','Sculpture','Fine-art photography','Drawing or work on paper','Street-art mural'];
  const epoch=()=>{const d=new Date();return Math.max(0,d.getUTCFullYear()-2026-(d.getUTCMonth()<5?1:0))+'.';};
  const line=(key,label,max=200,extra='')=>`<input class="atelier-line" aria-label="${label}" name="${key}" placeholder="${label}" maxlength="${max}" ${extra}>`;
  const snap=(role,title)=>`<div class="cv-snap" data-slot="${role}">
    <img hidden alt="${title}">
    <button class="cv-photo totehm-views" type="button"><span>${title}</span></button>
    <div><button type="button" class="tz-quiet-btn" data-camera>Take a photo</button>
    <button type="button" class="tz-quiet-btn" hidden data-remove>Remove</button></div>
    <input type="file" accept="image/jpeg,image/png,image/webp" hidden><input type="file" accept="image/*" capture="environment" hidden>
    <p data-photo-note role="status" class="tz-note"></p></div>`;
  const options=(key,label,rows)=>`<div role="radiogroup" aria-label="${label}" class="tz-sizes" data-options="${key}">
    ${rows.map(([value,text])=>`<button type="button" class="tz-sz" role="radio" aria-checked="false" data-value="${value}">${text}</button>`).join('')}
    <input type="hidden" name="${key}"></div>`;
  function mount({sb,kind,plan,source,login,onSuccess,go}){
    const luxury=kind==='luxury';
    const panel=side=>plan.querySelector('[data-pos="'+side+'"] [data-order="'+kind+'"]');
    const piece=panel('up'),right=panel('right'),namePanel=document.querySelector('#art-signatures [data-order="'+kind+'"]'),down=panel('down');
    piece.innerHTML=luxury?`
      <h2 class="brand-names">Hand-Painting</h2>
      <button type="button" class="atelier-piece" aria-label="Discover 0.timekiller"></button>
      ${options('brand','Brand',brands.map(v=>[v,v]))}
      <div class="atelier-object" hidden>
        <div class="tz-camera" id="tz-camera-stage" data-slot="support">
          <img id="tz-camera-preview" alt="Photo preview" hidden>
          <button type="button" id="tz-camera" class="cv-photo" aria-describedby="tz-camera-hint">
            <svg id="tz-camera-paper" viewBox="0 0 600 200" aria-hidden="true">
              <defs><mask id="art-camera-mask"><rect width="600" height="200" fill="white"/>
      <circle cx="60" cy="0" r="14" fill="black"/><circle cx="140" cy="0" r="14" fill="black"/><circle cx="220" cy="0" r="14" fill="black"/><circle cx="300" cy="0" r="14" fill="black"/><circle cx="380" cy="0" r="14" fill="black"/><circle cx="460" cy="0" r="14" fill="black"/><circle cx="540" cy="0" r="14" fill="black"/>
      <circle cx="60" cy="200" r="14" fill="black"/><circle cx="140" cy="200" r="14" fill="black"/><circle cx="220" cy="200" r="14" fill="black"/><circle cx="300" cy="200" r="14" fill="black"/><circle cx="380" cy="200" r="14" fill="black"/><circle cx="460" cy="200" r="14" fill="black"/><circle cx="540" cy="200" r="14" fill="black"/>
      <circle cx="0" cy="70" r="14" fill="black"/><circle cx="0" cy="130" r="14" fill="black"/><circle cx="600" cy="70" r="14" fill="black"/><circle cx="600" cy="130" r="14" fill="black"/>
    </mask></defs>
              <g mask="url(#art-camera-mask)">
                <rect width="600" height="200" fill="#fff" fill-opacity=".075"/>
                <rect class="tz-camera-guide" x="18" y="18" width="564" height="164" fill="none"
                  stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-dasharray="4 4"/>
              </g>
            </svg>
            <span id="tz-camera-label">Snap your piece</span>
          </button>
          <p id="tz-camera-hint"><svg class="tz-warn" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2 15 14H1Z"/><path d="M8 6.5v3.5M8 12h.01"/></svg><span>Hermès, Louis Vuitton &amp; Gucci only. Clothing, bags or accessories. No other brand can be totehmized.</span></p>
          <input type="file" id="tz-camera-file" accept="image/*" capture="environment" hidden>
          <p class="tz-note" data-photo-note role="status"></p>
          <button type="button" class="tz-quiet-btn" hidden data-remove>Remove photo</button>
        </div>
      </div>
      <p class="atelier-fine">Independent hand-painting. No affiliation with Hermès, Louis Vuitton or Gucci.</p>`:`
      <h2 class="brand-names">Original Artwork</h2>
      <button type="button" class="atelier-piece" aria-label="Discover 0.road"></button>
      ${options('format','Format',formats.map((v,i)=>[v,['Small painting','Medium painting','Large painting','Sculpture','Photography','Work on paper','Street Art'][i]]))}
      <details><summary>Dimensions &amp; details</summary>
        ${line('dimensions','Dimensions')}${line('brief','Your idea',1800)}
        <div class="atelier-photos">${snap('support','Add a photo')}${snap('reference','Second photo')}</div>
      </details>`;
    const example=piece.querySelector('.atelier-piece');
    example.append(TOTEHM_EXAMPLES.picture(kind,0));
    example.onclick=()=>TOTEHM_EXAMPLES.open(kind);
    const artistChoices=[['known','My artist'],['local','Find an artist']];
    if(luxury)artistChoices.unshift(['studio','TOTEHM chooses']);
    right.innerHTML=`<h2 class="brand-names">Artist</h2>
      ${options('artist_choice','Artist',artistChoices)}
      <div data-known hidden>${line('artist','Artist name')}</div>
      <div data-locality hidden>${line('city','City',120)}${line('country','Country',120)}</div>
      <div class="atelier-budget"><button type="button" class="tz-sz" data-set-budget>Set your budget</button>
        ${line('budget','Budget in euros',16,'inputmode="decimal" hidden')}
        <p class="atelier-fine">${CREATION_BUDGET.from(kind)}</p>
      </div>`;
    namePanel.innerHTML=`<label class="atelier-sign"><span></span><input name="signature" aria-label="Creation name" maxlength="14" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label>
      <p class="tz-note" data-available role="status">Sign your piece</p>`;
    down.innerHTML=`<form novalidate>
      <div class="atelier-report"></div><p data-right class="tz-blind"></p>
      <a href="/paper" data-paper hidden>Discover TOTEHM Paper</a>
      <button type="submit" class="tz-cta">Totehmize</button>
      <output class="tz-note" role="status"></output></form>`;
    const all=[piece,right,namePanel,down];
    const fields=Object.fromEntries(all.flatMap(panel=>[...panel.querySelectorAll('input[name]')]).map(el=>[el.name,el]));
    const value=key=>fields[key]?.value.trim()||'';
    const choice=()=>value('artist_choice'),known=()=>choice()==='known';
    const photos=new Map();
    const target=down.querySelector('.atelier-report'),note=down.querySelector('output'),action=down.querySelector('[type=submit]');
    let uid=null,busy=false,pending=0,revision=0,rightsRun=0,reviewRun=0;
    function fieldsForArtist(){
      right.querySelector('[data-known]').hidden=fields.artist.disabled=!known();
      right.querySelector('[data-locality]').hidden=fields.city.disabled=fields.country.disabled=choice()!=='local';
    }
    function select(group,selected){
      fields[group.dataset.options].value=selected;
      for(const button of group.querySelectorAll('[data-value]')){
        const on=button.dataset.value===selected;
        button.classList.toggle('is-on',on);
        button.setAttribute('aria-checked',String(on));
      }
      if(group.dataset.options==='brand'){
        piece.querySelector('.atelier-object').hidden=!selected;
        piece.querySelector('.atelier-piece').hidden=!!selected;
      }
      fieldsForArtist();
    }
    const groups=[...piece.querySelectorAll('[data-options]'),right.querySelector('[data-options]')];
    for(const group of groups)group.onclick=event=>{
      const button=event.target.closest('[data-value]');
      if(button)select(group,button.dataset.value);
    };
    const setBudget=right.querySelector('[data-set-budget]');
    setBudget.onclick=()=>{setBudget.hidden=true;fields.budget.hidden=false;fields.budget.focus();};
    const available=namePanel.querySelector('[data-available]');
    let timer,signatureRun=0,checked=null;
    const sign=()=>{
      namePanel.querySelector('.atelier-sign span').textContent=epoch();
      fields.signature.value=fields.signature.value.toLowerCase().replace(/^\d+\./,'').replace(/[^a-z0-9_-]/g,'');
      const raw=value('signature'),run=++signatureRun;
      fields.signature.style.width=Math.max(1,raw.length)+'ch';
      checked=null;clearTimeout(timer);
      available.classList.remove('ok');
      available.textContent=raw.length<2?(raw?'at least 2 characters':'Sign your piece'):'checking…';
      if(raw.length<2)return;
      timer=setTimeout(async()=>{
        const {data,error}=await sb.rpc('name_available',{candidate:epoch()+raw});
        if(run!==signatureRun)return;
        checked=error?null:data===true;
        available.classList.toggle('ok',checked===true);
        available.textContent=error?'try again':checked?'available':'already taken';
      },380);
    };
    fields.signature.addEventListener('input',sign);
    fields.signature.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();plan.querySelector('[data-pos=name] .tz-advance').click();}});
    function validate(side){
      if(side==='up'){
        if(pending)return 'Preparing your photo…';
        if(!luxury&&!formats.includes(value('format')))return 'Choose a format.';
        if(luxury&&!brands.includes(value('brand')))return 'Choose a brand.';
        if(luxury&&!photos.has('support'))return 'Add a photo of your piece.';
      }
      if(side==='left'&&!source.selection())return 'Choose your Element.';
      if(side==='right'){
        if(!choice())return 'Choose how to find your artist.';
        if(known()&&value('artist').length<2)return 'Enter the artist’s name.';
        if(choice()==='local'&&(value('city').length<2||value('country').length<2))return 'Enter a city and country.';
        if(!CREATION_BUDGET.parse(kind,value('budget')))return CREATION_BUDGET.error(kind);
      }
      if(side==='name'&&!/^[a-zA-Z0-9_-]{2,14}$/.test(value('signature')))return 'Use 2–14 letters, numbers, underscores or hyphens.';
      if(side==='name'&&checked!==true)return checked===false?'This name is already taken.':'Check your signature first.';
      return '';
    }
    function clearPhoto(role){
      const image=photos.get(role);
      if(image) URL.revokeObjectURL(image.src);
      photos.delete(role);
    }
    function bindPhoto(slot){
      const role=slot.dataset.slot,photo=slot.querySelector('img'),button=slot.querySelector('.cv-photo');
      const [file,camera]=slot.querySelectorAll('input'),remove=slot.querySelector('[data-remove]');
      const label=button.querySelector('span'),initial=label.textContent,feedback=slot.querySelector('[data-photo-note]');
      let generation=0;
      function reset(){
        generation++;clearPhoto(role);photo.removeAttribute('src');photo.hidden=remove.hidden=true;
        label.textContent=initial;feedback.textContent='';
      }
      button.onclick=()=>file.click();
      const cameraButton=slot.querySelector('[data-camera]');
      if(cameraButton)cameraButton.onclick=()=>camera.click();
      remove.onclick=reset;
      const readPhoto=async event=>{
        const item=event.target.files[0];event.target.value='';
        if(!item) return;
        const n=++generation, ext=({'image/png':'png','image/webp':'webp','image/jpeg':'jpg'})[item.type];
        if(!ext||!item.size||item.size>12582912){feedback.textContent='Choose a JPEG, PNG or WebP up to 12 MB.';return;}
        const src=URL.createObjectURL(item),img=new Image();img.src=src;pending++;
        try{
          await img.decode();
          if(n!==generation){URL.revokeObjectURL(src);return;}
          clearPhoto(role);photo.src=src;photo.hidden=remove.hidden=false;label.textContent=camera?'Replace image':'Retake photo';
          photos.set(role,{src,file:item,width:img.naturalWidth,height:img.naturalHeight,key:crypto.randomUUID()+'.'+ext});
          feedback.textContent='';
        }catch{
          URL.revokeObjectURL(src);
          if(n===generation)feedback.textContent='This image cannot be opened.';
        }finally{pending--;}
      };
      file.onchange=readPhoto;
      if(camera)camera.onchange=readPhoto;
      return reset;
    }
    const resetPhotos=[...piece.querySelectorAll('[data-slot]')].map(bindPhoto);
    function reset(){
      for(const field of Object.values(fields))field.value='';
      groups.forEach(group=>select(group,''));
      if(luxury)select(groups[1],'studio');
      sign();fields.budget.hidden=true;setBudget.hidden=false;
      piece.querySelectorAll('details').forEach(el=>el.open=false);
      resetPhotos.forEach(clear=>clear());
      target.replaceChildren();note.replaceChildren();revision++;reviewRun++;rightsRun++;
      down.querySelector('[data-right]').textContent='';
    }
    function user(next){
      if(uid&&next!==uid) reset();
      uid=next;
    }
    async function rights(){
      const status=down.querySelector('[data-right]'), link=down.querySelector('[data-paper]');
      const run=++rightsRun;
      if(!uid){status.textContent='Connect to check your TOTEHM Paper.';link.hidden=true;return false;}
      const {data,error}=await sb.rpc('paper_status');
      if(run!==rightsRun)return null;
      if(error){status.textContent='Paper status unavailable.';return null;}
      status.textContent='TOTEHM Paper · €300 · '+(data?.totehmize?'Confirmed':'Required to submit');
      link.hidden=!!data?.totehmize;
      return !!data?.totehmize;
    }
    const detail=(...parts)=>parts.filter(Boolean).join(' · ');
    function review(){
      const run=++reviewRun, selection=source.selection();
      target.replaceChildren();
      function slot(side,label,text){
        const cell=document.createElement('div');cell.className='tz-slot';
        cell.dataset.slot=side==='left'?'box':side;
        const title=document.createElement('span');title.className='tz-review-label';title.textContent=label;
        const content=document.createElement('div');content.className='tz-review-value';
        content.textContent=text;
        const edit=document.createElement('button');edit.type='button';edit.className='tz-review-edit';
        edit.setAttribute('aria-label','Edit '+label);edit.onclick=()=>go(side);
        cell.append(title,content,edit);target.append(cell);return content;
      }
      const box=slot('left','Element','Choose an Element');
      if(selection){
        box.innerHTML=source.boxHTML(selection.project.box,selection.project.matter);
        for(const media of selection.editor.selectedPhotos())selection.editor.photoUrl(media).then(src=>{
          if(run!==reviewRun||!src)return;
          const img=new Image();img.src=src;img.alt='Selected media';img.className='tz-review-image';box.append(img);
        });
      }
      const details=slot('up',luxury?'Luxury':'Artwork',luxury?
        value('brand'):
        detail(value('format'),value('dimensions'),value('brief')));
      for(const [role,image] of photos){
        const img=new Image();img.src=image.src;img.className='tz-review-image';
        img.alt=role==='support'?'Your piece':'Reference';details.append(img);
      }
      const who=known()?value('artist'):choice()==='local'?detail(value('city'),value('country')):'TOTEHM chooses';
      slot('right','Artist',detail(who,'€'+value('budget')));
      slot('name','Name',epoch()+value('signature')).classList.add('tz-review-name');
      note.replaceChildren();rights();
    }
    function fail(message,side){
      note.textContent=message;
      if(side)go(side,message);
    }
    down.querySelector('form').onsubmit=async event=>{
      event.preventDefault();
      if(busy)return;
      if(pending)return fail('Preparing your photo. Try again in a moment.');
      if(!uid){login();return;}
      const selection=source.selection(),startUid=uid,version=revision;
      const artistChoice=choice();
      const amount=CREATION_BUDGET.parse(kind,value('budget')), name=value('signature');
      const attached=[...photos.entries()];
      const brief=Object.fromEntries(['brand','city','country','format','dimensions','brief']
        .filter(key=>value(key)&&!fields[key].disabled).map(key=>[key,value(key)]));
      const artist=known()?value('artist'):null;
      note.replaceChildren();
      for(const side of ['up','left','right','name']){
        const message=validate(side);
        if(message)return fail(message,side);
      }
      brief.artist_choice=artistChoice;
      brief.shots=[...selection.project.shots];
      const pick=selection.project.matter.map(item=>({...item}));
      const box=selection.project.box;
      busy=action.disabled=true;
      note.textContent='Starting your creation…';
      const valid=()=>uid===startUid&&version===revision;
      try{
        const access=await rights();
        if(!valid())return;
        if(access===null)throw new Error('Paper unavailable');
        if(!access){fail('A confirmed TOTEHM Paper is required to submit.');return;}
        const result=await sb.rpc('name_available',{candidate:epoch()+name.toLowerCase()});
        if(!valid())return;
        if(result.error)throw result.error;
        if(result.data!==true){fail('This name is already taken.','name');return;}
        for(const [role,image] of attached){
          const path=startUid+'/'+role+'/'+image.key;
          if(image.saved!==path){
            const {error}=await sb.storage.from('creation-originals').upload(path,image.file,{contentType:image.file.type});
            if(!valid())return;
            if(error)throw error;
            image.saved=path;
          }
          brief[role]={path,width:image.width,height:image.height};
        }
        const {data,error}=await sb.rpc('totehmization_submit_v2',{p_kind:kind,p_box_kind:box.kind,p_box_ref:String(box.ref),
          p_artist:artist,p_budget_cents:amount,p_creation_name:name,p_pick:pick,p_brief:brief,
          p_support_id:null,p_variant_id:null});
        if(!valid())return;
        if(error)throw error;
        if(data?.id){reset();onSuccess();return;}
        const errors={
          active_request:['You already have an active request.'],name_taken:['This name is already taken.','name'],
          invalid_media:['Check the selected image.','up'],invalid_brief:['Check the details of your piece or reference.','up'],
          artist_required:['Enter the artist’s name.','right'],locality_required:['Enter a city and country.','right'],
          paper_required:['A confirmed TOTEHM Paper is required.'],
          box_unavailable:['Choose an available Element.','left'],budget_too_low:[CREATION_BUDGET.error(kind),'right']
        };
        fail(...(errors[data?.error]||['Check your request and try again.']));
      }catch{if(valid())fail('Could not start your creation. Try again.');}
      finally{busy=action.disabled=false;}
    };
    reset();
    return {user,review,validate,busy:()=>busy,reset};
  }
  return {mount};
})();
/* ══ fin Demande artistique ══ */
