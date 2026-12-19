const $=id=>document.getElementById(id);
const motionAllowed=matchMedia('(prefers-reduced-motion:no-preference)');
const generic26={art:'0.totehmartworkname',bag:'0.totehmluxuryname',street:'0.totehmstreetwearname'};
const items={art:{kind:'Artwork',brand:'TOTEHM'},bag:{kind:'Luxury',brand:'TOTEHM'},street:{kind:'Streetwear',brand:'Higher'}};
const plaqueFinishes = {
 art: [['brass', 'Bright brass'], ['dark-brass', 'Antique brass'], ['steel', 'Brushed steel']],
 bag: [['terracotta', 'Terracotta leather'], ['cognac', 'Cognac leather'], ['black', 'Black leather']]
};
const archive19=$('lookup'),query19=$('search19').querySelector('input');
const finishes19={art:'brass',bag:'terracotta',street:'navy'};
let current19='art';
const TOTEHM_VIEWS=(()=>{
  const names={stories:'My Story',objectives:'Objectives',habits:'Habits',repulsions:'Repulsions',visions:'My Vision'};
  const grindViews=['objectives','habits','repulsions'];
  const ids={stories:' id="bv-story"',visions:' id="bv-vision"'};
  const touch=view=>'<span class="k2 sf-key"'+(ids[view]||'')+' data-v="'+view+'" data-bv-view="'+view+'" aria-pressed="false"><span>'+names[view]+'</span></span>';
  function mount(host,{onView,onUnfold=()=>true,onOpen=()=>{}}={}){
    host.classList.add('totehm-views');
    host.innerHTML=`<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><filter id="selector-absorption" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feGaussianBlur id="selector-ink-wet" stdDeviation="0" result="wet"/>
        <feTurbulence type="fractalNoise" baseFrequency=".16 .34" numOctaves="2" seed="11" result="fibers"/>
        <feDisplacementMap id="selector-ink-fibers" in="wet" in2="fibers" scale="0" xChannelSelector="R" yChannelSelector="G"/>
      </filter></defs></svg>
      <div class="sfcmd sf-touch" role="group" aria-label="My TOTEHM">
        <div class="sfv sfv-sq sfv-s">${touch('stories')}</div>
        <div class="sfv sfv-sq sfv-g">
          <span class="k2 sf-key" id="tz-totem" aria-label="Unfold my TOTEHM" aria-expanded="false"><span class="sf-lg" aria-hidden="true"><svg class="gl g-rail"><use href="#lg-rail"/></svg><svg class="gl g-t"><use href="#lg-t"/></svg><svg class="gl g-wm"><use href="#lg-wm"/></svg></span></span>
          <span class="k2 sf-key" id="bv-grind-toggle" hidden aria-expanded="false"><span>My Grind</span></span>
          <div class="sfpile" id="bv-grind-views" aria-label="Grind views" role="group">${grindViews.map(touch).join('')}</div>
        </div>
        <div class="sfv sfv-sq sfv-v">${touch('visions')}</div>
      </div>`;
    const q=s=>host.querySelector(s), shape=q('.sfcmd'), logo=q('#tz-totem'), ink=q('.sf-lg');
    const sides=[q('.sfv-s'),q('.sfv-v')], layers=q('.sfpile'), grind=q('#bv-grind-toggle');
    const wet=q('#selector-ink-wet'), fibers=q('#selector-ink-fibers');
    const buttons=[...host.querySelectorAll('[data-bv-view]')];
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let opened=false, layered=false, chosen='', frame=0;
    function paint(){
      shape.classList.toggle('is-logo',!opened);
      shape.classList.toggle('is-split',opened);
      shape.classList.toggle('is-grind',opened&&layered);
      host.classList.toggle('is-grind-open',opened&&layered);
      host.classList.toggle('is-split',opened);
      sides.forEach(el=>{el.inert=!opened;});
      logo.inert=opened;
      logo.setAttribute('aria-expanded',String(opened));
      grind.hidden=!opened||layered;
      grind.setAttribute('aria-expanded',String(layered));
      layers.inert=!(opened&&layered);
      for(const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.bvView===chosen));
    }
    function phase(value){
      ink.style.opacity=1-Math.pow(value,1.35);
      ink.classList.toggle('is-diffusing',value>0&&value<1);
      wet.setAttribute('stdDeviation',(value*3.4).toFixed(2));
      fibers.setAttribute('scale',(Math.sin(value*Math.PI/2)*15).toFixed(2));
    }
    function set({open=false,layer=false,view=''}={}){
      cancelAnimationFrame(frame); frame=0;
      opened=open; layered=layer; chosen=view;
      phase(open?1:0); paint();
    }
    logo.addEventListener('click',e=>{
      if(opened||frame||onUnfold()===false) return;
      const keyboard=e.detail===0;
      if(reduced.matches){set({open:true,layer:layered,view:chosen}); onOpen();  return;}
      const start=performance.now();
      function tick(now){
        const p=Math.min(1,(now-start)/1050);
        phase(p);
        if(p>=.68&&!opened){ opened=true; paint(); onOpen();  }
        frame=p<1?requestAnimationFrame(tick):0;
      }
      frame=requestAnimationFrame(tick);
    });
    grind.addEventListener('click',e=>{
      layered=true; paint();
      
    });
    for(const button of buttons) button.addEventListener('click',()=>{
      chosen=button.dataset.bvView; paint(); onView(chosen);
    });
    set();
    return {set,state:()=>({open:opened,layer:layered,view:chosen})};
  }
  return {mount,grindViews};
})();

const VIEWS27={
 visions:['Vision','#36498c','v'],stories:['My Story','#743169','w'],
 habits:['Habit','#333366','h'],repulsions:['Repulsion','#743169','r'],objectives:['Objective','#36498c','o']
};
const INT27={fight:'#E24B4A',flow:'#e48b31',enrich:'#fcbe21',focus:'#378ADD',express:'#1D9E75',celebrate:'#7F77DD',love:'#639922'};
const node27=(type,cls='',value='')=>{
 const n=document.createElement(type);n.className=cls;n.textContent=value;return n;
};
const string27=v=>typeof v==='string'?v.trim():'';
function scene27(it){
 const el=node27('span','origin27');
 const visual=node27('span','native27');
 el.append(visual);
 const view=it.view;
 const ctrl=TOTEHM_VIEWS.mount(visual);
 const chosen=visual.querySelector('[data-v="'+view+'"]');
 const square=chosen.closest('.sfv-sq');
 visual.setAttribute('aria-hidden','true');
 visual.addEventListener('click',e=>e.stopPropagation());
 const settle=()=>{
   ctrl.set({open:true,layer:true,view});
   square.classList.add('is-on');
   chosen.classList.add('picked27');
   visual.classList.add('settled27');
 };
 if(!motionAllowed.matches) settle();
 else{
  // Wait for the name to finish opening before the ink dissolves.
  setTimeout(()=>{
   if(!el.isConnected||!archive19.open)return;
   visual.querySelector('#tz-totem').dispatchEvent(new Event('click'));
   setTimeout(()=>{if(el.isConnected&&archive19.open)settle()},1240);
  },flight26?850:880);
 }
 return el;
}
function element26(it){
 const [title,color,kind]=VIEWS27[it.view];
 const native=node27('div','tb blk-'+kind);
 native.style.setProperty('--skin',color);
 native.innerHTML='<div class="habit timed"><span class="tick" aria-hidden="true"></span><span class="h-body"><span class="v-col"><span class="v-name" dir="auto"></span></span></span></div>';
 native.querySelector('.v-name').textContent=it.full;
 for(const i of it.intentions||[]){
  if(!Object.hasOwn(INT27,i))continue;
  const line=node27('i');line.style.background=INT27[i];native.querySelector('.tick').append(line);
 }
 if(it.learned?.length){
  const block=node27('span','minis'),mg=node27('span','mg'),row=node27('span','minis');
  mg.append(node27('span','mg-l','Learned from'),row);block.append(mg);
  for(const l of it.learned)row.append(node27('span','mini m-r',l));
  native.querySelector('.v-col').append(block);
 }
 return native;
}
function formatDate27(value){
 const t=Date.parse(value);
 return Number.isFinite(t)?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(t):'';
}
function figures27(page,rows){
 const details=node27('div','grid20');
 for(const [key,value] of rows){
  if(!value)continue;
  const row=node27('div');
  row.append(node27('div','mono20',key),node27('div','v20',value));details.append(row);
 }
 if(details.childElementCount)page.append(details);
}
function certificate27(it){
 const stage=it.example?'Example':it.draft?'Draft':'Published';
 const box=node27('span','seal27');
 box.append(node27('span','tiny27',stage+' · '+it.kind));
 const mark=node27('span','sealName27',it.name);
 if(it.key==='street')mark.classList.add('embroidery27');
 box.append(mark,node27('span','sign27',it.brand));
 return box;
}
function media27(it,media){
 if(media==='Origin')return scene27(it);
 if(media==='Certificate')return certificate27(it);
 if(!it.example)return exhibit27(it,media);
 if(media==='Painting'){
  const wrap=node27('span','painting27');
  const img=new Image();img.src=it.src;img.alt='On the Road by Emmanuelle Levesque';
  wrap.append(img);return wrap;
 }
 if(media==='Room'){
  const v=$('gallery-interior').content.querySelector('img').cloneNode();
  v.className='room21';v.alt='Illustrative gallery interior in Lisbon';return v;
 }
 const source={Portrait:'Back',Paint:'After'}[media]||media;
 const v=viewPhoto(it.key,source);
 if(media!==source)v.classList.add(media.toLowerCase()+'21');
 return v;
}
function record19(input){
 const it=typeof input==='string'?example27(input):input;
 const k=it.key,steps=it.steps,record=$('record19'),shot=$('shot'),f=$('file20');
 current19=k;
 archive19.dataset.k=k;
 archive19.dataset.mode=it.example?'example':it.draft?'draft':'published';
 $('cardName').textContent=it.name;
 $('cardName').classList.toggle('long27',it.name.length>14);
 archive19.setAttribute('aria-label',it.name+' · TOTEHM Card');
 $('search19').dataset.finish=finishes19[k];query19.value=it.name;
 $('matches').hidden=true;record.hidden=false;$('base20').hidden=false;
 const status=it.example?'Example':it.draft?'Draft':'Published';
 $('class20').dataset.category=status;$('class20').textContent=it.kind+'   /   '+status;
 f.innerHTML='<div class="pagecount21 mono20"><span id="step21"></span><span id="count21"></span></div><div id="roles22"></div><div id="page21" aria-live="polite"></div><nav class="trail20" aria-label="Chapters"><div class="dots20"></div></nav>';
 const page=$('page21'),nav=f.querySelector('.dots20');
 let index=0,lock=0,start=null,block=0;
 const credits=it.roles.map(([role,person,chapter],i)=>{
  const b=node27('button');b.type='button';
  b.append(node27('span','',role),node27('span','',person));
  b.onclick=()=>show(chapter);
  if(i)$('roles22').append(node27('span','','×'));
  $('roles22').append(b);return b
 });
 const buttons=steps.map(([title],i)=>{const b=node27('button','',title);b.type='button';b.onclick=()=>show(i);nav.append(b);return b});
 function show(n,animate=true){
  if(n<0||n>=steps.length||closing23)return;
  const dir=n>index?1:-1;index=n;if(archive19.scrollTop)archive19.scrollTop=0;
  const [chapter,media,title,desc,detail]=steps[n];
  if(!it.example && !it.draft)mediaTask27?.abort();
  const visual=media27(it,media);
  shot.dataset.media=media;
  shot.replaceChildren(visual);
  shot.setAttribute('aria-label','View '+steps[(n+1)%steps.length][0]);
  credits.forEach((b,i)=>b.setAttribute('aria-pressed',String(it.roles[i][2]===n)));
  $('step21').textContent=n===0?(it.draft?'An element of your TOTEHM':it.owner?'An element of '+it.owner+'’s TOTEHM':'An element of a TOTEHM'):chapter==='Artist'?'Artistic interpretation':chapter;
  $('count21').textContent=String(n+1).padStart(2,'0')+' / '+String(steps.length).padStart(2,'0');
  const heading=node27('div','',n===0?VIEWS27[it.view][0]:title);heading.id='work20';
  page.replaceChildren(heading);
  if(n===0){
    page.append(element26(it));
    if(it.bridge)page.append(node27('div','bridge27',it.bridge));
  }else{
    if(desc)page.append(node27('div','prose21',desc));
    if(Array.isArray(detail))figures27(page,detail)
  }
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
  if(animate&&motionAllowed.matches){
    const timing={duration:390,easing:'cubic-bezier(.2,.8,.25,1)'};
    page.getAnimations().forEach(a=>a.cancel());
    page.animate([{opacity:0,transform:'translateX('+dir*30+'px)'},{opacity:1,transform:'none'}],timing);
    visual.animate([{opacity:.12,translate:dir*20+'px 0'},{opacity:1,translate:'0 0'}],timing);
  }
 }
 show(0,false);
 shot.onclick=()=>show((index+1)%steps.length);
 $('base20').querySelector('.mono20').textContent=it.example?'Sample certificate':it.draft?'Local preview':'Published · '+formatDate27(it.published);
 $('demo19').textContent=it.note;
 $('other20').replaceChildren();
 archive19.scrollTop=0;
 archive19.onkeydown=e=>{
  if(e.target===query19||closing23||flight26)return;
  if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();show(({Home:0,End:steps.length-1,ArrowRight:index+1,ArrowLeft:index-1})[e.key])}
 };
 record.onpointerdown=e=>{start=[e.clientX,e.clientY]};
 record.onpointercancel=()=>start=null;
 record.onpointerup=e=>{
  if(!start)return;
  const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
  if(Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.25){block=performance.now()+270;show(index-Math.sign(dx))}
 };
 record.preventGhost?.();
 const guard=e=>{if(e.detail && performance.now()<block){e.preventDefault();e.stopImmediatePropagation()}};
 record.addEventListener('click',guard,true);
 record.preventGhost=()=>record.removeEventListener('click',guard,true);
 record.onwheel=e=>{
  if(e.ctrlKey||e.metaKey)return;
  const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY);
  if(!horizontal && archive19.scrollHeight>archive19.clientHeight+3)return;
  const delta=horizontal?e.deltaX:e.deltaY;
  if(!delta)return;
  e.preventDefault();
  const t=performance.now();
  if(t>lock && Math.abs(delta)>=1){show(index+Math.sign(delta));lock=t+430}
  else if(t<lock)lock=Math.max(lock,t+110);
 }
}
function unfold19(){
 if(!motionAllowed.matches || !archive19.open)return;
 const box=(archive19.classList.contains('isSearch')?$('search19'):$('cardName')).getBoundingClientRect(),card=$('record19'),dest=card.getBoundingClientRect();
 card.style.transformOrigin='0 0';
 card.animate([{transform:'translate('+(box.left-dest.left)+'px,'+(box.top-dest.top)+'px) scale('+box.width/dest.width+','+box.height/dest.height+')',opacity:0},{opacity:.9,offset:.46},{transform:'none',opacity:1}],{duration:570,easing:'cubic-bezier(.22,.74,.23,1)'});
}
let origin23=null, focus23=null, closing23=false;
let flight26=null;
function validOrigin(from){
 const r=from?.getBoundingClientRect?.() || from;
 return r?.width>1 && r.height>1 && Number.isFinite(r.left) && Number.isFinite(r.top) ? r : null;
}
function growCard26(from,reverse,done){
 const src=validOrigin(from);
 if(!motionAllowed.matches || !src || !archive19.animate){done();return;}
 const dest=archive19.getBoundingClientRect();
 const target=$('cardName'),end=target.getBoundingClientRect();
 const centerX=src.left+src.width/2-end.left-end.width/2;
 const centerY=src.top+src.height/2-end.top-end.height/2;
 const nameSize=Math.min(src.width*.86/end.width,src.height*.77/end.height);
 const start='translate('+(src.left-dest.left)+'px,'+(src.top-dest.top)+'px) scale('+src.width/dest.width+','+src.height/dest.height+')';
 const beginName='translate('+centerX+'px,'+centerY+'px) scale('+nameSize+')';
 const nodes=Array.from(archive19.children).filter(el=>!el.hidden);
 function layer(cls,r){
  const node=document.createElement('span');
  node.className=cls;
  node.setAttribute('aria-hidden','true');
  Object.assign(node.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
  archive19.append(node);
  return node;
 }
 const seed=layer('seed26',dest),word=layer('flyingName',end);
 word.textContent=target.textContent;
 word.style.setProperty('font-size',getComputedStyle(target).fontSize,'important');
 archive19.classList.add('animating26');
 const t={duration:reverse?480:910,fill:'both',direction:reverse?'reverse':'normal'};
 const ease='cubic-bezier(.36,.03,.13,1)';
 const a=seed.animate([{transform:start},{transform:start,offset:.12,easing:ease},{transform:'none',offset:.90},{transform:'none'}],t);
 const b=word.animate([{transform:beginName},{transform:beginName,offset:.12,easing:ease},{transform:'none',offset:.90},{transform:'none'}],t);
 const animations=[a,b,...nodes.map(n=>n.animate([{opacity:0},{opacity:0,offset:.51},{opacity:1}],t))];
 function clean(){
  a.onfinish=null;
  animations.forEach(x=>x.cancel());
  seed.remove();word.remove();
  archive19.classList.remove('animating26');
  flight26=null;
 }
 flight26=clean;
 a.onfinish=()=>{clean();done()};
}
function find19(k,from=null){
 if(closing23)return;
 const opened=archive19.open;
 if(!opened){
  focus23=document.activeElement;
  origin23=from;
  archive19.classList.remove('isSearch');
 }
 record19(k);
 if(!opened)archive19.showModal();
 if(!from||opened){unfold19();return}
 growCard26(from,false,()=>{});
}
function dismiss23(){
 if(!archive19.open||closing23)return;
 closing23=true;
 const finish=()=>{
  archive19.close();archive19.classList.remove('closing23','isSearch');
  origin23=null;closing23=false;
  if(focus23?.isConnected)focus23.focus({preventScroll:true});
 };
 if(flight26){flight26();finish();return}
 if(!motionAllowed.matches||!origin23){finish();return}
 archive19.classList.add('closing23');
 growCard26(origin23,true,finish);
}
$('dismiss19').setAttribute('aria-label','Close TOTEHM Card');
$('dismiss19').onclick=dismiss23;
archive19.oncancel=e=>{e.preventDefault();dismiss23()};
archive19.addEventListener('click',e=>{
 if(e.target!==archive19||closing23)return;
 const r=archive19.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss23();
});

const keys=['art','bag','street'],field=$('inscribe'),term=$('term'),storeKey='totehm.signatures.v1';
plaqueFinishes.street=[['navy','Navy embroidery']];
let chosen='art',finish='brass',editing=null,drafts=[],persist=true;
try{drafts=JSON.parse(localStorage.getItem(storeKey)||'[]').filter(x=>typeof x.name==='string'&&keys.includes(x.key)&&plaqueFinishes[x.key].some(f=>f[0]===x.finish))}catch{persist=false}
function saveLocal(){
 try{localStorage.setItem(storeKey,JSON.stringify(drafts));persist=true}catch{persist=false}
}
function normalize(v){return v.trim().toLowerCase()}
function suggestName(v){const n=normalize(v);return !n||n.startsWith('0.')?n:'0.'+n}
function button(txt,action){
 const b=document.createElement('button');b.type='button';b.textContent=txt;b.onclick=action;return b
}
function mode(search){
 if(!search){request27?.abort();request27=null}
 $('entry').hidden=search;$('browse').hidden=!search;
 $('nameMode').setAttribute('aria-pressed',!search);$('searchMode').setAttribute('aria-pressed',search);
 $('note').textContent=search?'Published TOTEHM Cards · Local drafts stay private':'A local draft does not reserve a name or issue a certificate.';
 if(search)filterPieces();
 else renderName();
 scrollTo(0,0)
}
$('nameMode').onclick=()=>mode(false);
$('searchMode').onclick=()=>{term.value='';mode(true)};
function choose(k,f=finishes19[k]){
 chosen=k;finish=f;
 [...$('tabs').children].forEach((el,i)=>el.setAttribute('aria-pressed',keys[i]===k));
 $('plate').className='plaque-face '+(k==='bag'?'leather':k==='street'?'navy':'');
 $('plate').dataset.finish=f;
 $('plate').setAttribute('aria-label',items[k].kind+' signature');
 $('finishes').replaceChildren();
 for(const [code,label] of plaqueFinishes[k]){
  const el=button(label,()=>{choose(k,code);field.focus()});
  const chip=document.createElement('i');chip.style.background=({brass:'#d9b866','dark-brass':'#956638',steel:'#acb1b8',terracotta:'#ad5531',cognac:'#99532b',black:'#222',navy:'#333366'})[code];el.prepend(chip);
  el.setAttribute('aria-pressed',code===f);$('finishes').append(el);
 }
 renderName()
}
keys.forEach(k=>$('tabs').append(button(items[k].kind,()=>choose(k))));
function renderName(){
 let name=normalize(field.value);
 const clash=drafts.find(d=>d.name===suggestName(name)&&d!==editing);
 field.placeholder=generic26[chosen];
 field.style.setProperty('--type',Math.min(11,132/Math.max(1,(name||field.placeholder).length))+'cqw');
 $('viewExisting').hidden=!clash;
 $('viewExisting').textContent='Edit saved draft';
 $('viewExisting').onclick=()=>edit(clash);
 $('remove').hidden=!editing;
 $('save').hidden=!!clash;
 $('save').textContent=editing?'Update draft':'Save name';
 const invalid=name&&(!suggestName(name).slice(2).trim()||suggestName(name).length>24);
 $('status').textContent=clash?'Already in your drafts.':invalid?'Enter 1 to 22 characters after 0.':name?'':'Lowercase · Up to 22 characters after 0.';
 $('status').dataset.error=invalid?'yes':'no';
 return !invalid&&!!name&&!clash;
}
field.oninput=()=>{const p=field.selectionStart;field.value=field.value.toLowerCase();field.setSelectionRange(p,p);renderName()};
field.onblur=()=>{if(field.value==='0.')field.value='';else if(field.value.trim()&&suggestName(field.value).length<=24)field.value=suggestName(field.value);renderName()};
$('plate').onsubmit=e=>{
 e.preventDefault();
 if(!renderName()){if(!$('viewExisting').hidden)$('viewExisting').click();else field.focus();return}
 const name=suggestName(field.value);
 field.value=name;
 const data={name,key:chosen,finish,words:$('words26').value.trim(),view:draftView.value};
 if(editing)drafts.splice(drafts.indexOf(editing),1,data);else drafts.push(data);
 editing=data;saveLocal();renderName();
 $('status').textContent=persist?'Draft saved on this browser.':'Draft saved for this session only.';
 window.dispatchEvent(new CustomEvent('totehm:signature',{detail:{...data,category:items[chosen].kind}}))
};
function edit(d){
 editing=d;$('words26').value=d.words||'';field.value=d.name;draftView.value=Object.hasOwn(VIEWS27,d.view)?d.view:(d.key==='bag'?'stories':'visions');choose(d.key,d.finish);mode(false);syncDraft()
}
$('remove').onclick=()=>{
 if(!editing||!confirm('Delete this local draft?'))return;
 drafts=drafts.filter(d=>d!==editing);saveLocal();editing=null;$('words26').value='';field.value='';renderName();syncDraft()
};
function tag(name,f){
 const node=document.createElement('span');node.className='insignia'+(f==='navy'?' navy':'');node.dataset.finish=f;node.textContent=name;return node
}
/* Public Decode only. Never look up a request, private profile or original upload.
   A public record is not a signature from the artist or an independent appraisal. */
const PROJECT27='https://abujjbkbbiumxrokozph.supabase.co';
const KEY27='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFidWpqYmtiYml1bXhyb2tvenBoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5NTUyODIsImV4cCI6MjA5MDUzMTI4Mn0.1baPwPzAeT91Re9xj6afBrNso-Ri46fvIIwvATZL2us';
const lines27={artwork:'art',luxury:'bag',streetwear:'street'};
async function read27(path,payload,abort){
 const timer=setTimeout(()=>abort.abort(),12500);
 try{
  const result=await fetch(PROJECT27+path,{
   method:'POST',headers:{apikey:KEY27,'Content-Type':'application/json'},
   body:JSON.stringify(payload),signal:abort.signal,credentials:'omit',
   cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'
  });
  if(!result.ok)throw Error('Unavailable');
  return await result.json();
 }finally{clearTimeout(timer)}
}
function public27(d){
 if(!d||d.found!==true||d.manual!==true||d.public!==true||d.level!=='public'||
   d.stage!=='shipped'||!string27(d.public_id)||!string27(d.name)||!string27(d.text)||
   !Object.hasOwn(lines27,d.line)||!Object.hasOwn(VIEWS27,d.view)||!formatDate27(string27(d.published_at)))return null;
 const key=lines27[d.line], owner=string27(d.owner),artist=string27(d.artist);
 const kind=items[key].kind,brand=items[key].brand, title=string27(d.title)||d.name;
 const role=key==='street'?'Illustrator':'Artist';
 const it={key,kind,name:d.name,brand,owner,artist,view:d.view,full:d.text,ref:d.public_id,
  intentions:Array.isArray(d.is)?d.is:[],published:d.published_at,
  files:Object.create(null),steps:[['Words','Origin']],
  roles:[['Storyteller',owner||'Private',0],[role,artist||'Uncredited',1],['Brand',brand,2]],
  note:key==='bag'?'TOTEHM record. No affiliation with Hermès, Louis Vuitton or Gucci.':'Public TOTEHM record · '+kind,
  bridge:artist?artist+' interpreted this element of '+(owner?owner+'’s':'a member’s')+' TOTEHM in '+title+'.':'These words are the source of the piece recorded by '+brand+'.'
 };
 if(it.view==='stories' && Array.isArray(d.matter?.repulsion)){
  it.learned=d.matter.repulsion.map(m=>string27(m?.text)).filter(Boolean);
 }
 const slots=key==='art'?['original','final','detail','patch']:['illustration','final','back','front','detail','patch','original'];
 for(const slot of slots){
  const path=string27(d.exhibits?.[slot]);
  if(path && path.startsWith(it.ref+'/') && path.split('/').every(segment=>segment&&segment!=='.'&&segment!=='..'&&!/[\\\x00-\x1F]/.test(segment)))it.files[slot]=path;
 }
 const main=slots.find(slot=>it.files[slot]&&!['patch','detail'].includes(slot))||'Certificate';
 const support=string27(d.garment);
 const workDate=string27(d.created_at);
 const technique=string27(d.technique);
 const about=artist?artist+' translated '+(owner?owner+'’s':'the storyteller’s')+' words into '+(key==='art'?'an original artwork.':key==='bag'?'a painting on a personal object.':'a textile illustration.'):'The public record does not name the artist.';
 it.steps.push([artist?'Artist':'Work',main,title,about,[[role,artist],['Technique',technique],['Support',support],['Dimensions',string27(d.dimensions)],['Date',workDate]]]);
 const extra=slots.filter(s=>it.files[s]&&s!==main);
 const signature=extra.find(s=>s==='patch')||extra.find(s=>s==='detail');
 it.steps.push(['Signature',signature||'Certificate',it.name,'The name on the piece links its physical signature to this public record.',[['Brand',brand],['Category',kind],['Work',title]]]);
 for(const slot of extra.filter(s=>s!==signature)){
  const label={original:'Original',front:'Front',back:'Back',detail:'Detail',final:'Piece',illustration:'Print'}[slot];
  if(label)it.steps.push([label,slot,title,'',[[role,artist],['Technique',technique],['Support',support]]]);
 }
 it.steps.push(['Record','Certificate',artist?'Certificate of provenance':'Public record',
  artist?'This TOTEHM Card documents how '+artist+' interpreted '+(owner?owner+'’s':'a member’s')+' words in '+title+'.':'This publication links the chosen element to the finished piece. No artist credit is published.',
  [['Public ID',it.ref],['Published',formatDate27(it.published)],['Element',VIEWS27[it.view][0]],['Piece',it.name]]]);
 return it;
}
let mediaTask27=null;
function exhibit27(it,slot){
 mediaTask27?.abort();
 const src=it.files[slot],host=node27('span','workPhoto27');
 const unavailable=()=>host.replaceChildren(node27('span','missing27','Image unavailable'));
 if(!src){unavailable();return host}
 host.append(node27('span','missing27','Opening image…'));
 const abort=mediaTask27=new AbortController();
 const imagePath='/object/sign/creation-gallery/'+src.split('/').map(encodeURIComponent).join('/');
 read27('/storage/v1'+imagePath,{expiresIn:300},abort).then(out=>{
  if(abort.signal.aborted||!host.isConnected)return;
  const signed=string27(out.signedURL||out.signedUrl);
  const target=new URL(signed.startsWith('/object/')?'/storage/v1'+signed:signed,PROJECT27);
  if(target.origin!==PROJECT27||!target.pathname.startsWith('/storage/v1/object/sign/creation-gallery/')||!target.searchParams.has('token'))throw Error();
  const img=new Image();img.alt=it.name+' · '+slot;img.referrerPolicy='no-referrer';
  img.onerror=unavailable;img.onload=()=>{if(host.isConnected)host.replaceChildren(img)};
  img.src=target.href;
 }).catch(unavailable);
 return host;
}
let request27=null;
function filterPieces(){
 request27?.abort();request27=null;
 const q=normalize(term.value);
 $('clear').hidden=!q;
 $('list').replaceChildren();$('empty').textContent='';
 $('seek').removeAttribute('aria-busy');
 $('newDraft').hidden=true;
 const saved=drafts.filter(d=>d.name.includes(q));
 $('drafts').replaceChildren();$('saved').hidden=!saved.length;
 saved.forEach(d=>{const b=button('',()=>edit(d));b.append(tag(d.name,d.finish));$('drafts').append(b)});
}
async function lookup27(){
 filterPieces();
 const name=normalize(term.value);
 if(!name||name.length>64){$('empty').textContent='Enter the name on the piece.';term.focus();return}
 const controller=request27=new AbortController();
 $('empty').textContent='Checking the public record…';$('seek').setAttribute('aria-busy','true');
 try{
  const result=await read27('/rest/v1/rpc/totehmization_decode',{p_name:name},controller);
  if(request27!==controller)return;
  if(result?.found===false){
   $('empty').textContent='No published TOTEHM Card found for this name.';
   return;
  }
  const it=public27(result);
  if(!it){$('empty').textContent='This record could not be verified.';return}
  $('empty').textContent='';
  const label=tag(it.name,finishes19[it.key]);
  const open=button('',()=>lookup27());
  open.className='found27';
  open.append(label,node27('span','meta',it.kind+' · Reopen current record'));
  $('list').replaceChildren(open);
  term.blur();
  find19(it,$('seek'));
 }catch{
  if(request27===controller)$('empty').textContent='The public register is unavailable. Check your connection and try again.';
 }finally{
  if(request27===controller){request27=null;$('seek').removeAttribute('aria-busy')}
 }
}
term.oninput=filterPieces;
$('clear').onclick=()=>{term.value='';filterPieces();term.focus()};
$('seek').onsubmit=e=>{e.preventDefault();lookup27()};
$('lookup').addEventListener('close',()=>{
 mediaTask27?.abort();$('shot').replaceChildren();$('file20').replaceChildren();
 $('cardName').textContent='';query19.value='';$('class20').textContent='';
});
const draftView=$('draftView');
function syncDraft(){
 const chosenType=VIEWS27[draftView.value];
 $('words26').style.setProperty('background',chosenType[1],'important');
 $('preview27').hidden=!$('words26').value.trim()||!normalize(field.value).replace(/^0\./,'')||!renderName();
}
draftView.onchange=syncDraft;
$('words26').oninput=syncDraft;field.addEventListener('input',syncDraft);field.addEventListener('blur',syncDraft);
$('preview27').onclick=()=>{
 const full=$('words26').value.trim(),name=suggestName(field.value);
 if(!name||!full||!renderName())return;
 const {brand,kind}=items[chosen];
 find19({draft:true,key:chosen,kind,brand,name,view:draftView.value,full,
  roles:[['Storyteller','You',0],['Artist','Pending',1],['Brand',brand,1]],
  bridge:'Your words are the starting point for the artist.',
  steps:[['Words','Origin'],['Signature','Certificate','Your signature','Your draft links these words to a name. The artist and the finished piece will appear once a record is published.',[['Category',kind],['Finish',plaqueFinishes[chosen].find(f=>f[0]===finish)?.[1]]]]],
  note:'Draft on this device. No certificate has been issued.'},field);
};
const params=new URLSearchParams(location.search);
const initial=keys.find(k=>items[k].kind.toLowerCase()===params.get('category'))||'art';
field.value=normalize(params.get('name')||'').slice(0,24);
term.value=params.get('q')||'';
choose(initial);syncDraft();
 $('entry').addEventListener('change',()=>syncDraft());
mode(params.has('find'));
if(params.has('q')&&term.value.trim()){mode(true);lookup27()}
