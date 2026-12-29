// CLUB — les Shorts sont la page d'arrivée du membre : chaque geste ouvre un autre lieu. Le lieu d'abord, les détails derrière [Info],
// la Terre quand le spot n'a pas de média, la ronde qui ajoute à la fin. Un TOTEHM suffit. Base simulée. LANCER : node club_shorts.mjs /tmp
import {launch,page,ok} from './harness.mjs';
const OUT=process.argv[2]||'/tmp', origin='https://www.figher.club', now=Date.now(), H=36e5;
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const sp=(id,de,a,extra={})=>({id,habit:'Run the hill',intentions:['fight'],freq:'every_morning',visibility:'shared',mode:'social',creator:'nia',mine:false,city:'Lisbon',audience:'figher',
  starts_at:new Date(now+de*H).toISOString(),ends_at:new Date(now+a*H).toISOString(),duration_min:60,exact:{lat:38.73,lng:-9.15,place:'Jardim da Estrela, Lisbon'},
  habit_box:{name:'Run the hill',ints:['fight'],freq:'every_morning',objectives:[{text:'Move with friends'}],repulsions:[]},...extra});
const PAR={past:[sp('hier',-26,-25,{exact:null,city:'Porto'})],now:[sp('nu',-1,1,{exact:{lat:38.722,lng:-9.139,place:'Miradouro da Graça'}}),sp('photo',-1,1,{photo:'u/p.jpg',sound:'Afro <house>'})],future:[sp('demain',24,25)]};
const club=vide=>({sso_epoch:1,space_habits:{ok:true,habits:[]},spot_rules:{ok:true},figher_access:{signed_in:true,member:!vide,needs:vide?['totehm']:[]},
  club_spots:b=>{const l=vide?[]:PAR[b.p_period]||[];return {ok:true,period:b.p_period,items:l,total:l.length,has_more:false,next_offset:l.length,as_of:new Date(now).toISOString()};}});
const villes=pg=>pg.route('**/cities.json',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({cities:[['Lisbon',38.7223,-9.1393,1,'PT'],['Porto',41.15,-8.61,1,'PT']]})}));
const actif=pg=>pg.locator('#detail .dt-s:not([inert])');
const browser=await launch();
try{
 for(const [nom,viewport,tel] of [['téléphone',{width:390,height:844},true],['petit téléphone',{width:320,height:568},true],['ordinateur',{width:1280,height:800},false]]){
  const {pg,log}=await page(browser,{dir:'club',origin,viewport,hasTouch:tel,tables:{profiles:[{pseudo:'wahigher'}]},rpc:club(false),
    network:(url,req)=>req.method()==='GET'&&url.pathname.includes('/moments/')?{status:200,contentType:'image/png',body:PNG}:null});
  await villes(pg); await pg.goto(origin+'/');
  const avant=await pg.evaluate(()=>history.length);
  await pg.waitForFunction(()=>window.__totehm_club?.().accueil,null,{timeout:12000}); await pg.waitForTimeout(500);
  const a=actif(pg), cle=()=>a.getAttribute('data-cle');
  ok(await cle()==='photo'&&await pg.evaluate(()=>[...document.querySelectorAll('#detail .dt-s')].map(s=>s.dataset.cle||'fin').join('|'))==='photo|nu|demain|hier|fin',
    nom+' · maintenant, bientôt, puis hier ; à moment égal, le lieu en image passe devant ; la ronde ferme la marche');
  const l=await a.evaluate(e=>({nom:e.querySelector('.dt-nom').textContent,ou:e.querySelector('.dt-ou').textContent,box:!!e.querySelector('.dt-lieu .habit .v-name'),go:e.querySelector('.dt-lieu [data-go]').textContent,
    dedans:[...e.querySelectorAll('.dt-lieu>*:not([hidden])')].every(x=>{const r=x.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>90&&r.bottom<=innerHeight;}),info:getComputedStyle(e.querySelector('.dt-info')).visibility}));
  ok(l.nom==='Jardim da Estrela'&&/^Lisbon · .+ · until \d\d:\d\d$/.test(l.ou)&&l.box&&l.go==='Go there'&&l.dedans&&l.info==='hidden',nom+' · le lieu d’abord : où, quand, la box native, y aller → '+JSON.stringify(l));
  ok(await a.locator('.dt-lieu .dt-son').innerText()==='Afro <house>',nom+' · le son qui passe dans ce lieu, tel qu’il est écrit');
  const chevauche=await pg.evaluate(()=>{const b=document.querySelector('.dt-s:not([inert]) .dt-lieu .btn').getBoundingClientRect(),s=document.querySelector('.dt-suite').getBoundingClientRect();return b.right>s.left;});
  ok(!chevauche&&await pg.evaluate(()=>history.length)===avant,nom+' · le chevron reste à côté ; l’arrivée ne laisse aucune étape dans l’historique');
  await pg.screenshot({path:OUT+'/club_shorts_'+viewport.width+'.png'});
  await pg.locator('#detail [data-suite]').click();
  await pg.waitForFunction(()=>document.querySelector('#detail .dt-s:not([inert])')?.dataset.cle==='nu'); await pg.waitForTimeout(1900);
  ok(await a.locator('canvas.dt-terre').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4*37)if(d[i+2]>120)n++;return n>40;})
    &&await a.locator('.dt-nom').textContent()==='Miradouro da Graça',nom+' · le geste ouvre un nouveau lieu ; sans média, la Terre le montre');
  await pg.keyboard.press('ArrowDown'); await pg.waitForFunction(()=>document.querySelector('#detail .dt-s:not([inert])')?.dataset.cle==='demain');
  await pg.keyboard.press('ArrowDown'); await pg.waitForFunction(()=>document.querySelector('#detail .dt-s:not([inert])')?.dataset.cle==='hier');
  ok(await a.locator('.dt-nom').textContent()==='Porto'&&!await a.locator('.dt-lieu [data-go]').count(),nom+' · un lieu sans point exact dit sa ville et ne promet pas d’itinéraire');
  await pg.keyboard.press('ArrowDown'); await pg.locator('#detail .dt-fin:not([inert])').waitFor(); await pg.waitForTimeout(400);
  ok(!await pg.locator('.dt-suite').isVisible()&&!await pg.locator('#detail .media-sel').isVisible(),nom+' · après le dernier lieu, la ronde seule');
  await pg.locator('#detail .dt-fin .tl-add').click(); await pg.locator('#rdr-new').waitFor(); await pg.waitForFunction(()=>!window.__totehm_club().detail);
  ok(true,nom+' · elle ouvre la prise');
  await pg.locator('#rdr-new [data-ns="close"]').first().click(); await pg.locator('#rdr-new').waitFor({state:'hidden'});
  ok(await pg.locator('#club-shorts').isVisible(),nom+' · derrière, le Radar et sa touche Shorts');
  if(tel) await pg.locator('#club-shorts').click(); else { await pg.mouse.move(120,700); await pg.mouse.wheel(0,160); }
  await pg.waitForFunction(()=>window.__totehm_club().accueil); await pg.waitForTimeout(400);
  ok(await cle()==='photo',nom+' · '+(tel?'la touche':'la molette')+' y ramène');
  await pg.keyboard.press('Escape'); await pg.locator('#detail').waitFor({state:'hidden'});
  ok(!/vision/i.test(await pg.evaluate(()=>document.body.innerText))&&!await pg.locator('#club-vis').count(),nom+' · aucune vue Vision');
  ok(!log.errors.some(e=>e.startsWith('pageerror')),nom+' · aucune erreur '+log.errors.join(' | '));
  await pg.context().close();
 }
 { const {pg,log}=await page(browser,{dir:'club',origin,tables:{profiles:[{pseudo:'wahigher'}]},rpc:club(true)});
   await villes(pg); await pg.goto(origin+'/');
   await pg.waitForFunction(()=>window.__totehm_club?.().sansTotehm,null,{timeout:12000});
   ok(/write one box in your TOTEHM to join the Club/.test(await pg.locator('#radar-empty').textContent())&&log.rpc.filter(r=>r.name==='figher_access').length===1,'sans TOTEHM · le Radar dit la seule condition, après une seule lecture');
   await pg.context().close(); }
}finally{await browser.close();}
