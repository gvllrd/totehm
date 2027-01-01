/* ══ Demande artistique ══ */
/* LE QUESTIONNAIRE de totehm.space, un par mode. Toutes les réponses vivent dans `data` : l'écran les montre, le brouillon
   les garde, l'envoi les lit. Le serveur (`totehmization_submit_v3`) fait foi pour les champs obligatoires et les minimums.
   SIMPLE OU DETAILED (Wah, 31/12 : « à chaque étape soit un parcours simplifié »). Les deux mots se posent sous le titre de l'étape.
   Simple : une question, un geste. Detailed : l'étape entière. Rien n'est perdu en passant de l'un à l'autre : `data-more` ne se montre
   qu'en Detailed, `data-less` qu'en Simple, et la page porte le choix (`.is-detailed` sur le plan). */
const TOTEHM_ORDER=(()=>{
  const brands=['Hermès','Gucci','Louis Vuitton'];
  const pieces=['Handbag','Travel bag','Trunk','Suitcase','Shoes','Small leather goods','Clothing','Accessory'];
  const formats=['Small painting','Medium painting','Large painting','Sculpture','Fine-art photography','Drawing or work on paper','Street-art mural'];
  const shorter={'Fine-art photography':'Photography','Drawing or work on paper':'Work on paper','Street-art mural':'Mural',
    known:'My artist',local:'Find an artist',studio:'TOTEHM chooses'};
  const SOIN='<button type="button" class="soin" role="switch" aria-checked="false" aria-label="Detailed"><span>Simple</span><i aria-hidden="true"></i><span>Detailed</span></button>';
  const epoch=()=>{const d=new Date();return Math.max(0,d.getUTCFullYear()-2026-(d.getUTCMonth()<5?1:0))+'.';};
  /* Le Paper se découvre sur totehm.com ; `for` y dit quelle demande attend, pour y revenir. */
  const PAPER_PAGE='https://www.totehm.com/paper';
  /* La plaquette, en mm : [mini, maxi, départ] de la longueur, puis de la hauteur. */
  const PLAQUE={artwork:[[40,120,80],[20,60,40]],luxury:[[20,60,40],[10,30,20]]};
  const MARK='<svg class="mark" viewBox="2.5 0 527 100" aria-hidden="true"><path d="M24 28H60M42 28V75M191 28H237M214 28V75M275 25V75M275 28H311M275 50H306M275 72H312M358 25V75M399 25V75M358 50H399M453 75V30L479 64L505 30V75"/><ellipse cx="130" cy="50" rx="26" ry="22.5"/></svg>';
  /* LE STYLE : neuf, toujours choisi. Une Vision est abstraite et rêveuse, une Story se lit et se porte : l'ordre le dit. */
  const DIRECTION={artwork:['Abstract','Dreamlike','Surreal','Minimal','Symbolic','Geometric','Landscape','Portrait','Lettering'],
    luxury:['Symbolic','Portrait','Lettering','Geometric','Abstract','Surreal','Landscape','Minimal','Dreamlike']};
  const PALETTE=['Black & white','Muted','Vivid','Dark','Luminous','Artist decides'];
  const FLAT=['Canvas','Linen','Wood panel','Paper','Metal','Artist decides'];
  const SURFACE={'Sculpture':['Bronze','Stone','Wood','Ceramic','Resin','Steel','Artist decides'],
    'Fine-art photography':['Fine-art paper','Baryta paper','Aluminium','Acrylic glass','Artist decides'],
    'Drawing or work on paper':['Cotton paper','Washi','Kraft','Board','Artist decides'],
    'Street-art mural':['Brick','Concrete','Plaster','Wood','Metal shutter']};
  const TECHNIQUE={'Sculpture':['Cast','Carved','Modelled','Assembled','Welded','Artist decides'],
    'Fine-art photography':['Colour','Black & white','Film','Digital','Artist decides'],
    'Drawing or work on paper':['Ink','Charcoal','Graphite','Pastel','Watercolour','Collage','Artist decides'],
    'Street-art mural':['Spray paint','Acrylic','Stencil','Paste-up','Mosaic','Artist decides']};
  /* LA FAISABILITÉ : ce qui passe une porte, ce que mesure un rouleau de papier, ce qu'un matériau supporte. Des limites physiques,
     jamais un prix. Elles se disent pendant qu'on choisit, avec la touche qui les règle ; l'artiste garde le dernier mot.
     En cm : le grand côté, le petit, la profondeur. Une pièce de luxe existe déjà : sa limite n'arrête qu'une erreur de frappe. */
  const REACH={painting:[300,200,10,'Paintings are made up to 300\u00a0×\u00a0200\u00a0cm, so they can travel.'],'Fine-art photography':[250,150,10,'Prints are made up to 250\u00a0×\u00a0150\u00a0cm, the width of the paper.'],
    'Drawing or work on paper':[200,140,10,'Sheets go up to 200\u00a0×\u00a0140\u00a0cm, the width of the roll.'],Sculpture:[250,200,200,'Sculptures are made up to 250\u00a0×\u00a0200\u00a0cm, so they can travel.'],'Street-art mural':[2000,1000,50,'Murals go up to 20\u00a0×\u00a010\u00a0m.'],
    Handbag:[70,60,50],'Travel bag':[100,70,60],Trunk:[200,120,120],Suitcase:[100,70,60],Shoes:[90,45,45],'Small leather goods':[50,40,30],Clothing:[220,220,60],Accessory:[250,220,60]};
  /* Un matériau et la technique qu'il refuse : pourquoi, et celle qui lui va. */
  const REFUSE={Bronze:[['Carved'],'Bronze is cast, not carved.','Cast'],Stone:[['Cast','Modelled','Welded'],'Stone is carved.','Carved'],Wood:[['Cast','Modelled','Welded'],'Wood is carved or assembled.','Carved'],
    Ceramic:[['Welded'],'Ceramic is modelled, then fired.','Modelled'],Resin:[['Welded'],'Resin is cast.','Cast'],Steel:[['Carved','Modelled'],'Steel is welded.','Welded'],
    Metal:[['Watercolour'],'Watercolour does not hold on metal.','Acrylic'],'Metal shutter':[['Mosaic'],'A shutter moves. Mosaic would not hold.','Spray paint']};
  /* Les délais des conditions publiées : trente jours pour trouver l'artiste, deux semaines pour l'œuvre. */
  const WORK=14,FIND=30,day=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
  const shown=date=>new Date(date+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  /* Les précisions, une rubrique à la fois, aucune obligatoire. */
  const topicsOf=(kind,step,format)=>step==='photo'?[
    {key:'material',label:'Material',set:'surface',options:['Smooth leather','Grained leather','Suede','Coated canvas','Exotic leather','Textile','Not sure']},
    {key:'condition',label:'Condition',set:'wear',options:['New','Light wear','Visible wear','Damaged']},
    {key:'size',label:'Size'},
    {key:'worth',label:'Value'}
  ]:[
    {key:'palette',label:'Colours',set:'palette',options:PALETTE},
    ...(kind==='luxury'?[]:[
      {key:'technique',label:'Technique',set:'technique',options:TECHNIQUE[format]||['Oil','Acrylic','Watercolour','Spray paint','Mixed media','Gold leaf','Artist decides']},
      {key:'surface',label:'Surface',set:'surface',options:SURFACE[format]||FLAT},
      ...(/Sculpture|mural/.test(format)?[]:[{key:'frame',label:'Frame',set:'frame',options:['Unframed','Floating frame','Classic frame','Under glass']}])]),
    {key:'idea',label:'Idea'},
    {key:'reference',label:'Reference'},
    {key:'date',label:'Date'}
  ];
  const esc=v=>String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  /* L'acompte : un dixième du budget, arrondi au centime du dessus, comme le compte le serveur. */
  const money_=cents=>'€'+(cents/100).toLocaleString('en',{maximumFractionDigits:2}),deposit=cents=>money_(Math.ceil(cents/10));
  /* LE NOM PROPOSÉ : les premiers mots entiers de la box, quatorze signes, comme le grave le serveur (`_totehmize_name`). */
  function engravable(words){
    const plain_=String(words||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
    const name=plain_.length<=14?plain_:plain_[14]==='-'?plain_.slice(0,14):plain_.slice(0,14).replace(/-[^-]*$/,'');
    return name.length<2?'':name;
  }
  /* UNE SAISIE EST UNE BOX, noire : le filet, et la question qui laisse sa place à la réponse. */
  const say=(label,field)=>`<label class="say"><span>${label}</span>${field}</label>`;
  const line=(key,label,max=200,auto='off')=>say(label,`<textarea class="say-in" rows="1" data-key="${key}" placeholder=" " maxlength="${max}" enterkeyhint="done" autocapitalize="words" autocomplete="${auto}"></textarea>`);
  const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.6 20C5.6 16.2 3.6 13 4 9.5C4.3 6.8 6.4 5 8.8 5C10.6 5 12 5.9 12.7 7.4C13.8 5.9 15.4 5 17.2 5C19.6 5 21.3 6.8 21 9.5C20.6 13 17.5 16.2 10.6 20Z"/></svg>';
  /* UN CHOIX EST UN DESSIN : gris au repos, blanc et cerné quand il est pris. Le retoucher le rend. */
  const tile=(set,value,cls='')=>`<button type="button" class="tile${cls}" data-value="${esc(value)}" aria-pressed="false">${set?TOTEHM_ART.draw(set,value):''}<span>${esc(shorter[value]||value)}</span></button>`;
  const tiles=(key,label,set,rows,{cls='',many=false,minor=99}={})=>`<div class="tiles ${cls}" data-tiles="${key}"${many?' data-many':''} role="group" aria-label="${label}">${rows.map((v,i)=>tile(set,v,(i>=minor?' is-minor':'')+(v==='Artist decides'?' is-open':''))).join('')}</div>`;
  /* LA VILLE. On demande la ville, jamais le pays : la liste de l'écosystème le trouve. Entre deux homonymes, celle qui est à
     moins de mille kilomètres de l'heure du téléphone, sinon la plus grande. Une ville que la liste ignore ne bloque rien :
     son pays reste à confirmer. `GREAT` : les quatre très grandes que la liste range après un homonyme. */
  const UNKNOWN='To confirm',GREAT={london:'GB',santiago:'CL','los angeles':'US',sydney:'AU'};
  const plain=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  let atlas=null;
  const cities=()=>atlas??=fetch('/cities.json').then(r=>{if(!r.ok)throw new Error('cities');return r.json();}).then(list=>{
    const by=new Map();for(const c of list.cities){const k=plain(c[0]);by.has(k)?by.get(k).push(c):by.set(k,[c]);}return by;
  }).catch(()=>{atlas=null;return new Map();});
  async function cityOf(name){
    const by=await cities(),rank=c=>c[4]===GREAT[plain(c[0])]?0:c[3],named=k=>[...by.get(plain(k))||[]].sort((a,b)=>rank(a)-rank(b));
    const all=named(name),home=named(Intl.DateTimeFormat().resolvedOptions().timeZone?.split('/').pop())[0];
    const far=c=>home?Math.hypot(c[1]-home[1],(c[2]-home[2])*Math.cos(c[1]*Math.PI/180))*111:1e5;
    const c=all.filter(c=>far(c)<1000).sort((a,b)=>far(a)-far(b))[0]||all[0];
    return c&&{city:c[0],country:c[4]?new Intl.DisplayNames(['en'],{type:'region'}).of(c[4]):'',twin:all.some(o=>o[4]!==c[4])||(!!home&&far(c)>4000)};
  }
  const within=(promise,ms)=>{let t;return Promise.race([promise,new Promise((_,no)=>{t=setTimeout(()=>no(new Error('timeout')),ms);})]).finally(()=>clearTimeout(t));};
  const MAX=12582912,TYPES={'image/png':'png','image/webp':'webp','image/jpeg':'jpg'};
  /* Une photo que le coffre refuserait (HEIC, plus de 12 Mo) est refaite en JPEG ; une photo acceptée part telle quelle. */
  async function readable(file){
    const src=URL.createObjectURL(file),img=new Image();img.src=src;
    try{
      await img.decode();
      let blob=file,width=img.naturalWidth,height=img.naturalHeight;
      if(!TYPES[file.type]||file.size>MAX)for(const side of [4096,2560]){
        const k=Math.min(1,side/Math.max(width,height)),canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(width*k));canvas.height=Math.max(1,Math.round(height*k));
        const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.88));
        if(!blob)throw new Error('image');
        if(blob.size<=MAX){width=canvas.width;height=canvas.height;break;}
      }
      if(blob.size>MAX)throw new Error('size');
      return {file:blob,width,height,key:crypto.randomUUID()+'.'+TYPES[blob.type]};
    }finally{URL.revokeObjectURL(src);}
  }
  function mount({sb,kind,plan,path,source,login,onSuccess,onRequests,go,changed=()=>{},detail=()=>{},dream=()=>{},vault}){
    const luxury=kind==='luxury';
    const panel=step=>plan.querySelector('[data-pos="'+step+'"] [data-order="'+kind+'"]');
    const P=Object.fromEntries(path.filter(step=>step!=='element').map(step=>[step,panel(step)]));
    const floor=CREATION_BUDGET.minimum[kind]/100,[long,high]=PLAQUE[kind];
    const blank=()=>({size:{},zone:[],artist_choice:'studio',budget:String(floor),plaque:String(long[2]),plaque_height:String(high[2])});
    let data=blank();
    const text=key=>String(data[key]??'').trim();
    const detailed=()=>plan.classList.contains('is-detailed');
    const money=`<div class="say say-money"><span>Budget · ${CREATION_BUDGET.from(kind).toLowerCase()}</span><div>
        <button type="button" class="k2 bq-paper-key" data-step="-1" aria-label="Lower the budget"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10"/></svg></button>
        <label><i>€</i><input data-key="budget" aria-label="Budget in euros" inputmode="decimal" maxlength="12" autocomplete="off" enterkeyhint="done"></label>
        <button type="button" class="k2 bq-paper-key" data-step="1" aria-label="Raise the budget"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg></button></div></div>`;
    const snap=(role,title,action,cls='')=>`<div class="snap"${cls} data-slot="${role}">
      <button type="button" class="snap-view" data-camera aria-label="${action}">${TOTEHM_ART.camera}<b>${title}</b><img alt="" hidden></button>
      <div class="snap-acts"><button type="button" data-gallery>Import from gallery</button><button type="button" data-remove hidden>Remove</button></div>
      <input type="file" accept="image/*" capture="environment" hidden><input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" hidden>
      <p class="tz-note" data-photo-note role="status"></p></div>`;
    /* Le questionnaire se laisse aussi ouvert que le membre le veut ; trois réponses comptent d'abord. */
    const OPEN='<p class="hint">Leave it as open as you wish. The piece, its style and your budget guide the artist.</p>';
    /* LE MÊME LIEU : l'histoire ou la vision prend corps avec quelqu'un de la même ville. On demande la ville, le cœur dit pourquoi. */
    const OWN=luxury?'story':'vision';
    const near=`<h2>Tell me your city</h2><p class="hint">Your ${OWN} takes shape with someone ${luxury?'who walks the same streets':'who lives under the same sky'}.</p>
      <div class="say-heart">${line('place','Your city',120,'address-level2')}<button type="button" class="k2 bq-paper-key is-heart" data-heart aria-label="The same space" aria-haspopup="dialog">${HEART}</button></div>
      <p class="echo" data-echo role="status"></p><p class="hint" data-twin hidden></p>`;
    const hand=`<div data-more><h2>By whose hand?</h2>${tiles('artist_choice','Artist','artist',['studio','known','local'])}<div data-known hidden>${line('artist','Artist name')}</div></div>`;
    const style=soin=>`<h2>Choose an artistic style</h2>${soin}<p class="hint">It guides the artist. The interpretation stays free.</p>${tiles('direction','Artistic style','direction',DIRECTION[kind])}`;
    /* L'ACOMPTE : dit à l'endroit où l'on choisit son budget, jamais découvert au moment de payer. */
    const today='<p class="hint" data-today></p>';
    if(luxury){
      P.piece.innerHTML=`<h2>Entrust your luxury piece</h2>${OPEN}
        ${tiles('brand','House','',brands,{cls:'is-house'})}
        ${tiles('item','Your piece','piece',pieces,{cls:'is-piece',minor:6})}
        <p class="legal">Independent artistic customization service. TOTEHM is not affiliated with, endorsed by or sponsored by Hermès, Gucci or Louis Vuitton.</p>`;
      P.photo.innerHTML=`<h2>Present your piece</h2>${SOIN}<div data-more>${line('model','Model, year',60)}</div>
        ${snap('support','Snap a piece','Snap a piece, take a photo')}<div class="spec" data-rail data-more></div>`;
      P.direction.innerHTML=`${style(SOIN)}
        <div data-more><h2>Where should it live?</h2><div data-zone></div></div>`;
      P.artist.innerHTML=near.replace('</h2>','</h2>'+SOIN)+hand+money+today;
    }else{
      P.piece.innerHTML=`<h2>Compose your artwork</h2>${SOIN}${OPEN}
        ${tiles('format','Format','work',formats,{cls:'is-work',minor:4})}<div data-more><div data-size-box hidden></div></div>`;
      P.direction.innerHTML=style('');
      P.artist.innerHTML=near.replace('</h2>','</h2>'+SOIN)+hand;
      /* CRÉÉE OU TROUVÉE (Wah, 31/12 : « soit créer une œuvre d'art, soit en trouver une qui match parfaitement »). Sans réponse, les deux. */
      P.place.innerHTML=`<h2>Your budget</h2>${SOIN}<p class="hint">The higher it is, the more sought-after the artist.</p>${money}${today}
        <div data-more><h2>Created, or found?</h2>${tiles('way','How it comes to you','way',['Created for me','Found for me'],{cls:'is-pair'})}<p class="hint">Found: a work that already says it. Leave both open to receive both.</p></div>`;
    }
    P.taste.innerHTML='<h2 data-more>Say more, or let the artist surprise you</h2><h2 data-less>A style you love</h2>'+SOIN+'<p class="hint" data-more>Everything here is optional. The less you say, the freer the artist.</p><p class="hint" data-less>One image is enough, or none. The artist stays free.</p><div data-one data-less></div><div class="spec" data-rail data-more></div>';
    P.name.innerHTML=`<h2>Engrave your ${OWN}</h2>${SOIN}<div class="plate-stage">
        <label class="plate" data-finish="${luxury?'terracotta':'brass'}"><span class="plate-name"><b data-epoch></b><input data-key="signature" name="signature" aria-label="Name to engrave" maxlength="14" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></span><span class="plate-mark">${MARK}</span></label>
        ${['right','left','bottom','top'].map(side=>`<i class="plate-grip" data-grip="${side}" data-more aria-hidden="true"></i>`).join('')}
        <output data-long data-more></output><output data-high data-more></output></div>
      <p class="tz-note" data-available role="status"></p>
      <div class="plate-size" data-more><label>Length<input type="range" data-key="plaque" name="plaque" min="${long[0]}" max="${long[1]}" step="1" aria-label="Plaque length in millimetres"></label>
        <label>Height<input type="range" data-key="plaque_height" name="plaque_height" min="${high[0]}" max="${high[1]}" step="1" aria-label="Plaque height in millimetres"></label></div>
      <p class="hint">Engraved twice: on the plaque, and in the web. Tap to write<span data-more>, pull the edges to size it</span>.</p>`;
    P.review.innerHTML=`<form novalidate><h2>Your request</h2>${SOIN}<div class="atelier-report"></div>
      <div class="freedom"><div data-call hidden><h3></h3><p></p><button type="button" class="soin side" role="switch" aria-label="Ask them"><span>Not now</span><i aria-hidden="true"></i><span>Ask them</span></button></div>
        <h3>An artistic interpretation</h3><p>The artist reads your box and your answers freely, and may follow them or not. The finished piece is delivered as the artist made it: a surprise.</p>
        <div data-more><h3>Within reach</h3><div data-within></div><p>If the size, the date or the budget cannot be met, you receive another proposal. You approve the quote before work begins.</p></div>
        <h3 data-deposit-title></h3><p>10% of your budget. It comes off the final price. If the artist says no, or you refuse the quote, it comes back in full.</p></div>
      <div class="due" data-due><a href="${PAPER_PAGE}?for=${kind}" aria-label="TOTEHM Paper">${TOTEHM_ART.paper()}</a><p></p></div>
      <p class="tz-note" data-right role="status"></p>
      <button type="button" class="quiet" data-see-requests hidden>Open My TOTEHM Cards</button>
      <a class="quiet" href="${PAPER_PAGE}?for=${kind}" data-paper hidden>Discover the TOTEHM Paper</a>
      <button type="submit" class="cta">Totehmize</button>
      <output class="tz-note" role="status" aria-live="polite"></output></form>`;
    for(const step of ['piece','photo','taste','place'])P[step]?.insertAdjacentHTML('beforeend','<div class="reach" data-reach role="status"></div>');
    /* Le Paper se pose quand on arrive sur lui, une fois par récapitulatif. */
    new IntersectionObserver(([e])=>{if(e.isIntersecting)e.target.classList.add('is-seen');},{threshold:.35}).observe(P.review.querySelector('[data-due]'));
    const panels=Object.values(P),all=selector=>panels.flatMap(p=>[...p.querySelectorAll(selector)]);
    const input=key=>all('[data-key="'+key+'"]')[0];
    const report=P.review.querySelector('.atelier-report'),note=P.review.querySelector('output'),action=P.review.querySelector('[type=submit]');
    const photos=new Map(),slots=new Map();
    let uid,busy=false,pending=0,revision=0,rightsRun=0,reviewRun=0,checked=null,timer=0,signatureRun=0;
    const touch=()=>changed(kind);

    /* ── LES DIMENSIONS ── */
    const number=v=>{const n=Number(String(v||'').replace(',','.'));return Number.isFinite(n)&&n>0?n:0;};
    const sizeText=()=>{const {h,w,d}=data.size||{};return number(h)&&number(w)?'H '+number(h)+' × W '+number(w)+(number(d)?' × D '+number(d):'')+' cm':'';};
    /* L'OBJET GRANDIT : la pièce choisie, dessinée à l'échelle. On tire son coin, elle suit le doigt ; on écrit un chiffre, elle y va.
       Tant qu'on n'y touche pas, elle reste grise, à une taille courante, et rien n'est demandé à l'artiste. */
    const ART=TOTEHM_ART.size,sizer=document.createElement('div');sizer.className='sizer';
    sizer.innerHTML=`<div class="size-stage"><svg class="ill size-view" viewBox="0 0 320 216" role="img"></svg><button type="button" class="size-grip" aria-label="Pull to make it grow. Arrow keys work too."><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 16L16 8M10 8H16V14"/></svg></button></div>
      <div class="size-says"><p class="hint" data-size-says></p><button type="button" class="quiet" data-size-open hidden>Leave its size open</button></div>
      <div class="spec-size">${[['h','Height'],['w','Width'],['d','Depth']].map(([k,l])=>`<label class="say"><span>${l}</span><input class="say-in" data-size="${k}" placeholder=" " inputmode="decimal" maxlength="6" autocomplete="off" enterkeyhint="done"><i>cm</i></label>`).join('')}</div>`;
    const view=sizer.querySelector('.size-view'),pullKey=sizer.querySelector('.size-grip'),calm=matchMedia('(prefers-reduced-motion:reduce)');
    let drawn=null,growth=0,pulled=null;
    const subject=()=>(luxury?data.item:data.format)||'Handbag',isPainting=()=>/painting$/.test(data.format||'');
    /* Un seul côté écrit : l'autre suit les proportions du dessin, à l'écran seulement. */
    function target(){
      const name=subject(),[rh,rw]=ART.rest(name),{h,w,d}=data.size||{},H=number(h)||(number(w)?number(w)*rh/rw:rh),W=number(w)||(number(h)?number(h)*rw/rh:rw);
      return {name,h:H,w:W,d:number(d),k:pulled?pulled.k:ART.camera(name,H,W)};
    }
    function show(s){
      drawn=s;const out=ART.scale(s.name,s.h,s.w,s.d,s.k);
      view.innerHTML=out.svg;pullKey.style.left=out.grip[0]/3.2+'%';pullKey.style.top=out.grip[1]/2.16+'%';
      view.setAttribute('aria-label',(shorter[s.name]||s.name)+' next to '+out.beside+(sizeText()?', '+sizeText():''));
    }
    function grow(at=drawn){
      cancelAnimationFrame(growth);growth=0;
      const to=target(),said=!!(data.size?.h||data.size?.w||data.size?.d);
      sizer.classList.toggle('is-said',said);sizer.querySelector('[data-size-open]').hidden=!said;
      const says=sizer.querySelector('[data-size-says]');says.classList.toggle('is-out',said);says.textContent=luxury?'Pull it until it is your piece, or leave its size open.':'Pull it and it grows, or leave its size to the artist.';
      if(!at||pulled||calm.matches||!sizer.isConnected){show(to);return;}
      if(['h','w','d','k'].every(p=>Math.abs(at[p]-to[p])<.01)){show(to);return;}
      const from={...at},t0=performance.now();
      const tick=now=>{const p=Math.min(1,Math.max(0,(now-t0)/520)),e=1-(1-p)**4,mix=q=>from[q]+(to[q]-from[q])*e;
        show({name:to.name,h:mix('h'),w:mix('w'),d:mix('d'),k:mix('k')});growth=p<1?requestAnimationFrame(tick):0;};
      show({...from,name:to.name});growth=requestAnimationFrame(tick);
    }
    /* Sous le doigt, l'objet s'arrête où s'arrête le possible. Une œuvre plate garde l'autre côté, un objet ses proportions. */
    const limit=()=>luxury&&!data.item?[250,220,120]:REACH[isPainting()?'painting':subject()];
    function held(h,w){
      const [long,short]=limit();
      if(isPainting()||/photography|paper|mural/.test(subject()))return h>=w?[Math.min(h,long),Math.min(w,short)]:[Math.min(h,short),Math.min(w,long)];
      const k=Math.min(1,long/Math.max(h,w),short/Math.min(h,w));return k<1?[Math.floor(h*k+1e-6),Math.floor(w*k+1e-6)]:[h,w];
    }
    /* Une taille est celle d'UN objet : `of` le retient. Une peinture qui grandit change de format, sa touche s'allume. */
    function measured(size){
      data.size=size.h||size.w||size.d?{...size,of:subject()}:{};
      const h=number(size.h),w=number(size.w);
      if(!luxury&&isPainting()&&h&&w){const name=ART.paintingOf(h,w);if(name!==data.format){data.format=data.size.of=name;redraw();return;}}
      grow();paint();
    }
    const spot=e=>{const r=view.getBoundingClientRect();return [(e.clientX-r.left)/r.width*320,(e.clientY-r.top)/r.height*216];};
    pullKey.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
    pullKey.onpointerdown=e=>{
      e.stopPropagation();cancelAnimationFrame(growth);const t=target();show(t);
      const [x,y]=spot(e),[gx,gy]=ART.scale(t.name,t.h,t.w,t.d,t.k).grip;
      pulled={k:t.k,dx:gx-x,dy:gy-y,like:[t.h,t.w],moved:false};pullKey.setPointerCapture(e.pointerId);sizer.classList.add('is-pulled');
    };
    pullKey.onpointermove=e=>{
      if(!pulled)return;const [x,y]=spot(e),out=ART.pull(subject(),x+pulled.dx,y+pulled.dy,pulled.k,pulled.like);
      if(!pulled.moved&&out.h===Math.round(drawn.h/out.step)*out.step&&out.w===Math.round(drawn.w/out.step)*out.step)return;
      const [h,w]=held(out.h,out.w);pulled.moved=true;measured({...data.size,h:String(h),w:String(w)});
    };
    pullKey.onpointerup=pullKey.onpointercancel=()=>{if(!pulled)return;const {moved}=pulled;pulled=null;sizer.classList.remove('is-pulled');grow();if(moved)touch();};
    pullKey.addEventListener('keydown',e=>{
      const by={ArrowUp:[1,0],ArrowDown:[-1,0],ArrowRight:[0,1],ArrowLeft:[0,-1]}[e.key];if(!by)return;
      e.preventDefault();e.stopPropagation();
      const t=target(),step=ART.step(t.name)*(e.shiftKey?10:1),on=(v,n)=>Math.max(step,Math.round((v+n*step)*2)/2),[h,w]=held(on(t.h,by[0]),on(t.w,by[1]));
      measured({...data.size,h:String(h),w:String(w)});touch();
    });
    sizer.querySelector('[data-size-open]').onclick=()=>{measured({});touch();pullKey.focus({preventScroll:true});};
    /* Chaque fois qu'il arrive à l'écran, l'objet part plus petit et prend sa taille : on comprend qu'il grandit. */
    const settled=()=>{const t=target();grow({...t,h:t.h*.55,w:t.w*.55});};

    /* ── UNE RÉPONSE, DITE ── */
    function said(key){
      if(key==='size')return sizeText();
      if(key==='date')return data.date?shown(data.date):'';
      if(key==='worth')return text('worth')?'€'+text('worth'):'';
      if(key==='reference'){const n=['reference',...(luxury?[]:['support'])].filter(r=>photos.has(r)).length;return n?n+(n>1?' photos':' photo'):'';}
      return [].concat(data[key]||[]).join(' · ').trim();
    }

    /* ── LES PRÉCISIONS : un rail de rubriques, une seule ouverte ── */
    const references=document.createElement('div');references.className='snap-pair';
    references.innerHTML=snap('reference','A style you love','Photograph a style you love')+(luxury?'':snap('support','A photo that matters','Photograph something that matters',' data-more'));
    function rail(step,first){
      const host=P[step].querySelector('[data-rail]');let topic=first,onward=0;
      const topics=()=>topicsOf(kind,step,data.format);
      host.innerHTML='<div class="spec-rail"></div><div class="spec-face" role="group"></div>';
      const keys=host.firstChild,facing=host.lastChild;
      function face(){
        const t=topics().find(x=>x.key===topic);
        for(const kept of [references,sizer])if(facing.contains(kept))kept.remove();
        facing.hidden=!t;facing.replaceChildren();
        if(t){
          facing.setAttribute('aria-label',t.label);
          facing.innerHTML=t.options?tiles(t.key,t.label,t.set,t.options,{cls:'is-swatch'}):
            t.key==='size'?'':
            t.key==='worth'?say('Current value in €','<input class="say-in" data-key="worth" placeholder=" " maxlength="12" inputmode="numeric" autocomplete="off" enterkeyhint="done">'):
            t.key==='date'?say('Needed by',`<input class="say-in" type="date" data-key="date" min="${day(WORK)}">`):
            t.key==='idea'?say('Colours, mood, what matters, what to avoid','<textarea class="say-in" data-key="idea" rows="2" maxlength="800" placeholder=" "></textarea>'):'';
          if(t.key==='reference'&&detailed())facing.append(references);
          if(t.key==='size'){facing.append(sizer);settled();}
        }
        paint();
      }
      function draw(){
        if(!topics().some(t=>t.key===topic))topic=first;
        keys.innerHTML=topics().map(t=>`<button type="button" data-topic="${t.key}" aria-expanded="false"><span>${t.label}</span><b></b></button>`).join('');
        face();
      }
      function label(){
        for(const b of keys.children){
          const v=said(b.dataset.topic);
          b.setAttribute('aria-expanded',String(b.dataset.topic===topic));b.classList.toggle('is-said',!!v);
          b.querySelector('b').textContent=b.dataset.topic==='size'&&v?[data.size.h,data.size.w,data.size.d].filter(Boolean).join(' × '):v;
        }
      }
      keys.addEventListener('click',e=>{
        const b=e.target.closest('[data-topic]');if(!b)return;
        clearTimeout(onward);topic=topic===b.dataset.topic?'':b.dataset.topic;face();
        if(topic)facing.scrollIntoView({block:'nearest',behavior:'smooth'});
      });
      return {draw,label,topics,open(key){topic=key;face();},
        /* une réponse simple ouvre d'elle-même la rubrique suivante restée vide */
        next(){clearTimeout(onward);const from=topic;onward=setTimeout(()=>{
          const rest=topics(),after=rest.slice(rest.findIndex(x=>x.key===from)+1).find(x=>!said(x.key));
          if(topic===from&&after){topic=after.key;face();}
        },480);}};
    }
    const rails={taste:rail('taste','palette'),...(luxury?{photo:rail('photo','material')}:{})};
    /* L'image de style n'a qu'une place à la fois : seule en Simple, dans sa rubrique en Detailed. */
    const one=P.taste.querySelector('[data-one]');
    function soin(){
      if(detailed())rails.taste.draw();else one.append(references);
      if(sizer.isConnected)settled();
      plaque();paint();
      if(!P.review.closest('.tzv').inert)review();
    }

    /* ── L'ÉCRAN DIT CE QUE `data` CONTIENT ── */
    const ruler=document.createElement('canvas').getContext('2d');
    const wide=(value,size,family='Quantico,sans-serif')=>{ruler.font='400 '+size+'px '+family;return Math.ceil(ruler.measureText(value).width)+2;};
    const growing=el=>{if(CSS.supports('field-sizing','content'))return;el.style.height='auto';el.style.height=el.scrollHeight+'px';};
    function paint(){
      for(const group of all('[data-tiles]')){
        const picked=[].concat(data[group.dataset.tiles]||[]);
        group.classList.toggle('is-answered',picked.length>0);
        for(const b of group.children){const on=picked.includes(b.dataset.value);b.classList.toggle('is-on',on);b.setAttribute('aria-pressed',String(on));}
      }
      for(const el of all('[data-key]')){
        const v=data[el.dataset.key]??'';
        if(document.activeElement!==el&&el.value!==String(v))el.value=v;
        if(el.matches('textarea'))growing(el);
      }
      for(const el of all('[data-size]'))if(document.activeElement!==el)el.value=data.size?.[el.dataset.size]||'';
      for(const el of all('[data-known]'))el.hidden=data.artist_choice!=='known';
      const budget=input('budget');budget.style.width=wide(budget.value||'0',30,getComputedStyle(budget).fontFamily)+'px';
      for(const el of all('[data-step="-1"]'))el.disabled=!(Number(String(data.budget).replace(',','.'))>floor);
      const cents=CREATION_BUDGET.parse(kind,text('budget'));
      for(const el of all('[data-today]'))el.textContent=cents?deposit(cents)+' today, taken off the final price.':'';
      P.review.querySelector('[data-deposit-title]').textContent=cents?deposit(cents)+' today':'A deposit';
      for(const r of Object.values(rails))r.label();
      const notes=reach();
      for(const host of all('[data-reach]')){
        const n=notes.find(x=>P[x.step]===host.parentNode),now=n?[n.text,...(n.fixes||[]).map(f=>f[0])].join('|'):'';
        if(host.dataset.reach===now)continue;
        host.dataset.reach=now;host.replaceChildren();
        if(!n)continue;
        host.append(Object.assign(document.createElement('p'),{textContent:n.text}));
        for(const [label,settle] of n.fixes||[])host.append(Object.assign(document.createElement('button'),{type:'button',className:'quiet',textContent:label,onclick(){settle();redraw();touch();}}));
      }
    }
    /* CE QUI RÉSISTE, étape par étape : la phrase, les touches qui règlent, et si la suite l'attend (`firm`). Le reste accompagne la demande. */
    function reach(){
      const out=[],tell=(firm,step,text,fixes,topic)=>out.push({firm,step,text,fixes,topic});
      const {h:hh,w:ww,d:dd}=data.size||{},h=number(hh),w=number(ww),d=number(dd),big=Math.max(h,w),small=Math.min(h,w),name=subject(),own=data.format;
      if((luxury||own)&&(h||w||d)){
        const [long,short,deep,why]=limit(),step=luxury?'photo':'piece',wide=big>long||small>short,over=wide||d>deep;
        const wall=['Make it a mural',()=>{data.format='Street-art mural';data.size={...data.size,d:'',of:data.format};}];
        if(over&&luxury)tell(true,step,'A piece of this size? Check the numbers.',[['Leave its size open',()=>{data.size={};grow();}]],'size');
        else if(over){
          const k=Math.min(1,long/(big||1),short/(small||1)),fit=v=>v?Math.floor(v*k*2+1e-6)/2:0,to=[fit(h),fit(w),Math.min(d,deep)].filter(Boolean).join(' × ')+' cm';
          tell(true,step,wide?why:'Keep it under '+deep+' cm deep.',[['Make it '+to,()=>{data.size={...data.size,h:h?String(fit(h)):'',w:w?String(fit(w)):'',d:d?String(Math.min(d,deep)):''};grow();}],...(isPainting()&&wide?[wall]:[])],'size');
        }else if(isPainting()&&(big===long||small===short))tell(false,step,'As large as a painting is made here. Larger, it becomes a mural.',[wall]);
      }
      const refused=REFUSE[data.surface];
      if(!luxury&&refused?.[0].includes(data.technique))tell(true,'taste',refused[1],[['Choose '+refused[2],()=>{data.technique=refused[2];}]],'technique');
      if(data.date&&data.date<day(WORK))tell(true,'taste','The work itself takes about two weeks.',[['Choose '+shown(day(WORK)),()=>{data.date=day(WORK);}]],'date');
      else if(data.date&&data.date<day(FIND+WORK)&&data.artist_choice!=='known')tell(false,'taste','Finding your artist takes about 30 days, the work about two weeks. Before '+shown(day(FIND+WORK)).replace(/ /g,'\u00a0')+', your date is a wish.',
        [['Choose '+shown(day(FIND+WORK)),()=>{data.date=day(FIND+WORK);}]]);
      if(luxury&&data.condition==='Damaged')tell(false,'photo','Paint covers, it does not repair. The artist studies your photo first.');
      if(own==='Street-art mural')tell(false,'piece','The wall must be yours, or its owner must agree.');
      const euros=(CREATION_BUDGET.parse(kind,text('budget'))||0)/100;
      if(!luxury&&own&&euros&&euros<floor*2&&(/Large|mural/.test(own)||big>=(own==='Sculpture'?100:200)))tell(false,'place','Budgets begin at €'+floor+'. For a work this large, the artist may ask for more.');
      return out;
    }
    let zoneOf=null,formatOf=null;
    /* La zone se dessine sur la pièce choisie ; la matière et la technique suivent le format. */
    function redraw(){
      if(luxury&&zoneOf!==(data.item||'')){
        zoneOf=data.item||'';if(zoneOf&&data.size?.of&&data.size.of!==zoneOf)data.size={};const parts=TOTEHM_ART.zonesOf(zoneOf);
        data.zone=(data.zone||[]).filter(z=>parts.includes(z));
        P.direction.querySelector('[data-zone]').innerHTML=`<div class="tiles is-swatch" data-tiles="zone" data-many role="group" aria-label="Where to paint">${parts.map(z=>`<button type="button" class="tile" data-value="${z}" aria-pressed="false">${TOTEHM_ART.zone(zoneOf,z)}<span>${z}</span></button>`).join('')}</div>`;
      }
      if(!luxury&&formatOf!==(data.format||'')){
        formatOf=data.format||'';
        if(formatOf&&data.size?.of&&data.size.of!==formatOf)data.size={};
        for(const t of topicsOf(kind,'taste',data.format))if(t.options&&data[t.key]&&!t.options.includes(data[t.key]))delete data[t.key];
        if(/Sculpture|mural/.test(formatOf))delete data.frame;
        const box=P.piece.querySelector('[data-size-box]');
        box.hidden=!formatOf;if(formatOf&&!box.childElementCount){box.innerHTML='<h2>Its size</h2>';box.append(sizer);settled();}
        rails.taste.draw();
      }
      if(sizer.isConnected)grow();
      paint();
    }
    for(const root of panels){
      root.addEventListener('click',e=>{
        const b=e.target.closest('[data-tiles] [data-value]'),by=e.target.closest('[data-step]');
        if(by){
          const up=by.dataset.step==='1',now=Number(text('budget').replace(',','.'))||0,step=now-(up?0:1)<2000?50:now-(up?0:1)<10000?250:1000;
          data.budget=String(Math.max(floor,up?(Math.floor(now/step)+1)*step:(Math.ceil(now/step)-1)*step));input('budget').value=data.budget;paint();touch();return;
        }
        if(!b||!root.contains(b))return;
        const group=b.closest('[data-tiles]'),key=group.dataset.tiles,v=b.dataset.value;
        if('many' in group.dataset){const set=new Set(data[key]||[]);set.has(v)?set.delete(v):set.add(v);data[key]=[...set];}
        else if(data[key]===v&&!['brand','format','artist_choice'].includes(key))delete data[key];
        else{data[key]=v;for(const r of Object.values(rails))if(r.topics().some(t=>t.key===key))r.next();}
        redraw();touch();
        if(key==='artist_choice'&&v==='known')input('artist').focus({preventScroll:true});
        if(key==='format')P.piece.querySelector('[data-size-box]').scrollIntoView({block:'nearest',behavior:'smooth'});
      });
      root.addEventListener('input',e=>{
        const el=e.target;
        if(el.dataset.size){el.value=el.value.replace(/[^\d.,]/g,'');const size={...data.size,[el.dataset.size]:el.value};data.size=size.h||size.w||size.d?{...size,of:subject()}:{};grow();}
        else if(el.dataset.key){
          const key=el.dataset.key;
          if(key==='budget')el.value=el.value.replace(/[^\d.,]/g,'');
          if(key==='worth')el.value=el.value.replace(/[^\d]/g,'');
          if(key==='signature')el.value=el.value.toLowerCase().replace(/^\d+\./,'').replace(/[^a-z0-9_-]/g,'');
          data[key]=el.value;
          if(key==='signature')sign();
          if(key==='place'){delete data.city;delete data.country;seeking++;echo();clearTimeout(typing);typing=setTimeout(locate,420);}
          if(key==='plaque'||key==='plaque_height')plaque();
        }else return;
        paint();touch();
      });
      root.addEventListener('change',e=>{if(e.target.dataset.size){measured({...data.size});touch();}});
      root.addEventListener('keydown',e=>{
        if(e.key!=='Enter'||!e.target.matches('input:not([type=date]),textarea')||e.target.dataset.key==='idea')return;
        e.preventDefault();e.target.blur();
        if(e.target.dataset.key==='signature')plan.querySelector('[data-pos=name] .tz-advance').click();
      });
    }

    /* ── LA VILLE : on l'écrit, le pays se trouve en silence, et la page répond ── */
    const written=()=>{const parts=text('place').split(',').map(v=>v.trim()).filter(Boolean),country=parts.length>1?parts.pop():'';return {city:parts.join(', '),country};};
    const town=()=>data.city||(v=>v.charAt(0).toUpperCase()+v.slice(1))(written().city);
    const where=()=>[town(),data.country].filter(Boolean).join(', ');
    const echoed=P.artist.querySelector('[data-echo]'),twin=P.artist.querySelector('[data-twin]'),cityLabel=input('place').previousElementSibling;
    let seeking=0,typing=0;
    function echo(ambiguous=false){
      const city=written().city.length>1&&data.city?town():'';
      cityLabel.textContent='Your city'+(city&&data.country&&!written().country?' · '+data.country:'');
      twin.hidden=!ambiguous;twin.textContent=ambiguous?'Another '+city+'? Add its country after a comma.':'';
      if(echoed.dataset.city===city)return;
      echoed.dataset.city=city;
      echoed.replaceChildren(...(city?[luxury?'Same streets. ':'Same sky. ','Same light. ','Same '+city+'.']:[]).map((words,i)=>{const s=document.createElement('span');s.textContent=words;s.style.setProperty('--i',i);return s;}));
    }
    async function locate(){
      clearTimeout(typing);
      const run=++seeking,{city,country}=written(),known=city.length>1&&!country?await cityOf(city).catch(()=>null):null;
      if(run!==seeking)return;
      delete data.city;data.country=country||known?.country||'';data.city=known?.city||town();
      /* la réponse posée, la ville reprend son nom exact */
      if(known&&document.activeElement!==input('place'))data.place=input('place').value=known.city;
      echo(!!known?.twin);
    }
    input('place').addEventListener('focus',cities,{once:true});
    /* Après le geste, jamais pendant : ce qui s'écrit sous le doigt ferait manquer la touche visée. */
    input('place').addEventListener('blur',()=>{clearTimeout(typing);if(text('place'))typing=setTimeout(locate,300);});
    P.artist.querySelector('[data-heart]').onclick=()=>dream(kind,written().city.length>1?town():'');

    /* ── LE NOM GRAVÉ ── */
    const available=P.name.querySelector('[data-available]');
    const say_=(message,ok=false)=>{available.classList.toggle('ok',ok);available.textContent=message;};
    function sign(){
      P.name.querySelector('[data-epoch]').textContent=epoch();
      const raw=text('signature'),run=++signatureRun;
      input('signature').style.width=(raw?wide(raw,20):5)+'px';plaque();
      checked=null;clearTimeout(timer);
      if(raw.length<2){say_(raw?'At least 2 characters.':'Write the name to engrave.');return;}
      say_('Checking…');
      timer=setTimeout(async()=>{
        const {data:free,error}=await sb.rpc('name_available',{candidate:epoch()+raw});
        if(run!==signatureRun)return;
        checked=error?null:free===true;
        /* un nom proposé déjà pris en propose un autre ; un nom écrit reste tel qu'on l'a écrit */
        if(checked===false&&raw===data.proposed&&rank<9){rank++;data.signature=data.proposed=numbered();paint();sign();return;}
        say_(error?'This name could not be checked. Try again.':checked?epoch()+raw+' is available.':'This name is already taken.',checked===true);
        touch();
      },380);
    }
    let base='',rank=1;
    const numbered=()=>rank===1?base:base.slice(0,14-String(rank).length).replace(/-+$/,'')+rank;
    function propose(){
      const now=text('signature'),next=engravable(source.selection()?.project.box.text);
      if(!next||now&&(now!==data.proposed||next===base))return;
      base=next;rank=1;data.signature=data.proposed=base;paint();sign();touch();
    }
    /* La plaquette, à ses vraies proportions : on tire ses bords ou les deux réglages ; le nom y reste gravé au centre. */
    const stage=P.name.querySelector('.plate-stage'),engraved=stage.querySelector('.plate-name');
    const plaqueText=()=>data.plaque+' × '+data.plaque_height+' mm';
    let perMm=1;
    function plaque(){
      if(!stage.clientWidth)return;
      const L=Number(data.plaque),H=Number(data.plaque_height);
      perMm=Math.min((stage.clientWidth-64)/long[1],(stage.clientHeight-40)/high[1]);
      const w=L*perMm,h=H*perMm;
      stage.style.setProperty('--w',w.toFixed(1)+'px');stage.style.setProperty('--h',h.toFixed(1)+'px');
      engraved.style.scale=Math.min(h*.46/engraved.offsetHeight,w*.88/engraved.offsetWidth).toFixed(3);
      stage.querySelector('[data-long]').textContent=L+' mm';stage.querySelector('[data-high]').textContent=H+' mm';
    }
    new ResizeObserver(plaque).observe(stage);
    document.fonts?.load('400 20px Quantico').then(()=>{input('signature').style.width=(text('signature')?wide(text('signature'),20):5)+'px';plaque();paint();},()=>{});
    for(const grip of stage.querySelectorAll('[data-grip]')){
      const side=grip.dataset.grip,flat=side==='left'||side==='right',key=flat?'plaque':'plaque_height',[min,max]=flat?long:high,sense=side==='right'||side==='bottom'?1:-1;
      let from=null;
      grip.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
      grip.onpointerdown=e=>{from=[flat?e.clientX:e.clientY,Number(data[key])];grip.setPointerCapture(e.pointerId);};
      grip.onpointermove=e=>{if(!from)return;data[key]=String(Math.round(Math.min(max,Math.max(min,from[1]+sense*2*((flat?e.clientX:e.clientY)-from[0])/perMm))));plaque();paint();};
      grip.onpointerup=grip.onpointercancel=()=>{if(from)touch();from=null;};
    }

    /* ── LES PHOTOS ── */
    for(const slot of [...all('[data-slot]'),...references.querySelectorAll('[data-slot]')]){
      const role=slot.dataset.slot,view=slot.querySelector('.snap-view'),img=view.querySelector('img'),title=view.querySelector('b');
      const [camera,gallery]=slot.querySelectorAll('input'),choose=slot.querySelector('[data-gallery]'),remove=slot.querySelector('[data-remove]');
      const feedback=slot.querySelector('[data-photo-note]'),initial=view.getAttribute('aria-label');
      let generation=0;
      const show=record=>{
        const old=photos.get(role);if(old)URL.revokeObjectURL(old.src);
        if(record){record.src??=URL.createObjectURL(record.file);photos.set(role,record);img.src=record.src;}
        else{photos.delete(role);img.removeAttribute('src');}
        slot.classList.toggle('has-photo',!!record);img.hidden=remove.hidden=!record;title.hidden=!!record;
        view.setAttribute('aria-label',record?'Retake this photo':initial);
        choose.textContent=record?'Replace from gallery':'Import from gallery';feedback.textContent='';paint();
      };
      const read=async e=>{
        const file=e.target.files[0];e.target.value='';
        if(!file)return;
        const run=++generation;pending++;feedback.textContent='Preparing your photo…';slot.classList.add('is-reading');
        try{
          const record=await within(readable(file),20000);
          if(run===generation){show(record);vault?.put(kind,role,record);touch();}
        }catch(error){if(run===generation)feedback.textContent=error?.message==='size'?'This photo is over 12 MB. Choose a lighter one.':'This photo cannot be opened. Choose a JPEG, PNG or WebP.';}
        finally{pending--;if(run===generation)slot.classList.remove('is-reading');touch();}
      };
      view.onclick=()=>camera.click();choose.onclick=()=>gallery.click();
      camera.onchange=gallery.onchange=read;
      remove.onclick=()=>{generation++;show(null);vault?.del(kind,role);touch();view.focus({preventScroll:true});};
      slots.set(role,{show,stop(){generation++;show(null);}});
    }

    /* ── CE QU'IL MANQUE : [la phrase, la rubrique à ouvrir] ou null ── */
    function check(step,sending){
      const missing=lack(step,sending),n=!missing&&reach().find(x=>x.firm&&x.step===step);
      return n?['One detail to settle first.',n.topic]:missing;
    }
    function lack(step,sending=false){
      const nowhere=()=>data.artist_choice!=='known'&&written().city.length<2?['Write your city first, so TOTEHM knows where to look.']:null;
      const amount=()=>CREATION_BUDGET.parse(kind,text('budget'))?null:[CREATION_BUDGET.error(kind)];
      const sized=()=>{const {h,w,d}=data.size||{};return (h||w||d)&&(!sizeText()||(d&&!number(d)))?['Enter a height and a width in centimetres.','size']:null;};
      if(step==='piece')return luxury?(brands.includes(data.brand)?null:['Choose a house.']):(formats.includes(data.format)?sized():['Choose a format.']);
      if(step==='photo')return pending?['Preparing your photo…']:!photos.has('support')?['Add a photo of your piece.']:sized();
      if(step==='direction')return data.direction?null:['Choose an artistic style.'];
      if(step==='element')return source.selection()?null:[source.chosen()?'Write a few words first.':luxury?'Choose a Story, or write it.':'Choose a Vision, or write it.'];
      if(step==='taste')return pending?['Preparing your photo…']:null;
      if(step==='artist')return !data.artist_choice?['Choose the hand that will make it.']:data.artist_choice==='known'&&text('artist').length<2?['Enter the artist’s name.']:nowhere()||(luxury?amount():null);
      if(step==='place')return amount();
      if(step==='name')return !/^[a-zA-Z0-9_-]{2,14}$/.test(text('signature'))?['Use 2 to 14 letters, numbers, underscores or hyphens.']:
        checked===true||sending&&checked===null?null:[checked===false?'This name is already taken.':'Checking this name. One moment.'];   // l'envoi redemande lui-même le nom au serveur
      return null;
    }
    function validate(step,sending){
      const missing=check(step,sending);
      /* ce qui manque est une précision : l'étape entière s'ouvre dessus */
      if(missing?.[1]){if(!detailed())detail();rails[step]?.open(missing[1]);}
      return missing?missing[0]:'';
    }

    /* ── L'APPEL D'OFFRES : la demande part d'elle-même à toutes les galeries de la ville, ou à tous ses salons de tatouage. La page le
       dit avant l'envoi, une touche la retient. Rien ne s'affiche tant que le serveur n'a pas ouvert ce chemin. ── */
    const called=P.review.querySelector('[data-call]'),ask=called.querySelector('button');let ready=false;
    const calls=()=>ready&&data.artist_choice!=='known'&&town().length>1;
    const every=()=>'every '+(luxury?'tattoo studio':'gallery')+' in '+town();
    function call(){
      const way={'Created for me':'create your piece','Found for me':'propose one they already have'}[data.way]||'create your piece or propose one they already have';
      called.hidden=!calls();ask.setAttribute('aria-checked',String(data.call!==false));
      called.querySelector('h3').textContent='Sent to '+every();
      called.querySelector('p').textContent='They read your words, your photos, your city and your budget, then '+(luxury?'propose their hand and their price':way)+'. You choose. They never read your name.';
    }
    ask.onclick=()=>{data.call=data.call===false;call();touch();};

    /* ── CE QUE LIT L'ATELIER : les champs du dossier quand ils existent, des lignes nommées pour le reste ── */
    function brief(){
      const lines=[],out={artist_choice:data.artist_choice};
      const add=(label,value)=>{if(value)lines.push(label+': '+value);};
      add('Style',said('direction'));
      if(luxury){
        out.brand=data.brand;const item=[data.item,text('model')].filter(Boolean).join(' · ');if(item)out.item=item;
        add('Zone',said('zone'));add('Material',said('material'));add('Condition',said('condition'));add('Size',sizeText());add('Value',said('worth'));
      }else{
        out.format=data.format;if(sizeText())out.dimensions=sizeText();
        if(data.surface)out.medium=data.surface;if(data.technique)out.technique=data.technique;
        if(data.way)out.way=data.way;
        add('Frame',said('frame'));add('How',said('way')||'Created or found');
      }
      add('Colours',said('palette'));add('Needed by',said('date'));
      if(town().length>1)Object.assign(out,{city:town().slice(0,120),country:(data.country||UNKNOWN).slice(0,120)});
      if(data.artist_choice==='known')out.artist=text('artist').slice(0,200);
      if(calls()&&data.call!==false)out.call=true;
      add('Plaque',plaqueText());add('Idea',text('idea'));
      out[luxury?'preferences':'brief']=lines.join('\n').slice(0,1800);
      return out;
    }

    /* La pièce demandée, et les intentions de sa box : ce sont leurs fils qui s'y allument. */
    const wish=selection=>({svg:TOTEHM_ART.wish({kind,format:data.format,item:data.item,zones:data.zone}),is:(selection?.project.box.is||[]).join(' ')});

    /* ── LE RÉCAPITULATIF ── */
    /* Le TOTEHM Paper ferme le parcours : il se découvre sur totehm.com, et lui seul ouvre l'envoi. Sans réponse du serveur, rien n'est affirmé. */
    async function rights(){
      const status=P.review.querySelector('[data-right]'),due=P.review.querySelector('[data-due]'),way=P.review.querySelector('[data-paper]'),run=++rightsRun;
      const say=(state,words='',ask='')=>{due.dataset.due=state;status.textContent=words;way.hidden=['owned','unknown','wait'].includes(state);way.className=state==='missing'?'cta':'quiet';action.hidden=['missing','wait'].includes(state);action.textContent=ask||'Totehmize';
        due.lastElementChild.textContent=state==='owned'?'Your TOTEHM Paper opens this request.':'The signed TOTEHM Paper gives you the right to ask an artist to interpret your '+OWN+'. €500, once and for good.';};
      if(uid===undefined){say('wait');return null;}   // la session n'est pas encore lue : un membre ne se voit jamais traité en visiteur
      if(!uid){say('guest','Connect to send your request. Your answers stay here.','Connect and totehmize');return false;}
      const {data:paper,error}=await sb.rpc('paper_status');
      if(run!==rightsRun)return null;
      if(error){say('unknown','Your TOTEHM Paper could not be checked. Try again.');return null;}
      say(paper?.totehmize?'owned':'missing');
      return !!paper?.totehmize;
    }
    const open=new Set(['deposit','requested','qualified','accepted','alternative','artist_agreed','quoted','customer_accepted','paid','in_production','suspended','payment_review']);
    const mine=async()=>{const {data:rows,error}=await sb.rpc('totehmization_mine');if(error||!Array.isArray(rows))throw error||new Error('mine');return rows;};
    function review(){
      const run=++reviewRun,selection=source.selection(),art=wish(selection);
      report.replaceChildren();
      const slot=(step,label,art,rows,main,is='')=>{
        const cell=document.createElement('div');cell.className='tz-slot';cell.dataset.slot=step;
        const title=document.createElement('span');title.className='tz-review-label';title.textContent=label;
        const body=document.createElement('div');body.className='tz-review-value';
        if(art){const pic=document.createElement('i');pic.className='slot-art';pic.dataset.is=is;pic.innerHTML=art;cell.append(pic);}
        if(main)body.append(main);
        for(const [name,value] of rows||[]){if(!value)continue;const row=document.createElement('p');row.className='spec-row';
          const head=document.createElement('span');head.textContent=name;row.append(head,value);body.append(row);}
        if(!body.childNodes.length){body.classList.add('is-empty');body.textContent='Left to the artist';cell.toggleAttribute('data-more',true);}
        const edit=document.createElement('button');edit.type='button';edit.className='tz-review-edit';edit.setAttribute('aria-label','Edit '+label);edit.onclick=()=>go(step);
        cell.append(title,body,edit);report.append(cell);return body;
      };
      const picture=(body,role,alt)=>{const p=photos.get(role);if(!p)return;const img=new Image();img.src=p.src;img.alt=alt;img.className='tz-review-image';body.classList.remove('is-empty');body.parentNode.toggleAttribute('data-more',false);if(!body.childElementCount)body.textContent='';body.append(img);};
      if(luxury){
        slot('piece','Piece',data.item?art.svg:null,null,[data.brand,data.item].filter(Boolean).join(' · ')||'Choose a house',art.is);
        picture(slot('photo','Photo',null,[['Model',text('model')],['Material',said('material')],['Condition',said('condition')],['Size',sizeText()],['Value',said('worth')]]),'support','Your piece');
        slot('direction','Style',TOTEHM_ART.draw('direction',data.direction),[['Zone',said('zone')]],said('direction')||'Choose a style');
      }else{
        slot('piece','Artwork',data.format?art.svg:null,[['Dimensions',sizeText().replace(/([HWD]) /g,'$1\u00a0').replace(' cm','\u00a0cm')]],data.format||'Choose a format',art.is);
        slot('direction','Style',TOTEHM_ART.draw('direction',data.direction),null,said('direction')||'Choose a style');
      }
      const box=slot('element',luxury?'My Story':'My Vision',null,null,selection?'':luxury?'Choose or write a Story':'Choose or write a Vision');
      if(selection){
        box.classList.remove('is-empty');box.parentNode.toggleAttribute('data-more',false);box.innerHTML=source.sheet(selection.project.box,selection.project.matter);
        selection.photos().then(list=>{
          if(run!==reviewRun||!list.length)return;
          const row=document.createElement('div');row.className='lien-rang';box.append(row);
          for(const x of list){const pic=source.picture(x);pic.title=x.txt;row.append(pic);}
        });
      }
      const taste=slot('taste','Preferences',null,[['Colours',said('palette')],['Technique',said('technique')],['Surface',said('surface')],['Frame',said('frame')],['Idea',text('idea')],['Needed by',said('date')]]);
      picture(taste,'reference','A style you love');if(!luxury)picture(taste,'support','A photo that matters');
      const who=data.artist_choice==='known'?text('artist'):data.artist_choice==='local'?(town()?'An artist in '+town():'Find an artist'):'TOTEHM chooses';
      if(luxury)slot('artist','Artist and budget',null,[['Budget','€'+text('budget')],['City',where()]],who).parentNode.classList.add('is-wide');
      else{slot('artist','Artist',null,[['City',where()]],who);slot('place','Budget',null,[['How',said('way')||'Created or found']],'€'+text('budget'));}
      slot('name','Engraving',null,[['Plaque',plaqueText()]],epoch()+text('signature')).classList.add('tz-review-name');
      P.review.querySelector('[data-within]').replaceChildren(...reach().filter(n=>!n.firm).map(n=>Object.assign(document.createElement('p'),{textContent:n.text})));
      note.replaceChildren();
      const see=P.review.querySelector('[data-see-requests]');see.hidden=true;
      rights();call();
      if(!ready)sb.rpc('gallery_ready').then(({data:open})=>{if(open===true){ready=true;call();}},()=>{});
      if(uid)mine().then(rows=>{const now=rows.find(r=>open.has(r.status));if(run!==reviewRun||!now)return;
        note.textContent=(now.creation_name||'A request')+(now.status==='deposit'?' waits for its deposit. This request replaces it.':' is already in progress. One request at a time.');see.hidden=false;},()=>{});
    }
    P.review.querySelector('[data-see-requests]').onclick=()=>onRequests();
    function fail(message,step){
      note.textContent=message;note.scrollIntoView({block:'nearest'});
      if(step)go(step,message);
    }
    /* ── L'ENVOI : jamais deux fois, jamais de fausse confirmation, jamais d'attente sans fin ── */
    P.review.querySelector('form').onsubmit=async e=>{
      e.preventDefault();
      if(busy)return;
      if(!uid){login();return;}
      for(const step of path){const message=validate(step,true);if(message)return fail(message,step);}
      if(text('place')&&!data.city)await within(locate(),4000).catch(()=>{});
      const selection=source.selection(),startUid=uid,version=revision,name=text('signature'),full=epoch()+name;
      const amount=CREATION_BUDGET.parse(kind,text('budget')),body=brief(),box=selection.project.box;
      body.name=name;body.pick=selection.project.matter.map(item=>({...item}));
      busy=action.disabled=true;plan.setAttribute('aria-busy','true');note.textContent='Checking your request…';
      const valid=()=>uid===startUid&&version===revision;
      /* La demande est écrite : son acompte s'ouvre chez Stripe, ou l'attend dans My TOTEHM Cards quand le paiement est fermé. */
      const done=async(id,cents)=>{
        const sent={kind,name:full,art:wish(selection),deposit:cents?money_(cents):'',to:body.call?every():''};let to=null;
        if(id){
          note.textContent='Opening the payment…';
          const paid=await within(sb.functions.invoke('totehmization-checkout',{body:{action:'deposit',request_id:id}}),30000).catch(error=>({error}));
          try{to=new URL(paid.data?.url);}catch(_){}
          if(paid.error||to?.origin!=='https://checkout.stripe.com')to=null;
        }
        reset();
        if(to){source.release(kind);location.assign(to.href);return;}
        onSuccess(sent);
      };
      let asked=false;
      try{
        const access=await rights();
        if(!valid())return;
        if(access===null)throw new Error('paper');
        if(!access){fail('A confirmed TOTEHM Paper is required to submit.');return;}
        const free=await sb.rpc('name_available',{candidate:full});
        if(!valid())return;
        if(free.error)throw free.error;
        if(free.data!==true){checked=false;say_('This name is already taken.');fail('This name is already taken.','name');return;}
        for(const [role,photo] of [...photos]){
          const file=startUid+'/'+role+'/'+photo.key;
          if(photo.saved!==file){
            note.textContent='Sending your photo…';
            const {error}=await within(sb.storage.from('creation-originals').upload(file,photo.file,{contentType:photo.file.type}),90000);
            if(!valid())return;
            /* déjà déposée par une tentative coupée : le même fichier, au même endroit */
            if(error&&!/exist|duplicate/i.test(String(error.message||error.error||'')))throw error;
            photo.saved=file;
          }
          body[role]={path:file,width:photo.width,height:photo.height};
        }
        /* Les Spots et les médias choisis ailleurs dans le TOTEHM rejoignent la box avant l'envoi. */
        if(selection.project.links.length)note.textContent='Linking your Spots and media…';
        body.shots=await within(selection.settle(),90000);
        if(!valid())return;
        note.textContent='Sending your request…';asked=true;
        const {data:result,error}=await sb.rpc('totehmization_submit_v3',{p_kind:kind,p_box_kind:box.kind,p_box_ref:String(box.ref),p_budget_cents:amount,p_brief:body});
        if(!valid())return;
        if(error)throw error;
        if(result?.id){await done(result.id,result.deposit_cents);return;}
        const errors={
          active_request:['You already have an active request.'],name_taken:['This name is already taken.','name'],bad_name:['Choose another name.','name'],
          invalid_media:['Check your photo.',luxury?'photo':'taste'],invalid_brief:['Check the details of your piece.','piece'],
          artist_required:['Enter the artist’s name.','artist'],locality_required:['Write your city first.','artist'],
          paper_required:['A confirmed TOTEHM Paper is required.'],
          box_unavailable:['Choose an available box.','element'],budget_too_low:[CREATION_BUDGET.error(kind),luxury?'artist':'place']
        };
        fail(...(errors[result?.error]||['Your request was not accepted. Check it and try again.']));
        if(result?.error==='active_request')P.review.querySelector('[data-see-requests]').hidden=false;
        if(result?.error==='paper_required')rights();
      }catch(error){
        if(!valid())return;
        if(!asked){fail(error?.message==='links'?'Too many photos for this box. Remove one and try again.':'Nothing was sent. Check your connection and try again.',error?.message==='links'?'element':undefined);return;}
        /* La réponse s'est perdue : on relit mes demandes avant de dire quoi que ce soit. */
        note.textContent='Confirming your request…';
        try{
          const rows=await mine();
          if(!valid())return;
          const kept=rows.find(r=>r.kind===kind&&String(r.creation_name||'').toLowerCase()===full);
          if(kept){await done(kept.status==='deposit'?kept.id:null,kept.status==='deposit'?kept.deposit_cents:0);return;}
          fail('Your request was not recorded. Try again.');
        }catch{if(valid()){fail('We could not confirm your request. Open My TOTEHM Cards before sending it again.');P.review.querySelector('[data-see-requests]').hidden=false;}}
      }finally{busy=action.disabled=false;plan.removeAttribute('aria-busy');}
    };
    function clear(){
      data=blank();zoneOf=formatOf=null;revision++;reviewRun++;rightsRun++;
      slots.forEach(s=>s.stop());
      const box=P.piece.querySelector('[data-size-box]');if(box)box.replaceChildren();
      report.replaceChildren();note.replaceChildren();P.review.querySelector('[data-right]').textContent='';
      for(const r of Object.values(rails))r.draw();
      redraw();sign();locate();
    }
    /* Rendre le questionnaire nu, coffre à photos compris. */
    function reset(){vault?.del(kind);clear();touch();}
    clear();soin();
    return {reset,review,validate,check,soin,propose,busy:()=>busy,right:()=>{if(!busy)rights();},
      user(next){if(uid&&next!==uid)reset();uid=next;},
      /* Le brouillon : des réponses, jamais une photo (elles ont leur coffre). */
      snapshot:()=>JSON.parse(JSON.stringify(data)),
      restore(saved){data={...blank(),...saved,size:{...saved?.size},zone:[...saved?.zone||[]]};if(!DIRECTION[kind].includes(data.direction))delete data.direction;zoneOf=formatOf=null;for(const r of Object.values(rails))r.draw();redraw();sign();locate();},
      photo(role,record){if(record&&!photos.has(role)&&slots.has(role)){slots.get(role).show(record);touch();}},
      started(){const now=data,empty=blank();return photos.size>0||Object.keys(now).some(k=>JSON.stringify(now[k])!==JSON.stringify(empty[k])&&(Array.isArray(now[k])||typeof now[k]==='object'?Object.values(now[k]).some(Boolean):!!now[k]));}};
  }
  /* Le troisième mode (Object, `space/object.js`) pose ses questions avec les mêmes pièces : une saisie, un choix, une photo, un nom. */
  return {mount,pieces,formats,kit:{SOIN,MARK,PAPER_PAGE,epoch,esc,engravable,say,line,tiles,within,readable}};
})();
/* ══ fin Demande artistique ══ */
