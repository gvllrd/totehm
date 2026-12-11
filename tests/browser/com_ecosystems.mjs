// Le geste bas pilote le verso du tableau de bord. SELECT ouvre le verso de recherche selon les droits Figher Club.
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
const angle=pg=>pg.evaluate(()=>{const m=(document.getElementById('gate-card').style.transform||'').match(/rotateY\(([-\d.]+)deg\)/);return m?+m[1]:0;});
const ouvert=pg=>pg.waitForFunction(()=>{const c=window.__totehm_cherche&&window.__totehm_cherche();return c&&c.ouvert;},null,{timeout:8000}).then(()=>true,()=>false);
const browser=await launch();
const out=process.argv[2];
if(out) await mkdir(out,{recursive:true});
const dashboard=pg=>pg.waitForSelector('#srch.is-open.is-pret:not(.is-cherche)[data-tab="higher"]');
const closed=pg=>pg.waitForFunction(()=>!document.querySelector('#srch').classList.contains('is-on')&&!document.body.classList.contains('searching'));
const capture=(pg,name)=>out&&pg.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:88});

try{
 for(const [nom,vp,tel] of [['ordinateur',{width:1280,height:800},false],['téléphone',{width:390,height:844},true]]){
  const {pg,log}=await page(browser,{dir:'com',origin,viewport:vp,hasTouch:tel,rpc,tables});
  await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(1500);
  const keys=await pg.locator('#lv-keys button').evaluateAll(nodes=>nodes.map(b=>{
    const cap=b.querySelector('.paper-key'), box=cap.getBoundingClientRect(), face=getComputedStyle(cap,'::before');
    return {radius:getComputedStyle(cap).borderRadius,width:box.width,height:box.height,
      x:box.x+box.width/2,y:box.y+box.height/2,color:getComputedStyle(cap.querySelector('svg')).color,
      background:face.backgroundColor,depth:face.boxShadow,
      slogan:b.querySelector('.lv-command-slogan use[href="#higher-badge"]')&&b.getAttribute('aria-label')};
  }));
  const [gpt,telegram,inspiration,money]=keys;
  const close=(a,b)=>Math.abs(a-b)<1;
  ok(keys.every(k=>k.radius==='50%'&&close(k.width,k.height)),
    nom+' · les quatre touches du losange sont rondes');
  ok(await pg.getByRole('button',{name:'Search a TOTEHM',exact:true}).evaluate(b=>{
    const cap=b.querySelector('.k2k'), box=cap.getBoundingClientRect();
    return !b.closest('#lv-keys')&&b.classList.contains('is-select')&&getComputedStyle(cap).borderRadius==='0px'
      &&box.width>box.height&&b.getBoundingClientRect().width>=44;
  }),nom+' · SELECT rectangulaire séparé du losange');
  ok(keys.map(k=>k.slogan).join('|')==='Higher your GPT|Higher your Telegram|Higher my inspiration|Higher my money',
    nom+' · quatre slogans avec le badge Higher');
  ok(close(gpt.x,money.x)&&telegram.x<gpt.x&&gpt.x<inspiration.x&&close(telegram.y,inspiration.y)
    &&gpt.y<telegram.y&&telegram.y<money.y&&close(telegram.y-gpt.y,gpt.x-telegram.x)
    &&close(telegram.y-gpt.y,money.y-telegram.y)&&close(inspiration.x-gpt.x,gpt.x-telegram.x),
    nom+' · losange régulier');
  ok(keys.every(k=>k.color==='rgb(255, 255, 255)'&&k.background===gpt.background&&k.depth!=='none')
    &&new Set(keys.map(k=>k.depth)).size===4,
    nom+' · icônes blanches et quatre ombres colorées');
  ok(await pg.locator('#gate-enter').evaluate(b=>getComputedStyle(b,'::before').content==='none'),nom+' · Paper sans signe plus');
  await capture(pg,tel?'centre-mobile':'centre-ordinateur');
  if(tel){
    await pg.locator('#lv-great').click();
    const info=pg.locator('#lvd-info-key');
    await info.waitFor();
    await pg.waitForSelector('#lvd[data-actions-ready]');
    await info.click();
    ok(await pg.locator('#lvd-info').isVisible()&&await info.locator('.paper-key').count()===1,'GREATNESS · i PS2 ouvre le panneau natif');
    await capture(pg,'greatness-info-mobile');
    await pg.locator('#lvd-x').click();
    await pg.waitForSelector('#lvd',{state:'hidden'});
  }
  const nav=await pg.evaluate(()=>document.getElementById('lvn-dn').getAttribute('aria-label'));
  ok(nav==='My dashboard',nom+' · ↓ ouvre le tableau de bord → '+nav);
  if(!tel){
    /* la molette vers le bas du manche (deltaY < 0) : le papier tourne PAR PAS, puis s'arrête et REVIENT si on lâche tôt */
    await pg.mouse.move(640,400);
    for(let k=0;k<2;k++){ await pg.mouse.wheel(0,-40); await pg.waitForTimeout(30); }
    const a1=await angle(pg);
    await pg.waitForTimeout(900);
    const a2=await angle(pg), c0=await pg.evaluate(()=>window.__totehm_cherche().ouvert);
    ok(a1>15&&a1<90&&a2<1&&!c0,nom+' · la molette RETOURNE le TOTEHM sous le geste ('+a1.toFixed(0)+'°), lâché tôt il revient ('+a2.toFixed(0)+'°)');
    for(let k=0;k<6;k++){ await pg.mouse.wheel(0,-60); await pg.waitForTimeout(30); }
    await dashboard(pg);
    ok(!await pg.locator('#mb-q').isVisible(),nom+' · le geste complet ouvre le tableau de bord, sans formulaire de recherche');
  } else {
    /* le doigt vers le bas : le papier suit, puis le verso */
    const cdp=await pg.context().newCDPSession(pg);
    const tp=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:(type==='touchEnd'||type==='touchCancel')?[]:[{x:195,y}]});
    await tp('touchStart',260);for(const y of [300,340,380]){ await tp('touchMove',y); await pg.waitForTimeout(30); }
    const a1=await angle(pg);
    for(const y of [440,500]){ await tp('touchMove',y); await pg.waitForTimeout(30); }
    await tp('touchCancel',500);
    await pg.waitForFunction(()=>!document.querySelector('#srch').classList.contains('is-on')&&Math.abs(parseFloat(document.getElementById('gate-card').style.transform.match(/rotateY\(([-\d.]+)/)?.[1]||0))<1);
    await tp('touchStart',260);
    for(const y of [300,340,380,440,500]) await tp('touchMove',y);
    await tp('touchEnd',500);
    await dashboard(pg);
    ok(a1>40&&a1<150&&!await pg.locator('#mb-q').isVisible(),nom+' · interruption puis nouveau geste : un seul verso, après le demi-tour ('+a1.toFixed(0)+'°)');
  }
  await capture(pg,tel?'dashboard-mobile':'dashboard-ordinateur');
  if(tel) await pg.keyboard.press('Escape');
  else await pg.keyboard.press('ArrowUp');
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
  await pg.keyboard.press('ArrowDown');
  await dashboard(pg);
  ok(!await pg.locator('#mb-q').isVisible(),nom+' · au clavier, ↓ retourne le TOTEHM vers le tableau de bord');
  await pg.keyboard.press('Escape');
  await closed(pg);
  await pg.getByRole('button',{name:'Higher my inspiration'}).click();
  ok(await ouvert(pg),nom+' · la touche Higher my inspiration ouvre aussi la recherche');
  await pg.click('#srch-x');
  await pg.waitForFunction(()=>!document.getElementById('srch').classList.contains('is-cherche'));
  ok(!log.errors.filter(e=>e.startsWith('pageerror')).length,nom+' · aucune erreur '+log.errors.join(' | '));
  await pg.locator('#lv-money-k').click();
  await pg.waitForSelector('#srch.is-open.is-pret[data-tab="money"]');
  ok(await pg.locator('#vs-tab-money[aria-selected="true"]').isVisible(),nom+' · Higher my money sélectionne Monetize directement');
  await capture(pg,tel?'monetize-mobile':'monetize-ordinateur');
  await pg.keyboard.press('Escape');
  await closed(pg);
  await pg.locator('#lv-telegram-k').click();
  await dashboard(pg);
  await pg.waitForFunction(()=>document.activeElement?.id==='mw-telegram');
  ok(await pg.locator('#mw-menu').isVisible(),nom+' · la touche Telegram ouvre TotehmBot');
  await pg.keyboard.press('Escape');
  await closed(pg);
  await pg.keyboard.press('ArrowDown');
  await dashboard(pg);
  if(!tel){
    await pg.locator('#lv-tree-k').click();
    ok(await pg.locator('#lv-tree-k').getAttribute('aria-pressed')==='true',nom+' · Tree conserve son réglage');
  }
  await pg.locator('#lv-capture-k').click();
  await pg.waitForFunction(()=>window.__totehm_lv().vue==='h'&&!window.__totehm_lv().bouge);
  ok(await pg.locator('#lv-h #cap-in.is-inline').isVisible(),nom+' · la Capture rapide garde son propre panneau');
  await capture(pg,tel?'capture-mobile':'capture-ordinateur');
  await pg.keyboard.press('ArrowDown');
  await pg.waitForFunction(()=>window.__totehm_lv().vue==='c'&&!window.__totehm_lv().bouge);
  for(const [key,vue] of [['ArrowLeft','g'],['ArrowRight','d']]){
    await pg.locator('body').focus();
    await pg.keyboard.press(key);
    await pg.waitForFunction(v=>window.__totehm_lv().vue===v&&!window.__totehm_lv().bouge,vue);
    await capture(pg,`vue-${vue}-${tel?'mobile':'ordinateur'}`);
    await pg.keyboard.press('Escape');
    await pg.waitForFunction(()=>window.__totehm_lv().vue==='c'&&!window.__totehm_lv().bouge);
  }
  await pg.keyboard.press('ArrowUp');
  await pg.waitForSelector('body:not(.gate)');
  ok(await pg.locator('#box-add').isVisible(),nom+' · le mouvement haut ouvre le TOTEHM éditable');
  await capture(pg,tel?'haut-mobile':'haut-ordinateur');
  await pg.locator('#fold-x').click();
  await pg.waitForSelector('body.gate:not(.entered)');
  await pg.locator('#lv-gpt-k').click();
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
     await pg.waitForSelector('body.is-door');
     ok(!await pg.locator('#srch.is-on').count(),profil+' · la direction basse conserve la porte');
     await capture(pg,profil+'-porte');
     await pg.locator('#mw-tname').press('Escape');
     const briefs=[
       ['#lv-gpt-k','gpt','20-minute circuit','Connect my TOTEHM'],
       ['#lv-telegram-k','telegram','Are you on it?','Connect my Telegram'],
       ['#lv-inspiration-k','eco','Example · Calisthenics','Search a TOTEHM'],
       ['#lv-money-k','money','Read-only access','Set my price'],
       ['#lv-search-k','eco','Example · Calisthenics','Search a TOTEHM']
     ];
     for(const [id,fiche,exemple,action] of briefs){
       const bouton=pg.locator(id);
       await bouton.click();
       const apercu=pg.locator('#lvd[data-brief="'+fiche+'"].is-open');
       await apercu.waitFor();
       ok((await apercu.locator('#lvd-brief-proof').textContent()).includes(exemple)
         &&await apercu.getByRole('button',{name:action,exact:true}).isVisible()
         &&!await apercu.locator('.dc-stage').isVisible()&&!await pg.locator('body.is-door').count(),
         profil+' · '+id+' montre son exemple et son action avant la porte');
       await pg.keyboard.press('Escape');
       await pg.waitForFunction(()=>!document.body.classList.contains('is-dc'));
       ok(await bouton.evaluate(b=>document.activeElement===b),profil+' · Échap rend le focus à '+id);
     }
     await pg.locator('#lv-search-k').click();
     await pg.locator('#lvd-brief-cta').click();
     await pg.waitForSelector('body.is-door');
     ok(!await pg.locator('#srch.is-on').count(),profil+' · la recherche demande la connexion après l’aperçu');
   }else if(readOnly){
     ok(!await pg.locator('#lv-search-k').isVisible()&&!await pg.locator('#srch.is-on').count(),profil+' · protections du tableau et de la recherche');
     await pg.locator('#gate-enter').click();
     await pg.waitForSelector('body.ro:not(.gate)');
     ok(!await pg.locator('#box-add').isVisible()&&!await pg.locator('#habits [contenteditable]').count(),profil+' · recto en lecture');
     await capture(pg,profil+'-recto');
   }else{
     await dashboard(pg);
     await pg.keyboard.press('ArrowUp');
     await closed(pg);
     await pg.locator('#lv-search-k').click();
     await pg.waitForFunction(()=>document.getElementById('lv-m-say').textContent.length>0);
     ok(!await pg.locator('#srch.is-on').count(),profil+' · dashboard accessible, recherche soumise au Club');
     await pg.locator('#gate-enter').click();
     await pg.waitForSelector('body:not(.gate)');
     ok(await pg.locator('#box-add').isVisible(),profil+' · Build your strategy ouvre le recto éditable');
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
  await pg.locator('#lvn-dn').click();
  await dashboard(pg);
  ok(await pg.locator('#vs-tab-higher[aria-selected="true"]').isVisible(),'tablette · la direction basse conserve Go Higher comme onglet initial');
  await capture(pg,'dashboard-tablette');
  await pg.context().close();
 }
}finally{await browser.close();}
