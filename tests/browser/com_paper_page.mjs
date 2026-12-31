// totehm.com/paper : la page où l'on découvre le TOTEHM Paper. Elle ne vend rien elle-même : le prix et l'ouverture de la vente
// viennent du serveur, le droit vient de la session, et l'on revient à sa demande de totehm.space. Comptes et réseau simulés.
// LANCER : node com_paper_page.mjs [dossier de captures]
import assert from 'node:assert/strict';
import { launch, page, USER } from './harness.mjs';
const origin = 'https://www.totehm.com', out = process.argv[2], sale = 'https://www.higher.boutique/paper';
const QUOTE = { amount:50000, currency:'eur', left:776990, primary_open:true, resale_open:false };
const NONE = { owned:false, edition_no:null, stoner:false, totehmize:false, art_experiences:false, primary_open:true };
const browser = await launch();
async function open(size, { quote = QUOTE, right = NONE, session = false, mint = { code:'a'.repeat(64) }, network = null, clock = false } = {}, path = '/paper') {
  const app = await page(browser, { dir:'com', origin, session, viewport:{ width:size[0], height:size[1] }, hasTouch:size[0] < 800, deviceScaleFactor:size[0] < 800 ? 2 : 1, rpc:{ paper_status:right },
    functions:{ 'higher-checkout':quote, 'sso-mint':mint }, network:(url, req, log) => network?.(url, req, log) || (url.origin === 'https://www.higher.boutique' || url.origin === 'https://www.totehm.space' ? { contentType:'text/html', body:'<h1>' + url.pathname + '</h1>' } : null) });
  app.pg.setDefaultTimeout(6000); if (clock) await app.pg.clock.install(); await app.pg.goto(origin + path);
  app.said = words => app.pg.locator('#state', { hasText:words }).waitFor();
  app.keys = () => app.pg.locator('.piece :is(.cta,.quiet):visible').allTextContents();
  app.done = async message => { assert.deepEqual(app.log.errors, [], message); console.log(`PASS ${size[0]}px : ${message}`); await app.ctx.close(); };
  return app;
}
const failed = [];
const run = (name, job) => job().catch(error => { failed.push(name); console.log(`FAIL ${name} : ${String(error?.stack || error).slice(0, 700)}`); });
try {
  await Promise.all([[320, 568], [390, 844], [768, 1024], [1366, 768]].map(size => run('visiteur ' + size[0], async () => {
    const app = await open(size), { pg } = app;
    await pg.locator('#price', { hasText:'€500' }).waitFor(); assert.deepEqual(await app.keys(), ['Get my TOTEHM Paper']);
    assert.equal(await pg.locator('#get').getAttribute('href'), sale); assert.equal(await pg.locator('#back').getAttribute('href'), '/totehm');
    assert.deepEqual(app.log.functions, [{ name:'higher-checkout', body:{ quote:true } }], 'une lecture du prix, rien d’autre');
    assert.deepEqual(app.log.rpc, [], 'un visiteur ne demande aucun droit');
    const m = await pg.evaluate(() => ({ wide:document.documentElement.scrollWidth, screen:innerWidth, threads:[...document.querySelectorAll('.feuille .i')].map(p => p.classList[1]), coral:[...document.querySelectorAll('main *')].filter(e => getComputedStyle(e).color === 'rgb(251, 213, 202)').length,
      behind:[...document.querySelectorAll('h1,h2,p')].filter(e => { const c = getComputedStyle(e); return c.backgroundImage !== 'none' || c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.textDecorationLine !== 'none'; }).length, lines:[...document.querySelectorAll('main a,footer a')].filter(e => getComputedStyle(e).textDecorationLine !== 'none').map(e => e.textContent),
      out:[...document.querySelectorAll('main *,header *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && !e.closest('svg') && (b.left < -1 || b.right > innerWidth + 1); }).map(e => e.className || e.tagName) }));
    assert.equal(m.wide, m.screen, 'rien ne dépasse'); assert.deepEqual(m.out, []); assert.deepEqual([m.coral, m.behind], [0, 0], 'ni corail, ni surlignement'); assert.deepEqual(m.lines, [], 'aucun trait sous un mot');
    assert.deepEqual(m.threads, ['i-fight', 'i-flow', 'i-enrich', 'i-love', 'i-express', 'i-focus', 'i-celebrate'], 'les sept intentions, dans l’ordre de l’arbre');
    if (out) { await pg.waitForTimeout(2900); await pg.screenshot({ path:`${out}/paper_open_${size[0]}.png` }); await pg.screenshot({ path:`${out}/paper_full_${size[0]}.png`, fullPage:true }); }
    await app.done('le visiteur voit le Paper, son prix et la vente');
  })));
  await Promise.all([
    run('fermée', async () => {
      const app = await open([390, 844], { quote:{ ...QUOTE, primary_open:false } }, '/paper?for=artwork'), { pg } = app;
      await app.said('The Paper is not on sale right now. Your answers stay in this tab for 24 hours.'); assert.deepEqual(await app.keys(), ['Back to my request']); await pg.locator('#price', { hasText:'€500' }).waitFor();
      assert.equal(await pg.locator('#back').getAttribute('aria-label'), 'Back to my request'); await pg.click('#return'); await pg.waitForURL('https://www.totehm.space/artwork-totehmisation');
      await app.done('vente fermée : la page le dit, garde le prix et ramène à la demande');
    }),
    run('adresse', async () => {
      for (const path of ['/paper?for=constructor', '/paper?for=https://evil.example', '/paper?for=']) {
        const app = await open([390, 844], {}, path); await app.pg.locator('#price', { hasText:'€500' }).waitFor();
        assert.deepEqual(await app.keys(), ['Get my TOTEHM Paper'], path); assert.equal(await app.pg.locator('#back').getAttribute('href'), '/totehm'); assert.equal(await app.pg.locator('#get').getAttribute('href'), sale, 'rien d’inconnu ne part vers la vente'); await app.done('« for » inconnu ignoré');
      }
    }),
    run('épuisée', async () => { const app = await open([390, 844], { quote:{ ...QUOTE, left:0 } }); await app.said('Every Paper of this edition has been assigned.'); assert.deepEqual(await app.keys(), []); await app.done('édition épuisée : aucune touche de vente'); }),
    run('panne', async () => {
      let down = true; const app = await open([390, 844], { network:url => down && url.pathname.endsWith('/higher-checkout') ? { status:503, contentType:'application/json', body:'{}' } : null });
      await app.said('The price could not be checked.'); assert.deepEqual(await app.keys(), ['Try again']); assert.equal(await app.pg.locator('#price').isVisible(), false, 'aucun prix inventé');
      down = false; await app.pg.click('#again'); await app.pg.locator('#price', { hasText:'€500' }).waitFor(); assert.deepEqual(await app.keys(), ['Get my TOTEHM Paper']);
      app.log.errors = app.log.errors.filter(e => !/503/.test(e)); await app.done('prix illisible : la page le dit, une touche relit');
    }),
    run('session muette', async () => {
      const app = await open([390, 844], { session:true, clock:true, network:url => url.host === 'esm.sh' ? new Promise(() => {}) : null }, '/paper?for=artwork'), { pg } = app;
      await app.said('Checking the sale…'); await pg.clock.fastForward(9000); await pg.locator('#price', { hasText:'€500' }).waitFor(); assert.deepEqual(await app.keys(), ['Get my TOTEHM Paper', 'Back to my request']); await app.done('le droit du membre ne répond pas : la page s’ouvre comme à un visiteur');
    }),
    run('faux prix', async () => { for (const quote of [{ ...QUOTE, amount:'300' }, { ...QUOTE, currency:'€' }, { error:'x' }]) { const app = await open([390, 844], { quote }); await app.said('The price could not be checked.'); assert.deepEqual(await app.keys(), ['Try again']); await app.done('réponse incomplète refusée'); } }),
    run('titulaire', async () => {
      const right = { ...NONE, owned:true, edition_no:11, totehmize:true, stoner:true };
      const app = await open([390, 844], { session:true, right }, '/paper?for=luxury'); await app.said('Your Paper № 11'); assert.deepEqual(await app.keys(), ['Back to my request']); assert.equal(await app.pg.locator('#price').isVisible(), false);
      assert(await app.pg.locator('#return').evaluate(e => e.classList.contains('cta')), 'la suite devient la touche principale'); if (out) { await app.pg.waitForTimeout(2600); await app.pg.screenshot({ path:out + '/paper_owned_390.png' }); }
      await app.done('le titulaire lit son numéro et revient à sa demande');
    }),
    run('membre', async () => {
      const app = await open([390, 844], { session:true }); await app.pg.locator('#price', { hasText:'€500' }).waitFor(); await app.pg.click('#get'); await app.pg.waitForURL(sale + '#sso=' + 'a'.repeat(64));
      assert.deepEqual(app.log.functions.filter(f => f.name === 'sso-mint'), [{ name:'sso-mint', body:{ target:'boutique' } }]); await app.done('le membre arrive connecté à la vente');
      const plain = await open([390, 844], { session:true, mint:{} }); await plain.pg.locator('#price', { hasText:'€500' }).waitFor(); await plain.pg.click('#get'); await plain.pg.waitForURL(sale); await plain.done('sans code de passage, le lien suffit');
    }),
    run('demande', async () => {
      for (const [kind, home] of [['artwork', 'https://www.totehm.space/artwork-totehmisation'], ['luxury', 'https://www.totehm.space/luxury-totehmisation'], ['object', 'https://www.totehm.space/object'], ['streetwear', 'https://www.higher.boutique/streetwear']]) {
        const guest = await open([390, 844], {}, '/paper?for=' + kind); await guest.pg.locator('#price', { hasText:'€500' }).waitFor(); assert.equal(await guest.pg.locator('#get').getAttribute('href'), sale + '?for=' + kind); assert.equal(await guest.pg.locator('#return').getAttribute('href'), home); await guest.done('la vente sait de quelle demande vient le visiteur (' + kind + ')');
      }
      const app = await open([390, 844], { session:true }, '/paper?for=luxury'); await app.pg.locator('#price', { hasText:'€500' }).waitFor(); await app.pg.click('#get'); await app.pg.waitForURL(sale + '?for=luxury#sso=' + 'a'.repeat(64)); await app.done('le membre arrive connecté, avec sa demande');
    }),
    run('objet', async () => {
      const guest = await open([390, 844], {}, '/paper?for=object'); await guest.pg.locator('#price', { hasText:'€500' }).waitFor(); assert.deepEqual(await guest.keys(), ['Get my TOTEHM Paper', 'Back to my object']);
      assert.equal(await guest.pg.locator('#say').textContent(), 'Your Card waits for you. The Paper certifies your object, and opens films on its Card.'); assert.equal(await guest.pg.locator('#back').getAttribute('aria-label'), 'Back to my object'); await guest.done('venu de son objet, on lit ce que le Paper lui apporte');
      const mine = await open([390, 844], { session:true, right:{ ...NONE, owned:true, edition_no:11 } }, '/paper?for=object'); await mine.said('Your Paper № 11'); assert.deepEqual(await mine.keys(), ['Back to my object']);
      assert.equal(await mine.pg.locator('#say').textContent(), 'It is yours. It certifies your object, and opens films on its Card.'); await mine.done('le titulaire revient certifier son objet');
    }),
    /* Dans les réglages du TOTEHM, « Get Higher » ouvre d'abord cette page, sur le même domaine : la session y est déjà. */
    run('depuis le TOTEHM', async () => {
      const app = await page(browser, { dir:'com', origin, viewport:{ width:1280, height:800 }, tables:{ profiles:[{ pseudo:'fixture' }], totehms:[{ user_id:USER.id, habits:[{ t:'Walk', is:['flow'] }] }] },
        rpc:{ my_landing:{ signed_in:true, pseudo:'fixture' }, figher_access:{ signed_in:true, member:false }, paper_status:NONE }, functions:{ 'higher-checkout':QUOTE, 'sso-mint':{ code:'a'.repeat(64) } } }), { pg } = app; pg.setDefaultTimeout(9000);
      await pg.emulateMedia({ reducedMotion:'reduce' }); await pg.goto(origin + '/totehm'); await pg.waitForSelector('body.member'); await pg.locator('#gate-enter').focus(); await pg.keyboard.press('ArrowLeft'); await pg.waitForSelector('#srch.is-open.is-pret');
      await pg.click('#mw-get-higher'); await pg.waitForURL(origin + '/paper'); await pg.locator('#price', { hasText:'€500' }).waitFor(); assert.equal(await pg.locator('#get').getAttribute('href'), sale);
      assert.deepEqual(app.log.functions.filter(f => f.name === 'sso-mint'), [], 'aucun passage à ouvrir'); assert(!app.log.errors.some(e => e.startsWith('pageerror')), JSON.stringify(app.log.errors)); console.log('PASS 1280px : le TOTEHM mène à la page découverte'); await app.ctx.close();
    }),
    run('immobile', async () => {
      const app = await open([390, 844]); await app.pg.emulateMedia({ reducedMotion:'reduce' }); await app.pg.reload(); await app.pg.locator('#price', { hasText:'€500' }).waitFor();
      assert.equal(await app.pg.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0); await app.done('mouvement réduit : tout est déjà posé');
    }),
  ]);
} finally { await browser.close(); }
if (failed.length) { console.log('FAIL', failed.join(', ')); process.exit(1); }
