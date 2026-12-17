/* ══ Demande artistique ══ */
const TOTEHM_ORDER=(()=>{
  const brands=['Hermès','Louis Vuitton','Gucci'];
  const formats=['Small painting','Medium painting','Large painting','Sculpture','Fine-art photography','Drawing or work on paper','Street-art mural'];
  const branchName={streetwear:'Streetwear',luxury:'Luxury',artwork:'Artwork'};
  const input=(key,title,attrs='',max=200)=>`<label>${title}<input name="${key}" maxlength="${max}" ${attrs}></label>`;
  const snap=(role,title,street)=>`<div class="cv-snap" data-slot="${role}">
    <img hidden alt="${title}">
    <button class="cv-photo ${street?'':'totehm-views'}" type="button">${street?`<svg viewBox="0 0 600 200" aria-hidden="true">
      <g mask="url(#hmask)"><rect width="600" height="200" fill="#222232"/>
      <rect x="18" y="18" width="564" height="164" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-dasharray="4 4"/></g>
    </svg>`:''}<span>${title}</span></button>
    <div class="cv-controls"><button type="button" data-camera>Take a photo</button><button type="button" hidden data-remove>Remove</button></div>
    <input type="file" accept="image/jpeg,image/png,image/webp" hidden><input type="file" accept="image/*" capture="environment" hidden>
    <small>JPEG, PNG or WebP · up to 12 MB · private</small><p data-photo-note role="status"></p></div>`;
  const epoch=()=>{const d=new Date();return Math.max(0,d.getUTCFullYear()-2026-(d.getUTCMonth()<5?1:0))+'.';};
  function mount({sb,kind,plan,source,garment=()=>null,login,onSuccess}){
    const street=kind==='streetwear',luxury=kind==='luxury';
    const panel=side=>plan.querySelector('.td-panel[data-pos="'+side+'"] .creation');
    const left=panel('left'),right=panel('right'),up=panel('up'),down=panel('down');
    const signature=street?'<div class="cv-sign"><svg viewBox="0 0 600 200" aria-hidden="true"><use href="#higher-dos"/></svg><span></span></div>':
      '<div class="cv-sign is-totehm totehm-views"><span></span></div>';
    left.innerHTML=street?`<h2>Reference artwork</h2>${input('title','Artwork title','required')}
      ${input('reference_artist','Reference artist (optional)')}
      ${snap('reference','Upload artwork',true)}${input('url','Source URL (optional)','type="url"')}${input('preferences','Garment preferences (optional)')}`:
      luxury?`<h2>Your piece</h2>${input('item','Item','required minlength="2"')}
      <label>Brand<select name="brand" required><option value="">Choose a brand</option>
      ${brands.map(brand=>'<option>'+brand+'</option>').join('')}</select></label>
      <p>Upload a photo of your piece or take one now. Required.</p>
      ${snap('support','Snap your piece',false)}
      <label>Artistic preferences (optional)<textarea name="preferences" maxlength="1800"></textarea></label>
      ${input('title','Reference artwork (optional)')}
      ${input('reference_artist','Reference artist (optional)')}
      <details><summary>Add a reference image (optional)</summary>${snap('reference','Upload reference',false)}</details>
      <p>Independent hand-painting. The examples are artistic studies. TOTEHM is not affiliated with Hermès, Louis Vuitton or Gucci.</p>`:
      `<h2>Your artwork</h2><label>Artistic brief (optional)<textarea name="brief" maxlength="1800"></textarea></label>
      <label>Artistic format<select name="format" required><option value="">Choose your format</option>
      ${formats.map(format=>'<option>'+format+'</option>').join('')}</select></label>
      ${input('dimensions','Dimensions (optional)')}
      ${input('medium','Support (optional)')}${input('technique','Technique (optional)')}
      <details><summary>Add photos (optional)</summary>
        ${snap('support','Add a photo',false)}${snap('reference','Add a second photo',false)}</details>`;
    up.innerHTML=`<h2>Name your creation</h2>${signature}${input('signature','Creation name','required pattern="[a-zA-Z0-9_\\-]{2,14}"')}
      <p>2–14 letters, numbers, underscores or hyphens.</p>`;
    right.innerHTML=`<h2>Artist and budget</h2>
      <fieldset class="cv-artist"><legend>Artist</legend>
        ${luxury?'<label><input type="radio" name="artist_choice" value="studio" checked> Let TOTEHM choose</label>':''}
        <label><input type="radio" name="artist_choice" value="known" ${luxury?'':'checked'}> I have an artist in mind</label>
        <label><input type="radio" name="artist_choice" value="local"> Help me find a local artist</label>
      </fieldset>
      <div class="cv-fields" data-known>${input('artist','Artist name','required minlength="2"')}
        ${input('gallery','Gallery or representative (optional)')}</div>
      <div class="cv-fields" data-locality>${input('city','City','minlength="2"',120)}${input('country','Country','minlength="2"',120)}</div>
      ${input('budget','Artistic budget in euros','required inputmode="decimal" placeholder="'+CREATION_BUDGET.from(kind)+'"')}
      <p>The €300 TOTEHM Paper gives access to the request. Your artistic budget is separate.</p>`;
    down.innerHTML=`<form novalidate><h2>Review your request</h2><div class="cv-review"></div>
      <p data-right></p><a href="/paper" data-paper hidden>Discover TOTEHM Paper</a>
      <p>We confirm the brief and quote with the artist or their gallery before work begins.</p>
      <output role="status"></output><button type="submit" class="cv-primary">Submit your request</button></form>`;
    down.querySelector('[data-paper]').href='https://www.totehm.space/paper';
    const fields=Object.fromEntries([...plan.querySelectorAll('.creation [name]:not([type=radio])')].map(e=>[e.name,e]));
    const radios=[...right.querySelectorAll('input[type=radio]')];
    const value=key=>fields[key]?.value.trim()||'';
    const choice=()=>radios.find(el=>el.checked).value;
    const known=()=>choice()==='known';
    const photos=new Map();
    const target=down.querySelector('.cv-review'), note=down.querySelector('output');
    const action=down.querySelector('.cv-primary');
    let uid=null,busy=false,pending=0,revision=0,rightsRun=0,reviewRun=0;
    function fieldsForArtist(){
      right.querySelector('[data-known]').hidden=!known();
      const locality=choice()==='local';
      right.querySelector('[data-locality]').hidden=!locality;
      fields.artist.required=known();
      fields.city.required=fields.country.required=locality;
      fields.city.disabled=fields.country.disabled=!locality;
      fields.artist.disabled=fields.gallery.disabled=!known();
    }
    radios.forEach(radio=>radio.addEventListener('change',fieldsForArtist));
    fieldsForArtist();
    const sign=()=>{up.querySelector('.cv-sign span').textContent=epoch()+value('signature').toLowerCase();};
    fields.signature.addEventListener('input',sign);sign();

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
      slot.querySelector('[data-camera]').onclick=()=>camera.click();
      remove.onclick=reset;
      file.onchange=camera.onchange=async event=>{
        const item=event.target.files[0];event.target.value='';
        if(!item) return;
        const n=++generation, ext=({'image/png':'png','image/webp':'webp','image/jpeg':'jpg'})[item.type];
        if(!ext||!item.size||item.size>12582912){feedback.textContent='Choose a JPEG, PNG or WebP up to 12 MB.';return;}
        const src=URL.createObjectURL(item),img=new Image();img.src=src;pending++;
        try{
          await img.decode();
          if(n!==generation){URL.revokeObjectURL(src);return;}
          clearPhoto(role);photo.src=src;photo.hidden=remove.hidden=false;label.textContent='Replace image';
          photos.set(role,{src,file:item,width:img.naturalWidth,height:img.naturalHeight,key:crypto.randomUUID()+'.'+ext});
          feedback.textContent='';
        }catch{
          URL.revokeObjectURL(src);
          if(n===generation)feedback.textContent='This image cannot be opened.';
        }finally{pending--;}
      };
      return reset;
    }
    const resetPhotos=[...left.querySelectorAll('[data-slot]')].map(bindPhoto);
    function reset(){
      for(const field of Object.values(fields))field.value='';
      radios[0].checked=true;fieldsForArtist();sign();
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
      const run=++reviewRun;
      const selection=source.selection(), cloth=garment();
      target.replaceChildren();
      function line(text){
        if(!text)return;
        const p=document.createElement('p');p.textContent=text;target.append(p);
      }
      if(selection){
        const {box,matter}=selection.project;
        target.insertAdjacentHTML('beforeend',source.boxHTML(box,matter));
      }else line('Choose an Element at the centre.');
      line(known()?detail(value('artist'),value('gallery')):choice()==='local'?'Help me find a local artist':'Artist selected by TOTEHM');
      if(choice()==='local')line(detail(value('city'),value('country')));
      if(street)line(detail(cloth?.title,cloth?.size,value('preferences'),value('title'),value('reference_artist')));
      else if(luxury){
        line(detail(value('brand'),value('item')));
        line(detail(value('preferences'),value('title'),value('reference_artist')));
      }
      else line(detail(value('brief'),value('format'),value('medium'),value('dimensions'),value('technique')));
      const gallery=document.createElement('div');gallery.className='cv-gallery';target.append(gallery);
      for(const [role,image] of photos){
        const img=new Image();img.src=image.src;img.alt=kind==='artwork'?'Artwork brief photo':role==='support'?'Your piece':'Reference artwork';gallery.append(img);
      }
      for(const image of selection?.editor.selectedPhotos()||[]){
        selection.editor.photoUrl(image).then(url=>{
          if(run!==reviewRun||!url)return;
          const img=new Image();img.src=url;img.alt='Selected Element media';gallery.append(img);
        });
      }
      if(value('signature'))target.append(up.querySelector('.cv-sign').cloneNode(true));
      line(value('budget')?'Proposed budget · €'+value('budget'):CREATION_BUDGET.from(kind));
      note.replaceChildren();rights();
    }
    const fail=(message,side)=>{
      note.textContent=message;
      if(!side) return;
      const button=document.createElement('button');button.type='button';
      button.textContent=({center:'Choose Element',left:street?'Open Cloth':'Open Piece',up:'Open Name',right:'Open Artist'})[side];
      button.onclick=()=>plan.dispatchEvent(new CustomEvent('creation-go',{detail:side}));
      note.append(document.createElement('br'),button);
    };
    const go=side=>plan.dispatchEvent(new CustomEvent('creation-go',{detail:side}));
    for(const [panel,back,next,label] of [[left,'center','right','artist and budget'],[right,'left','up','name'],[up,'right','down','review'],[down,'up']]){
      const controls=document.createElement('div');
      controls.className='cv-controls';
      const button=(text,side)=>{
        const key=document.createElement('button');
        key.type='button';key.className='k2';key.textContent=text;
        key.onclick=()=>{if(!busy)go(side);};
        controls.append(key);
        return key;
      };
      button('Back',back);
      if(next){
        const proceed=button('Continue',next);
        proceed.setAttribute('aria-label','Continue to '+label);
        const warning=document.createElement('p');
        warning.setAttribute('role','status');
        panel.append(warning);
        proceed.onclick=()=>{
          if(busy)return;
          warning.textContent='';
          for(const field of panel.querySelectorAll('input,textarea,select')){
            if(field.disabled||field.type==='file')continue;
            if(field.required&&!field.value.trim()||!field.checkValidity()){
              warning.textContent='Complete the highlighted field.';
              field.focus();field.reportValidity();return;
            }
          }
          if(panel===left&&pending){warning.textContent='Preparing your photo…';return;}
          if(panel===left&&luxury&&!photos.has('support')){
            warning.textContent='Add a photo of your piece.';left.querySelector('.cv-photo').focus();return;
          }
          if(panel===right&&!CREATION_BUDGET.parse(kind,value('budget'))){
            warning.textContent=CREATION_BUDGET.error(kind);fields.budget.focus();return;
          }
          go(next);
        };
        panel.addEventListener('input',()=>{warning.textContent='';});
      }
      panel.append(controls);
    }
    down.querySelector('form').onsubmit=async event=>{
      event.preventDefault();
      if(busy)return;
      if(pending)return fail('Preparing your photo. Try again in a moment.');
      if(!uid){login();return;}
      const selection=source.selection(),startUid=uid,version=revision;
      const cloth=garment(), artistChoice=choice();
      const amount=CREATION_BUDGET.parse(kind,value('budget')), name=value('signature');
      const attached=[...photos.entries()];
      const brief=Object.fromEntries(['title','reference_artist','url','brand','item','gallery','city','country','preferences','format','dimensions','medium','technique','brief']
        .filter(key=>value(key)&&!fields[key].disabled).map(key=>[key,value(key)]));
      const artist=known()?value('artist'):null;
      note.replaceChildren();
      if(!selection)return fail('Choose an Element first.','center');
      if(!/^[a-zA-Z0-9_-]{2,14}$/.test(name))return fail('Choose a name with 2–14 characters.','up');
      if(known()&&artist.length<2)return fail('Enter the artist’s name.','right');
      if(artistChoice==='local'&&(value('city').length<2||value('country').length<2))return fail('Enter a city and country.','right');
      if(!amount)return fail(CREATION_BUDGET.error(kind),'right');
      if(street&&(!cloth?.variant||!brief.title||!photos.has('reference')||!fields.url.checkValidity()))
        return fail('Choose an available garment and size, then add your reference artwork and title.','left');
      if(kind==='artwork'&&!formats.includes(brief.format))return fail('Choose an artwork format.','left');
      if(luxury&&(!brands.includes(brief.brand)||value('item').length<2||!photos.has('support')))
        return fail('Add your item, its brand and a photo.','left');
      brief.artist_choice=artistChoice;
      brief.shots=[...selection.project.shots];
      const pick=selection.project.matter.map(item=>({...item}));
      const box=selection.project.box;
      busy=action.disabled=true;
      note.textContent='Checking your request…';
      const valid=()=>uid===startUid&&version===revision;
      try{
        const access=await rights();
        if(!valid())return;
        if(access===null)throw new Error('Paper unavailable');
        if(!access){fail('A confirmed TOTEHM Paper is required to submit.');return;}
        const result=await sb.rpc('name_available',{candidate:epoch()+name.toLowerCase()});
        if(!valid())return;
        if(result.error)throw result.error;
        if(result.data!==true){fail('This name is already taken.','up');return;}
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
          p_support_id:cloth?.id||null,p_variant_id:cloth?.variant||null});
        if(!valid())return;
        if(error)throw error;
        if(data?.id){reset();onSuccess();return;}
        const errors={
          active_request:['You already have an active request.'],name_taken:['This name is already taken.','up'],
          invalid_media:['Check the selected image.','left'],invalid_brief:['Check the details of your piece or reference.','left'],
          artist_required:['Enter the artist’s name.','right'],locality_required:['Enter a city and country.','right'],
          paper_required:['A confirmed TOTEHM Paper is required.'],support_unavailable:['This garment or size is unavailable.','left'],
          box_unavailable:['Choose an available Element.','center'],budget_too_low:[CREATION_BUDGET.error(kind),'right']
        };
        fail(...(errors[data?.error]||['Check your request and try again.']));
      }catch{if(valid())fail('Could not submit your request. Try again.');}
      finally{busy=action.disabled=false;}
    };
    return {user,review,busy:()=>busy,reset};
  }
  return {mount,branchName};
})();
/* ══ fin Demande artistique ══ */
