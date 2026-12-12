import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '.';
const cols = [
  { slug:'totehmpaper', title:'TOTEHMPAPER', tagline:'The paper. 777,000 copies.', kind:'access', royalty_pct:7, resale:true, works:1, copies:777000, owned:6, listed:1 },
  { slug:'quantum', title:'QUANTUM', tagline:'Wah, in motion.', kind:'digital', royalty_pct:7, resale:true, works:2, copies:20, owned:3, listed:0 },
  { slug:'play-the-lisbon-street', title:'PLAY THE LISBON STREET', tagline:'22 signs.', kind:'street', royalty_pct:7, resale:true, works:1, copies:10, owned:10, listed:1 } ];
const works = [
  { slug:'totehmpaper', title:'TOTEHMPAPER', collection:'totehmpaper', price_cents:1700, currency:'usd', edition_total:777000, edition_sold:6, available:776994, media:null, listed:1, floor_cents:2500 },
  { slug:'q-01', title:'Quantum 01', collection:'quantum', price_cents:9000, currency:'eur', edition_total:10, edition_sold:3, available:7, media:'wah/1.mp4', listed:0 },
  { slug:'sign-rua', title:'Rua Augusta', collection:'play-the-lisbon-street', price_cents:3000, currency:'eur', edition_total:10, edition_sold:10, available:0, media:'play-signals/rua.mp4', listed:1, floor_cents:4500 } ];
const listings = [
  { edition_id:'e0000000-0000-4000-8000-000000000001', slug:'sign-rua', title:'Rua Augusta', collection:'play-the-lisbon-street', edition:4, of:10, price_cents:4500, currency:'eur', seller:'kai', mine:false, reserved:false } ];
let listed = null;
let thpConfirmed = false;
let paperResaleOpen = false;
const resalePaper = {edition_id:'e0000000-0000-4000-8000-000000000022',edition:22,owner:'kai',mine:false,price_cents:65000,currency:'eur',reserved:false};
const rpc = {
  paper_status: () => ({owned:thpConfirmed,stoner:thpConfirmed,totehmize:thpConfirmed,art_experiences:thpConfirmed,primary_open:true,resale_open:paperResaleOpen}),
  market_view: b => b.p_slug ? { signed_in:true, can_buy_art:true, collections:cols, works, listings,
      detail: b.p_slug === 'sign-rua' ? { ...works[2], owners:[{ edition_id:listings[0].edition_id, edition:4, owner:'kai', mine:false, since:'2026-09-01', price_cents:4500, currency:'eur', reserved:false }],
        history:[{ at:'2026-09-01', kind:'primary', edition:4, price_cents:3000, currency:'eur' }] }
      : b.p_slug === 'totehmpaper' ? { ...works[0], owners:[resalePaper], history:[] } : { ...works[1], owners:[], history:[] } }
    : { signed_in:true, can_buy_art:true, collections:cols, works: b.p_collection ? works.filter(w => w.collection === b.p_collection) : works, listings, detail:null },
  my_collection: () => ({ signed_in:true, pseudo:'wah', payout:{ method:'iban', fin:'4321' }, balances:[{ currency:'eur', earned_cents:4185, paid_cents:0, pending_cents:4185 }],
    items:[{ edition_id:'e0000000-0000-4000-8000-000000000009', slug:'q-01', title:'Quantum 01', collection:'quantum', collection_title:'QUANTUM', edition:2, of:10,
      acquired_at:'2026-09-20', paid_cents:9000, paid_currency:'eur', media:'wah/1.mp4', resale:true, royalty_pct:7, currency:'eur', listed },
      { edition_id:'e0000000-0000-4000-8000-000000000008', slug:'totehmpaper', title:'TOTEHMPAPER', collection:'totehmpaper', collection_title:'TOTEHMPAPER', edition:1, of:777000,
      acquired_at:'2026-09-01', paid_cents:1700, paid_currency:'usd', media:null, resale:true, royalty_pct:7, currency:'usd', listed:null }],
    sales:[{ at:'2026-09-25', title:'Rua Augusta', edition:7, price_cents:4500, seller_cents:4185, currency:'eur' }] }),
  art_list: b => { listed = { price_cents:b.p_price_cents, currency:'eur', since:'now', reserved:false }; return { ok:true }; },
  art_unlist: () => { listed = null; return { ok:true }; },
};
// Ownership must come from the server projection, even on a Stripe return.
const collectionView = rpc.my_collection;
rpc.my_collection = () => {
  const view = collectionView();
  if(!thpConfirmed) view.items = view.items.filter(item => item.slug !== 'totehmpaper');
  return view;
};
const browser = await launch();
try{
const { pg, ctx, log } = await page(browser, { dir:'space', origin:'https://www.totehm.space', rpc });
const fnBodies = [];
await ctx.route('https://abujjbkbbiumxrokozph.supabase.co/functions/v1/**', r => { fnBodies.push({ fn: r.request().url().split('/v1/')[1], body: JSON.parse(r.request().postData() || '{}') });
  const body = fnBodies.at(-1).body.quote ? {amount:30000,currency:'eur',left:776994,primary_open:true,resale_open:paperResaleOpen} : {url:'https://checkout.stripe.test/s'};
  r.fulfill({ status:200, contentType:'application/json', body:JSON.stringify(body) }); });
await ctx.route('https://checkout.stripe.test/**', r => r.fulfill({ status:200, contentType:'text/html', body:'<h1>stripe</h1>' }));
await pg.goto('https://www.totehm.space/market');
await pg.waitForFunction(() => window.__totehm_market && window.__totehm_market().works > 0);
let d = await pg.evaluate(() => window.__totehm_market());
const checkoutCalls = () => fnBodies.filter(f => !f.body.quote);
ok(!!d.build && d.collections === 3, 'market loads 3 collections');
ok(/for resale/.test(await pg.textContent('#view')) && /€300/.test(await pg.textContent('#view')), 'resale shelf + Paper at €300 from the server');
await pg.screenshot({ path: OUT + '/market.png', fullPage:false });
await pg.click('[data-tab="collections"]');
ok(/TOTEHMPAPER/.test(await pg.textContent('#view')) && /7%/.test(await pg.textContent('#view')), 'collections tab: royalty 7%');
await pg.click('[data-col="quantum"]');
await pg.waitForFunction(() => window.__totehm_market().tab === 'market' && window.__totehm_market().collection === 'quantum');
ok(true, 'a collection filters the market');
await pg.click('[data-allcol]');
// fiche + revente
await pg.click('.card[data-art="sign-rua"]');
await pg.waitForSelector('[data-resale]');
ok(/Resale listings are below/.test(await pg.textContent('#sh')), 'the existing artwork keeps its resale listing');
await pg.screenshot({ path: OUT + '/market_detail.png' });
await pg.click('[data-resale]');
await pg.waitForURL(/checkout\.stripe\.test/);
ok(checkoutCalls()[0]?.fn === 'market-checkout' && checkoutCalls()[0].body.edition_id === listings[0].edition_id, 'resale → market-checkout with the edition');
await pg.goto('https://www.totehm.space/market?art=q-01');
await pg.waitForSelector('#sh h2');
ok(/Quantum 01/.test(await pg.textContent('#sh h2')) && await pg.locator('[data-buy],#wv').count() === 0, 'Quantum artwork remains viewable without a primary checkout');
await pg.goto('https://www.totehm.space/market?art=totehmpaper');
await pg.waitForSelector('#sh h2');
ok((await pg.textContent('#sh h2')).trim() === 'TOTEHM Paper' && /€300/.test(await pg.textContent('#sh')), 'Paper detail has the canonical server price');
ok(await pg.getByRole('link',{name:'Get a TOTEHM Paper'}).getAttribute('href') === '/paper' && await pg.locator('[data-buy]').count() === 0, 'Market delegates primary Paper checkout to the canonical mobile route');
ok(/currently closed/.test(await pg.textContent('#sh')) && checkoutCalls().length === 1 && await pg.locator('[data-resale]').count()===0, 'Paper resale remains closed while historical non-Paper resale remains available');
thpConfirmed = false;
await pg.goto('https://www.totehm.space/market?owned=totehmpaper');
await pg.waitForFunction(() => /payment is still processing/i.test(document.body.innerText), null, { timeout:35000 });
ok(!/it is mine/i.test(await pg.textContent('#bn')) && await pg.evaluate(() => !location.search.includes('owned')), 'a Stripe return query cannot grant a THP absent from the server collection');
thpConfirmed = true;
await pg.goto('https://www.totehm.space/market?owned=totehmpaper');
await pg.waitForFunction(() => /it is mine/i.test(document.body.innerText), null, { timeout:10000 });
ok(/TOTEHMPAPER/.test(await pg.textContent('#view')), 'a server-confirmed THP is visible in the collection after checkout');
// My collection : revendre
await pg.goto('https://www.totehm.space/market?tab=mine');
await pg.waitForSelector('[data-list]');
ok(/41[.,]85/.test(await pg.textContent('#view')), 'balance read from the ledger (€41.85)');
await pg.fill('[data-pin="e0000000-0000-4000-8000-000000000009"]', '120');
ok(/I receive €111\.60/.test(await pg.textContent('#view')), 'seller share shown: 120 − 7% = 111.60');
await pg.click('[data-list="e0000000-0000-4000-8000-000000000009"]');
await pg.waitForSelector('[data-unlist]');
ok(log.rpc.find(r => r.name === 'art_list')?.body.p_price_cents === 12000, 'art_list in cents');
await pg.screenshot({ path: OUT + '/market_mine.png' });
// retour de Stripe
await pg.goto('https://www.totehm.space/market?owned=q-01');
await pg.waitForFunction(() => /it is mine/i.test(document.body.innerText), null, { timeout:8000 });
ok(await pg.evaluate(() => !location.search.includes('owned')), 'return from Stripe: ownership read from the base, URL cleaned');
paperResaleOpen = true;
await pg.goto('https://www.totehm.space/market?tab=mine');
const sellerInput = '[data-pin="e0000000-0000-4000-8000-000000000008"]';
await pg.fill(sellerInput, '1000');
ok(/Estimated seller share €910.*9% to TOTEHM/.test(await pg.textContent('#view')), 'the enabled test state shows a 91 / 9 split without changing historical artwork terms');
await pg.screenshot({path:OUT+'/market-paper-resale-fixture.png'});
await pg.goto('https://www.totehm.space/market?art=totehmpaper');
await pg.waitForSelector('#sh h2');
ok(await pg.locator('[data-resale]').count()===0, 'an existing holder has no Paper resale purchase action');
thpConfirmed = false;
await pg.goto('https://www.totehm.space/market?art=totehmpaper');
await pg.getByRole('button',{name:'Buy · €650'}).click();
await pg.waitForURL(/checkout\.stripe\.test/);
ok(checkoutCalls().at(-1).body.edition_id===resalePaper.edition_id, 'an eligible buyer uses the existing Market checkout for the selected Paper');
log.errors = log.errors.filter(e => !/404|ERR_|Failed to load/.test(e));
ok(!log.errors.length, 'no page error: ' + log.errors.join(' | '));
}finally{await browser.close();}
