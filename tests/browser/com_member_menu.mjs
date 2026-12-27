// Member ecosystem navigation, actual offer state, owner history and SSO.
// Accounts, API responses and other domains are fixtures; no production writes.
import fs from 'node:fs';
import { launch, page, ok } from './harness.mjs';
const origin='https://www.totehm.com',OUT=process.argv[2]||'/tmp/com-member-menu';
fs.mkdirSync(OUT,{recursive:true});
const tables={profiles:[{pseudo:'wahigher'}],subscriptions:[{status:'active'}]};
const base={signed_in:true,pseudo:'wahigher',visibility:'private',offer:{enabled:false},subscriptions:[],subscribers:{count:0},bot:{active:false}};
const iso=n=>new Date(Date.now()+n*60000).toISOString();
const history=[{id:'old-private',habit:'Deep practice',visibility:'private',starts_at:iso(-60),ends_at:iso(-30),city:'Lisbon'}];
const network=url=>url.pathname==='/search'?{status:200,contentType:'text/html',body:fs.readFileSync(new URL('../../com/creator.html',import.meta.url))}:url.hostname==='www.figher.club'||url.hostname==='www.higher.boutique'?{status:200,contentType:'text/html',body:'<!doctype html><p>Satellite fixture</p>'}:null;
const rpc={creator_payment_status:{mode:'legacy'},creator_dashboard:{ok:true,subscribers:12,month_cents:19200,pending_cents:19200,currency:'eur',next_payout:'2026-11-01',threshold_cents:2500,part:80,period:'year',price_cents:2400,min_cents:300,max_cents:100000,enabled:true,open:true},monetization_set:{ok:true},visibility_set:b=>({ok:true,visibility:b.p_visibility}),my_console:base,my_spaces:{ok:true,spaces:history,more:false},totehm_discover:{items:[],total:0,more:false}};
const ready=async(browser,options={})=>{const sample=await page(browser,{dir:'com',origin,rpc,tables,network,functions:{'sso-mint':{code:'b'.repeat(64)}},...options});await sample.pg.emulateMedia({reducedMotion:'reduce'});return sample;};
/* ⚠️ 18/10 — IL N'Y A PLUS D'ESPACE MEMBRE HORS DU VERSO (Wah) : `#conn-bar` est parti. On ouvre
   donc mes réglages comme un membre : en RETOURNANT le papier (un glissé horizontal dessus). */
const retourner=async pg=>{
  /* Le verso refuse de s'ouvrir tant qu'une course est en train (`sMoving`, `PAPIER.occupe()`) :
     on attend que le papier soit posé, et on retente une fois si le geste est tombé pendant. */
  for(let i=0;i<4;i++){
    await pg.waitForFunction(()=>!document.getElementById('srch').classList.contains('is-on'),null,{timeout:9000}).catch(()=>{});
    await pg.locator('#gate-enter').press('ArrowRight').catch(()=>{});
    const ok=await pg.waitForFunction(()=>document.getElementById('srch').classList.contains('is-open'),null,{timeout:3000}).then(()=>true,()=>false);
    if(ok) return;
    await pg.waitForTimeout(700);
  }
  throw new Error('le verso ne s\'ouvre pas');};
/* 26/10 — le verso a DEUX PARTIES (Monetize my TOTEHM · Go [Higher], par défaut) : on choisit la bonne avant d'agir. */
const onglet=(pg,t)=>pg.click('#vs-tabs [data-vs-tab="'+t+'"]');
const browser=await launch();
try{
  /* 07/10 — L'ESPACE MEMBRE DE totehm.com, C'EST L'UTILISATEUR : sa vignette,
     son abonnement Higher, ses abonnements, ses spaces, TotehmBot. 15/10 : le nom,
     la visibilité et le programme sont MES RÉGLAGES, au verso du papier. */
  const LAND={signed_in:true,pseudo:'wahigher',avatar:null,visibility:'private',offer:{enabled:false,open:false},
    higher:{active:false,comp:false,price_cents:700,currency:'eur',period:'month'},telegram:false,thp:false,subscriptions:2,subscribers:1};
  {const SUBS=[{creator:'alice',price_cents:1200,currency:'eur',status:'active',renews:'2027-03-01',ending:false}];
   const{pg,ctx,log}=await ready(browser,{rpc:{...rpc,my_landing:LAND,avatar_set:b=>({ok:/^data:image\/jpeg;base64,/.test(b.p_data)}),new_bot_link_code:'CODE123',
       my_console:{...base,offer:{enabled:false,open:false},subscriptions:SUBS},creator_payout_set:{ok:true},
       monetization_set:b=>b.p_enabled===true?{ok:false,why:'payout_first'}:{ok:true}},
     functions:{'sso-mint':{code:'b'.repeat(64)},'higher-sub':{error:'not_ready'},'club-billing':b=>({ok:true,until:'2027-03-01',action:b.action})}});
   await pg.addInitScript(()=>{window.__opened=[];window.open=(u)=>{const item={url:u};window.__opened.push(item);return {opener:null,location:{replace:v=>item.url=v},close:()=>item.closed=true};};});
   await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(900);await retourner(pg);
   await pg.waitForFunction(()=>!document.getElementById('mw-creator').classList.contains('hide'),null,{timeout:9000});
   /* 20/10 — LE VERSO = MON ARGENT, EN UN ÉCRAN (Wah : « totalement ILLISIBLE … ULTRA-SIMPLIFIÉ »). */
   ok(!await pg.locator('#srch iframe,#srch-console').count()&&!log.rpc.some(x=>x.name==='visibility_set'),'20/10: no second page stacked in the back (no /console iframe), no Totehm-wide privacy');
   const nom=await pg.$eval('#srch',e=>(e.innerText.match(/wahigher/g)||[]).length);
   ok(nom===1,'20/10: the name appears ONCE on the back (it was five times) → '+nom);
   ok(!await pg.locator('#member-window #lv-card').count()&&await pg.locator('#srch #lv-card #ident-block').count()===1&&!await pg.locator('#totehm-menu').count(),'the name and the money live on the back of the paper');
   ok(await pg.locator('#srch #member-window.show').count()===1&&!await pg.locator('#mw-avatar,#mw-who,#mwc-save,#acct-cancel').count()
      &&await pg.$eval('#member-window',e=>getComputedStyle(e).position==='static'),'the account follows inside the back — no picture, no second name, no Save button, no dead « cancel » (20/10)');
   const dash=await pg.evaluate(()=>({subs:document.getElementById('mwc-subs').textContent,month:document.getElementById('mwc-month').textContent,next:document.getElementById('mwc-next').textContent,
     due:document.getElementById('vs-due').textContent,price:document.getElementById('mwc-price').value,say:document.getElementById('mwc-say').textContent,
     etat:document.getElementById('vs-open').dataset.etat,pay:document.getElementById('vs-pay-v').textContent}));
   ok(dash.subs==='12'&&dash.month==='€192'&&dash.next==='1 Nov'&&dash.due==='€192'&&dash.price==='24'&&dash.say==='80% to you per subscription'&&dash.etat==='off'&&dash.pay==='Set method',
      'what I earn, open or not, my price, where to pay me — read from the server → '+JSON.stringify(dash));
   ok(log.rpc.some(x=>x.name==='creator_dashboard')&&log.rpc.some(x=>x.name==='my_console'),'two reads, in parallel: creator_dashboard + my_console');
   await onglet(pg,'money');
   /* 23/11 (Wah) : « n'importe quel montant », 0 € compris : une saisie libre en euros */
   ok(await pg.getAttribute('#mwc-price','type')==='number','the price is typed in euros, no slider');
   await pg.locator('#mwc-price').fill('36');
   ok(await pg.locator('#mwc-price').inputValue()==='36'&&!await pg.locator('#vs-price').count(),'one editable yearly price');
   await pg.$eval('#mwc-price',e=>e.dispatchEvent(new Event('change',{bubbles:true})));
   await pg.waitForFunction(()=>document.getElementById('mwc-note').textContent==='saved');
   ok(log.rpc.some(x=>x.name==='monetization_set'&&x.body.p_price_cents===3600&&x.body.p_enabled===null),'leaving the field saves the price in cents (monetization_set, enabled untouched) — no Save button');
   for(const [v,c] of [['0',0],['999999',99999900]]){
     await pg.$eval('#mwc-price',(e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));},v);await pg.waitForTimeout(400);
     ok(log.rpc.some(x=>x.name==='monetization_set'&&x.body.p_price_cents===c),'€'+v+' a year is accepted and sent as '+c+' cents');
   }
   const avant=log.rpc.filter(x=>x.name==='monetization_set').length;
   await pg.$eval('#mwc-price',e=>{e.value='1000000';e.dispatchEvent(new Event('change',{bubbles:true}));});await pg.waitForTimeout(300);
   ok(log.rpc.filter(x=>x.name==='monetization_set').length===avant&&/€0 to €999,999/.test(await pg.textContent('#mwc-note')),'above Stripe\'s ceiling (€999,999.99): nothing is sent, the bounds are said');
   await pg.$eval('#mwc-price',e=>{e.value='36';e.dispatchEvent(new Event('change',{bubbles:true}));});await pg.waitForTimeout(400);
   await pg.click('#vs-open');await pg.waitForFunction(()=>/Set a payout method first/.test(document.getElementById('mwc-note').textContent));
   ok(log.rpc.some(x=>x.name==='monetization_set'&&x.body.p_enabled===true)&&await pg.isVisible('#vs-pay-in'),'opening without a payout: the SERVER refuses (payout_first) and the payout field opens');
   await pg.click('[data-paym="paypal"]');ok(await pg.getAttribute('#vs-pay-in','placeholder')==='my PayPal email','IBAN / PayPal');
   await pg.fill('#vs-pay-in','me@paypal.test');await pg.click('#vs-pay-save');await pg.waitForFunction(()=>document.getElementById('mwc-note').textContent==='saved');
   ok(log.rpc.some(x=>x.name==='creator_payout_set'&&x.body.p_method==='paypal'&&x.body.p_handle==='me@paypal.test')&&await pg.inputValue('#vs-pay-in')===''&&!await pg.isVisible('#vs-pay-in'),
      'the payout is written by creator_payout_set, then wiped from the screen');
   await onglet(pg,'higher');
   ok(!await pg.isVisible('#vs-subs-s'),'Go Higher contains no subscription list, only practice and TotehmBot configuration');
   await onglet(pg,'money');
   ok(await pg.isVisible('#vs-subs-s'),'Member subscriptions remain available under Monetize my TOTEHM');
   ok(await pg.textContent('#vs-subs .vs-nom')==='alice'&&/renews 1 Mar/.test(await pg.textContent('#vs-subs'))
      &&await pg.getAttribute('#vs-subs .vs-nom','href')==='/totehm?members=alice','active subscriptions open the native ecosystem search');
   await pg.click('#vs-subs [data-stop]');await pg.waitForFunction(()=>/stops on/.test(document.getElementById('vs-subs-note').textContent));
   ok(log.functions.some(f=>f.name==='club-billing'&&f.body.action==='cancel_creator'&&f.body.pseudo==='alice'),'Stop = club-billing cancel_creator, at the end of the year');
   ok(await pg.isVisible('#vs-subs-note'),'Subscription feedback remains visible beside its action');
   await onglet(pg,'higher');
   ok(!await pg.locator('#mw-higher,#mw-higher-hint,#mw-higher-acts,#mw-hs-hint').count()&&await pg.getAttribute('#mw-menu','aria-label')==='TotehmBot configuration','The dashboard keeps only TotehmBot configuration, without the duplicate Higher subscription');
   const acts=await pg.$$eval('#mw-menu .vs-act',l=>l.map(e=>e.textContent));
   ok(JSON.stringify(acts)==='["Connect","Configure"]','one gesture per configuration line → '+acts.join(' | '));
   await pg.keyboard.press('Escape');
   await pg.waitForFunction(()=>!document.getElementById('srch').classList.contains('is-open'),null,{timeout:6000});
   await pg.waitForTimeout(1800);
   await retourner(pg);await pg.waitForSelector('#member-window.show');await onglet(pg,'higher');
   const fmt=await pg.locator('#srch .vs-act,#srch .vs-val,#srch .vs-tog').evaluateAll(items=>items.every(e=>{const s=getComputedStyle(e);return s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.backgroundImage.includes('radial-gradient')&&s.whiteSpace==='nowrap'&&s.borderTopLeftRadius==='13px';}));
   ok(fmt,'controls: black keys, 13 px radius, one line'+(fmt?'':' → '+JSON.stringify(await pg.locator('#srch .vs-act,#srch .vs-val,#srch .vs-tog').evaluateAll(l=>l.map(e=>{const s=getComputedStyle(e);return e.id+'/'+e.className+':'+s.backgroundColor+','+s.whiteSpace+','+s.borderTopLeftRadius;})))));
   ok(await pg.$eval('#mw-in-state',e=>[...e.querySelectorAll('a,button')].pop().textContent.trim().toLowerCase())==='simple terms of use','terms remain the final member entry');
   ok(!log.functions.some(f=>f.name==='higher-sub'),'Opening the dashboard never triggers billing');
   await pg.click('#mw-telegram');await pg.waitForFunction(()=>window.__opened.length===1&&window.__opened[0].url.startsWith('https://t.me/TotehmBot?start='));
   ok(await pg.evaluate(()=>window.__opened[0].url)==='https://t.me/TotehmBot?start=CODE123','Connect TotehmBot: a one-use link code, then Telegram');
   /* 18/10 — PLUS DE PHOTO DE PROFIL (Wah) : la vignette, son champ de fichier et `avatar_set` sont
      partis ensemble. Le papier EST l'image du membre. */
   ok(!await pg.locator('#mw-avatar,#mw-avatar-file,#mw-avatar-note').count()&&!log.rpc.some(x=>x.name==='avatar_set'),
      '18/10: no picture at all on the back of the paper (avatar_set is gone)');
   await pg.screenshot({path:OUT+'/com_member_mobile.png'});
   ok(!await pg.locator('#myspaces,[id^="myspaces-"]').count()&&!await pg.evaluate(()=>typeof MYSPACES!=='undefined'),'16/10: the whole My-spaces window is gone — markup AND wiring');
   ok(!log.errors.some(e=>e.startsWith('pageerror')),'member window: no runtime errors');await ctx.close();
  }
  {const until=new Date(Date.now()+20*864e5).toISOString();
   const{pg,ctx,log}=await ready(browser,{rpc:{...rpc,my_landing:{...LAND,higher:{...LAND.higher,active:true,status:'active',until,ending:false}}}});
   await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(900);await retourner(pg);await onglet(pg,'higher');
   ok(!await pg.locator('#mw-higher,[data-hsub]').count()&&!log.functions.some(f=>f.name==='higher-sub'),'An existing Higher subscription adds no duplicate dashboard controls and is never changed');
   ok(!log.errors.some(e=>e.startsWith('pageerror')),'Existing subscriber: no runtime errors');await ctx.close();
  }
  {const{pg,ctx,log}=await ready(browser,{rpc:{...rpc,my_landing:LAND}});await pg.goto(origin+'/totehm?spaces=1');await pg.waitForSelector('body.member');await pg.waitForTimeout(900);
   ok(!log.errors.some(e=>e.startsWith('pageerror'))&&!await pg.locator('#myspaces').count(),'16/10: the old ?spaces=1 deep link opens nothing and breaks nothing');await ctx.close();
  }
  // A slow landing response may never repaint another account after sign-out.
  {let n=0;const{pg,ctx}=await ready(browser,{rpc:{...rpc,my_landing:async()=>{const k=++n;await new Promise(r=>setTimeout(r,650));
     return k<=2?{...LAND,subscriptions:5,avatar:'data:image/jpeg;base64,AAAA'}:{signed_in:false,thp:false,higher:{active:false,price_cents:700,currency:'eur'}};}}});
   await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(900);await retourner(pg);await pg.click('#mw-signout');await pg.waitForSelector('body:not(.member)');await pg.waitForTimeout(900);
   ok(!await pg.locator('body.member').count(),'late account data cannot repaint the member space after sign-out');await ctx.close();
  }
  /* 14/11 (Wah : « il y avait un menu dans totehm.com, je n'en veux pas ») : AUCUN menu sur les pages de com.
     Le coin membre MÈNE à son TOTEHM ; sortir et les conditions vivent au verso du TOTEHM. */
  /* 18/11 : `/search` n'est plus une page — la recherche de [Members] vit sur le verso du TOTEHM ; un ancien lien y mène */
  {const{pg,ctx,log}=await ready(browser,{rpc});
   const vers=pg.waitForURL(/\/totehm(\?|$)/,{timeout:9000}).then(()=>true,()=>false);
   await pg.goto(origin+'/search?q=kai');
   ok(await vers,'/search?q=kai : un ancien lien mène au verso du TOTEHM ('+pg.url().replace(origin,'')+')');
   ok(!log.errors.some(e=>e.startsWith('pageerror')),'/search : aucune erreur');await ctx.close();
  }
  for(const path of ['/console','/monetize']){
   const{pg,ctx,log}=await ready(browser,{rpc:{...rpc,my_console:{...base,offer:{enabled:true}}}});await pg.goto(origin+path);
   await pg.waitForFunction(()=>document.getElementById('member')&&document.getElementById('member-txt')?.textContent==='wahigher'||document.getElementById('member')?.textContent==='wahigher'||document.getElementById('member')?.textContent==='My TOTEHM',null,{timeout:9000}).catch(()=>{});
   ok(await pg.locator('#menu,.cm-menu,.cm-action,[data-com-monetize]').count()===0,path+' n\'a plus de menu : ni #menu, ni actions, ni lien de monétisation');
   const nav=pg.waitForURL(/\/totehm(#.*)?$/,{timeout:6000}).then(()=>true,()=>false);
   await pg.click('#member');
   ok(await nav,path+' : le coin membre mène à son TOTEHM → '+pg.url().replace(origin,''));
   ok(!log.errors.some(e=>e.startsWith('pageerror')),path+' has no runtime errors');await ctx.close();
  }
  for(const path of ['/higher']){
   const redirect=JSON.parse(fs.readFileSync(new URL('../../com/vercel.json',import.meta.url),'utf8')).redirects.find(r=>r.source===path&&!r.has);
   ok(redirect?.destination==='/chatgpt','The legacy Higher route is configured to open the free connector');
   const{pg,ctx,log}=await ready(browser,{network:(url,...args)=>url.origin===origin&&url.pathname===path
     ?{status:redirect.permanent?308:307,headers:{location:redirect.destination},body:''}:network(url,...args)});
   await pg.goto(origin+path);await pg.waitForURL('**/chatgpt');
   ok(!log.functions.some(f=>f.name==='higher-sub')&&!log.errors.some(e=>e.startsWith('pageerror')),path+' opens free Higher GPT without checkout');await ctx.close();
  }
  {const{pg,ctx,log}=await ready(browser,{session:false,viewport:{width:1280,height:900}});await pg.goto(origin+'/monetize');await pg.waitForFunction(()=>window.__totehm_monetize?.().signed_in===false);await pg.waitForTimeout(300);
   /* The current three-screen Discover states the annual creator offer and the owner's 80%, without a revenue promise. */
   {const t=await pg.textContent('main');
    ok(await pg.locator('h1').count()===1&&/80%/.test(t)&&/One annual payment/.test(t)&&!/\d+ ?€ ?\/ ?year guaranteed/i.test(t)&&await pg.locator('#dc .dc-s').count()===3&&await pg.locator('[data-setup]').count()===1,
       'the sales page is public: three native Discover screens, annual payment, MY 80%, the setup CTA and no promised revenue');}
   ok(!log.rpc.some(x=>x.name==='my_console')&&await pg.getAttribute('[data-setup]','href')==='/console','visiting the public page does not read a member console or activate an offer');
   await pg.screenshot({path:OUT+'/com_monetize_desktop.png'});await ctx.close();
  }
  {
    const landing={signed_in:true,pseudo:'wahigher',visibility:'private'};
    const refused={ok:false,why:'connect_first'};
    const {pg,ctx,log}=await ready(browser,{
      rpc:{...rpc,my_landing:landing,creator_payment_status:{mode:'connect',verified:false,started:false,legacy_payout:false},
        creator_dashboard:{...rpc.creator_dashboard,enabled:false,open:false},
        monetization_set:()=>refused},
      functions:{'creator-connect':body=>body.action==='options'?{countries:['PT']}:{url:'/totehm?stripe-fixture=onboard'}},
    });
    await pg.goto(origin+'/totehm');
    await retourner(pg);await onglet(pg,'money');
    await pg.locator('#vs-stripe-open').waitFor();
    ok(!await pg.isVisible('#vs-pay'),'Connect creator has no manual payout controls');
    await pg.screenshot({path:OUT+'/com_stripe_connect.png'});
    await pg.click('#vs-open');
    await pg.waitForFunction(()=>document.getElementById('mwc-note').textContent.includes('Finish Stripe setup'));
    await pg.click('#vs-stripe-open');
    await pg.selectOption('#vs-stripe-country','PT');
    await pg.click('#vs-stripe-open');
    await pg.waitForURL('**/*stripe-fixture=onboard');
    ok(log.functions.some(f=>f.name==='creator-connect'&&f.body.action==='onboard'&&f.body.country==='PT'),
      'Monetize requires Stripe readiness for paid sales and redirects selected country to hosted onboarding');
    await ctx.close();
  }
  {
    let verified=true;
    const {pg,ctx}=await ready(browser,{session:false,rpc:{
      creator_page:{ok:true,pseudo:'fixture',sale:{open:true,price_cents:2400,currency:'eur'},viewer:{}},
      creator_payment_status:()=>({verified}),
    }});
    await pg.goto(origin+'/@fixture');
    await pg.getByText('Payments verified',{exact:true}).waitFor();
    verified=false;
    await pg.reload();
    await pg.locator('#paper').waitFor();
    ok(await pg.getByText('Payments verified',{exact:true}).count()===0,'Profile badge follows the server verification state');
    await ctx.close();
  }
}finally{await browser.close();}
