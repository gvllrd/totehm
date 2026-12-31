// 31/12/2026 — UNE VOIX AU LIEU DES MOTS, ET SA MUSIQUE (Wah : « possibilité d'ajouter dans Story et vision des vocaux au
// lieu d'écrire » · « que la musique intentionnelle puisse être mise dans toutes les boxes du TOTEHM Story et Vision »).
// On parle dans la box (micro simulé, vrai MediaRecorder), la voix part dans la box, elle se rejoue, se retire ; une box
// sans un mot s'appelle « Voice · 0:02 ». Une story, une vision portent une intention et sa musique. Aucune écriture réelle.
import {launch,page,ok,USER} from './harness.mjs';
const OUT=process.argv[2]||'/tmp', origin='https://www.totehm.com', browser=await launch();
const TEL={width:390,height:844}, ORDI={width:1280,height:800};
const ARBRE={signed_in:true,objectives:[{id:'o1',text:'Run a marathon',visions:['v1']}],repulsions:[{id:7,text:'Scrolling',hs:['Run at sunrise'],ws:['w1']}],
  stories:[{id:'w1',text:'I left Paris'},{id:'w2',text:'The winter I stopped drinking'}],visions:[{id:'v1',text:'A house by the sea'},{id:'v2',text:'My name on a wall'}],objs:{'Run at sunrise':['o1']}};
/* deux secondes de silence : ce que rend l'adresse signée d'une voix */
const WAV=(()=>{ const n=16000, b=Buffer.alloc(44+n,128); b.write('RIFF',0); b.writeUInt32LE(36+n,4); b.write('WAVEfmt ',8); b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22); b.writeUInt32LE(8000,24); b.writeUInt32LE(8000,28); b.writeUInt16LE(1,32); b.writeUInt16LE(8,34); b.write('data',36); b.writeUInt32LE(n,40); return b; })();
const NEUF='11111111-2222-4333-8444-555555555555', SPOTIFY='https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC';
async function monter({vp=TEL,ouvrir=true,arbre=ARBRE,rpc={},medias=[],url='/totehm',avant,sons={focus:{kind:'Deep house',url:SPOTIFY}}}={}){
  let n=0; const stock=[...medias], nees=new Map(), airs={}, mots={...sons};
  const p=await page(browser,{dir:'com',origin,viewport:vp,hasTouch:vp===TEL,
    tables:{profiles:[{pseudo:'wah'}],totehms:[{user_id:USER.id,habits:[{t:'Run at sunrise',t0:'Run at sunrise',is:['fight']}],vis:'private'}]},
    rpc:{my_landing:{signed_in:true,pseudo:'wah'},my_totehm:()=>({...arbre,stories:arbre.stories.concat([...nees].map(([id,text])=>({id,text}))).map(w=>({...w,is:airs[w.id]||[]}))}),habit_spaces:{ok:true,mine:true,habits:[]},intention_sounds:()=>mots,
      element_media_list:()=>({ok:true,items:stock}),
      element_media_add:b=>{ const m={id:'m'+(++n),kind:b.p_kind,ref:b.p_ref,path:b.p_path,mime:b.p_mime,name:b.p_name,bytes:b.p_bytes,created_at:new Date().toISOString()}; stock.unshift(m); return {ok:true,id:m.id,mime:m.mime,bytes:m.bytes}; },
      element_media_remove:b=>{ const i=stock.findIndex(m=>m.id===b.p_id), m=stock.splice(i,1)[0]; return {ok:true,path:m.path}; },
      story_create:async()=>{ await new Promise(r=>setTimeout(r,900)); nees.set(NEUF,''); return NEUF; }, vision_create:NEUF, story_rename:b=>{ if(nees.has(b.p_id)) nees.set(b.p_id,b.p_text); return null; }, story_delete:b=>{ nees.delete(b.p_id); return null; }, vision_rename:null, intentions_set:b=>{ airs[b.p_id]=b.p_is; return null; }, intention_sound_set:b=>{ mots[b.p_intention]={kind:b.p_kind,url:b.p_url}; return null; }, ...rpc},
    network:(u,q)=>/spotify|youtube|soundcloud/.test(u.hostname)?{status:200,contentType:'text/html',body:'<p>player</p>'}
      :q.method()==='GET'&&u.pathname.startsWith('/storage/v1/object/sign/element-media/')?{status:200,contentType:'audio/wav',body:WAV}:null});
  p.pg.setDefaultTimeout(9000);
  if(avant) await p.pg.addInitScript(avant);
  await p.pg.goto(origin+url); await p.pg.waitForSelector(url.includes('ro=')?'body.ro':'body.member'); await p.pg.waitForTimeout(700);
  if(ouvrir){ await p.pg.click('#gate-enter'); await p.pg.waitForFunction(()=>!document.body.classList.contains('gate')); await p.pg.waitForTimeout(900); }
  return p;
}
const attend=(pg,ms)=>pg.waitForTimeout(ms);
const vue=async(pg,k)=>{ await pg.keyboard.press(k); await attend(pg,800); };
const ouvrir=async(pg,i)=>{ await pg.evaluate(i=>document.querySelectorAll('#habits [data-open]')[i].click(),i); await attend(pg,800); };
const tape=(pg,s)=>pg.evaluate(s=>document.querySelector('#habits .habit.open '+s).click(),s);
const lu=pg=>pg.evaluate(()=>{ const b=document.querySelector('#habits .habit.open'), n=b?.querySelector('.v-name');
  return {ouverte:!!b,nom:n?.textContent??null,voix:b?.querySelectorAll('.voix[data-vid]').length||0,rec:!!b?.querySelector('.voix.is-rec'),dire:b?.querySelector('.b-voix')?.textContent||'',
    duree:b?.querySelector('.voix[data-vid] .voix-d')?.textContent||'',dit:[...(b?.querySelectorAll('.v-col>.pk-say')||[])].map(e=>e.textContent),...__totehm_voix()}; });
const appels=(log,n)=>log.rpc.filter(r=>r.name===n).map(r=>r.body);
const erreurs=log=>log.errors.filter(e=>e.startsWith('pageerror'));

/* ── 1 · Parler dans une story qui a déjà des mots, sur les deux écrans ── */
for(const [nom,vp] of [['téléphone',TEL],['ordinateur',ORDI]]){
  const {pg,log}=await monter({vp}); await vue(pg,'ArrowLeft'); await ouvrir(pg,1);
  let s=await lu(pg); ok(s.dire==='Say it'&&s.nom==='The winter I stopped drinking',nom+' · la box propose « Say it » → '+JSON.stringify([s.dire,s.nom]));
  await tape(pg,'.b-voix'); await attend(pg,1900);
  s=await lu(pg); ok(s.rec&&s.prise&&!s.dire,nom+' · la prise tourne dans la box, la touche laisse sa place à la rangée');
  const v=await pg.evaluate(()=>{ const t=[...document.querySelectorAll('#habits .voix.is-rec .voix-t i')], b=document.querySelector('#habits .voix.is-rec').getBoundingClientRect(), c=document.querySelector('#habits .habit.open .h-body').getBoundingClientRect();
    return {n:t.length,hauts:t.map(i=>Math.round(i.getBoundingClientRect().height)),dedans:b.left>=c.left&&b.right<=c.right+1,tps:document.querySelector('#habits .voix.is-rec .voix-d').textContent}; });
  ok(v.n===22&&Math.max(...v.hauts)>12&&v.dedans&&/^0:0[12]$/.test(v.tps),nom+' · les 22 trous s\'étirent sur le niveau du micro, dans le papier → '+JSON.stringify(v));
  await pg.screenshot({path:OUT+'/voix_prise_'+vp.width+'.png'});
  await tape(pg,'.voix.is-rec .voix-k'); await pg.waitForFunction(()=>__totehm_voix().gardees===1); await attend(pg,300);
  s=await lu(pg); const m=appels(log,'element_media_add');
  ok(m.length===1&&m[0].p_kind==='w'&&m[0].p_ref==='w2'&&/^audio\/(mp4|webm|ogg)$/.test(m[0].p_mime)&&/^Voice · 0:0\d$/.test(m[0].p_name)&&m[0].p_bytes>400,nom+' · la voix part dans SA box → '+JSON.stringify(m[0]));
  ok(log.upload.some(u=>u.path.startsWith('element-media/'+USER.id+'/')),nom+' · dans le seau privé des médias');
  ok(s.voix===1&&s.nom==='The winter I stopped drinking'&&s.dire==='Say more'&&!appels(log,'story_rename').length,nom+' · les mots restent les mots, rien n\'est renommé');
  await tape(pg,'[data-voix^="joue"]'); await attend(pg,500); s=await lu(pg);
  ok(s.joue&&await pg.evaluate(()=>!!document.querySelector('#habits .voix.is-joue')),nom+' · un tap la joue');
  await pg.screenshot({path:OUT+'/voix_gardee_'+vp.width+'.png'});
  await tape(pg,'[data-voix^="joue"]'); await attend(pg,200); ok(!(await lu(pg)).joue,nom+' · un autre la met en pause');
  await tape(pg,'[data-voix^="ote"]'); await attend(pg,150); ok((await lu(pg)).voix===1,nom+' · retirer se confirme');
  await tape(pg,'[data-voix^="ote"]'); await attend(pg,500); s=await lu(pg);
  ok(s.voix===0&&appels(log,'element_media_remove').length===1&&s.nom==='The winter I stopped drinking',nom+' · puis elle s\'en va, les mots restent');
  ok(!erreurs(log).length,nom+' · aucune erreur → '+erreurs(log).join(' | ')); await pg.context().close();
}

/* ── 2 · Une box neuve sans un mot : la voix lui tient lieu de titre ── */
{
  const {pg,log}=await monter(); await vue(pg,'ArrowLeft'); await pg.click('#box-add'); await attend(pg,250);
  await tape(pg,'.b-voix'); await attend(pg,2100); await pg.keyboard.press('Escape'); await attend(pg,250);
  const t=await pg.evaluate(()=>{ const c=document.querySelector('#habits .voix')?.closest('.habit'); return {nom:c?.querySelector('.v-name')?.textContent,cache:c?.querySelector('.v-name')?.classList.contains('is-voix'),voix:c?.querySelectorAll('.voix').length}; });
  await pg.waitForFunction(()=>__totehm_voix().gardees===1); await attend(pg,400);
  const r=appels(log,'story_rename'), m=appels(log,'element_media_add');
  ok(/^Voice · 0:0\d$/.test(t.nom)&&t.cache,'neuve · refermée pendant la prise, elle garde sa voix, qui tient lieu de titre → '+JSON.stringify(t));
  ok(r.length===1&&r[0].p_id===NEUF&&/^Voice · 0:0\d$/.test(r[0].p_text)&&!appels(log,'story_delete').length,'neuve · la base a un titre, la box n\'est pas effacée comme une box vide → '+JSON.stringify(r));
  ok(m.length===1&&m[0].p_ref===NEUF&&m[0].p_kind==='w','neuve · la voix a attendu le vrai identifiant → '+JSON.stringify(m[0]?.p_ref));
  await pg.screenshot({path:OUT+'/voix_fermee.png'});
  await pg.evaluate(()=>document.querySelector('#habits .voix').closest('[data-open]').click()); await attend(pg,800);
  let s=await lu(pg); ok(s.nom===''&&s.voix===1,'neuve · rouverte, elle invite à écrire à côté de la voix');
  await pg.locator('#habits .habit.open .v-name').fill('I came back alone'); await attend(pg,2800);   /* la frappe part après 2,5 s de calme */
  ok(appels(log,'story_rename').at(-1)?.p_text==='I came back alone','neuve · des mots prennent la main sur le titre → '+JSON.stringify(appels(log,'story_rename').map(r=>r.p_text)));
  await pg.locator('#habits .habit.open .v-name').fill(''); await attend(pg,2800);
  ok(/^Voice · 0:0\d$/.test(appels(log,'story_rename').at(-1)?.p_text),'neuve · les effacer rend son titre à la voix → '+appels(log,'story_rename').at(-1)?.p_text);
  await tape(pg,'[data-voix^="ote"]'); await attend(pg,120); await tape(pg,'[data-voix^="ote"]'); await attend(pg,500); s=await lu(pg);
  ok(s.voix===0&&s.nom==='','neuve · sans voix et sans mot, elle redemande des mots');
  await pg.keyboard.press('Escape'); await attend(pg,600);
  ok(appels(log,'story_delete').length===1,'neuve · refermée vide, elle s\'efface');
  ok(!erreurs(log).length,'neuve · aucune erreur → '+erreurs(log).join(' | ')); await pg.context().close();
}

/* ── 3 · Une vision ; un micro refusé ; un envoi qui échoue ── */
{
  const {pg,log}=await monter(); await vue(pg,'ArrowRight'); await ouvrir(pg,1); await tape(pg,'.b-voix'); await attend(pg,1500); await tape(pg,'.voix.is-rec .voix-k');
  await pg.waitForFunction(()=>__totehm_voix().gardees===1); ok(appels(log,'element_media_add')[0]?.p_kind==='v','vision · on parle aussi dans une vision'); await pg.context().close();
}
{
  const {pg}=await monter({avant:()=>{ navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('no','NotAllowedError')); }});
  await vue(pg,'ArrowLeft'); await ouvrir(pg,0); await tape(pg,'.b-voix'); await attend(pg,400); const s=await lu(pg);
  ok(!s.rec&&s.dire==='Say it'&&s.dit.includes('Allow the microphone, then try again.'),'refus · une phrase dit quoi faire → '+JSON.stringify(s.dit)); await pg.context().close();
}
{
  let essai=0; const {pg,log}=await monter({rpc:{element_media_add:b=>++essai<2?{ok:false,why:'full'}:{ok:true,id:'m9',mime:b.p_mime,bytes:b.p_bytes}}});
  await vue(pg,'ArrowLeft'); await ouvrir(pg,0); await tape(pg,'.b-voix'); await attend(pg,1500); await tape(pg,'.voix.is-rec .voix-k'); await attend(pg,900);
  ok(await pg.evaluate(()=>document.querySelector('#habits [data-voix^="renvoi"]')?.textContent)==='Not saved. Try again','échec · la voix reste à l\'écran et propose de la renvoyer');
  await tape(pg,'[data-voix^="renvoi"]'); await pg.waitForFunction(()=>__totehm_voix().gardees===1); ok(appels(log,'element_media_add').length===2,'échec · la renvoyer la garde'); await pg.context().close();
}
{
  const {pg}=await monter({avant:()=>{ delete window.MediaRecorder; }}); await vue(pg,'ArrowLeft'); await ouvrir(pg,0);
  ok((await lu(pg)).dire==='','sans MediaRecorder · aucune touche qui ne marcherait pas'); await pg.context().close();
}

/* ── 4 · La musique d'une box ── */
for(const [nom,vp] of [['téléphone',TEL],['ordinateur',ORDI]]){
  const {pg,log}=await monter({vp}); await vue(pg,'ArrowLeft'); await ouvrir(pg,1);
  ok(await pg.evaluate(()=>document.querySelector('#habits .b-air')?.textContent)==='Its music',nom+' · une story sans intention propose « Its music »');
  await tape(pg,'.b-air'); await attend(pg,450); await tape(pg,'[data-bxi$="|focus"]'); await attend(pg,600);
  const a=await pg.evaluate(()=>({b:document.querySelector('#habits .b-air').textContent,src:document.querySelector('#habits .mus iframe')?.src||'',trait:[...document.querySelectorAll('#habits .habit.open .tick i')].map(i=>i.getAttribute('style')),champs:document.querySelectorAll('#habits .habit.open .snd .in').length,large:document.documentElement.scrollWidth}));
  ok(a.b==='Focus'&&a.src.startsWith('https://open.spotify.com/embed/track/')&&a.trait.length===1&&a.trait[0].includes('#378ADD')&&a.champs===2&&a.large<=vp.width,nom+' · son intention lui donne sa couleur et sa musique, le lecteur s\'ouvre dans la box → '+JSON.stringify(a));
  ok(JSON.stringify(appels(log,'intentions_set'))===JSON.stringify([{p_kind:'w',p_id:'w2',p_is:['focus']}]),nom+' · l\'intention est gardée sur la box → '+JSON.stringify(appels(log,'intentions_set')));
  await pg.screenshot({path:OUT+'/voix_musique_'+vp.width+'.png'});
  await tape(pg,'[data-bxi$="|love"]'); await attend(pg,500);
  ok(await pg.evaluate(()=>!document.querySelector('#habits .mus')),nom+' · une intention sans lien : pas de lecteur, le champ l\'attend');
  await pg.locator('#habits .habit.open [data-son^="u|"]').fill('https://youtu.be/dQw4w9WgXcQ'); await pg.locator('#habits .habit.open [data-son^="u|"]').press('Enter'); await attend(pg,1300);
  ok(await pg.evaluate(()=>document.querySelector('#habits .mus iframe')?.src||'').then(u=>u.startsWith('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'))&&appels(log,'intention_sound_set').at(-1)?.p_url==='https://youtu.be/dQw4w9WgXcQ',nom+' · poser un lien la fait jouer, partout où cette intention sert');
  await pg.keyboard.press('Escape'); await attend(pg,700);
  ok(await pg.evaluate(()=>!document.querySelector('.mus')&&document.querySelectorAll('#habits .v-air')[0]?.textContent==='Love'),nom+' · refermer la box arrête la musique ; fermée, elle dit laquelle elle porte');
  ok(!erreurs(log).length,nom+' · aucune erreur → '+erreurs(log).join(' | ')); await pg.context().close();
}

/* ── 5 · Chez un membre : j'écoute sa voix et sa musique, je ne touche à rien ── */
{
  const {pg,log}=await monter({url:'/totehm?ro=neo',rpc:{
    totehm_read:{ok:true,pseudo:'neo',habits:[],objectives:[],repulsions:[],stories:[{id:'n1',text:'Voice · 0:42',is:['celebrate']},{id:'n2',text:'My first canvas'}],visions:[],objs:{}},
    member_media:{ok:true,items:[{id:'x1',kind:'w',ref:'n1',path:'neo/m-1.m4a',mime:'audio/mp4',created_at:'2026-12-01'}],sounds:{celebrate:{kind:'Afrobeat',url:SPOTIFY}}}}});
  await vue(pg,'ArrowLeft');
  const c=await pg.evaluate(()=>{ const h=document.querySelector('#habits .habit'); return {voix:h.querySelectorAll('.voix').length,d:h.querySelector('.voix-d')?.textContent,cache:h.querySelector('.v-name').classList.contains('is-voix'),air:h.querySelector('.v-air')?.textContent}; });
  ok(c.voix===1&&c.d==='0:42'&&c.cache&&c.air==='Celebrate','membre · sa box parle, avec sa durée et sa musique → '+JSON.stringify(c));
  await pg.click('#habits .habit .voix-k'); await attend(pg,500);
  ok((await pg.evaluate(()=>__totehm_voix())).joue&&await pg.evaluate(()=>!document.querySelector('#habits .habit.open')),'membre · un tap joue sa voix, la box reste fermée');
  await ouvrir(pg,0); const s=await pg.evaluate(()=>({dire:!!document.querySelector('#habits .b-voix'),ote:!!document.querySelector('#habits [data-voix^="ote"]'),air:document.querySelector('#habits .b-air')?.textContent}));
  ok(!s.dire&&!s.ote&&s.air==='Celebrate','membre · rien à enregistrer ni à retirer chez lui → '+JSON.stringify(s));
  await tape(pg,'.b-air'); await attend(pg,400);
  ok(await pg.evaluate(()=>!!document.querySelector('#habits .mus iframe')&&!document.querySelector('#habits [data-bxi]')&&!document.querySelector('#habits .habit.open .snd')),'membre · j\'écoute sa musique, sans pouvoir la changer');
  ok(!appels(log,'intentions_set').length&&!appels(log,'element_media_add').length&&!erreurs(log).length,'membre · aucune écriture, aucune erreur → '+erreurs(log).join(' | ')); await pg.context().close();
}

/* ── 6 · Le « + » des vues Story et Vision : parler, garder ; la grille et la visionneuse la rejouent ── */
for(const [nom,vp,touche,retour,v,kind,rpcN] of [['téléphone',TEL,'#lvn-lf','#lvn-rt','g','w','story_create'],['ordinateur',ORDI,'#lvn-rt','#lvn-lf','v','v','vision_create']]){
  const {pg,log}=await monter({vp,ouvrir:false,rpc:{[rpcN]:'n9'}});
  await pg.click(touche); await pg.waitForFunction(v=>__totehm_lv().vue===v&&!__totehm_lv().bouge,v); await attend(pg,500);
  await pg.locator('#lv-sh-f .tl-add').first().click(); await pg.waitForSelector('#lv-sh-sf [data-capk="voice"]'); await attend(pg,350);
  const r=await pg.evaluate(()=>{ const b=k=>document.querySelector('#lv-sh-sf [data-capk="'+k+'"] .paper-key').getBoundingClientRect(), m=k=>{ const x=b(k); return [Math.round(x.left+x.width/2),Math.round(x.top+x.height/2)]; };
    return {p:m('photo'),v:m('video'),f:m('file'),o:m('voice'),large:document.documentElement.scrollWidth}; });
  ok(Math.abs(r.o[1]-r.p[1])<2&&Math.abs(r.o[0]-(r.p[0]+r.v[0])/2)<2&&Math.abs(r.o[0]-r.f[0])<2&&r.large<=vp.width,nom+' · « + » : la voix a sa touche, au centre des trois autres → '+JSON.stringify(r));
  await pg.screenshot({path:OUT+'/voix_plus_'+vp.width+'.png'});
  await pg.click('#lv-sh-sf [data-capk="voice"]'); await attend(pg,1900);
  await pg.screenshot({path:OUT+'/voix_plus_prise_'+vp.width+'.png'});
  ok(await pg.evaluate(()=>document.querySelectorAll('#cap-cam.is-voice .voix-t i').length===22&&/^0:0[12]$/.test(document.getElementById('cap-t').textContent)),nom+' · « + » : la rangée de trous et le temps');
  await pg.click('#cap-shot'); const champ=pg.locator('#lv-sh-sf .sf-neuve input'); await champ.waitFor();
  ok(/^Voice · 0:0\d$/.test(await champ.inputValue()),nom+' · « + » : sa box a déjà un titre → '+await champ.inputValue());
  await champ.press('Enter'); await pg.locator('#lv-sh-sf [data-sf="aj-save"]:enabled').waitFor();
  await pg.click('#lv-sh-sf [data-voix]'); await attend(pg,400); ok((await pg.evaluate(()=>__totehm_voix())).joue,nom+' · « + » : on la réécoute avant de la garder');
  await pg.screenshot({path:OUT+'/voix_plus_revue_'+vp.width+'.png'});
  await pg.click('#lv-sh-sf [data-sf="aj-save"]'); await pg.locator('#lv-sh-sf').waitFor({state:'hidden'}); await attend(pg,500);
  const a=appels(log,'element_media_add').at(-1); ok(a?.p_kind===kind&&a?.p_ref==='n9'&&/^audio\//.test(a.p_mime)&&appels(log,rpcN).length===1,nom+' · « + » : la box est créée, la voix s\'y range → '+JSON.stringify([a?.p_kind,a?.p_ref,a?.p_mime]));
  ok(!(await pg.evaluate(()=>__totehm_voix())).joue,nom+' · « + » : la garder arrête l\'écoute');
  const t=await pg.evaluate(()=>{ const x=document.querySelector('#lv-sh-f .tl:not(.tl-add)'); return {n:x?.querySelectorAll('.voix-t i').length,d:x?.querySelector('.voix-d')?.textContent,mots:x?.querySelector('.v-name')?.textContent}; });
  ok(t.n===22&&/^0:0\d$/.test(t.d),nom+' · la grille la montre, en papier perforé → '+JSON.stringify(t)); await pg.screenshot({path:OUT+'/voix_grille_'+vp.width+'.png'});
  await pg.locator('#lv-sh-f .tl:not(.tl-add)').first().click(); await pg.waitForSelector('.tlv-m .voix-k'); await attend(pg,300); await pg.click('.tlv-m .voix-k'); await attend(pg,500);
  ok((await pg.evaluate(()=>__totehm_voix())).joue,nom+' · ouverte, elle se joue'); await pg.screenshot({path:OUT+'/voix_vue_'+vp.width+'.png'});
  await pg.click('.tlv-x'); await attend(pg,300); ok(!(await pg.evaluate(()=>__totehm_voix())).joue,nom+' · la refermer arrête la voix');
  ok(!erreurs(log).length,nom+' · « + » : aucune erreur → '+erreurs(log).join(' | ')); await pg.context().close();
}
await browser.close();
