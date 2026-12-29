// Materialize V27 et Studio sur totehm.space : trois Totehmizations, la saisie et la recherche dans leur plaque.
import assert from 'node:assert/strict';
import { launch, page } from './harness.mjs';

const space = 'https://www.totehm.space';
const browser = await launch();
const decoded = [];
const rpc = { totehmization_decode: body => { decoded.push(body.p_name); return { found:false }; } };

try {
  for (const viewport of [{ width:390, height:844 }, { width:1366, height:768 }]) {
    const { pg, log } = await page(browser, { dir:'space', origin:space, session:false, viewport, rpc });
    const w = viewport.width;
    await pg.goto(space + '/pieces');
    const tiles = await pg.$$eval('#choices .choice', cs => cs.map(c => ({
      k:c.dataset.k, service:c.querySelector('.service').textContent,
      href:c.querySelector('.destination').getAttribute('href'),
      finish:c.querySelector('[data-finish]')?.dataset.finish })));
    assert.deepEqual(tiles.map(t => [t.k, t.service, t.href, t.finish]), [
      ['street', 'Totehmize Streetwear', 'https://www.higher.boutique/streetwear', 'navy'],
      ['art', 'Totehmize Artwork', 'https://www.totehm.space/artwork-totehmisation', 'brass'],
      ['bag', 'Totehmize Luxury', 'https://www.totehm.space/luxury-totehmisation', 'terracotta']]);
    assert.deepEqual(await pg.$$eval('.returns a', as => as.map(a => a.getAttribute('href'))),
      ['/studio', '/studio?find', 'https://www.totehm.com/paper', 'https://www.totehm.com/totehm?view=totehmize', 'https://www.higher.boutique/gallery']);
    console.log(`PASS ${w}px : trois Totehmizations, chacune sur sa plaque, et les retours vers le Studio, le Paper et totehm.com`);

    // MARQUE.md : Quantico et Mono pour le TOTEHM et la saisie ; tout le reste en Futura normal (Jost hors Apple)
    const level = sel => pg.$eval(sel, e => { const c = getComputedStyle(e); return [c.fontFamily.split(',')[0], c.fontWeight, c.color]; });
    assert.deepEqual(await level('#home .intro h1'), ['Futura', '400', 'rgb(251, 213, 202)']);
    assert.deepEqual((await level('[data-k="street"].choice .service')).slice(0, 2), ['Futura', '400']);
    assert.deepEqual((await level('.returns a')).slice(0, 2), ['Futura', '400']);
    assert.deepEqual((await level('[data-k="street"].choice .explore span')).slice(0, 2), ['Futura', '400']);
    assert.deepEqual((await level('[data-k="street"].choice .pitch')).slice(0, 2), ['Futura', '400']);
    assert.deepEqual(await pg.$$eval('#choices .preview', bs => bs.map(b => b.getAttribute('aria-label'))),
      ['Explore Totehmize Streetwear', 'Explore Totehmize Artwork', 'Explore Totehmize Luxury']);
    console.log(`PASS ${w}px : titres et textes en Futura normal, tuiles nommées pour les lecteurs d'écran`);

    await pg.click('[data-k="street"].choice .explore');
    await pg.locator('#gallery[data-k="street"]').waitFor();
    assert.equal(await pg.locator('#begin').textContent(), 'Start Streetwear');
    assert.equal(await pg.locator('#begin').getAttribute('href'), 'https://www.higher.boutique/streetwear');
    assert(await pg.locator('#collection-link').isVisible());
    assert.equal(await pg.title(), 'Streetwear · 0.hope · TOTEHM.SPACE');
    await pg.click('#leave-discovery');
    await pg.click('[data-k="art"].choice .explore');
    assert.equal(await pg.locator('#begin').getAttribute('href'), 'https://www.totehm.space/artwork-totehmisation');
    assert(!(await pg.locator('#collection-link').isVisible()));
    await pg.click('#leave-discovery');
    console.log(`PASS ${w}px : Streetwear mène à higher.boutique, Artwork au formulaire de totehm.space`);

    // `?piece=hope` part vers higher.boutique (location_routing.mjs) : ici, la pièce s'ouvre d'un doigt.
    await pg.click('[data-k="street"].choice .explore');
    await pg.locator('#gallery[data-k="street"]').waitFor();
    await pg.click('#leave-discovery');
    assert.equal(new URL(pg.url()).search, '');
    await pg.click('#find19');
    await pg.fill('#search19 input', 'hope');
    await pg.press('#search19 input', 'Enter');
    await pg.locator('#cardName', { hasText:'0.hope' }).waitFor();
    assert.equal(await pg.locator('#search19').getAttribute('data-finish'), 'navy');
    await pg.locator('#lookup .totehm-views').waitFor({ state:'attached' });
    assert.equal(await pg.locator('#lookup .totehm-views button, #lookup .totehm-views [tabindex]').count(), 0);
    console.log(`PASS ${w}px : ?piece=hope ouvre 0.hope ; sa TOTEHM Card se cherche dans la plaque navy et montre les vues natives sans touche focalisable`);

    await pg.goto(space + '/studio');
    assert(await pg.locator('#entry').isVisible());
    assert.equal(await pg.locator('#plate #inscribe').getAttribute('placeholder'), '0.totehmartworkname');
    assert.deepEqual(await level('#studio .pane h1'), ['Futura', '400', 'rgb(251, 213, 202)']);
    await pg.fill('#inscribe', '0.dusk');
    assert.equal(await pg.locator('#finishes button').count(), 3);
    await pg.goto(space + '/studio?find');
    assert(await pg.locator('#browse').isVisible());
    await pg.fill('#term', 'road');
    await pg.press('#term', 'Enter');
    await pg.locator('#empty', { hasText:'No published TOTEHM Card' }).waitFor();
    assert.equal(decoded.at(-1), 'road');
    await pg.click('#studio-home');
    await pg.waitForURL(space + '/materialize');
    console.log(`PASS ${w}px : Studio — le nom se grave sur la plaque, la recherche passe par Decode public, le logo ramène à Materialize`);

    assert.deepEqual(log.errors, []);
    await pg.context().close();
  }
} finally {
  await browser.close();
}
