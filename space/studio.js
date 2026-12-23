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
  chapters:[['Words','Origin'],['Signature','Certificate','Your signature','Your draft links these words to a name. The artist and the finished piece will appear once a record is published.',[['Category',kind],['Finish',plaqueFinishes[chosen].find(f=>f[0]===finish)?.[1]]]]],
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
