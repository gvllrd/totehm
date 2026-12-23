/* ══ Demande artistique ══ */
const TOTEHM_ORDER=(()=>{
  const brands=['Hermès','Louis Vuitton','Gucci'];
  const formats=['Small painting','Medium painting','Large painting','Sculpture','Fine-art photography','Drawing or work on paper','Street-art mural'];
  const epoch=()=>{const d=new Date();return Math.max(0,d.getUTCFullYear()-2026-(d.getUTCMonth()<5?1:0))+'.';};
  /* LE CAHIER DES CHARGES : ce qu'un artiste demande avant de chiffrer. Une rubrique à la fois, aucune obligatoire. */
  /* La plaquette, en mm : [mini, maxi, départ] de la longueur, puis de la hauteur. */
  const PLAQUE={artwork:[[40,120,80],[20,60,40]],luxury:[[20,60,40],[10,30,20]]};
  const MARK='<svg class="mark" viewBox="2.5 0 527 100" aria-hidden="true"><path d="M24 28H60M42 28V75M191 28H237M214 28V75M275 25V75M275 28H311M275 50H306M275 72H312M358 25V75M399 25V75M358 50H399M453 75V30L479 64L505 30V75"/><ellipse cx="130" cy="50" rx="26" ry="22.5"/></svg>';
  const FLAT=['Canvas','Linen','Wood panel','Paper','Metal','Artist decides'];
  const SURFACE={'Sculpture':['Bronze','Stone','Wood','Ceramic','Resin','Steel','Artist decides'],
    'Fine-art photography':['Fine-art paper','Baryta paper','Aluminium','Acrylic glass','Artist decides'],
    'Drawing or work on paper':['Cotton paper','Washi','Kraft','Board','Artist decides'],
    'Street-art mural':['Brick','Concrete','Plaster','Wood','Metal shutter']};
  const TECHNIQUE={'Sculpture':['Cast','Carved','Modelled','Assembled','Welded','Artist decides'],
    'Fine-art photography':['Colour','Black & white','Film','Digital','Artist decides'],
    'Drawing or work on paper':['Ink','Charcoal','Graphite','Pastel','Watercolour','Collage','Artist decides'],
    'Street-art mural':['Spray paint','Acrylic','Stencil','Paste-up','Mosaic','Artist decides']};
  const topicsOf=(kind,format)=>kind==='luxury'?[
    {key:'item',label:'Piece',options:['Bag','Trunk','Small leather goods','Shoes','Clothing','Accessory'],text:['model','Model, year',60]},
    {key:'material',label:'Material',options:['Smooth leather','Grained leather','Suede','Coated canvas','Exotic leather','Textile','Not sure']},
    {key:'zone',label:'Where',many:true,options:['Front','Back','Flap','Sides','Strap','Lining','Whole piece']},
    {key:'size',label:'Size'},
    {key:'condition',label:'Condition',options:['New','Light wear','Visible wear','Damaged']},
    {key:'worth',label:'Value',text:['worth','Current value in €',12,'numeric']},
    {key:'date',label:'Date'},
    {key:'idea',label:'Idea'}
  ]:[
    {key:'size',label:'Size'},
    {key:'surface',label:'Surface',options:SURFACE[format]||FLAT},
    {key:'technique',label:'Technique',options:TECHNIQUE[format]||['Oil','Acrylic','Watercolour','Spray paint','Mixed media','Gold leaf','Artist decides']},
    ...(/Sculpture|mural/.test(format)?[]:[{key:'frame',label:'Frame',options:['Unframed','Floating frame','Classic frame','Under glass']}]),
    {key:'place',label:'Place',options:['Indoors','Outdoors'],text:['delivery','Delivery city',60]},
    {key:'date',label:'Date'},
    {key:'idea',label:'Idea',photos:true}
  ];
  /* UNE SAISIE EST UNE BOX, comme sur totehm.com : le fond navy, le filet, et la question qui laisse sa place à la réponse. */
  const say=(label,field)=>`<label class="say"><span>${label}</span>${field}</label>`;
  const line=(key,label,max=200)=>say(label,`<textarea class="say-in" rows="1" name="${key}" placeholder=" " maxlength="${max}" enterkeyhint="next" autocomplete="off"></textarea>`);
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
          <button type="button" id="tz-camera" class="cv-photo">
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
          <input type="file" id="tz-camera-file" accept="image/*" capture="environment" hidden>
          <p class="tz-note" data-photo-note role="status"></p>
          <button type="button" class="tz-quiet-btn" hidden data-remove>Remove photo</button>
        </div>
      </div>
      <div class="spec" hidden></div>`:`
      <h2 class="brand-names">Original Artwork</h2>
      <button type="button" class="atelier-piece" aria-label="Discover 0.road"></button>
      ${options('format','Format',formats.map((v,i)=>[v,['Small painting','Medium painting','Large painting','Sculpture','Photography','Work on paper','Street Art'][i]]))}
      <div class="spec" hidden></div>`;
    const example=piece.querySelector('.atelier-piece');
    const study = new Image();
    study.src = luxury ? '/assets/story/bag-after.webp' : '/assets/story/art-work.webp';
    study.alt = luxury ? '0.timekiller · Hand-painted bag' : '0.road · On the Road';
    example.append(study);
    example.onclick=()=>discoverPiece(kind);
    const artistChoices=[['known','My artist'],['local','Find an artist']];
    if(luxury)artistChoices.unshift(['studio','TOTEHM chooses']);
    right.innerHTML=`<h2 class="brand-names">Artist</h2>
      ${options('artist_choice','Artist',artistChoices)}
      <div data-known hidden>${line('artist','Artist name')}</div>
      <div data-locality hidden>${line('place','City, country',240)}<input type="hidden" name="city"><input type="hidden" name="country"></div>
      <div class="say say-money"><span>Budget · ${CREATION_BUDGET.from(kind).toLowerCase()}</span><div>
        <button type="button" class="k2" data-step="-1" aria-label="Lower the budget"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"/></svg></button>
        <label><i>€</i><input name="budget" aria-label="Budget in euros" inputmode="decimal" maxlength="12" autocomplete="off" enterkeyhint="done"></label>
        <button type="button" class="k2" data-step="1" aria-label="Raise the budget"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg></button></div></div>`;
    const [long,high]=PLAQUE[kind];
    namePanel.innerHTML=`<div class="plate-stage">
        <label class="plate" data-finish="${luxury?'terracotta':'brass'}"><span class="plate-name"><b data-epoch></b><input name="signature" aria-label="Creation name" maxlength="14" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></span><span class="plate-mark">${MARK}</span></label>
        ${['right','left','bottom','top'].map(side=>`<i class="plate-grip" data-grip="${side}" aria-hidden="true"></i>`).join('')}
        <output data-long></output><output data-high></output></div>
      <p class="tz-note" data-available role="status">Sign your piece</p>
      <div class="plate-size"><label>Length<input type="range" name="plaque" min="${long[0]}" max="${long[1]}" step="1" aria-label="Plaque length in millimetres"></label>
        <label>Height<input type="range" name="plaque_height" min="${high[0]}" max="${high[1]}" step="1" aria-label="Plaque height in millimetres"></label></div>`;
    down.innerHTML=`<form novalidate>
      <div class="atelier-report"></div><p data-right class="tz-blind"></p>
      <a href="https://www.higher.boutique/paper" data-paper hidden>Discover TOTEHM Paper</a>
      <button type="submit" class="tz-cta">Totehmize</button>
      <output class="tz-note" role="status"></output></form>`;
    const all=[piece,right,namePanel,down];
    const fields=Object.fromEntries(all.flatMap(panel=>[...panel.querySelectorAll('input[name],textarea[name]')]).map(el=>[el.name,el]));
    const value=key=>fields[key]?.value.trim()||'';
    const choice=()=>value('artist_choice'),known=()=>choice()==='known';
    const photos=new Map();
    const target=down.querySelector('.atelier-report'),note=down.querySelector('output'),action=down.querySelector('[type=submit]');
    let uid=null,busy=false,pending=0,revision=0,rightsRun=0,reviewRun=0;
    function fieldsForArtist(){
      right.querySelector('[data-known]').hidden=fields.artist.disabled=!known();
      right.querySelector('[data-locality]').hidden=fields.place.disabled=fields.city.disabled=fields.country.disabled=choice()!=='local';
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
      if(['format','brand'].includes(group.dataset.options)){
        group.classList.toggle('is-folded',!!selected);
        if(!luxury)piece.querySelector('.atelier-piece').hidden=!!selected;
        if(ready)drawSpec();
      }
      fieldsForArtist();
    }
    let ready=false;
    const groups=[...piece.querySelectorAll('[data-options]'),right.querySelector('[data-options]')];
    for(const group of groups)group.onclick=event=>{
      const button=event.target.closest('[data-value]');
      if(!button)return;
      if(group.classList.contains('is-folded')){group.classList.remove('is-folded');return;}
      select(group,button.dataset.value);
      if(group.dataset.options==='artist_choice'&&choice()!=='studio')(known()?fields.artist:fields.place).focus({preventScroll:true});
    };
    /* Une seule box ouverte à la fois : Entrée la referme et ouvre la suivante. « Lisbon, Portugal » : une box, deux réponses. */
    const ruler=document.createElement('canvas').getContext('2d');
    const wide=(text,size)=>{ruler.font='400 '+size+'px Quantico,sans-serif';return Math.ceil(ruler.measureText(text).width)+2;};
    const place=()=>{const all=value('place').split(',').map(v=>v.trim()),last=all.length>1?all.pop():'';
      fields.city.value=all.filter(Boolean).join(', ').slice(0,120);fields.country.value=last.slice(0,120);};
    fields.place.addEventListener('input',place);
    const floor=CREATION_BUDGET.minimum[kind]/100;
    const money=()=>{const box=fields.budget;box.value=box.value.replace(/[^\d.,]/g,'');box.style.width=wide(box.value||'0',30)+'px';
      right.querySelector('[data-step="-1"]').disabled=!(Number(box.value.replace(',','.'))>floor);};
    fields.budget.addEventListener('input',money);
    for(const key of right.querySelectorAll('[data-step]'))key.onclick=()=>{
      const up=key.dataset.step==='1',now=Number(value('budget').replace(',','.'))||0,by=now-(up?0:1)<2000?50:now-(up?0:1)<10000?250:1000;
      fields.budget.value=Math.max(floor,up?(Math.floor(now/by)+1)*by:(Math.ceil(now/by)-1)*by);money();
      fields.budget.dispatchEvent(new Event('input',{bubbles:true}));
    };
    const growing=el=>{if(CSS.supports('field-sizing','content'))return;el.style.height='auto';el.style.height=el.scrollHeight+'px';};
    right.addEventListener('input',e=>{if(e.target.matches('textarea'))growing(e.target);});
    right.addEventListener('keydown',e=>{
      if(e.key!=='Enter'||!e.target.matches('.say-in,[name=budget]'))return;
      e.preventDefault();e.target===fields.budget?e.target.blur():fields.budget.focus();
    });
    const available=namePanel.querySelector('[data-available]');
    let timer,signatureRun=0,checked=null;
    const sign=()=>{
      namePanel.querySelector('[data-epoch]').textContent=epoch();
      fields.signature.value=fields.signature.value.toLowerCase().replace(/^\d+\./,'').replace(/[^a-z0-9_-]/g,'');
      const raw=value('signature'),run=++signatureRun;
      fields.signature.style.width=(raw?wide(raw,20):5)+'px';plaque();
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
        const size=answers.size||{};
        if(Object.values(size).some(v=>v)&&(!sizeText()||(size.d&&!number(size.d)))){topic='size';face();return 'Enter a height and a width in centimetres.';}
        if(answers.date&&answers.date<=new Date().toISOString().slice(0,10)){topic='date';face();return 'Choose a later date.';}
      }
      if(side==='left'&&!source.selection())return 'Choose your Element.';
      if(side==='right'){
        if(!choice())return 'Choose how to find your artist.';
        if(known()&&value('artist').length<2)return 'Enter the artist’s name.';
        if(choice()==='local'&&(value('city').length<2||value('country').length<2))return 'Enter a city and a country, like Lisbon, Portugal.';
        if(!CREATION_BUDGET.parse(kind,value('budget')))return CREATION_BUDGET.error(kind);
      }
      if(side==='name'&&!/^[a-zA-Z0-9_-]{2,14}$/.test(value('signature')))return 'Use 2–14 letters, numbers, underscores or hyphens.';
      if(side==='name'&&checked!==true)return checked===false?'This name is already taken.':'Check your signature first.';
      return '';
    }
    const spec=piece.querySelector('.spec');
    let answers={},topic='';
    const format=()=>value('format'),topics=()=>topicsOf(kind,format());
    const number=v=>{const n=Number(String(v||'').replace(',','.'));return Number.isFinite(n)&&n>0&&n<=2000?n:0;};
    const sizeText=()=>{const {h,w,d}=answers.size||{};
      return number(h)&&number(w)?'H '+number(h)+' × W '+number(w)+(number(d)?' × D '+number(d):'')+' cm':'';};
    function said(t){
      const a=answers[t.key];
      if(t.key==='size')return sizeText();
      if(t.key==='date')return a?new Date(a+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
      if(t.key==='idea')return a||'';
      const extra=t.text?(answers[t.text[0]]||'').trim():'';
      return [].concat(t.key===t.text?.[0]?[]:a||[]).concat(extra?(t.key==='worth'?'€'+extra:extra):[]).join(' · ');
    }
    /* La pièce à l'échelle d'une personne d'1,70 m : on voit la taille qu'on demande. */
    function scale(){
      const {h,w}=answers.size||{},H=number(h),W=number(w),top=Math.max(170,H+20),wide=W+90,k=Math.min(150/top,280/Math.max(wide,1));
      const x=(300-wide*k)/2,floor=160,person=170*k,px=x+(W+50)*k,y=Math.max(floor-H*k-Math.max(0,(150-H)*k)/1.4,8);
      return `<svg class="spec-scale" viewBox="0 0 300 166" role="img" aria-label="${H&&W?'Your piece next to a person 170 cm tall':'A person 170 cm tall'}">
        <path d="M10 ${floor}H290" stroke="#3a3a46"/>
        <g fill="#4a4a5c"><circle cx="${px+18*k}" cy="${floor-person+12*k}" r="${12*k}"/><path d="M${px} ${floor-person+30*k}q${18*k} ${-9*k} ${36*k} 0l${-3*k} ${62*k}l${-5*k} ${78*k}h${-8*k}l${-2*k} ${-70*k}l${-2*k} ${70*k}h${-8*k}l${-5*k} ${-78*k}Z"/></g>
        ${H&&W?`<rect x="${x}" y="${y}" width="${W*k}" height="${H*k}" fill="${luxury?'#8a4329':'#333366'}" stroke="#fff" stroke-opacity=".75"/>`:''}</svg>`;
    }
    const field=(key,label,max,mode='text')=>say(label,`<input class="say-in" data-spec="${key}" placeholder=" " maxlength="${max}" inputmode="${mode}" autocomplete="off">`);
    function rail(){
      for(const b of spec.querySelectorAll('[data-topic]')){
        const t=topics().find(x=>x.key===b.dataset.topic),v=said(t);
        b.setAttribute('aria-expanded',String(t.key===topic));
        b.classList.toggle('is-said',!!v);
        b.querySelector('b').textContent=t.key==='size'&&v?[answers.size.h,answers.size.w,answers.size.d].filter(Boolean).join(' × '):v;
      }
    }
    const photosBox=spec.ownerDocument.createElement('div');
    if(!luxury){photosBox.className='atelier-photos';photosBox.innerHTML=snap('support','Add a photo')+snap('reference','Second photo');}
    function face(){
      const t=topics().find(x=>x.key===topic),host=spec.querySelector('.spec-face');
      photosBox.remove();host.replaceChildren();host.hidden=!t;
      if(t){
        const a=answers[t.key];
        host.setAttribute('aria-label',t.label);
        host.innerHTML=(t.key==='size'?scale()+`<div class="spec-size">${[['h','Height'],['w','Width'],['d','Depth']].map(([k,l])=>`<label class="say"><span>${l}</span><input class="say-in" data-size="${k}" placeholder=" " inputmode="decimal" maxlength="6" autocomplete="off"><i>cm</i></label>`).join('')}</div>`:'')
          +(t.options?`<div class="tz-sizes" role="group">${t.options.map(o=>`<button type="button" class="tz-sz" data-pick="${o.replace('&','&amp;')}" aria-pressed="false">${o.replace('&','&amp;')}</button>`).join('')}</div>`:'')
          +(t.text?field(...t.text):'')
          +(t.key==='date'?say('Needed by',`<input class="say-in" type="date" data-spec="date" min="${new Date(Date.now()+864e5).toISOString().slice(0,10)}">`):'')
          +(t.key==='idea'?say('Colours, mood, what matters, what to avoid',`<textarea class="say-in" data-spec="idea" rows="1" maxlength="1000" placeholder=" "></textarea>`):'');
        for(const i of host.querySelectorAll('[data-spec]'))i.value=answers[i.dataset.spec]||'';
        for(const i of host.querySelectorAll('textarea'))growing(i);
        for(const i of host.querySelectorAll('[data-size]'))i.value=answers.size?.[i.dataset.size]||'';
        for(const b of host.querySelectorAll('[data-pick]')){const on=[].concat(a||[]).includes(b.dataset.pick);b.classList.toggle('is-on',on);b.setAttribute('aria-pressed',String(on));}
        if(t.photos)host.append(photosBox);
      }
      rail();
    }
    function drawSpec(){
      const ready=!!(luxury?value('brand'):format());
      spec.hidden=!ready;
      if(!ready){topic='';return;}
      for(const t of topics())if(t.options&&answers[t.key]&&!t.many&&!t.options.includes(answers[t.key]))delete answers[t.key];
      for(const key of ['frame'])if(!topics().some(t=>t.key===key))delete answers[key];
      if(!topics().some(t=>t.key===topic))topic='';
      photosBox.remove();
      spec.innerHTML='<div class="spec-rail">'+topics().map(t=>`<button type="button" data-topic="${t.key}" aria-expanded="false"><span>${t.label}</span><b></b></button>`).join('')+'</div><div class="spec-face" role="group" hidden></div>';
      face();
    }
    let onward;
    spec.addEventListener('click',event=>{
      const key=event.target.closest('[data-topic]'),pick=event.target.closest('[data-pick]');
      if(key){clearTimeout(onward);topic=topic===key.dataset.topic?'':key.dataset.topic;face();spec.querySelector('.spec-face').scrollIntoView({block:'nearest',behavior:'smooth'});return;}
      if(!pick)return;
      const t=topics().find(x=>x.key===topic),v=pick.dataset.pick;
      if(t.many){const set=new Set(answers[t.key]||[]);set.has(v)?set.delete(v):set.add(v);answers[t.key]=[...set];}
      else if(answers[t.key]===v)delete answers[t.key];
      else{
        answers[t.key]=v;
        /* une réponse simple ouvre d'elle-même la rubrique suivante restée vide */
        if(!t.text){clearTimeout(onward);const from=topic;onward=setTimeout(()=>{
          const all=topics(),next=all.slice(all.findIndex(x=>x.key===from)+1).find(x=>!said(x));
          if(topic===from&&next){topic=next.key;face();}
        },420);}
      }
      for(const b of spec.querySelectorAll('[data-pick]')){const on=[].concat(answers[t.key]||[]).includes(b.dataset.pick);b.classList.toggle('is-on',on);b.setAttribute('aria-pressed',String(on));}
      rail();
    });
    spec.addEventListener('input',event=>{
      const el=event.target;
      if(el.dataset.size){
        el.value=el.value.replace(/[^\d.,]/g,'');
        answers.size={...answers.size,[el.dataset.size]:el.value};
        spec.querySelector('.spec-scale').outerHTML=scale();
      }else if(el.dataset.spec){
        if(el.dataset.spec==='worth')el.value=el.value.replace(/[^\d]/g,'');
        answers[el.dataset.spec]=el.value;
        if(el.matches('textarea'))growing(el);
      }
      rail();
    });
    /* Ce que lit l'atelier : les champs du dossier quand ils existent, des lignes nommées pour le reste. */
    function specBrief(){
      const rows=topics().map(t=>[t,said(t).trim()]).filter(([,v])=>v),out={},own=luxury?{item:'item'}:{size:'dimensions',surface:'medium',technique:'technique'};
      const lines=[];
      for(const [t,v] of rows)own[t.key]?out[own[t.key]]=v:lines.push((t.key==='date'?'Needed by':t.label)+': '+v);
      lines.push('Plaque: '+plaqueText());
      out[luxury?'preferences':'brief']=lines.join('\n');
      return out;
    }
    /* LA PLAQUETTE, à ses vraies proportions : on tire ses bords ou les deux réglages ; le nom y reste gravé au centre. */
    const stage=namePanel.querySelector('.plate-stage'),plate=stage.querySelector('.plate'),engraved=plate.querySelector('.plate-name');
    const plaqueText=()=>fields.plaque.value+' × '+fields.plaque_height.value+' mm';
    let perMm=1;
    function plaque(){
      if(!stage.clientWidth)return;
      const L=Number(fields.plaque.value),H=Number(fields.plaque_height.value);
      perMm=Math.min((stage.clientWidth-64)/long[1],(stage.clientHeight-40)/high[1]);
      const w=L*perMm,h=H*perMm;
      stage.style.setProperty('--w',w.toFixed(1)+'px');stage.style.setProperty('--h',h.toFixed(1)+'px');
      engraved.style.scale=Math.min(h*.46/engraved.offsetHeight,w*.88/engraved.offsetWidth).toFixed(3);
      stage.querySelector('[data-long]').textContent=L+' mm';stage.querySelector('[data-high]').textContent=H+' mm';
    }
    for(const el of [fields.plaque,fields.plaque_height])el.addEventListener('input',plaque);
    new ResizeObserver(plaque).observe(stage);
    document.fonts?.load('400 20px Quantico').then(()=>{sign();money();},()=>{});
    for(const grip of stage.querySelectorAll('[data-grip]')){
      const side=grip.dataset.grip,flat=side==='left'||side==='right',field=flat?fields.plaque:fields.plaque_height,sense=side==='right'||side==='bottom'?1:-1;
      let from=null;
      grip.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
      grip.onpointerdown=e=>{from=[flat?e.clientX:e.clientY,Number(field.value)];grip.setPointerCapture(e.pointerId);};
      grip.onpointermove=e=>{if(!from)return;field.value=from[1]+sense*2*((flat?e.clientX:e.clientY)-from[0])/perMm;plaque();};
      grip.onpointerup=grip.onpointercancel=()=>{from=null;};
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
    const resetPhotos=[...piece.querySelectorAll('[data-slot]'),...photosBox.querySelectorAll('[data-slot]')].map(bindPhoto);
    ready=true;
    function reset(){
      for(const field of Object.values(fields))field.value='';
      groups.forEach(group=>select(group,''));
      if(luxury)select(groups[1],'studio');
      fields.budget.value=floor;money();
      answers={};topic='';drawSpec();fields.plaque.value=long[2];fields.plaque_height.value=high[2];sign();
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
        value('brand'):value('format'));
      for(const t of topics()){
        const v=said(t);if(!v)continue;
        const row=document.createElement('p'),name=document.createElement('span');
        row.className='spec-row';name.textContent=t.label;row.append(name,v);details.append(row);
      }
      for(const [role,image] of photos){
        const img=new Image();img.src=image.src;img.className='tz-review-image';
        img.alt=role==='support'?'Your piece':'Reference';details.append(img);
      }
      const who=known()?value('artist'):choice()==='local'?detail(value('city'),value('country')):'TOTEHM chooses';
      slot('right','Artist',detail(who,'€'+value('budget')));
      slot('name','Name',epoch()+value('signature')).classList.add('tz-review-name');
      const length=document.createElement('p');length.className='spec-row';length.innerHTML='<span>Plaque</span>';length.append(plaqueText());target.querySelector('[data-slot=name] .tz-review-value').append(length);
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
      const brief=Object.fromEntries(['brand','city','country','format']
        .filter(key=>value(key)&&!fields[key].disabled).map(key=>[key,value(key)]));
      const artist=known()?value('artist'):null;
      note.replaceChildren();
      for(const side of ['up','left','right','name']){
        const message=validate(side);
        if(message)return fail(message,side);
      }
      Object.assign(brief,specBrief());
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
