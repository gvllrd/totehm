// higher.boutique/paper : la page où le TOTEHM Paper se vend. Le prix, le consentement et l'ouverture viennent du serveur ; la
// propriété vient de la base, jamais du retour de Stripe. Le membre venu d'une demande de totehm.space y retourne ensuite.
// Comptes, réseau, prix et paiement simulés. LANCER : node boutique_paper.mjs [dossier de captures]
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launch, page } from './harness.mjs';

const origin = 'https://www.higher.boutique', out = process.argv[2];
const stripe = 'https://checkout.stripe.com/c/pay/cs_test_fixture', space = 'https://www.totehm.space', discover = 'https://www.totehm.com/paper';
const HOME = { artwork:space + '/artwork-totehmisation', luxury:space + '/luxury-totehmisation', object:space + '/object', streetwear:origin + '/streetwear' };
const version = 'paper-immediate-access-2026-12-12';
const consent = 'I request immediate access to the digital content and acknowledge that I lose my right of withdrawal once access begins.';
const OPEN = { amount:50000, currency:'eur', left:776990, primary_open:true, resale_open:false, consent_version:version, consent_text:consent };
const NONE = { owned:false, edition_id:null, edition_no:null, stoner:false, totehmize:false, art_experiences:false, primary_open:true };
const MINE = { ...NONE, owned:true, edition_id:'ed-FIXTURE', edition_no:11, stoner:true, totehmize:true, art_experiences:true };
if (out) await mkdir(out, { recursive:true });
const browser = await launch();
async function open([width, height] = [390, 844], { quote = OPEN, right = NONE, session = true, checkout = { url:stripe }, down = null } = {}, path = '/paper') {
  const app = await page(browser, { dir:'boutique', origin, session, viewport:{ width, height }, hasTouch:width < 800, deviceScaleFactor:width < 800 ? 2 : 1,
    rpc:{ paper_status:right }, functions:{ 'higher-checkout':body => body.quote ? quote : checkout },
    network:url => down?.(url) || ([stripe, space, 'https://www.totehm.com'].some(site => url.href.startsWith(site)) ? { contentType:'text/html', body:'<h1>' + url.host + '</h1>' } : null) });
  app.pg.setDefaultTimeout(6000); app.w = width; if (down) await app.pg.clock.install();
  app.key = name => app.pg.getByRole('button', { name, exact:true }).or(app.pg.getByRole('link', { name, exact:true }));
  app.keys = () => app.pg.locator('main :is(.cta,.quiet):visible').allTextContents();
  app.said = words => app.pg.getByText(words, { exact:true }).waitFor();
  app.buys = () => app.log.functions.filter(call => call.name === 'higher-checkout' && !call.body.quote).map(call => call.body);
  app.pay = async () => { await app.pg.getByRole('checkbox').check(); await app.key('Continue to checkout').click(); await app.pg.waitForURL(stripe); };
  app.shot = async name => { if (out) { await app.pg.waitForTimeout(1800); await app.pg.screenshot({ path:`${out}/${name}_${width}.png` }); } };
  app.done = async message => { assert.deepEqual(app.log.errors, [], message); console.log(`PASS ${width}px : ${message}`); await app.ctx.close(); };
  await app.pg.goto(origin + path, { waitUntil:down ? 'commit' : 'load' });
  return app;
}
const failed = [];
const run = (name, job) => job().catch(error => { failed.push(name); console.log(`FAIL ${name} : ${String(error?.stack || error).slice(0, 700)}`); });
/* La charte de totehm.space : rien ne déborde, aucun trait ni fond derrière un mot, ni corail, ni police du TOTEHM. */
async function brand(app) {
  const seen = await app.pg.evaluate(() => { const all = [...document.querySelectorAll('header *,main *,footer *')].filter(e => e.getClientRects().length && !e.closest('svg')), css = e => getComputedStyle(e);
    const words = all.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()));
    return { wide:document.documentElement.scrollWidth - innerWidth, out:all.filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.left < -1 || b.right > innerWidth + 1); }).map(e => e.className || e.tagName),
      lines:words.filter(e => css(e).textDecorationLine !== 'none').map(e => e.textContent.trim()), behind:words.filter(e => !e.closest('.cta,.quiet') && (css(e).backgroundImage !== 'none' || css(e).backgroundColor !== 'rgba(0, 0, 0, 0)')).map(e => e.textContent.trim()),
      coral:words.filter(e => css(e).color === 'rgb(251, 213, 202)').length, fonts:[...new Set(words.map(e => css(e).fontFamily))].filter(f => /Space Mono|Quantico|monospace/.test(f)), small:words.filter(e => parseFloat(css(e).fontSize) < 12).map(e => e.textContent.trim()),
      keys:[...document.querySelectorAll('.rond,.cta,.quiet')].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 40).map(e => e.textContent.trim()) }; });
  assert.deepEqual(seen, { wide:0, out:[], lines:[], behind:[], coral:0, fonts:[], small:[], keys:[] }, app.w + 'px : la charte');
}
try {
  await Promise.all([[320, 568], [375, 667], [390, 844], [768, 1024], [1366, 768]].map(size => run('vente ' + size[0], async () => {
    const app = await open(size, {}, '/paper?for=artwork'), { pg } = app;
    await app.said('€500'); await app.said(consent); assert.deepEqual(await app.keys(), ['Continue to checkout', 'Back to my request', 'Discover Stoner']); await brand(app); await app.shot('vente_membre');
    const box = await app.key('Continue to checkout').boundingBox(); if (size[1] >= 768) assert(box.y + box.height <= size[1], 'l’achat tient dans le premier écran');
    await app.done('le membre lit le prix, le consentement et retrouve sa demande');
    const guest = await open(size, { session:false }); await guest.said('€500'); assert.deepEqual(await guest.keys(), ['Connect with my TOTEHM', 'Discover Stoner']); await brand(guest); await guest.shot('vente_visiteur');
    await guest.done('le visiteur voit le prix, puis se connecte');
  })));
  await Promise.all([
    run('connexion', async () => {
      const app = await open([1366, 768], { session:false }, '/paper?for=luxury&utm_source=gallery'); await app.key('Connect with my TOTEHM').click(); await app.pg.waitForURL(/www\.totehm\.com\/auth\?/);
      const sso = new URL(app.pg.url()).searchParams; assert.equal(sso.get('client'), 'boutique'); assert.equal(sso.get('return'), '/paper?for=luxury&utm_source=gallery'); assert.match(sso.get('challenge'), /^[a-zA-Z0-9_-]{43}$/);
      assert.deepEqual(app.buys(), []); await app.done('la connexion ramène à la vente, sans oublier la demande');
    }),
    run('achat', async () => {
      const app = await open(); await app.key('Continue to checkout').click(); assert.deepEqual(app.buys(), [], 'sans consentement, aucun paiement'); await app.pay();
      const [sent, ...more] = app.buys(); assert.deepEqual(more, []); assert(Number.isFinite(Date.parse(sent.waiver_ts))); assert.deepEqual({ ...sent, waiver_ts:'' }, { from:'paper', waiver:true, waiver_ts:'', consent_version:version }, 'ni prix ni identité envoyés par la page');
      await app.done('Stripe ne s’ouvre qu’après un consentement séparé');
    }),
    /* Venu d'une demande : le retour de Stripe est fixe, l'onglet garde d'où l'on vient. */
    ...Object.keys(HOME).map(kind => run('retour ' + kind, async () => {
      const back = kind === 'object' ? 'Back to my object' : 'Back to my request';
      let right = NONE; const app = await open([390, 844], { right:() => right }, '/paper?for=' + kind), { pg } = app; await app.pay();
      await pg.goto(origin + '/paper?payment=success'); await app.said('Checking your Paper…'); assert.deepEqual(await app.keys(), [back, 'Discover Stoner'], 'rien à toucher pendant la vérification'); right = MINE;
      await app.said('Your Paper № 11'); assert.deepEqual(await app.keys(), [back, 'Practise with Stoner', 'My collection', 'Discover Stoner']); await brand(app); await app.shot('vente_titulaire_' + kind);
      assert(await app.key(back).evaluate(e => e.classList.contains('cta')), 'la suite devient la touche principale'); assert.equal(new URL(pg.url()).search, '?for=' + kind, 'le retour de Stripe quitte l’adresse, la demande y reste');
      await pg.reload(); await app.said('Your Paper № 11'); assert.equal((await app.keys())[0], back, 'une page rechargée n’oublie pas la demande');
      assert.equal(await app.key(back).getAttribute('href'), HOME[kind]); await app.done('payé : le membre retourne à sa demande (' + kind + ')');
    })),
    run('annulé', async () => {
      const app = await open([390, 844], {}, '/paper?for=artwork'), { pg } = app; await app.pay(); await pg.goto(origin + '/paper?payment=cancelled');
      await app.said('You returned from checkout. You can try again when ready.'); assert.deepEqual(await app.keys(), ['Continue to checkout', 'Back to my request', 'Discover Stoner']); assert.equal(await app.key('Back to my request').getAttribute('href'), space + '/artwork-totehmisation'); await app.done('paiement abandonné : rien n’est perdu');
    }),
    run('confirmation', async () => {
      const app = await open([390, 844], {}, '/paper?for=artwork'), { pg } = app; await app.pay(); await pg.goto(origin + '/paper?payment=success'); await pg.getByText('Payment confirmation is pending. Check again in a moment.', { exact:true }).waitFor({ timeout:9000 });
      assert.deepEqual(await app.keys(), ['Check again', 'Back to my request', 'Discover Stoner'], 'aucun second paiement proposé'); assert.equal(app.buys().length, 1); await app.done('confirmation en retard : la page le dit et propose de relire');
    }),
    run('session perdue', async () => {
      const app = await open([390, 844], { session:false }), { pg } = app; await pg.evaluate(() => sessionStorage.setItem('totehm_paper_for', 'luxury')); await pg.goto(origin + '/paper?payment=success'); await app.said('Connect to check your payment.');
      await app.key('Connect with my TOTEHM').click(); await pg.waitForURL(/www\.totehm\.com\/auth\?/); assert.equal(new URL(pg.url()).searchParams.get('return'), '/paper?payment=success&for=luxury'); await app.done('déconnecté au retour de Stripe : le paiement et la demande suivent la connexion');
    }),
    run('une autre visite', async () => {
      const app = await open([390, 844], {}, '/paper?for=artwork'), { pg } = app; await app.pay(); await pg.goto(origin + '/paper'); await app.said('€500'); assert.deepEqual(await app.keys(), ['Continue to checkout', 'Discover Stoner'], 'une visite directe ne ressort pas une vieille demande');
      await app.pay(); await pg.goto(origin + '/paper?payment=cancelled'); await app.said('You returned from checkout. You can try again when ready.'); assert.deepEqual(await app.keys(), ['Continue to checkout', 'Discover Stoner']); await app.done('sans demande, la page n’en invente pas');
    }),
    run('adresse', async () => {
      for (const path of ['/paper?for=constructor', '/paper?for=https://evil.example', '/paper?for=', '/paper?for=__proto__']) {
        const app = await open([390, 844], {}, path); await app.said('€500'); assert.deepEqual(await app.keys(), ['Continue to checkout', 'Discover Stoner'], path); assert.equal(await app.pg.locator('a[href*="evil"]').count(), 0); await app.done('« for » inconnu ignoré');
      }
    }),
    run('en-tête', async () => {
      const app = await open(); await app.said('€500'); assert.deepEqual(await app.pg.locator('header a').evaluateAll(all => all.map(a => [a.getAttribute('aria-label'), a.getAttribute('href')])), [['Back to the TOTEHM Paper', discover], ['TOTEHM', '/gallery'], ['My collection', '/market?tab=mine']]); await app.done('la page garde ses trois sorties');
      const from = await open([390, 844], {}, '/paper?for=luxury'); await from.said('€500'); assert.equal(await from.key('Back to the TOTEHM Paper').getAttribute('href'), discover + '?for=luxury'); await from.done('la page découverte retrouve aussi la demande');
    }),
    run('fermée', async () => {
      const app = await open([390, 844], { quote:{ ...OPEN, primary_open:false }, right:{ ...NONE, primary_open:false } }, '/paper?for=artwork'); await app.said('Paper checkout is currently closed.'); await app.said('€500');
      assert.deepEqual(await app.keys(), ['Back to my request', 'Discover Stoner']); await brand(app); await app.shot('vente_fermee'); await app.done('vente fermée : le prix reste, l’achat non, la demande attend');
    }),
    run('termes', async () => {
      const app = await open([390, 844], { quote:{ ...OPEN, consent_version:'different-consent' } }); await app.said('Checkout terms could not be verified. Try again.'); assert.equal(await app.pg.getByRole('checkbox').count(), 0); assert.deepEqual(app.buys(), []); await app.done('un consentement différent ferme l’achat');
    }),
    run('droits', async () => {
      let right = NONE; const app = await open([390, 844], { right:() => right }, '/paper?payment=success'), { pg } = app; await app.said('Checking your Paper…'); assert(!await app.key('Practise with Stoner').isVisible()); right = MINE;
      await app.said('Your Paper № 11'); assert.deepEqual(await app.keys(), ['Practise with Stoner', 'My collection', 'Discover Stoner']); assert.equal(new URL(pg.url()).search, ''); assert.deepEqual(app.buys(), []);
      right = { ...NONE, stoner:true, legacy_stoner:true }; await pg.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted:true }))); await app.key('Continue to checkout').waitFor();
      assert(await app.key('Practise with Stoner').isVisible()); assert.equal(await pg.getByText('Your Paper № 11').count(), 0); await app.done('le retour attend la propriété ; revendu, le Paper part et l’ancien droit Stoner reste');
    }),
    run('refus', async () => {
      const app = await open([390, 844], { checkout:{ error:'paper_purchase_pending' } }); await app.pg.getByRole('checkbox').check(); await app.key('Continue to checkout').click(); await app.said('A Paper checkout is already in progress. Try again once it has expired.'); assert.equal(app.buys().length, 1); await app.done('un refus du serveur se dit et ne change aucun droit');
    }),
    /* Un script refusé, une bibliothèque refusée, un réseau muet : la page le dit et se relance, sans perdre la demande. */
    ...[['script refusé', '/paper.mjs', 403], ['bibliothèque refusée', '@supabase/supabase-js', 503], ['réseau muet', '/paper.mjs', 0]].map(([name, file, status]) => run(name, async () => {
      let on = true; const app = await open([390, 844], { down:url => on && url.pathname.includes(file) ? status ? { status, contentType:'text/html', body:'' } : new Promise(() => {}) : null }, '/paper?for=artwork'), { pg } = app;
      if (!status) { await app.said('Checking availability…'); await pg.clock.fastForward(12000); }
      await app.said('Paper availability could not be checked. Try again.'); assert.deepEqual(await app.keys(), ['Check again', 'Discover Stoner']); await brand(app);
      assert(await pg.evaluate(() => document.getElementById('paper-again').getBoundingClientRect().top - document.getElementById('paper-edition').getBoundingClientRect().bottom >= 16), 'la touche respire'); if (status === 403) await app.shot('vente_panne');
      on = false; await app.key('Check again').click(); await app.key('Continue to checkout').waitFor(); assert.deepEqual(await app.keys(), ['Continue to checkout', 'Back to my request', 'Discover Stoner'], 'la demande est toujours là');
      await pg.clock.fastForward(12000); assert.deepEqual(await app.keys(), ['Continue to checkout', 'Back to my request', 'Discover Stoner'], 'une page qui répond ne se croit jamais en panne');
      app.log.errors = app.log.errors.filter(e => !/ 403| 503/.test(e)); await app.done(name + ' : la page le dit, une touche la relance');
    })),
    run('immobile', async () => {
      const app = await open(); await app.pg.emulateMedia({ reducedMotion:'reduce' }); await app.pg.reload(); await app.said('€500'); assert.equal(await app.pg.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0); await app.done('mouvement réduit : tout est déjà posé');
    }),
  ]);
} finally { await browser.close(); }
if (failed.length) { console.log('FAIL', failed.join(', ')); process.exit(1); }
