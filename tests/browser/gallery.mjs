// SPACE gallery and live-market contracts. All identity, media and payments are simulated locally.
// source /workspace/.totehm-cloud/activate.sh; node tests/browser/gallery.mjs /tmp/totehm-gallery
import {launch,page,ok} from './harness.mjs';
import fs from 'node:fs';
const OUT=process.argv[2]||'/tmp/totehm-gallery';fs.mkdirSync(OUT,{recursive:true});
const media=fs.readFileSync(new URL('../../space/assets/slides/init.mp4',import.meta.url));
const origin='https://www.totehm.space';
const mediaNetwork=(url,req,log)=>{if(url.pathname.startsWith('/storage/v1/object/public/')){log.network.push(url.pathname);return {status:200,contentType:'video/mp4',body:media};}};
const cols=[
 {slug:'totehmpaper',title:'TOTEHMPAPER',kind:'access',royalty_pct:7,resale:true,works:1,copies:777000,owned:6,listed:0},
 {slug:'quantum',title:'QUANTUM',tagline:'Wah, in motion.',kind:'digital',royalty_pct:7,resale:true,works:2,copies:20,owned:3,listed:0},
 {slug:'play-the-lisbon-street',title:'PLAY THE LISBON STREET',kind:'street',royalty_pct:7,resale:true,works:1,copies:10,owned:10,listed:1}
];
const works=[
 {slug:'totehmpaper',title:'TOTEHMPAPER',collection:'totehmpaper',price_cents:1700,currency:'usd',edition_total:777000,available:776994,media:null,listed:0},
 {slug:'q-01',title:'Quantum 01',collection:'quantum',price_cents:9200,currency:'eur',edition_total:10,available:7,media:'wah/1.mp4',listed:0},
 {slug:'sign-rua',title:'Rua Augusta',collection:'play-the-lisbon-street',price_cents:3000,currency:'eur',edition_total:10,available:0,media:'play-signals/rua.mp4',listed:1,floor_cents:4500}
];
const saleId='e0000000-0000-4000-8000-000000000001',ownId='e0000000-0000-4000-8000-000000000009';
let listed=null,canBuy=true,ownedTHP=false,reserved=false,payoutCalls=0,collectionReads=0,pollReturn=false;
let heldCollection=null,releaseCollection=null,collectionStarted=null,collectionFinished=null,heldArt=null,releaseArt=null,artStarted=null,artFinished=null;
const listings=()=>[{edition_id:saleId,slug:'sign-rua',title:'Rua Augusta',collection:'play-the-lisbon-street',edition:4,of:10,price_cents:4500,currency:'eur',seller:'kai',mine:false,reserved}];
const rpc={
 paper_status:()=>({owned:ownedTHP,stoner:ownedTHP,totehmize:ownedTHP,art_experiences:ownedTHP,primary_open:true,resale_open:false}),
 market_view:async b=>{
  if(heldCollection&&b.p_collection===heldCollection&&!b.p_slug){collectionStarted?.();await new Promise(resolve=>releaseCollection=resolve);collectionFinished?.();}
  if(heldArt&&b.p_slug===heldArt){artStarted?.();await new Promise(resolve=>releaseArt=resolve);artFinished?.();}
  const result={signed_in:true,can_buy_art:canBuy,door:{thp:ownedTHP},collections:cols,works:b.p_collection?works.filter(w=>w.collection===b.p_collection):works,listings:listings()};
  if(b.p_slug){const w=works.find(w=>w.slug===b.p_slug);result.detail=w?{...w,owners:w.slug==='sign-rua'?[{edition_id:saleId,edition:4,owner:'kai',mine:false,since:'2026-09-01',price_cents:4500,currency:'eur',reserved}]:w.slug==='totehmpaper'&&ownedTHP?[{edition_id:'thp-owned',edition:3,owner:'wah',mine:true,since:'2026-09-01'}]:[],history:[{at:'2026-09-01',kind:'primary',edition:4,price_cents:w.price_cents,currency:w.currency}]}:null;}
  return result;
 },
 my_collection:()=>{collectionReads++;return {signed_in:true,pseudo:'wah',payout:{method:'iban',fin:'4321'},balances:[{currency:'eur',earned_cents:4185,pending_cents:4185}],items:pollReturn&&collectionReads<3?[]:[{edition_id:ownId,slug:'q-01',title:'Quantum 01',collection:'quantum',collection_title:'QUANTUM',edition:2,of:10,acquired_at:'2026-09-20',paid_cents:9200,paid_currency:'eur',media:'wah/1.mp4',resale:true,royalty_pct:7,currency:'eur',listed}],sales:[{at:'2026-09-25',title:'Rua Augusta',edition:7,seller_cents:4185,currency:'eur'}]};},
 art_list:b=>{listed={price_cents:b.p_price_cents,currency:'eur',reserved:false};return {ok:true};},
 art_unlist:()=>{listed=null;return {ok:true};},
 creator_payout_set:()=>{payoutCalls++;return {ok:true};}
};
const browser=await launch();
try{
 // The legacy social URL is redirected by Vercel before the gallery runs.
 const vercel=JSON.parse(fs.readFileSync(new URL('../../space/vercel.json',import.meta.url)));
 ok(vercel.redirects.some(r=>r.source==='/'&&r.destination==='/social'&&r.has.some(h=>h.key==='embed')), 'legacy social addresses still use the host-level redirect');
 const {pg,ctx,log}=await page(browser,{dir:'space',origin,rpc,network:mediaNetwork});
 const fnBodies=[];
 await ctx.route('https://abujjbkbbiumxrokozph.supabase.co/functions/v1/**',r=>{const fn=r.request().url().split('/v1/')[1],body=JSON.parse(r.request().postData()||'{}');fnBodies.push({fn,body});return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(body.quote?{amount:30000,currency:'eur',left:776994,primary_open:true,resale_open:false}:{url:'https://checkout.stripe.test/local'})});});
 await ctx.route('https://checkout.stripe.test/**',r=>r.fulfill({status:200,contentType:'text/html',body:'Local payment stub'}));
 const market=async query=>{await pg.goto(origin+'/market'+(query||''));await pg.waitForFunction(()=>window.__totehm_market?.().works>0);};
 await market();ok((await pg.evaluate(()=>__totehm_market())).build,'market initialises its diagnostics');
 ok(/€300/.test(await pg.textContent('#view'))&&!/€92/.test(await pg.textContent('#view')),'Paper uses the server quote and works have no primary price on the shelf');
 ok(await pg.locator('.collection-strip [data-col]').count()===3,'minimal collection doors use server collections');
 await pg.screenshot({path:OUT+'/market-mobile.png'});
 await pg.setViewportSize({width:1440,height:1000});await pg.screenshot({path:OUT+'/market-desktop.png'});
 ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'market fits desktop without horizontal overflow');
 await pg.click('[data-tab="collections"]');ok(await pg.locator('.col .media').count()===3&&/7%/.test(await pg.textContent('#view')),'collections pair real artwork previews with server edition and royalty information');
 await pg.click('.col[data-col="quantum"]');await pg.waitForFunction(()=>__totehm_market().collection==='quantum'&&__totehm_market().tab==='market');
 ok(new URL(pg.url()).searchParams.get('collection')==='quantum'&&await pg.locator('.card').count()===1,'collection selection remains in the URL and filters the server query');
 ok(log.rpc.some(r=>r.name==='market_view'&&r.body.p_collection==='quantum'),'collection exploration requests its catalogue from the server');
 await pg.reload();await pg.waitForFunction(()=>__totehm_market?.().collection==='quantum');ok(await pg.locator('.card').count()===1,'reloading a selected collection preserves the context');
 await pg.click('[data-allcol]');await pg.waitForFunction(()=>__totehm_market().collection===null);
 // Release the older response only after a newer selection has finished.
 heldCollection='quantum';const oldCollectionStarted=new Promise(resolve=>collectionStarted=resolve),oldCollectionFinished=new Promise(resolve=>collectionFinished=resolve);
 await pg.click('.collection-strip [data-col="quantum"]');await oldCollectionStarted;
 await pg.click('.collection-strip [data-col="play-the-lisbon-street"]');await pg.waitForFunction(()=>__totehm_market().collection==='play-the-lisbon-street'&&document.querySelectorAll('.card').length===2);
 releaseCollection();await oldCollectionFinished;heldCollection=null;await pg.waitForTimeout(80);
 ok(await pg.locator('.card[data-art="q-01"]').count()===0&&new URL(pg.url()).searchParams.get('collection')==='play-the-lisbon-street','a delayed old collection response cannot overwrite the current selection');
 await pg.click('[data-allcol]');await pg.waitForFunction(()=>__totehm_market().collection===null);
 // Open, explore, return: focus, scroll, deep links, provenance and stale replies.
 await pg.locator('.card[data-art="q-01"]').click();await pg.waitForSelector('#sh h2');
 ok(await pg.$eval('main',e=>e.inert)&&await pg.getAttribute('#sheet','aria-hidden')==='false','artwork sheet isolates background controls accessibly');
 ok(/q-01/.test(pg.url()),'opening a work creates a shareable art address');
 await pg.click('.history summary');ok(/primary/.test(await pg.textContent('.history'))&&/€92/.test(await pg.textContent('.history')),'provenance displays server transfer history and its actual currency');
 await pg.click('[data-step="1"]');await pg.waitForFunction(()=>__totehm_market().detail==='sign-rua');
 ok(/Resale listings are below/.test(await pg.textContent('#sh'))&&await pg.locator('[data-resale]').count()===1,'next artwork retains its existing resale action');
 await pg.keyboard.press('Escape');ok(await pg.$eval('main',e=>!e.inert)&&await pg.locator('.card[data-art="q-01"]').evaluate(e=>e===document.activeElement),'closing the artwork restores background interaction and the initiating focus');
 ok(!new URL(pg.url()).searchParams.has('art'),'closing artwork clears only its deep-link parameter');
 heldArt='q-01';const oldArtStarted=new Promise(resolve=>artStarted=resolve),oldArtFinished=new Promise(resolve=>artFinished=resolve);
 await pg.locator('.card[data-art="q-01"]').click();await oldArtStarted;await pg.keyboard.press('Escape');
 await pg.locator('.card[data-art="totehmpaper"]').click();await pg.waitForFunction(()=>__totehm_market().detail==='totehmpaper');releaseArt();await oldArtFinished;heldArt=null;await pg.waitForTimeout(80);
 ok(await pg.textContent('#sh h2')==='TOTEHM Paper'&&new URL(pg.url()).searchParams.get('art')==='totehmpaper','a closed artwork response cannot replace the newly opened work');
 await pg.keyboard.press('Escape');
 // Server-held reservations cannot be purchased from the sheet.
 reserved=true;await market('?art=sign-rua');await pg.waitForSelector('#sh h2');ok(await pg.locator('[data-resale]').count()===0&&/held/.test(await pg.textContent('#sh')),'server-held resale is labelled and has no buy action');reserved=false;
 await market('?art=sign-rua');await pg.waitForSelector('[data-resale]');await pg.click('[data-resale]');await pg.waitForURL(/checkout\.stripe\.test/);
 ok(fnBodies.at(-1).fn==='market-checkout'&&fnBodies.at(-1).body.edition_id===saleId,'resale checkout sends the existing edition identifier, without a client price');
 await market('?art=q-01');await pg.waitForSelector('#sh h2');
 ok(await pg.locator('[data-buy],#wv').count()===0,'historic artwork retains provenance without primary checkout');
 await market('?art=totehmpaper');await pg.waitForSelector('#sh h2');
 ok(/€300/.test(await pg.textContent('#sh'))&&await pg.getByRole('link',{name:'Get a TOTEHM Paper'}).getAttribute('href')==='/paper','Paper detail links to the shared primary checkout');
 ownedTHP=true;await market('?art=totehmpaper');await pg.waitForSelector('#sh h2');
 ok(/owned · № 3/.test(await pg.textContent('#sh'))&&await pg.getByRole('link',{name:'Get a TOTEHM Paper'}).count()===0,'Paper ownership keeps its edition number and prevents a duplicate primary action');
 await market('?tab=mine');await pg.waitForSelector('[data-list]');
 ok(await pg.locator('.row .art-open').count()===1&&await pg.locator('.payout[open]').count()===0,'owned artwork leads the collection; payout settings stay available in a disclosure');
 await pg.fill('[data-pin="'+ownId+'"]','120');ok(/I receive €111\.60/.test(await pg.textContent('#view')),'seller preview preserves the server-provided 7% royalty');
 await pg.click('[data-list="'+ownId+'"]');await pg.waitForSelector('[data-unlist]');ok(log.rpc.some(r=>r.name==='art_list'&&r.body.p_edition===ownId&&r.body.p_price_cents===12000),'listing submits the original edition and price in cents');
 await pg.click('[data-unlist]');await pg.waitForSelector('[data-list="'+ownId+'"]');ok(log.rpc.some(r=>r.name==='art_unlist'&&r.body.p_edition===ownId),'unlisting uses the original edition contract');
 await pg.click('.payout summary');ok(/41[.,]85/.test(await pg.textContent('.payout')),'payout balance comes from the ledger response');
 await pg.fill('#po-h','collector@example.test');await pg.selectOption('#po-m','paypal');await pg.click('[data-po]');await pg.waitForFunction(()=>document.querySelector('#po-n')?.textContent==='saved');ok(payoutCalls===1&&log.rpc.some(r=>r.name==='creator_payout_set'&&r.body.p_method==='paypal'),'payout destination remains editable through the existing server RPC');
 // `owned` is only a polling hint; ownership must appear in my_collection.
 pollReturn=true;collectionReads=0;await market('?owned=q-01');await pg.waitForFunction(()=>/waiting for the payment confirmation/.test(document.querySelector('#banner').textContent));
 ok(!/Payment received|payment is confirmed/.test(await pg.textContent('#banner')),'a forged return parameter cannot claim payment or grant ownership');
 await pg.waitForFunction(()=>/it is mine/.test(document.querySelector('#banner').textContent),null,{timeout:10000});
 ok(collectionReads>=3&&!new URL(pg.url()).searchParams.has('owned')&&await pg.locator('.row').count()===1,'payment return polls server ownership then cleans the return URL');pollReturn=false;
 // Video management applies to catalogue, sheet, tab and reduced motion.
 await market();await pg.locator('.card[data-art="q-01"]').scrollIntoViewIfNeeded();await pg.waitForFunction(()=>[...document.querySelectorAll('#view video')].some(v=>v.videoWidth>0&&!v.paused));
 ok(await pg.locator('video').evaluateAll(vs=>vs.filter(v=>!v.paused).length)===1,'market plays at most one visible work');
 // Several works can be fully visible on desktop. Keep the actual playing
 // element, rather than assuming the observer chooses one particular card.
 const removedPreview=await pg.waitForFunction(()=>[...document.querySelectorAll('#view video')].find(v=>!v.paused));
 await pg.click('[data-tab="collections"]');ok(await removedPreview.evaluate(v=>v.paused),'changing tabs also pauses videos removed from the DOM');
 await pg.click('[data-tab="market"]');
 await pg.locator('.card[data-art="q-01"]').click();await pg.waitForSelector('#sh h2');await pg.waitForFunction(()=>document.querySelector('#sh video')?.videoWidth>0);
 ok(await pg.locator('#view video').evaluateAll(vs=>vs.every(v=>v.paused)),'opening an artwork pauses every catalogue preview');
 await pg.emulateMedia({reducedMotion:'reduce'});await pg.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.paused));ok(await pg.locator('video').evaluateAll(vs=>vs.every(v=>v.paused)),'reduced motion pauses market artwork autoplay');
 await pg.keyboard.press('Escape');await pg.setViewportSize({width:390,height:844});ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'market fits mobile without horizontal overflow');
 log.errors=log.errors.filter(e=>!/Failed to load resource: net::ERR_ABORTED/.test(e));ok(!log.errors.length,'market has no browser errors: '+log.errors.join(' | '));
 await ctx.close();
 {
  const guest=await page(browser,{dir:'space',origin,rpc,session:false});await guest.ctx.route('https://www.totehm.com/auth**',r=>r.fulfill({status:200,contentType:'text/html',body:'Local identity stub'}));
  await guest.pg.goto(origin+'/market?tab=mine');await guest.pg.waitForSelector('#member');
  ok(!guest.log.rpc.some(r=>r.name==='my_collection'),'signed-out visitors never fetch a private collection');
  await guest.pg.click('#member');await guest.pg.waitForURL(/totehm\.com\/auth\?/);const u=new URL(guest.pg.url());
  ok(u.searchParams.get('client')==='space'&&u.searchParams.get('return')==='/market?tab=mine'&&u.searchParams.has('challenge')&&u.searchParams.has('state'),'collection sign-in uses SPACE PKCE and retains the selected view');await guest.ctx.close();
 }
}finally{await browser.close();}
