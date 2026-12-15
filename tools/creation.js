/* ══ Demande artistique ══ */
function creationRequest({sb,kind,uid,box,renderBox,picks=[],shots=[],selectedPhotos=[],onSuccess}){
  if(document.querySelector('.creation[open]')) return;
  const original=kind==='artwork', street=kind==='streetwear';
  const dialog=document.createElement('dialog');
  dialog.className='creation';
  dialog.setAttribute('aria-label','Totehmization request');
  const input=(key,title,attrs='')=>`<label>${title}<input name="${key}" maxlength="200" ${attrs}></label>`;
  const snap=(role,title)=>`<div class="cv-snap" data-slot="${role}">
    <img hidden alt="${title}">
    <button class="cv-photo" type="button"><svg viewBox="0 0 600 200" aria-hidden="true">
      <g mask="url(#hmask)"><rect width="600" height="200" fill="#fff" fill-opacity=".075"/>
      <rect x="18" y="18" width="564" height="164" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-dasharray="4 4"/></g>
    </svg><span>${title}</span></button>
    <div class="cv-controls"><button type="button" data-camera>Take a photo</button><button type="button" hidden data-remove>Remove</button></div>
    <input type="file" accept="image/jpeg,image/png,image/webp" hidden><input type="file" accept="image/*" capture="environment" hidden>
    <small>JPEG, PNG or WebP · up to 12 MB · private</small></div>`;
  const signature='<div class="cv-sign"><svg viewBox="0 0 600 200"><use href="#higher-dos"/></svg><span></span></div>';
  dialog.innerHTML=`<form novalidate>
    <button type="button" class="cv-close" aria-label="Close">×</button>
    <small>${({artwork:'Artwork',luxury:'Luxury · Hand-painting',streetwear:'Streetwear'})[kind]} · ${CREATION_BUDGET.from(kind)}</small>
    <section><h2>Choose your artist</h2><div data-box></div><div class="cv-choices"></div>
      ${input('artist','Artist name','required minlength="2"')}${input('gallery','Gallery or representative (optional)')}
      <p>We can approach any artist, directly or through their gallery.</p></section>
    ${original?'':`<section><h2>Choose your artwork</h2>${input('title','Artwork title','required')}${snap('reference','Upload artwork')}${input('url','Source URL (optional)','type="url"')}</section>`}
    <section><h2>Choose your support</h2>
      ${street?`<img data-cloth hidden alt="Selected garment"><label>Garment<select name="garment" required></select></label>
        <label>Size<select name="size" required></select></label>${input('preferences','Preferences (optional)')}
        <p>Your artist creates a digital illustration and confirms the piece from our curation before printing.</p>`:
        original?`<p>An original work inspired by your TOTEHM.</p><label>Artistic brief (optional)<textarea name="brief" maxlength="1800"></textarea></label>
        ${input('format','Format (optional)')}${input('dimensions','Dimensions (optional)')}${input('medium','Support (optional)')}${input('technique','Technique (optional)')}`:
        `${snap('support','Snap your piece')}${input('brand','Brand (optional)')}${input('model','Model (optional)')}${input('category','Category (optional)')}
        <p>Your artist arranges collection, paints your piece by hand, applies the signature patch and returns it to you.</p>`}
    </section>
    <section><h2>Name your creation</h2>${signature}${input('signature','Creation name','required pattern="[a-zA-Z0-9_\\-]{2,14}"')}<p>2–14 letters, numbers, underscores or hyphens.</p></section>
    <section><h2>Set your budget</h2>${input('budget','Artistic budget in euros','required inputmode="decimal" placeholder="'+CREATION_BUDGET.from(kind)+'"')}
      <p>Your artist can accept, decline or propose a different budget. The €300 TOTEHM Paper is separate.</p></section>
    <section><h2>Review your request</h2><div class="cv-review"></div><p data-right></p>
      <a href="https://www.totehm.space/paper" target="_blank" rel="noopener" hidden>Discover TOTEHM Paper</a>
      <p>Your request is subject to the artist’s acceptance and your approval of the final quote. No payment is taken now.</p></section>
    <output role="status"></output><div class="cv-controls"><button type="button" data-back>Back</button><button class="cv-primary">Continue</button></div>
  </form>`;
  document.body.append(dialog);
  const el=q=>dialog.querySelector(q),form=el('form'),fields=form.elements;
  const sections=[...form.querySelectorAll('section')],next=el('.cv-primary'),note=el('output');
  const images=new Map(), selected=[...picks];
  let step=0,busy=false,pending=0,garment;
  const value=k=>fields.namedItem(k)?.value.trim()||'';
  const date=new Date(), prefix=Math.max(0,date.getUTCFullYear()-2026-(date.getUTCMonth()<5?1:0))+'.';
  const sign=()=>el('.cv-sign span').textContent=prefix+value('signature').toLowerCase();
  fields.signature.oninput=sign; sign();
  const paintBox=()=>{el('[data-box]').innerHTML=renderBox(selected);};
  paintBox();
  if(original) sb.rpc('my_box_matter',{p_kind:box.kind,p_ref:box.ref}).then(({data})=>{
    for(const [kind,items] of Object.entries(data?.matter||{})) for(const item of items){
      const b=document.createElement('button'),pick={kind,text:item.text};
      b.type='button'; b.textContent=item.text;
      b.style.setProperty('--mini',({stories:'#743169',repulsions:'#743169',objectives:'#36498c',visions:'#36498c'})[kind]||'#333366'); b.setAttribute('aria-pressed','false');
      b.onclick=()=>{
        if(selected.includes(pick)) selected.splice(selected.indexOf(pick),1); else selected.push(pick);
        b.setAttribute('aria-pressed',String(selected.includes(pick))); paintBox();
      };
      el('.cv-choices').append(b);
    }
  });
  async function preview(photo){
    if(!['element-media','moments'].includes(photo.bucket)||!photo.path)return null;
    const {data}=await sb.storage.from(photo.bucket).createSignedUrl(photo.path,300);
    if(!data?.signedUrl)return null;
    const img=new Image();img.src=data.signedUrl;img.alt='Selected photo';
    return img;
  }
  if(original)sb.rpc('my_box_shots',{p_kind:box.kind,p_ref:box.ref}).then(async({data})=>{
    if(!Array.isArray(data))return;
    for(const photo of data.slice(0,24)){
      if(!dialog.open)return;
      const image=await preview(photo);
      if(!image)continue;
      const button=document.createElement('button');
      button.type='button';button.setAttribute('aria-pressed','false');
      button.append(image);
      button.onclick=()=>{
        const i=shots.indexOf(photo.id);
        if(i===-1){shots.push(photo.id);selectedPhotos.push(photo);}
        else{shots.splice(i,1);selectedPhotos.splice(i,1);}
        button.setAttribute('aria-pressed',String(i===-1));
      };
      el('.cv-choices').append(button);
    }
  });
  const clean=()=>{for(const photo of images.values()) URL.revokeObjectURL(photo.src);dialog.remove();};
  dialog.onclose=clean;
  dialog.oncancel=e=>{if(busy)e.preventDefault();};
  el('.cv-close').onclick=()=>{if(!busy)dialog.close();};
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('wheel',e=>e.stopPropagation());
  for(const slot of dialog.querySelectorAll('[data-slot]')){
    const role=slot.dataset.slot,photo=slot.querySelector('img'),button=slot.querySelector('.cv-photo');
    const [file,camera]=slot.querySelectorAll('input'),remove=slot.querySelector('[data-remove]'),label=button.querySelector('span'),initial=label.textContent;
    let version=0;
    button.onclick=()=>file.click();
    slot.querySelector('[data-camera]').onclick=()=>camera.click();
    remove.onclick=()=>{
      version++; URL.revokeObjectURL(photo.src); images.delete(role); photo.removeAttribute('src');
      photo.hidden=remove.hidden=true; label.textContent=initial; note.textContent='';
    };
    file.onchange=camera.onchange=async e=>{
      const f=e.target.files[0]; e.target.value=''; if(!f)return;
      const n=++version,ext=({'image/png':'png','image/webp':'webp','image/jpeg':'jpg'})[f.type];
      if(!ext||!f.size||f.size>12582912){note.textContent='Choose a JPEG, PNG or WebP up to 12 MB.';return;}
      const src=URL.createObjectURL(f),img=new Image(); img.src=src;pending++;
      try{
        await img.decode();
        if(n!==version||!dialog.open){URL.revokeObjectURL(src);return;}
        URL.revokeObjectURL(photo.src); photo.src=src; photo.hidden=remove.hidden=false; label.textContent='Replace image';
        images.set(role,{src,file:f,width:img.naturalWidth,height:img.naturalHeight,path:uid+'/'+role+'/'+crypto.randomUUID()+'.'+ext});
        note.textContent='';
      }catch{URL.revokeObjectURL(src);note.textContent='This image cannot be opened.';}finally{pending--;}
    };
  }
  if(street) sb.rpc('totehmization_supports').then(({data})=>{
    const rows=Array.isArray(data)?data:[],g=fields.garment,s=fields.size;
    g.replaceChildren(...rows.map(r=>new Option(r.title,r.id)));
    g.onchange=()=>{
      garment=rows[g.selectedIndex]; if(!garment)return;
      el('[data-cloth]').src=garment.image_url; el('[data-cloth]').hidden=!garment.image_url;
      s.replaceChildren(new Option('Choose a size',''),...STREETWEAR_CATALOG.sizes(garment)
        .filter(size=>STREETWEAR_CATALOG.available(garment,size)).map(size=>new Option(size,size)));
    };
    if(rows.length) g.onchange(); else g.add(new Option('No verified garments available',''));
  });
  async function rights(){
    const {data,error}=await sb.rpc('paper_status');
    if(error){el('[data-right]').textContent='Paper status unavailable.';return null;}
    el('[data-right]').textContent='TOTEHM Paper · €300 · '+(data?.totehmize?'Confirmed':'Required to submit');
    el('a').hidden=!!data?.totehmize;
    return !!data?.totehmize;
  }
  function review(){
    const target=el('.cv-review');
    target.replaceChildren(el('[data-box]').cloneNode(true));
    function line(text){const p=document.createElement('div');p.textContent=text;target.append(p);}
    if(selectedPhotos.length){
      const strip=document.createElement('div'); strip.className='cv-gallery';target.append(strip);
      for(const photo of selectedPhotos)preview(photo).then(img=>{if(img)strip.append(img);});
    }
    line([value('artist'),value('gallery'),value('title'),value('url')].filter(Boolean).join(' · '));
    const gallery=document.createElement('div'); gallery.className='cv-gallery';target.append(gallery);
    for(const img of dialog.querySelectorAll('section:not(:last-of-type) img:not([hidden])')) gallery.append(img.cloneNode());
    line(street?[garment.title,value('size'),value('preferences')].filter(Boolean).join(' · '):
      ['brand','model','category','brief','format','dimensions','medium','technique'].map(value).filter(Boolean).join(' · '));
    target.append(el('.cv-sign').cloneNode(true));
    line('Proposed budget · €'+value('budget')); rights();
  }
  function show(n){
    step=n; note.textContent='';
    sections.forEach((s,i)=>s.hidden=i!==n);
    next.textContent=n===sections.length-1?'Submit your request':n===sections.length-2?'Review your request':'Continue';
    if(n===sections.length-1) review();
    dialog.scrollTop=0;
    const h=sections[n].querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true});
  }
  el('[data-back]').onclick=()=>{if(!busy){if(step)show(step-1);else dialog.close();}};
  form.onsubmit=async e=>{
    e.preventDefault(); if(busy||pending)return;
    const section=sections[step],amount=CREATION_BUDGET.parse(kind,value('budget'));
    note.textContent='';
    if(section.contains(fields.budget)&&!amount){note.textContent=CREATION_BUDGET.error(kind);return;}
    if(section.contains(fields.artist)&&value('artist').length<2){note.textContent='Enter the artist’s name.';return;}
    for(const field of section.querySelectorAll('input,select')){
      if(!field.checkValidity()||(field.required&&!field.value.trim())){note.textContent='Check your '+field.parentElement.firstChild.textContent.toLowerCase()+'.';field.focus();return;}
    }
    if(section.contains(fields.signature)){
      const candidate=prefix+value('signature').toLowerCase();
      busy=next.disabled=true;
      const {data,error}=await sb.rpc('name_available',{candidate});
      busy=next.disabled=false;
      if(candidate!==prefix+value('signature').toLowerCase())return;
      if(error||data!==true){note.textContent=data===false?'This signature is already taken. Choose another.':'Could not check the signature. Try again.';return;}
    }
    const slot=section.querySelector('[data-slot]');
    if(slot&&!images.has(slot.dataset.slot)){note.textContent='Choose an image to continue.';return;}
    if(step<sections.length-1){show(step+1);return;}
    busy=next.disabled=true; note.textContent='Checking your request…';
    try{
      const access=await rights();
      if(access===null)throw new Error('Paper unavailable');
      if(!access){note.textContent='A confirmed TOTEHM Paper is required to submit.';return;}
      const brief=Object.fromEntries(['title','url','brand','model','category','preferences','gallery','format','dimensions','medium','technique','brief'].filter(value).map(k=>[k,value(k)]));
      brief.shots=shots;
      for(const [role,image] of images){
        const {path,width,height,file}=image;
        if(!image.saved){
          const {error}=await sb.storage.from('creation-originals').upload(path,file,{contentType:file.type});
          if(error)throw error;
          image.saved=true;
        }
        brief[role]={path,width,height};
      }
      const {data,error}=await sb.rpc('totehmization_submit_v2',{p_kind:kind,p_box_kind:box.kind,p_box_ref:String(box.ref),
        p_artist:value('artist'),p_budget_cents:amount,p_creation_name:value('signature'),p_pick:selected,p_brief:brief,
        p_support_id:garment?.id||null,p_variant_id:garment?.printful_variant_map[value('size')]?.sync_variant_id||null});
      if(error)throw error;
      if(data?.id){dialog.close();onSuccess();return;}
      note.textContent=({active_request:'You already have an active request.',name_taken:'This signature is already taken. Choose another.',
        invalid_media:'Check the images you selected.',invalid_brief:'Check your artwork details and source URL.',
        paper_required:'A confirmed TOTEHM Paper is required.',support_unavailable:'This garment or size is unavailable.',
        box_unavailable:'Choose an available element.',budget_too_low:CREATION_BUDGET.error(kind)})[data?.error]||'Check your request and try again.';
    }catch{note.textContent='Could not submit your request. Try again.';}finally{busy=next.disabled=false;}
  };
  dialog.showModal();show(0);
}
/* ══ fin Demande artistique ══ */
