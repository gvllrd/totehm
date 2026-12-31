// Get Higher et le tableau de bord ont leurs propres gestes. SELECT vérifie les droits Figher Club.
import {mkdir} from "node:fs/promises";
import {launch,page,ok} from './harness.mjs';
const origin='https://www.totehm.com', UID='11111111-1111-4111-8111-111111111111';
const tables={profiles:[{pseudo:'wah'}],totehms:[{user_id:UID,habits:[{t:'Run the hill',t0:'Run the hill',is:['fight']}],vis:'private'}]};
const GVA={ok:true,pseudo:'gva',palette:['flow'],sale:{open:true,price_cents:8400,currency:'eur',period:'year'},viewer:{signed_in:true,me:false,subscribed:true,until:'2027-11-18T13:02:59Z',ending:false,can_read:true}};
const LU={ok:true,pseudo:'gva',habits:[{t:'Follow the river',t0:'Follow the river',is:['flow']}],objectives:[],objs:{},repulsions:[],stories:[],visions:[]};
const rpc={my_landing:{signed_in:true,pseudo:'wah',visibility:'private',offer:{enabled:false},higher:{active:false},thp:false},
  figher_access:{signed_in:true,member:true}, creator_page:b=>String(b.p_pseudo).toLowerCase()==='gva'?GVA:{ok:false,why:'nobody'},
  totehm_read:b=>b.p_pseudo==='gva'?LU:{ok:false,why:'subscribe'},
  my_console:{signed_in:true,offer:{enabled:false},subscriptions:[{creator:'gva',status:'active',price_cents:8400,currency:'eur'},{creator:'old',status:'canceled'}]}};
const ouvert=pg=>pg.waitForFunction(()=>{const c=window.__totehm_cherche&&window.__totehm_cherche();return c&&c.ouvert;},null,{timeout:8000}).then(()=>true,()=>false);
const browser=await launch();
const out=process.argv[2];
if(out) await mkdir(out,{recursive:true});
const dashboard=pg=>pg.waitForSelector('#srch.is-open.is-pret:not(.is-cherche)[data-tab="higher"]');
const turn=async pg=>{
  const paper=pg.locator('#gate-enter');
  await pg.waitForFunction(()=>document.getElementById('gate-enter').checkVisibility() && !document.getElementById('gate-enter').inert
    && !document.getElementById('member-window').classList.contains('show') && !document.body.classList.contains('folding'));
  await paper.focus();
  await pg.keyboard.press('ArrowLeft');
  await dashboard(pg);
};
const idle=(pg,v)=>pg.waitForFunction(v=>window.__totehm_lv().vue===v&&!window.__totehm_lv().bouge,v);
const closed=pg=>pg.waitForFunction(()=>!document.querySelector('#srch').classList.contains('is-on')&&!document.body.classList.contains('searching'));
const capture=(pg,name)=>out&&pg.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:88});

try{
 for(const [nom,vp,tel] of [['ordinateur',{width:1280,height:800},false],['téléphone',{width:390,height:844},true]]){
  const {pg,log}=await page(browser,{dir:'com',origin,viewport:vp,hasTouch:tel,rpc,tables});
  await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(1500);
  ok(!await pg.locator('#lv-keys, #lv-money-k, #lv-gpt-k, #lv-telegram-k, #lv-inspiration-k').count(),
    nom+' · accueil sans les quatre raccourcis du lot précédent');
  ok(await pg.getByRole('button',{name:'Search',exact:true}).isVisible(),
    nom+' · le SELECT de recherche membre reste accessible');
  ok(await pg.locator('#gate-enter').evaluate(b=>getComputedStyle(b,'::before').content==='none'),nom+' · Paper sans signe plus');
  await capture(pg,tel?'centre-mobile':'centre-ordinateur');
  if(tel){
    await pg.locator('#lv-great').click();
    const info=pg.locator('#lvd-tab-totehm');
    await pg.waitForSelector('#lvd.is-open:not(.is-arriving)');
    await pg.keyboard.press('ArrowDown');
    const texte=pg.locator('#lvd-copy-totehm');
    await texte.waitFor({state:'visible'});
    ok(await texte.isVisible(),'GREATNESS · le Paper présente le texte');
    await info.click();
    await texte.waitFor({state:'hidden'});
    ok(await info.getAttribute('aria-expanded')==='false','GREATNESS · la touche Paper referme le texte');
    await pg.locator('#lvd-x').click();
    await pg.waitForSelector('#lvd',{state:'hidden'});
  }
  /* My account a sa touche en haut à droite ; ↓ mène à Get Higher, comme la touche en haut à gauche. */
  const nav=await pg.evaluate(()=>document.getElementById('lvn-dn').getAttribute('aria-label'));
  ok(nav==='Get Higher',nom+' · ↓ mène à Get Higher chez moi');
  await pg.locator('#lv-higher-home').click();
  await idle(pg,'h');
  ok(await pg.getByRole('link',{name:'Get Higher with my TOTEHM'}).isVisible(),nom+' · Get Higher, en haut à gauche, ouvre Stoner');
  await pg.keyboard.press('ArrowUp');
  await idle(pg,'c');
  await turn(pg);
  ok(!await pg.locator('#mb-q').isVisible(),nom+' · le retournement ouvre le tableau de bord');
  await capture(pg,tel?'dashboard-mobile':'dashboard-ordinateur');
  await pg.keyboard.press('Escape');
  await closed(pg);
  const key=pg.locator('#lv-search-k');
  const box=await key.boundingBox();
  await pg.mouse.move(box.x+box.width/2,box.y+box.height/2);
  if(tel){
    const cdp=await pg.context().newCDPSession(pg);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
    await pg.waitForSelector('#lv-search-k.is-press');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
    await pg.mouse.down();
    await pg.waitForSelector('#lv-search-k.is-press');
    await capture(pg,'get-inspired-appui-ordinateur');
    await pg.mouse.up();
  }
  ok(await ouvert(pg),nom+' · SELECT ouvre la recherche indépendante avec appui PS2');
  await pg.waitForTimeout(600);
  await capture(pg,tel?'recherche-mobile':'recherche-ordinateur');
  const ab=await pg.evaluate(()=>[...document.querySelectorAll('#mb-res [data-mb-abo]')].map(b=>b.textContent));
  ok(ab.join('|')==='gva',nom+' · sans nom tapé : mes écosystèmes (abonnements actifs seulement) → '+ab.join(' · '));
  await pg.click('#mb-res [data-mb-abo="gva"]');
  await pg.waitForFunction(()=>window.__totehm_cherche().lu,null,{timeout:6000}).catch(()=>{});
  ok(await pg.locator('#mb-res [data-mb="open"]').isVisible(),nom+' · un tap sur un abonnement prépare son écosystème');
  await pg.click('#mb-clear');
  await pg.click('#srch-x');
  await pg.waitForFunction(()=>!document.getElementById('srch').classList.contains('is-cherche'));
  await turn(pg);
  ok(!await pg.locator('#mb-q').isVisible(),nom+' · le retournement clavier ouvre le tableau de bord');
  await pg.locator('#vs-tab-money').click();
  await pg.waitForSelector('#srch.is-open.is-pret[data-tab="money"]');
  ok(await pg.locator('#vs-tab-money[aria-selected="true"]').isVisible(),nom+' · Monetize reste accessible au verso');
  await capture(pg,tel?'monetize-mobile':'monetize-ordinateur');
  await pg.locator('#vs-tab-higher').click();
  await dashboard(pg);
  ok(await pg.locator('#mw-telegram').isVisible(),nom+' · TotehmBot reste accessible au verso');
  if(!tel){
    await pg.locator('#lv-tree-k').click();
    ok(await pg.locator('#lv-tree-k').getAttribute('aria-pressed')==='true',nom+' · Tree conserve son réglage');
  }
  await pg.locator('#lv-capture-k').click();
  await idle(pg,'g');
  ok(await pg.locator('#lv-g #cap-in.is-inline').isVisible(),nom+' · Add a media ouvre la capture');
  await capture(pg,tel?'capture-mobile':'capture-ordinateur');
  await pg.locator('#lv-sh-sf').getByRole('button',{name:'Close',exact:true}).click();
  await pg.keyboard.press('ArrowRight');
  await idle(pg,'c');
  for(const [key,vue] of [['ArrowLeft','g'],['ArrowRight','v']]){
    await pg.locator('body').focus();
    await pg.keyboard.press(key);
    await pg.waitForFunction(v=>window.__totehm_lv().vue===v&&!window.__totehm_lv().bouge,vue);
    await capture(pg,`vue-${vue}-${tel?'mobile':'ordinateur'}`);
    await pg.keyboard.press('Escape');
    await pg.waitForFunction(()=>window.__totehm_lv().vue==='c'&&!window.__totehm_lv().bouge);
  }
  await pg.keyboard.press('ArrowDown');
  await idle(pg,'h');
  /* 13/12 (1b53fa8) : Totehmize compose son losange autour du Paper — Artwork, Streetwear, Luxury. */
  ok(await pg.locator('#lv-tz-artwork').isVisible()&&/Artwork/.test(await pg.locator('#lv-tz-artwork').textContent()),nom+' · ↓ ouvre Totehmize');
  await pg.keyboard.press('ArrowUp');
  await idle(pg,'c');
  await pg.locator('#gate-enter').click();
  await pg.waitForSelector('body:not(.gate)');
  ok(await pg.locator('#box-add').isVisible(),nom+' · le Paper ouvre le TOTEHM éditable');
  await capture(pg,tel?'haut-mobile':'haut-ordinateur');
  await pg.locator('#fold-x').click();
  await pg.waitForSelector('body.gate:not(.entered)');
  await turn(pg);
  await pg.locator('#mw-gpt-go').click();
  await pg.waitForURL(origin+'/chatgpt');
  ok(!log.errors.some(e=>e.startsWith('pageerror')),nom+' · la touche GPT ouvre le parcours natif sans erreur JavaScript');
  await pg.context().close();
 }
 for(const [profil,session,habits,readOnly] of [
   ['visiteur',false,[],false],
   ['membre-vide',true,[],false],
   ['lecture-seule',true,tables.totehms[0].habits,true],
 ]){
   const {pg,log}=await page(browser,{dir:'com',origin,session,viewport:{width:390,height:844},hasTouch:true,
     tables:session?{...tables,totehms:[{...tables.totehms[0],habits}]}:{profiles:[]},
     rpc:{...rpc,figher_access:{signed_in:session,member:false}}});
   await pg.emulateMedia({reducedMotion:'reduce'});
   await pg.goto(origin+'/totehm'+(readOnly?'?ro=gva':''));
   await pg.waitForFunction(()=>window.__totehm_lv&&!document.body.classList.contains('ses-attente'));
   if(session) await pg.waitForSelector('body.member');
   if(readOnly) await pg.waitForFunction(()=>window.__totehm_lv().mode==='members');
   await capture(pg,profil+'-accueil');
   await pg.keyboard.press('ArrowDown');
   if(!session){
     await idle(pg,'h');
     ok(await pg.getByRole('link',{name:'Get Higher with my TOTEHM'}).isVisible(),profil+' · Get Higher mène à Stoner');
     await capture(pg,profil+'-get-higher');
     await pg.keyboard.press('ArrowUp');
     await idle(pg,'c');
     await pg.locator('#lv-search-k').click();
     await pg.waitForSelector('body.is-door');
     ok(!await pg.locator('#srch.is-on').count(),profil+' · le SELECT visible demande la connexion');
     await pg.locator('#mw-tname').press('Escape');
     await pg.locator('#lv-great').click();
     await pg.waitForSelector('#lv #lvd.is-spatial.is-open');
     ok(!await pg.locator('body.is-door').count(),profil+' · Greatness ouvre le récit sans connexion');
     await pg.keyboard.press('ArrowDown');
     await pg.waitForSelector('body.lv-c:not(.is-dc)');
   }else if(readOnly){
     ok(!await pg.locator('#lv-search-k').isVisible()&&!await pg.locator('#srch.is-on').count(),profil+' · protections du tableau et de la recherche');
     await pg.locator('#gate-enter').click();
     await pg.waitForSelector('body.ro:not(.gate)');
     ok(!await pg.locator('#box-add').isVisible()&&!await pg.locator('#habits [contenteditable]').count(),profil+' · recto en lecture');
     await capture(pg,profil+'-recto');
   }else{
     await idle(pg,'h');
     await pg.keyboard.press('ArrowUp');
     await idle(pg,'c');
     await pg.locator('#lv-account').click();
     await pg.waitForSelector('#srch.is-open.is-pret:not(.is-cherche) #vs-tabs');
     ok(await pg.locator('#member-window.show').count()===1,profil+' · la touche ouvre My account');
     await pg.locator('#srch-x').click();
     await closed(pg);
     await pg.locator('#lv-higher-home').click();
     await idle(pg,'h');
     await pg.keyboard.press('ArrowUp');
     await idle(pg,'c');
     await turn(pg);
     await pg.keyboard.press('Escape');
     await closed(pg);
     await pg.locator('#lv-search-k').click();
     await pg.waitForFunction(()=>document.getElementById('lv-m-say').textContent.length>0);
     ok(!await pg.locator('#srch.is-on').count(),profil+' · dashboard accessible, recherche soumise au Club');
     await pg.locator('#gate-enter').click();
     await pg.waitForSelector('body:not(.gate)');
     ok(await pg.locator('#box-add').isVisible(),profil+' · le Paper ouvre le recto éditable');
     await capture(pg,profil+'-recto');
   }
   ok(!log.errors.some(e=>e.startsWith('pageerror')),profil+' · aucune erreur JavaScript');
   await pg.context().close();
 }
 {
  const {pg}=await page(browser,{dir:'com',origin,tables,rpc,viewport:{width:820,height:1180},hasTouch:true});
  await pg.emulateMedia({reducedMotion:'reduce'});
  await pg.goto(origin+'/totehm?payments=setup');
  await pg.waitForSelector('#srch.is-open.is-pret[data-tab="money"]');
  ok(await pg.locator('#vs-tab-money[aria-selected="true"]').isVisible(),'tablette · le retour paiement existant sélectionne Monetize');
  await capture(pg,'monetize-tablette');
  await pg.locator('#srch-x').click();
  await closed(pg);
  await turn(pg);
  ok(await pg.locator('#vs-tab-higher[aria-selected="true"]').isVisible(),'tablette · Go Higher reste l’onglet initial du verso');
  await capture(pg,'dashboard-tablette');
  await pg.context().close();
 }
}finally{await browser.close();}
