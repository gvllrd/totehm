// CLUB — la musique se joue dans le spot (Wah, 31/12 : « on doit pouvoir appeler et jouer la musique dans le spot ») : celle du lieu, la mienne pour
// chaque intention du spot, le lien qu'on y pose, et la prise qui la donne en publiant. Base simulée. LANCER : node club_musique.mjs /tmp
import {launch,page,ok} from './harness.mjs';
const OUT=process.argv[2]||'/tmp', origin='https://www.figher.club', now=Date.now(), H=36e5;
const YT='https://www.youtube.com/watch?v=dQw4w9WgXcQ', SP='https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC', SC='https://soundcloud.com/artist/track';
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const sp=(id,extra={})=>({id,habit:'Run the hill',intentions:['fight','focus'],freq:'every_morning',visibility:'shared',mode:'social',creator:'nia',mine:false,city:'Lisbon',audience:'figher',
  starts_at:new Date(now-H).toISOString(),ends_at:new Date(now+H).toISOString(),duration_min:120,exact:{lat:38.73,lng:-9.15,place:'Jardim da Estrela, Lisbon'},
  habit_box:{name:'Run the hill',ints:['fight','focus'],freq:'every_morning',objectives:[],repulsions:[]},photo:'u/'+id+'.jpg',...extra});
const L=[sp('a',{sound:'Afro house',music:YT}),sp('b',{creator:'leo',photo:null,exact:{lat:38.72,lng:-9.139,place:'Miradouro da Graça'}}),sp('c',{mine:true,creator:'wahigher',photo:null,intentions:['flow'],habit_box:{name:'Paint',ints:['flow'],objectives:[],repulsions:[]}})];
const rpc=(sons,refus)=>({sso_epoch:1,space_habits:{ok:true,habits:[{name:'Run the hill',ints:['fight'],audience:'subscribers'}]},spot_rules:{ok:true},figher_access:{signed_in:true,member:true,needs:[]},
  club_spots:b=>{const l=b.p_period==='now'?L.map(x=>({...x})):[];return {ok:true,period:b.p_period,items:l,total:l.length,has_more:false,next_offset:l.length,as_of:new Date(now).toISOString()};},
  intention_sounds:()=>sons,intention_sound_set:refus?{ok:false,why:'x'}:{ok:true},spot_music_set:b=>({ok:true,music:b.p_music}),spot_create_audience:{ok:true,id:'new'},spot_box_set:{ok:true},spot_sound_set:{ok:true}});
const reseau=(u,req)=>u.pathname.includes('/moments/')&&req.method()==='GET'?{status:200,contentType:'image/png',body:PNG}:/spotify|youtube|soundcloud/.test(u.host)?{status:200,contentType:'text/html',body:'<body style="background:#222;color:#fff;font:16px sans-serif">'+u.host}:null;
const browser=await launch();
/* Le contraste vrai de chaque mot posé sur la photo : sa couleur, contre le point le plus clair derrière lui. */
const contraste=async pg=>{
  const mots=await pg.evaluate(()=>{const lieu=document.querySelector('#detail .dt-s:not([inert]) .dt-lieu'),w=document.createTreeWalker(lieu,NodeFilter.SHOW_TEXT),out=[];
    while(w.nextNode()){const e=w.currentNode.parentElement;if(!w.currentNode.data.trim()||!e.checkVisibility()||e.closest('.habit,.btn'))continue;let n=e;while(n!==lieu&&/rgba\(0, 0, 0, 0\)/.test(getComputedStyle(n).backgroundColor))n=n.parentElement;if(n!==lieu)continue;
      const r=document.createRange();r.selectNodeContents(w.currentNode);for(const q of r.getClientRects())if(q.width>2)out.push({mot:w.currentNode.data.trim(),c:getComputedStyle(e).color.match(/[\d.]+/g).slice(0,3).map(Number),grand:parseFloat(getComputedStyle(e).fontSize)>=24,x:q.left,y:q.top,w:q.width,h:q.height});}
    return out;});
  const nu=await pg.addStyleTag({content:'.dt-lieu *{color:transparent!important}.dt-lieu svg{visibility:hidden}'}); await pg.waitForTimeout(250);
  const png=(await pg.screenshot({scale:'css'})).toString('base64'); await nu.evaluate(e=>e.remove());
  return pg.evaluate(async([png,mots])=>{const im=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'})),c=Object.assign(document.createElement('canvas'),{width:im.width,height:im.height}).getContext('2d');c.drawImage(im,0,0);
    const lin=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4,L=(r,g,b)=>.2126*lin(r)+.7152*lin(g)+.0722*lin(b);
    return mots.map(m=>{const d=c.getImageData(m.x,m.y,Math.ceil(m.w),Math.ceil(m.h)).data;let b=0;for(let i=0;i<d.length;i+=4)b=Math.max(b,L(d[i],d[i+1],d[i+2]));const t=L(...m.c);return {mot:m.mot,r:+((Math.max(t,b)+.05)/(Math.min(t,b)+.05)).toFixed(1),ok:(Math.max(t,b)+.05)/(Math.min(t,b)+.05)>=(m.grand?3:4.5)};});},[png,mots]);
};
try{
 for(const [nom,viewport,fond] of [['téléphone',{width:390,height:844}],['petit téléphone',{width:320,height:568}],['tablette',{width:768,height:1024}],['ordinateur',{width:1280,height:800}]].flatMap(t=>[[...t,'une photo blanche'],[...t,'la Terre']])){
  const blanc={...sp('a',{sound:'Afro house',music:YT}),...(fond==='la Terre'?{photo:null}:{}),exact:{lat:48.86,lng:2.34,place:'Musée d’Art Moderne de la Ville de Paris, Paris'}};
  const {pg}=await page(browser,{dir:'club',origin,viewport,hasTouch:viewport.width<700,tables:{profiles:[{pseudo:'wahigher'}]},rpc:{...rpc({focus:{kind:'Techno',url:SP}}),club_spots:b=>({ok:true,period:b.p_period,items:b.p_period==='now'?[blanc]:[],total:1,has_more:false,next_offset:1,as_of:new Date(now).toISOString()})},
   network:(u,req)=>u.pathname.includes('/moments/')&&req.method()==='GET'?{status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="90" height="160"><rect width="90" height="160" fill="#fff"/></svg>'}:reseau(u,req)});
  await pg.goto(origin+'/'); await pg.waitForFunction(()=>window.__totehm_club?.().accueil,null,{timeout:12000}); await pg.waitForFunction(()=>document.querySelector('.dt-s:not([inert]) .portrait-media img')?.naturalWidth>0||document.querySelector('.dt-s:not([inert]) .dt-terre')); await pg.waitForTimeout(500);
  const ferme=await contraste(pg); await pg.locator('#detail .dt-s:not([inert]) .dt-air [data-air]').click(); await pg.locator('.dt-s:not([inert]) .dt-air iframe').waitFor(); await pg.waitForTimeout(250); const joue=await contraste(pg);
  ok(ferme.length>=4&&joue.length>=5&&[...ferme,...joue].every(m=>m.ok),nom+' · sur '+fond+', chaque mot du lieu se lit, musique fermée ou ouverte → '+JSON.stringify([...ferme,...joue].sort((a,b)=>a.r-b.r).slice(0,3).map(m=>[m.mot.slice(0,18),m.r])));
  await pg.context().close();
 }
 for(const [nom,viewport,tel] of [['téléphone',{width:390,height:844},true],['petit téléphone',{width:320,height:568},true],['couché',{width:844,height:390},true],['ordinateur',{width:1280,height:800},false]]){
  const {pg,log}=await page(browser,{dir:'club',origin,viewport,hasTouch:tel,tables:{profiles:[{pseudo:'wahigher'}]},rpc:rpc({focus:{kind:'Techno',url:SP}}),network:reseau});
  await pg.goto(origin+'/'); await pg.waitForFunction(()=>window.__totehm_club?.().accueil,null,{timeout:12000}); await pg.waitForTimeout(500);
  const a=pg.locator('#detail .dt-s:not([inert])'), air=a.locator('.dt-air'), src=async()=>a.locator('.dt-air iframe').evaluateAll(l=>l.map(f=>new URL(f.src).host));
  const dedans=()=>a.evaluate(e=>[...e.querySelectorAll('.dt-lieu>*,.dt-air>*,.dt-airl>*')].filter(x=>x.getClientRects().length&&x.textContent+x.innerHTML).every(x=>{const r=x.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=(innerHeight<520?4:84)&&r.bottom<=innerHeight;}));
  ok((await air.innerText()).trim()==='Afro house'&&!await a.locator('iframe').count()&&!log.rpc.some(r=>r.name==='intention_sounds'),nom+' · le Short dit ce qui y passe, et rien ne charge avant le geste');
  await air.locator('[data-air]').click(); await a.locator('.dt-air iframe').waitFor();
  ok((await src()).join()==='www.youtube-nocookie.com'&&(await air.locator('[data-air-qui]').allTextContents()).join('|')==='Afro house|My Fight music|My Focus music'&&await dedans(),nom+' · la touche l’appelle, elle joue là ; la mienne est à côté → '+(await src())+' '+await dedans());
  await pg.waitForTimeout(250); await pg.screenshot({path:OUT+'/club_air_'+viewport.width+'.png'});
  await air.locator('[data-air-qui=focus]').click(); await pg.waitForTimeout(150);
  ok((await src()).join()==='open.spotify.com'&&await air.locator('[data-air-qui=focus]').evaluate(b=>b===document.activeElement&&b.getAttribute('aria-pressed')==='true'),nom+' · ma musique Focus vient de mon TOTEHM');
  await air.locator('[data-air-qui=fight]').click(); const champ=air.locator('.dt-lien input'); await champ.waitFor();
  ok(!(await src()).length&&await champ.getAttribute('aria-label')==='Link to my Fight music'&&await dedans(),nom+' · sans musique Fight, son lien se pose là');
  await champ.fill('https://evil.example/x'); await champ.press('Enter'); await pg.waitForTimeout(100);
  ok(/Spotify, YouTube or SoundCloud/.test(await air.locator('.note').innerText())&&!await a.locator('iframe').count()&&!log.rpc.some(r=>r.name==='intention_sound_set'),nom+' · un autre lien n’entre pas');
  await pg.keyboard.press('ArrowDown'); ok(await a.getAttribute('data-cle')==='a',nom+' · écrire ne change pas de lieu');
  if(viewport.width===390) await pg.screenshot({path:OUT+'/club_air_lien.png'});
  await champ.fill(SC); await champ.press('Enter'); await a.locator('.dt-air iframe').waitFor(); await pg.waitForTimeout(100);
  ok((await src()).join()==='w.soundcloud.com'&&JSON.stringify(log.rpc.filter(r=>r.name==='intention_sound_set').map(r=>r.body))===JSON.stringify([{p_intention:'fight',p_kind:'',p_url:SC}]),nom+' · un lien juste joue tout de suite et rejoint mon TOTEHM');
  await pg.locator('#detail [data-suite]').click(); await pg.waitForFunction(()=>document.querySelector('#detail .dt-s:not([inert])')?.dataset.cle==='b'); await pg.waitForTimeout(700);
  ok(!await pg.locator('#detail iframe').count()&&await air.innerText()==='Call the music',nom+' · changer de lieu l’arrête ; un lieu sans son l’appelle quand même');
  await air.locator('[data-air]').click(); await a.locator('.dt-air iframe').waitFor();
  ok((await src()).join()==='w.soundcloud.com'&&log.rpc.filter(r=>r.name==='intention_sounds').length===1,nom+' · la mienne joue, lue une seule fois');
  await air.locator('[data-air]').click(); ok(!await a.locator('iframe').count(),nom+' · la touche la coupe');
  await pg.locator('#detail [data-suite]').click(); await pg.waitForFunction(()=>document.querySelector('#detail .dt-s:not([inert])')?.dataset.cle==='c'); await pg.waitForTimeout(700);
  await air.locator('[data-air]').click(); await air.locator('.dt-lien input').fill(SP); await air.locator('.dt-lien button').click(); await a.locator('.dt-air iframe').waitFor(); await pg.waitForTimeout(100);
  ok(JSON.stringify(log.rpc.filter(r=>r.name==='spot_music_set').map(r=>r.body))===JSON.stringify([{p_spot:'c',p_music:SP}]),nom+' · sur mon spot, je pose la musique du lieu');
  await air.locator('[data-air-change]').click(); ok(await air.locator('.dt-lien input').inputValue()===SP,nom+' · et je la change');
  ok(!log.errors.some(e=>e.startsWith('pageerror')),nom+' · aucune erreur '+log.errors.join(' | '));
  await pg.context().close();
 }
 { const {pg,log}=await page(browser,{dir:'club',origin,viewport:{width:390,height:844},hasTouch:true,tables:{profiles:[{pseudo:'wahigher'}]},rpc:rpc({},true),network:reseau});
   await pg.goto(origin+'/'); await pg.waitForFunction(()=>window.__totehm_club?.().accueil,null,{timeout:12000}); await pg.waitForTimeout(500);
   const a=pg.locator('#detail .dt-s:not([inert])');
   await pg.locator('#detail [data-media-sel]').click(); await pg.waitForTimeout(400);
   await a.locator('.dt-info [data-son-lien]').click(); await a.locator('.dt-info iframe').waitFor();
   ok(await a.locator('.dt-info [data-son-lien]').getAttribute('aria-expanded')==='true','détails · le son du lieu y joue aussi');
   await pg.screenshot({path:OUT+'/club_air_info.png'});
   await pg.locator('#detail [data-media-sel]').click(); await pg.waitForTimeout(400);
   await a.locator('[data-air]').click(); await a.locator('[data-air-qui=fight]').click(); ok(!await a.locator('.dt-info iframe').count(),'une seule musique à la fois');
   await a.locator('.dt-lien input').fill(SC); await a.locator('.dt-lien input').press('Enter'); await pg.waitForFunction(()=>/not saved/.test(document.querySelector('.dt-s:not([inert]) .dt-air .note')?.textContent||''));
   ok(await a.locator('.dt-air iframe').count()===1,'refus du serveur · elle joue, et la page dit qu’elle n’est pas gardée');
   await pg.context().close(); }
 { const {pg,log}=await page(browser,{dir:'club',origin,viewport:{width:390,height:844},hasTouch:true,tables:{profiles:[{pseudo:'wahigher'}]},rpc:rpc({fight:{kind:'',url:YT}}),network:reseau});
   await pg.goto(origin+'/'); await pg.waitForFunction(()=>window.__totehm_club?.().accueil,null,{timeout:12000}); await pg.keyboard.press('Escape'); await pg.locator('#detail').waitFor({state:'hidden'});
   await pg.locator('#rdr-plus button').first().click(); await pg.locator('#rdr-new').waitFor();
   const n=pg.locator('#rdr-new'); await n.locator('[data-ns=skip]').click(); await n.locator('[data-ns=h]').first().click(); await n.locator('[data-ns=quand][data-v=now]').click();
   for(const s of ['[data-ns=continue]','[data-ns=continue]','[data-ns=mode][data-v=social]','[data-ns=dur][data-v="60"]']) await n.locator(s).click();
   const puce=n.locator('[data-ns=lien]'); await puce.waitFor(); ok(await puce.innerText()==='My Fight music','prise · ma musique de l’intention est proposée');
   await n.locator('[data-ns=son][data-v=Afro]').click(); await n.locator('.ns-lien').fill('nope'); await n.locator('[data-ns=go]').click();
   ok(/spotify, youtube or soundcloud/i.test(await n.locator('.ns-note').innerText())&&!log.rpc.some(r=>r.name==='spot_create_audience'),'prise · un lien inconnu est dit avant de publier');
   await puce.click(); await pg.screenshot({path:OUT+'/club_air_prise.png',fullPage:true}); await n.locator('[data-ns=go]').click(); await n.waitFor({state:'hidden'});
   ok(JSON.stringify(log.rpc.filter(r=>/^spot_(sound|music)_set$/.test(r.name)).map(r=>r.body))===JSON.stringify([{p_spot:'new',p_sound:'Afro'},{p_spot:'new',p_music:YT}]),'prise · publié, le spot porte son mot et sa musique');
   ok(!log.errors.some(e=>e.startsWith('pageerror')),'prise · aucune erreur '+log.errors.join(' | ')); await pg.context().close(); }
}finally{await browser.close();}
