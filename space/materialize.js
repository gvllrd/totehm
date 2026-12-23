const beforePhoto='/assets/materialize/before.webp';
function picture(k,alt=false){
 const frame=document.createElement('span');frame.className='crop '+k+(alt?' alt':'');
 const image = new Image();
 image.src = items[k].src;
 image.alt = k === 'art'
  ? (alt ? '0.road · TOTEHM laser-engraved brass plaque' : 'On the Road in a white frame with a brass 0.road plaque')
  : items[k].title + ' · ' + items[k].labels[Number(alt)];
 if (k === 'street' && !alt) {
  const mockup = document.createElement('span');
  mockup.className = 'street-mockup';
  const inscription = document.createElement('span');
  inscription.className = 'street-inscription';
  inscription.setAttribute('aria-hidden', 'true');
  inscription.textContent = items[k].name;
  mockup.append(image, inscription);
  frame.append(mockup);
 } else {
  frame.append(image);
 }
 return frame;
}
function viewPhoto(key, label) {
 if (label === 'Before') {
  const crop = document.createElement('span');
  crop.className = 'crop before-photo';
  const image = new Image();
  image.src = beforePhoto;
  image.alt = 'Hermès Sac à dépêches 21 before customization';
  crop.append(image);
  return crop;
 }
 const frame = picture(key, label === 'Front' || (label === 'Signature' && key !== 'street'));
 if (label === 'After') frame.firstChild.alt = 'Hermès Sac à dépêches 21 after customization, concept preview';
 if (key === 'street' && label === 'Signature') {
  frame.classList.add('patch');
  frame.querySelector('img').alt = '0.hope on the navy perforated Higher label';
 }
 return frame;
}

const preferences = document.querySelectorAll('#visit .options button');
const descriptions = [
 $('artist-choice').textContent,
 'Your words, music and budget guide our search in your city. We’ll show you a local artist’s work and suggest a gallery. You decide whether to go ahead.'
];
preferences.forEach((button, index) => {
 button.onclick = () => {
  preferences.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
  $('artist-choice').textContent = descriptions[index];
 };
});
const discovery = {
 street: {
  branches: ['Front', 'Back', 'Signature'],
  credit: ['Wah', 'Monochrome', 'Higher'],
  meaning: 'Wah’s wish to start a family becomes a portrait on the back of a Champion S149.',
  fields: [['Collection', 'TOTEHM × Champion 2026 · 700 pieces'], ['Technique', 'AI-assisted textile illustration'], ['Signature', 'Navy perforated Higher label']],
  note: 'Concept preview. No official partnership is implied.'
 },
 art: {
  branches: ['Artwork', 'Signature'],
  credit: ['TOTEHM', 'Wah', 'Emmanuelle Levesque'],
  meaning: 'In “On the Road”, a street at sunset captures Wah’s dream of a walk through Paris at dusk.',
  fields: [['Technique', 'Oil on canvas'], ['Signature', 'Laser-engraved brass · 0.5 mm'], ['Artist', 'Local to you'], ['Budget', 'From €900']],
  extra: 'Material & care',
  note: 'Concept preview. No commission or partnership is implied.'
 },
 bag: {
  branches: ['Before', 'After', 'Signature'],
  credit: ['TOTEHM', 'Wah', 'Anastasia Vandycheva'],
  meaning: 'The clock painted across the flap marks the hours Wah lost to scrolling.',
  fields: [['Technique', 'Acrylic on Epsom calfskin'], ['Signature', 'Laser-engraved terracotta leather'], ['Artist', 'Local to you'], ['Budget', 'From €700']],
  extra: 'Artist reference',
  note: 'Concept preview. TOTEHM is not affiliated with Hermès, Louis Vuitton or Gucci.'
 }
};

let opener, returnY = 0;
const dialog = $('dialog');
const panel = $('panel');
const gallery = $('gallery');
const home = $('home');

function makeSource(key) {
 const body = document.createElement('div');
 body.className = 'habit h-body';
 const text = document.createElement('div');
 text.className = 'v-col v-name';
 text.dir = 'auto';
 text.textContent = items[key].full;
 body.append(text);
 if (key === 'bag') {
  const title = document.createElement('span');
  title.className = 'lesson-title';
  title.textContent = 'Learned from';
  const lesson = document.createElement('span');
  lesson.className = 'lesson';
  lesson.textContent = "Scrolling shorts on 'social' media.";
  body.append(title,lesson);
 }
 return body;
}

function openDetail(label, node) {
 panel.replaceChildren(node);

 dialog.setAttribute('aria-label', label);
 dialog.showModal();
 dialog.scrollTop = 0;
}

const plaqueDrafts = new Map();

const recentNames = {art:new Set(),bag:new Set()};
function stampDraft(key){
 if(!plaqueDrafts.has(key)) plaqueDrafts.set(key,{name:'',finish:plaqueFinishes[key][0][0]});
 return plaqueDrafts.get(key);
}
function showStamp(key,fly=false){
 const wrap=$('stamp'), field=$('stamp-field'), results=$('stamp-results');
 wrap.hidden=!(key in plaqueFinishes);
 if(wrap.hidden)return;
 const draft=stampDraft(key), original=items[key].name;
 const category=key==='art'?'Totehm Artwork':'Totehm Luxury';
 wrap.querySelector('label').textContent='Search or enter your '+category+' name';
 wrap.dataset.finish=draft.finish;
 field.placeholder=generic26[key];
 field.value=draft.name;
 const help=$('stamp-help');
 function resize(){
  const length=(field.value||field.placeholder).length;
  field.style.width=Math.max(150,Math.min(295,length*17+48))+'px';
  field.style.fontSize=Math.min(32,Math.max(16,400/length))+'px';
 }
 function suggest(){
  results.replaceChildren();
  const q=field.value.trim().toLowerCase();
  const found=[original,...recentNames[key]].filter(n=>n!==field.value && n.includes(q));
  for(const n of found.slice(-4)){
   const choice=document.createElement('button');
   choice.type='button';choice.className='stamp-hit';choice.textContent=n;
   choice.onclick=()=>{field.value=draft.name=n;resize();results.replaceChildren();field.focus();if(n===original)find19(key);else openPlaqueEditor(key)};
   results.append(choice);
  }
  help.textContent=found.length?'Matching names in this session':q===original?'Press Enter to view this piece.':q?'Press Enter to preview your signature.':'Type a name to preview your signature.';
 }
 field.onfocus=()=>{field.select();suggest()};
 field.oninput=()=>{draft.name=field.value=field.value.toLowerCase();resize();suggest()};
 field.onkeydown=e=>{
  if(e.key==='Enter' && !e.isComposing && field.value.trim()){
   e.preventDefault();draft.name=field.value=field.value.trim();if(field.value===original)find19(key);else openPlaqueEditor(key);
  }
 };
 resize();results.replaceChildren();
 help.textContent='Press Enter to find this piece or preview a new name.';
 if(fly && motionAllowed.matches){
  const box=pieceButton.getBoundingClientRect(),t=engraving(),dest=field.getBoundingClientRect();
  const dx=box.left+t.left+t.width/2-dest.left-dest.width/2;
  const dy=box.top+t.top+t.height/2-dest.top-dest.height/2;
  field.animate([{opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale('+t.width/dest.width+','+t.height/dest.height+')'},{opacity:1,offset:.24},{opacity:1,transform:'none'}],{duration:650,delay:760,fill:'backwards',easing:'cubic-bezier(.22,.7,.25,1)'});
 }
}
function openPlaqueEditor(key) {
 const finishes = plaqueFinishes[key];
 const initial = { name: '', finish: finishes[0][0] };
 const draft = plaqueDrafts.get(key) || { ...initial };
 plaqueDrafts.set(key, draft);
 const editor = $('plaque-editor').content.firstElementChild.cloneNode(true);
 const face = editor.querySelector('.plaque-face');
 const name = editor.querySelector('input');
 name.placeholder = generic26[key];
 const select = editor.querySelector('select');
 if (key === 'bag') face.classList.add('leather');
 for (const [value, label] of finishes) select.add(new Option(label, value));

 function renderName() {
  const size = Math.min(10, 141 / Math.max(1,(name.value||name.placeholder).length));
  name.style.setProperty('--engraving-size', size + 'cqw');
 }
 function renderFinish() {
  face.dataset.finish = select.value;
 }
 function restore() {
  name.value = draft.name;
  select.value = draft.finish;
  renderName();
  renderFinish();
 }
 name.addEventListener('input', () => {
  draft.name = name.value = name.value.toLowerCase();
  renderName();
 });
 select.addEventListener('change', () => {
  draft.finish = select.value;
  renderFinish();
 });
 editor.querySelector('.reset-plaque').onclick = () => {
  Object.assign(draft, initial);
  restore();
 };
 restore();
 const prior=$('stamp-field').value;
 if(draft.name.trim() && draft.name!==initial.name)recentNames[key].add(draft.name.trim());
 openDetail('Customize your signature', editor);
 dialog.addEventListener('close',()=>{
  const saved=name.value.trim()||initial.name;
  if(saved && saved!==items[key].name)recentNames[key].add(saved);
  if(gallery.dataset.k!==key || $('stamp-field').value!==prior)return;
  draft.name=saved;
  showStamp(key);
 },{once:true});
}

function openPhoto(key, label) {
 const photo = document.createElement('div');
 photo.id = 'photo';
 photo.dataset.kind = key;
 photo.dataset.view = label.toLowerCase();
 photo.append(viewPhoto(key, label));
 openDetail(items[key].name + ' · ' + label, photo);
}

const pieceButton = $('touch-piece');
const voice = $('voice');
const viewKeys = [$('compare'), $('painted'), $('engraved')];
const sequences = {
 bag: {views:['Before','After','Signature'], start:1, origin:'72% 77%', pan:'-22%,-34%',
  prompts:['Tap the bag to see the painting.', 'Tap the bag to zoom in on the label.', 'Open 0.timekiller']},
 art: {views:[null,'Artwork','Signature'], start:1, origin:'50% 81%', pan:'0%,-25%',
  prompts:['','Tap the painting to zoom in on the plaque.', 'Open 0.road']},
 street: {views:['Front','Back','Signature'], start:0, origin:'50% 65%', pan:'0%,-15%',
  prompts:['Tap the sweatshirt to turn it over.', 'Tap the portrait to zoom in on the patch.', 'Open 0.hope']}
};
let sequence;
function engraving() {
 const style = getComputedStyle(gallery);
 const fraction = axis => parseFloat(style.getPropertyValue('--tag-'+axis))/100;
 const frame = pieceButton.getBoundingClientRect();
 return {left:frame.width*fraction('x'),top:frame.height*fraction('y'),width:frame.width*fraction('w'),height:frame.height*fraction('h')};
}
function fitVoice() {
 if (voice.hidden) return;
 const stage = $('piece-stage');
 stage.style.setProperty('--space',voice.offsetHeight+'px');
 stage.style.setProperty('--bridge',engraving().top+'px');
}
const layoutObserver = new ResizeObserver(fitVoice);
layoutObserver.observe(voice);
layoutObserver.observe(pieceButton);
function revealWords() {
 const open = voice.hidden;
 const from = engraving();
 const lastBottom = pieceButton.getBoundingClientRect().bottom;
 voice.hidden = !open;
 gallery.classList.toggle('revealed',open);
 fitVoice();
 pieceButton.setAttribute('aria-expanded',String(open));
 const action = open ? 'Tap the signature to close.' : sequence.prompts[2];
 pieceButton.setAttribute('aria-label',action);
 $('gesture').textContent = action;
 if (open && motionAllowed.matches) {
  const end = engraving();
  const bounds = pieceButton.getBoundingClientRect();
  const timing = {duration:760,easing:'cubic-bezier(.22,.72,.24,1)'};
  const shift = from.top - end.top - voice.offsetHeight;
  pieceButton.animate([{transform:'translateY('+shift+'px)'},{transform:'translateY(0)'}],timing);
  const start = 'translate('+from.left+'px,'+from.top+'px) scale('+from.width/voice.offsetWidth+','+from.height/voice.offsetHeight+')';
  voice.style.transformOrigin='0 0';
  voice.animate([{transform:start,opacity:.6},{opacity:1,offset:.26},{transform:'none'}],timing);
  $('projection').animate([{transform:'scaleY(0)',opacity:0},{transform:'scaleY(1)',opacity:1}],{duration:460,delay:170,fill:'backwards'});
  voice.firstElementChild.animate([{opacity:0},{opacity:1}],{delay:245,duration:390,fill:'backwards'});
  for(const node of [$('gesture'),$('piece-views'),gallery.querySelector('.creation'),$('zoom-piece')]) {
   node.animate([{transform:'translateY('+(lastBottom-bounds.bottom)+'px)'},{transform:'translateY(0)'}],timing);
  }
 }
 if(open)showStamp(gallery.dataset.k,true);
 if(open && voice.getBoundingClientRect().top<0) voice.scrollIntoView({block:'start'});
}

const nameAreas = {
 art: [1096/1536,513/1024,237/1536,94/1024],
 bag: [1292/1774,419/887,250/1774,67/887]
};
function markSignature(frame, key, container=frame){
 const img = frame.querySelector('img');
 const rect = document.createElement('span');
 rect.className = 'nameGlow';
 rect.setAttribute('aria-hidden','true');
 rect.style.setProperty('--shine',key==='art'?'#b6ceff':'#f2a4e1');
 container.append(rect);
 const [x,y,w,h] = nameAreas[key];
 function place(){
  const photo = img.getBoundingClientRect();
  const host = container.getBoundingClientRect();
  if (!host.width || !host.height) return;
  rect.style.left = 100*(photo.left-host.left+photo.width*x)/host.width+'%';
  rect.style.top = 100*(photo.top-host.top+photo.height*y)/host.height+'%';
  rect.style.width = 100*photo.width*w/host.width+'%';
  rect.style.height = 100*photo.height*h/host.height+'%';
 }
 const observer = new ResizeObserver(place);
 observer.observe(container);
 observer.observe(img);
 img.addEventListener('load',place,{once:true});
 place();
 return rect;
}
function displayPiece(index, zoom = false) {
 const label = sequence.views[index];
 const previous = pieceButton.firstElementChild;
 voice.hidden = true;
 gallery.classList.remove('revealed');
 pieceButton.dataset.view = label;
 const frame = viewPhoto(gallery.dataset.k,label);
 pieceButton.replaceChildren(frame);
 pieceButton.setAttribute('aria-label',sequence.prompts[index]);
 pieceButton.removeAttribute('aria-expanded');
 pieceButton.removeAttribute('aria-controls');
 if(index === 2) {
  pieceButton.setAttribute('aria-controls','voice');
  pieceButton.setAttribute('aria-expanded','false');
 }
 const storyKey=gallery.dataset.k;
 const highlight=index===2 && nameAreas[storyKey] ? markSignature(frame,storyKey) : null;
 $('gesture').textContent = highlight ? 'Tap '+items[storyKey].name : index===2?'Open TOTEHM Card':sequence.prompts[index];
 $('gesture').onclick=()=>pieceButton.click();
 pieceButton.setAttribute('aria-haspopup',index===2?'dialog':'false');
 if(index===2)pieceButton.setAttribute('aria-controls','lookup');
 viewKeys.forEach((key,i) => key.setAttribute('aria-pressed',String(i===index)));
 $('zoom-piece').setAttribute('aria-label','Enlarge '+label);
 $('zoom-piece').onclick = () => openPhoto(gallery.dataset.k,label);
 viewKeys.forEach((key,i) => { key.hidden = !sequence.views[i] || i > index; });
 pieceButton.onclick = index === 2 ? event => {
  if(highlight){
   const area=highlight.getBoundingClientRect();
   if(event.detail && (Math.abs(event.clientX-area.left-area.width/2)>area.width/2+6 || Math.abs(event.clientY-area.top-area.height/2)>Math.max(area.height/2+4,22)))return;
   find19(storyKey,highlight);
   return;
  }
  if (event.detail) {
   const frame = pieceButton.getBoundingClientRect();
   const target = engraving();
   const x = event.clientX - frame.left - target.left;
   const y = event.clientY - frame.top - target.top - target.height/2;
   if(x<0 || x>target.width || Math.abs(y)>Math.max(22,target.height/2)) return;
  }
  project23();
 } : () => displayPiece(index+1,index===1);
 if (gallery.dataset.k === 'street' && previous && index < 2 && previous.classList.contains('alt') !== frame.classList.contains('alt') && !previous.classList.contains('patch') && motionAllowed.matches) {
  previous.setAttribute('aria-hidden','true');
  Object.assign(previous.style,{position:'absolute',inset:'0',pointerEvents:'none'});
  pieceButton.append(previous);
  const half = {duration:270,easing:'ease-in',fill:'forwards'};
  previous.animate([{transform:'perspective(950px) rotateY(0)'},{transform:'perspective(950px) rotateY(-90deg)'}],half).onfinish=()=>previous.remove();
  frame.animate([{transform:'perspective(950px) rotateY(90deg)'},{transform:'perspective(950px) rotateY(0)'}],{duration:280,delay:270,easing:'ease-out',fill:'backwards'});
 }
 if(zoom && previous && motionAllowed.matches) {
  frame.animate([{transform:'scale(.83)',opacity:.25},{transform:'scale(1)',opacity:1}],{duration:790,easing:'cubic-bezier(.32,.08,.2,1)'});
  previous.setAttribute('aria-hidden','true');
  Object.assign(previous.style,{position:'absolute',inset:'0',transformOrigin:sequence.origin,pointerEvents:'none'});
  pieceButton.append(previous);
  const transition = previous.animate([
   {transform:'scale(1)',opacity:1},
   {transform:'translate('+sequence.pan+') scale(3)',opacity:1,offset:.60},
   {transform:'translate('+sequence.pan+') scale(8)',opacity:0}
  ],{duration:640,easing:'cubic-bezier(.42,0,.2,1)'});
  transition.onfinish = () => previous.remove();
 }
}
viewKeys.forEach((button,index) => {
 button.onclick = () => displayPiece(index,index===2 && pieceButton.dataset.view===sequence.views[1]);
});
const embedded = window.frameElement?.id === 'space-discovery';
function enter(key, button) {
 const begin = $('begin');
 begin.href = items[key].url;
 begin.textContent = embedded ? 'Continue' : {bag:'Start Luxury',street:'Start Streetwear'}[key] || 'Start an artwork';
 if (embedded) begin.onclick = event => {event.preventDefault(); exit()};
 document.title = items[key].kind + ' · ' + items[key].name + ' · TOTEHM.SPACE';
 opener = button;
 returnY = scrollY;
 const model = discovery[key];
 gallery.dataset.k = key;
 const intro = $('street-intro');
 intro.hidden = true;
 intro.textContent = $('guide-street').content.querySelector('.lead').textContent;
 $('paper-cost').hidden = key === 'street';
 gallery.setAttribute('aria-label', items[key].kind + ' Discovery');
 sequence = sequences[key];
 $('unveil').hidden = false;
 $('unveil').setAttribute('aria-label',items[key].kind);
 viewKeys.forEach((control,i) => {
  control.hidden = !sequence.views[i];
  control.textContent = sequence.views[i] || '';
 });
 voice.replaceChildren(makeSource(key));
 pieceButton.replaceChildren();
 displayPiece(sequence.start);
 showStamp(key);
 const nameplate = $('name');
 nameplate.replaceChildren();
 if (key === 'street') {
  const cloth = document.createElement('span');
  cloth.className = 'cloth-nameplate';
  cloth.textContent = items[key].name;
  nameplate.append(cloth);
 } else {
  nameplate.textContent = items[key].name;
 }
 $('collaboration').replaceChildren(...model.credit.flatMap((credit, index) => {
  const name = document.createElement('button');
  name.textContent = roles22[key][index];
  name.onclick = ()=>{find19(key);$('roles22').querySelectorAll('button')[index].click()};
  if (index === 0) return [name];
  const separator = document.createElement('span');
  separator.className = 'separator';
  separator.textContent = '×';
  return [separator, name];
 }));
 $('meaning').textContent = model.meaning;
 const showGuide = (prefix) => {
  const detail = document.createElement('div');
  detail.className = 'service-guide';
  detail.append($(prefix + '-' + key).content.cloneNode(true));
  openDetail(prefix === 'guide' ? items[key].kind + ' · How it works' : model.extra, detail);
 };
 $('how').onclick = () => showGuide('guide');
 const customize = $('customize-plaque');
 customize.hidden = !(key in plaqueFinishes);
 customize.textContent=key==='bag'?'Customize leather label':'Customize plaque';
 customize.onclick = customize.hidden ? null : () => openPlaqueEditor(key);
 $('collection-link').hidden = key !== 'street';
 $('more-detail').hidden = !model.extra;
 $('more-detail').textContent = model.extra || '';
 $('more-detail').onclick = model.extra ? () => showGuide('detail') : null;
 $('discovery-note').textContent = model.note;
 $('discovery-facts').replaceChildren(...model.fields.map(([label, value]) => {
  const item = document.createElement('div');
  const term = document.createElement('dt');
  const detail = document.createElement('dd');
  term.textContent = label;
  detail.textContent = value;
  item.append(term, detail);
  return item;
 }));
 for (const related of button.closest('.choice').querySelectorAll('button')) related.setAttribute('aria-expanded','true');
 home.hidden = true;
 gallery.hidden = false;
 scrollTo(0,0);
 $('leave-discovery').focus({preventScroll:true});
}

function exit() {
 if (embedded) {window.frameElement.closest('dialog').close();return}
 document.title = 'Materialize · TOTEHM.SPACE';
 if(new URLSearchParams(location.search).has('piece')) history.replaceState(null,'',location.pathname);
 gallery.hidden = true;
 home.hidden = false;
 for (const related of opener.closest('.choice').querySelectorAll('button')) related.setAttribute('aria-expanded','false');
 opener.focus({preventScroll:true});
 scrollTo(0,returnY);
}

document.querySelectorAll('.choice').forEach(card => {
 const key = card.dataset.k;
 const preview = picture(key);
 preview.classList.add('cut');
 const sample = card.querySelector('.sample');
 if (key === 'street') {
  preview.querySelector('.street-inscription')?.remove();
  sample.append(preview);
 }
 else sample.style.backgroundImage = 'url(' + items[key].src + ')';
 const label = document.createElement('span');
 label.className = 'signature26';
 label.dataset.finish = {art:'brass',bag:'terracotta',street:'navy'}[key];
 label.innerHTML = '<span>'+generic26[key]+'</span><small>TOTEHM</small>';
 card.querySelector('.visual').append(label);
 for (const button of card.querySelectorAll('button')) button.onclick = event => {
  enter(key, button);
  if (key==='street' && button.classList.contains('more')) $('how').click();
 };
 card.querySelector('.destination').href = items[key].url;
});

$('leave-discovery').onclick = exit;
$('close').onclick = () => dialog.close();
document.addEventListener('keydown', event => {
 if (event.key === 'Escape' && !document.getElementById('lookup').open && !dialog.open && !gallery.hidden && !event.defaultPrevented) {
  event.preventDefault();
  exit();
 }
});

/* Each enlarged photograph keeps its own crop. The stage moves inside this crop. */
let activeLens;
function mountLens(frame) {
 const img=frame.querySelector('img');
 const stage=document.createElement('span');
 const artwork = frame.firstElementChild;
 stage.className = 'lensStage';
 frame.append(stage);
 stage.append(artwork);
 const signatureKey = frame.matches('.art.alt')?'art':frame.matches('.bag.alt')?'bag':null;
 const lensMark=signatureKey?markSignature(frame,signatureKey,stage):null;
 const tools=document.createElement('div');
 tools.className='magnify';
 tools.innerHTML='<button aria-label="Zoom out">−</button><button aria-label="Reset zoom">100%</button><button aria-label="Zoom in">+</button>';
 $('panel').querySelector('.magnify')?.remove();
 const host=$('photo')||frame;host.after(tools);
 const [minus,reset,plus]=tools.children;
 let z=1,x=0,y=0, moved=false;
 const pointers=new Map();
 function clamp(v,a,b){return Math.min(b,Math.max(a,v))}
 function change(next,fx=.5,fy=.5,dx=0,dy=0){
  next=clamp(next,1,6);
  x=clamp(fx-(fx-x)*next/z+dx,1-next,0);
  y=clamp(fy-(fy-y)*next/z+dy,1-next,0);
  z=next;stage.style.transform='translate('+100*x+'%,'+100*y+'%) scale('+z+')';
  reset.textContent=Math.round(z*100)+'%';minus.disabled=z===1;plus.disabled=z===6;
  frame.classList.toggle('magnified',z>1);
 }
 minus.onclick=()=>change(z/1.5);plus.onclick=()=>change(z*1.5);reset.onclick=()=>change(1);
 activeLens={change,frame};change(1);
 frame.addEventListener('wheel',e=>{
  if(!e.deltaY)return;
  e.preventDefault();const r=frame.getBoundingClientRect();
  change(z*Math.exp(-e.deltaY*(e.ctrlKey?.012:.0028)*(e.deltaMode===1?14:1)),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
 },{passive:false});
 function sample(){
  const [a,b]=pointers.values();
  return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]))]:[a[0],a[1],1];
 }
 frame.onpointerdown=e=>{
  if(e.button!==0)return;
  moved=pointers.size>0;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);frame.setPointerCapture(e.pointerId);
 };
 frame.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const [u,v,d]=sample();
  if(pointers.size===1&&!moved&&Math.hypot(u-e.clientX,v-e.clientY)<4)return;
  pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size===1&&z===1)return;
  const [a,b,q]=sample(), r=frame.getBoundingClientRect();moved=true;
  change(z*q/d,(u-r.left)/r.width,(v-r.top)/r.height,(a-u)/r.width,(b-v)/r.height);
 };
 frame.onpointerup=frame.onpointercancel=frame.onlostpointercapture=e=>pointers.delete(e.pointerId);
 frame.onclick=e=>{
  if(moved){moved=false;e.stopPropagation();return}
  if(lensMark){
   const area=lensMark.getBoundingClientRect();
   if(Math.abs(e.clientX-area.left-area.width/2)<=area.width/2+5 && Math.abs(e.clientY-area.top-area.height/2)<=Math.max(22,area.height/2+4)){
    find19(signatureKey,lensMark);
    return;
   }
  }
  if (frame.matches('.street.patch')) {
   const bounds = img.getBoundingClientRect();
   const x = (e.clientX-bounds.left)/bounds.width;
   const y = (e.clientY-bounds.top)/bounds.height;
   const hit = frame.matches('.bag.alt') ? x>.69 && x<.92 && y>.44 && y<.68
    : frame.matches('.street.patch') ? x>.725 && x<.775 && y>.61 && y<.69
    : x>.64 && x<.94 && y>.42 && y<.86;
   if(hit) {
    project23({left:e.clientX-48,top:e.clientY-18,width:96,height:36});
    return;
   }
  }
  if(z>1){change(1);e.stopPropagation()}
 };
}
function inspectPhotos(){
 const frame=$('panel').querySelector('#photo .crop');
 if(frame&&!frame.querySelector('.lensStage'))mountLens(frame);
}
new MutationObserver(inspectPhotos).observe($('panel'),{childList:true,subtree:true});
$('dialog').addEventListener('close',()=>{activeLens=null});
$('dialog').addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||!activeLens)return;
 const i={'-':0,'0':1,'+':2,'=':2}[e.key];
 if(i!==undefined){e.preventDefault();$('panel').querySelector('.magnify')?.children[i].click()}
});
function anchor23(){
 const src=pieceButton.getBoundingClientRect(),t=engraving();
 return {left:src.left+t.left,top:src.top+t.top,width:t.width,height:t.height};
}
function project23(lens){
 find19(gallery.dataset.k,lens||anchor23());
}
$('find19').onclick=()=>{
 focus23=$('find19');origin23=null;
 archive19.classList.add('isSearch');
 archive19.setAttribute('aria-label','Find an example card');
 query19.value='';$('class20').textContent='';
 delete $('search19').dataset.finish;
 filter19(false);
 archive19.showModal();
 query19.focus({preventScroll:true});
};
query19.onfocus=()=>query19.select();
function filter19(submit){
 const q=query19.value.trim().toLowerCase(),keys=Object.keys(finishes19).filter(k=>items[k].name.includes(q));
 if(keys.length===1 && (submit||items[keys[0]].name===q)){
   const from=$('search19').getBoundingClientRect();
   archive19.classList.remove('isSearch');origin23=from;record19(keys[0]);$('dismiss19').focus({preventScroll:true});growCard26(from,false,()=>{});return
  }
 $('record19').hidden=true;$('base20').hidden=true;$('demo19').textContent='';const list=$('matches');list.hidden=false;list.replaceChildren();
 if(!keys.length)list.textContent='No match. Try road, hope or timekiller.';
 else {const title=document.createElement('span');title.textContent='Example pieces';list.append(title)}
 for(const k of keys){
 const btn=document.createElement('button'),tag=document.createElement('span');
 tag.className='hit';tag.dataset.finish=finishes19[k];tag.textContent=items[k].name;
 btn.append(tag,items[k].kind);btn.onclick=()=>{
  const from=tag.getBoundingClientRect();
  archive19.classList.remove('isSearch');
  origin23=from;
  record19(k);
  $('dismiss19').focus({preventScroll:true});
  growCard26(from,false,()=>{});
 };list.append(btn)}
}
query19.oninput=()=>{filter19(false)};
$('search19').onsubmit=e=>{e.preventDefault();filter19(true);query19.blur()};
const studioPhoto = document.getElementById('studio-photo');
for (const photo of document.querySelectorAll('#visit .visit-photo')) {
 const image = photo.querySelector('img');
 photo.tabIndex = 0;
 photo.setAttribute('role','button');
 photo.setAttribute('aria-label','View photograph: ' + image.alt);
 photo.onclick = () => {
  const full = studioPhoto.querySelector('img');
  full.src = image.src;
  full.alt = image.alt;
  studioPhoto.showModal();
 };
 photo.onkeydown = event => {
  if (event.key === 'Enter' || event.key === ' ') {
   event.preventDefault();
   photo.click();
  }
 };
}
studioPhoto.onclick = () => studioPhoto.close();
const requested = ({road:'art',hope:'street',timekiller:'bag'})[new URLSearchParams(location.search).get('piece')];
if (requested) {
 const choice = document.querySelector('[data-k="'+requested+'"].choice');
 enter(choice.dataset.k,choice.querySelector('.preview'));
}
