// totehm.space : les deux parcours de bout en bout, du choix du mode à My requests, avec leurs refus et leurs pannes.
// Scénarios A (Luxury), B (Artworks), C (Discover) et D (changement de mode), à toutes les largeurs.
// LANCER : node space_request.mjs [dossier de captures] [A|B|M|C|D|E|F|G|H|R|S]
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, page, USER } from './harness.mjs';

const space = 'https://www.totehm.space', out = process.argv[2] === '-' ? '' : process.argv[2], only = process.argv[3];
const PHOTO = new URL('../../space/assets/materialize/before.webp', import.meta.url).pathname;
const REFERENCE = new URL('../../space/assets/materialize/nebula.webp', import.meta.url).pathname;
const SIZES = [[320, 568], [375, 667], [390, 844], [430, 932], [768, 1024], [1366, 768]];
const story = { id:'11111222-3333-4444-8555-666667777777', text:'Learning to slow down', is:['focus'] };
const vision = { id:'77777777-7777-4777-8777-777777777777', text:'Walk through Paris at dusk', is:['love'] };
const totehm = { signed_in:true, habits:[{ text:'Run before sunrise', is:['flow'] }], objectives:[], objs:{}, repulsions:[], stories:[story], visions:[vision] };
const browser = await launch();
/* Le serveur des tests garde les demandes comme la vraie base : une seule active, relue par My requests. */
async function open([width, height] = [390, 844], { rpc = {}, session = true, paper = true, network = null, rows = [], ...rest } = {}) {
  const app = await page(browser, { dir:'space', origin:space, session, totehmPaper:paper, viewport:{ width, height }, hasTouch:width < 800, deviceScaleFactor:width < 800 ? 2 : 1, network,
    tables:{ profiles:[{ pseudo:'Vallerand' }] }, ...rest,
    rpc:{ sso_epoch:1, name_available:true, my_totehm:totehm, my_box_shots:[], my_boutique_board:{ luxury:[] },
      my_box_matter:b => b.p_kind === 'vision' ? { text:vision.text, matter:{ habits:[{ text:'Run before sunrise' }] } } : { text:story.text, matter:{ habits:[{ text:'Run before sunrise' }] } },
      totehmization_mine:() => rows,
      totehmization_submit_v2:b => { rows.unshift({ id:'req-' + rows.length, kind:b.p_kind, status:'requested', artist:b.p_artist, budget_cents:b.p_budget_cents, creation_name:'0.' + b.p_creation_name.replace(/^\d+\./, ''), brief:b.p_brief, box:{ text:b.p_box_kind === 'vision' ? vision.text : story.text } }); return { id:rows[0].id, status:'requested' }; },
      ...rpc } });
  await app.ctx.addInitScript(() => { window.__files = []; const real = window.fetch; window.fetch = (url, init) => { if (init?.body instanceof FormData) for (const v of init.body.values()) if (v instanceof Blob) window.__files.push({ type:v.type, size:v.size }); return real(url, init); }; });
  app.pg.setDefaultTimeout(6000);
  app.rows = rows; app.w = width;
  app.sent = () => app.log.rpc.filter(c => c.name === 'totehmization_submit_v2').map(c => c.body);
  app.shot = async name => { if (out) { await app.pg.waitForTimeout(700); await app.pg.screenshot({ path:`${out}/${name}_${width}.png` }); } };
  return app;
}
const live = pg => pg.locator('.tzv:not([inert])');
const at = (pg, step) => pg.waitForFunction(s => __totehm_materialize().step === s && !document.getElementById('tz-roll').getAnimations().some(a => a.playState === 'running'), step);
const next = pg => live(pg).locator('.tz-advance:visible').click();
const choose = (pg, value) => live(pg).locator(`[data-value="${value}"]:visible`).click();
const field = (pg, key) => live(pg).locator(`[data-key=${key}]:visible`);
/* UNE touche SELECT dit le mode ; à l'arrivée le défilement ouvre son questionnaire, dedans la même touche en change. */
async function begin(pg, kind) {
  const state = () => pg.evaluate(() => { const { mode, inside } = __totehm_materialize(); return { mode, inside }; });
  if ((await state()).mode !== kind) await pg.click('#mode');
  if (!(await state()).inside) { await pg.mouse.move(160, 440); await pg.mouse.wheel(0, 200); }
  await pg.waitForFunction(k => __totehm_materialize().inside && __totehm_materialize().mode === k, kind);
  assert.equal(await pg.locator('#mode').getAttribute('aria-checked'), String(kind === 'luxury'));
}
/* À chaque étape : rien ne déborde, l'encadré n'a pas bougé d'un pixel, la question commence sous lui. */
const frames = new WeakMap();
/* Le dossier envoyé est, mot pour mot, celui que tests/fn/creation-v2.mjs fait enregistrer par la vraie fonction SQL. */
const DOSSIERS = new URL('../fixtures/space_requests.json', import.meta.url);
function dossier(name, body) {
  const seen = JSON.parse(JSON.stringify(body).replace(new RegExp(USER.id + '/(support|reference)/[0-9a-f-]{36}\\.(jpg|png|webp)', 'g'), '{$1}'));
  if (process.env.WRITE_DOSSIERS) { const all = existsSync(DOSSIERS) ? JSON.parse(readFileSync(DOSSIERS, 'utf8')) : {}; all[name] = seen; writeFileSync(DOSSIERS, JSON.stringify(all, null, 2) + '\n'); return; }
  assert.deepEqual(seen, JSON.parse(readFileSync(DOSSIERS, 'utf8'))[name], 'le dossier ' + name);
}
async function steady(app, where) {
  const m = await app.pg.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect(), v = document.querySelector('.tzv:not([inert])'), hi = r('#hi');
    const wide = [...v.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width && !e.closest('.ill,svg,.plate-scene') && (b.left < -1 || b.right > innerWidth + 1); }).map(e => e.className || e.tagName);
    /* Aucun bleu navy pour saisir : une box de saisie est noire ou grise. */
    const navy = [...v.querySelectorAll('.say')].filter(e => e.offsetParent).map(e => getComputedStyle(e).backgroundColor).filter(c => { const [r, g, b] = c.match(/\d+/g).map(Number); return b - Math.min(r, g) > 8; });
    return { navy, x:document.documentElement.scrollWidth - innerWidth, vx:v.scrollWidth - v.clientWidth, wide, hi:[hi.x, hi.y, hi.width, hi.height].map(Math.round), centre:Math.abs(hi.x + hi.width / 2 - innerWidth / 2) < 1.5, dessous:v.getBoundingClientRect().top >= hi.bottom - 1 };
  });
  assert(m.x <= 0 && m.vx <= 0 && !m.wide.length && !m.navy.length && m.centre && m.dessous, `${app.w}px ${where} ${JSON.stringify(m)}`);
  if (!frames.has(app)) frames.set(app, m.hi);
  assert.deepEqual(m.hi, frames.get(app), `${app.w}px ${where} : l'encadré reste en place`);
}
async function element(app, view = 'vision') {
  const { pg } = app;
  await at(pg, 'element');
  await pg.locator('#tz-totem').click();
  await pg.locator('#bv-' + view).click();
  await pg.locator(`#art-elements [data-tz-kind=${view}]`).first().click();
  await pg.locator('#art-picked .bp-text').waitFor();
}
async function luxury(app, { house = 'Hermès', name = 'dusk' } = {}) {
  const { pg } = app;
  await begin(pg, 'luxury'); await at(pg, 'piece'); await steady(app, 'maison');
  await next(pg); await live(pg).locator('[data-alert]', { hasText:/./ }).waitFor(); await at(pg, 'piece');
  await choose(pg, house); await choose(pg, 'Handbag'); await app.shot('luxury_1_piece'); await next(pg); await at(pg, 'photo');
  await next(pg); await live(pg).locator('[data-alert]', { hasText:/photo/i }).waitFor(); await at(pg, 'photo');
  await field(pg, 'model').focus(); await steady(app, 'photo, au focus'); await field(pg, 'model').fill('Kelly 28, 2019');
  await live(pg).locator('[data-slot=support] input[capture=environment]').setInputFiles(PHOTO);
  await live(pg).locator('[data-slot=support] img:visible').waitFor(); await steady(app, 'photo'); await app.shot('luxury_2_photo');
  await next(pg); await at(pg, 'direction'); await choose(pg, 'Symbolic'); await choose(pg, 'Flap'); await steady(app, 'direction'); await app.shot('luxury_3_direction');
  await next(pg); await element(app); await steady(app, 'element'); await app.shot('luxury_4_element');
  await next(pg); await at(pg, 'taste'); await choose(pg, 'Vivid'); await steady(app, 'preferences'); await app.shot('luxury_5_preferences');
  await next(pg); await at(pg, 'artist'); await steady(app, 'budget');
  if (await live(pg).locator('[data-value=studio]').getAttribute('aria-pressed') !== 'true') await choose(pg, 'studio');
  await live(pg).locator('[data-step="1"]:visible').click(); await field(pg, 'place').fill('Lisbon, Portugal'); await app.shot('luxury_6_budget');
  await next(pg); await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill(name);
  await live(pg).getByText(`0.${name} is available.`).waitFor(); await steady(app, 'nom'); await app.shot('luxury_7_nom');
  await next(pg); await at(pg, 'review'); await live(pg).getByText('TOTEHM Paper · €300').waitFor(); await steady(app, 'recapitulatif'); await app.shot('luxury_8_recapitulatif');
}
async function artwork(app, { name = 'paris' } = {}) {
  const { pg } = app;
  await begin(pg, 'artwork'); await at(pg, 'piece'); await steady(app, 'œuvre');
  await choose(pg, 'Large painting');
  await live(pg).locator('[data-size=h]').fill('200'); await live(pg).locator('[data-size=w]').fill('160,5'); await steady(app, 'dimensions'); await app.shot('artwork_1_piece');
  await next(pg); await at(pg, 'direction'); await choose(pg, 'Abstract'); await app.shot('artwork_2_direction');
  await next(pg); await element(app, 'story'); await app.shot('artwork_3_element');
  await next(pg); await at(pg, 'taste'); await choose(pg, 'Dark'); await live(pg).locator('[data-topic=reference]:visible').click();
  await live(pg).locator('[data-slot=reference] input:not([capture])').setInputFiles(REFERENCE); await live(pg).locator('[data-slot=reference] img:visible').waitFor(); await steady(app, 'reference'); await app.shot('artwork_4_reference');
  await next(pg); await at(pg, 'artist'); await next(pg); await at(pg, 'artist'); await live(pg).locator('[data-alert]', { hasText:/artist/i }).waitFor();
  await choose(pg, 'known'); await field(pg, 'artist').fill('Emmanuelle Levesque'); await app.shot('artwork_5_artist');
  await next(pg); await at(pg, 'place'); await field(pg, 'place').fill('Paris, France'); await choose(pg, 'Indoors'); await steady(app, 'lieu'); await app.shot('artwork_6_budget');
  await next(pg); await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill(name); await live(pg).getByText(`0.${name} is available.`).waitFor();
  await next(pg); await at(pg, 'review'); await live(pg).getByText('TOTEHM Paper · €300').waitFor(); await steady(app, 'recapitulatif'); await app.shot('artwork_8_recapitulatif');
}
const send = pg => live(pg).getByRole('button', { name:'Send my request' }).click();
async function found(app, words) {
  const { pg } = app;
  if (!await pg.locator('#art-requests[open]').count()) await pg.locator('#sent-requests').click();
  const ask = pg.locator('#art-request-list .ask').first();
  await ask.waitFor(); await ask.locator('summary').click();
  const text = await ask.innerText();
  for (const word of words) assert(text.includes(word), `${app.w}px My requests montre « ${word} »\n${text}`);
  assert.match(text, /Request received/);
}
const done = async (app, message) => { assert.deepEqual(app.log.errors, [], message); console.log(`PASS ${app.w}px : ${message}`); await app.ctx.close(); };

const suites = {
  /* A — Luxury de bout en bout */
  async A(size) {
    const app = await open(size), { pg } = app;
    await pg.goto(space + '/materialize'); await luxury(app);
    const recap = await live(pg).innerText();
    for (const word of ['Hermès', 'Handbag', 'Kelly 28, 2019', 'Symbolic', 'Flap', vision.text, 'Vivid', 'Lisbon, Portugal', '0.dusk']) assert(recap.includes(word), 'le récapitulatif montre ' + word);
    const button = live(pg).getByRole('button', { name:'Send my request' });
    await button.evaluate(b => { b.click(); b.click(); });   // double toucher
    await at(pg, 'out'); await app.shot('luxury_9_envoyee');
    assert.equal(app.sent().length, 1, 'une seule demande malgré deux touchers');
    const p = app.sent()[0]; dossier('luxury', p);
    assert.equal(p.p_kind, 'luxury'); assert.equal(p.p_box_kind, 'vision'); assert.equal(p.p_box_ref, vision.id); assert(p.p_budget_cents > 70000);
    assert.equal(p.p_brief.brand, 'Hermès'); assert.equal(p.p_brief.item, 'Handbag · Kelly 28, 2019'); assert.equal(p.p_brief.artist_choice, 'studio');
    assert.match(p.p_brief.support.path, new RegExp('^' + USER.id + '/support/[0-9a-f-]{36}\\.(jpg|png|webp)$'));
    for (const line of ['Direction: Symbolic', 'Zone: Flap', 'Location: Lisbon, Portugal']) assert(p.p_brief.preferences.includes(line), line + '\n' + p.p_brief.preferences);
    for (const alien of ['format', 'dimensions', 'medium', 'technique', 'brief']) assert(!(alien in p.p_brief), 'aucun champ Artworks : ' + alien);
    assert.equal(app.log.upload.length, 1); assert(app.log.upload[0].path.startsWith('creation-originals/' + USER.id + '/support/'), app.log.upload[0].path);
    assert.deepEqual(await pg.evaluate(() => window.__files.map(f => /^image\/(jpeg|png|webp)$/.test(f.type) && f.size > 1000)), [true], 'les octets de la photo partent');
    await found(app, ['0.dusk', 'Hermès', 'Kelly 28, 2019', vision.text]); await app.shot('luxury_10_my_requests');
    await pg.click('#art-requests [data-close]'); await pg.goto(space + '/materialize'); await pg.click('#mine'); await pg.locator('#art-request-list .ask').first().waitFor();
    await done(app, 'A · Luxury, du choix à My requests, photo déposée, une seule demande');
  },
  /* B — Artworks de bout en bout */
  async B(size) {
    const app = await open(size), { pg } = app;
    await pg.goto(space + '/materialize'); await artwork(app); await send(pg); await at(pg, 'out');
    await pg.reload(); await pg.locator('#art-request-list .ask').first().waitFor(); await pg.click('#art-requests [data-close]'); assert.equal(await pg.evaluate(() => sessionStorage.getItem('totehm-request')?.includes('Levesque') || false), false, 'le brouillon envoyé est effacé');
    const p = app.sent()[0]; dossier('artwork', p);
    assert.equal(p.p_kind, 'artwork'); assert.equal(p.p_box_kind, 'story'); assert.equal(p.p_artist, 'Emmanuelle Levesque'); assert.equal(p.p_budget_cents, 90000);
    assert.equal(p.p_brief.format, 'Large painting'); assert.equal(p.p_brief.dimensions, 'H 200 × W 160.5 cm'); assert.equal(p.p_brief.artist_choice, 'known');
    assert.match(p.p_brief.reference.path, /\/reference\//); assert(p.p_brief.brief.includes('Direction: Abstract') && p.p_brief.brief.includes('Location: Paris, France'), p.p_brief.brief);
    for (const alien of ['brand', 'item', 'support', 'preferences']) assert(!(alien in p.p_brief), 'aucun champ Luxury : ' + alien);
    await pg.click('#mine'); await pg.locator('#art-requests[open]').waitFor(); await found(app, ['0.paris', 'Large painting', 'Emmanuelle Levesque', story.text]);
    await done(app, 'B · Artworks, du choix à My requests, dimensions, référence et artiste');
  },
  /* M — Le strict nécessaire : tout ce qui est facultatif reste vide et le dossier part quand même */
  async M(size) {
    for (const kind of ['luxury', 'artwork']) {
      const app = await open(size), { pg } = app;
      await pg.goto(space + '/' + kind); await at(pg, 'piece'); await choose(pg, kind === 'luxury' ? 'Louis Vuitton' : 'Fine-art photography'); await next(pg);
      if (kind === 'luxury') { await at(pg, 'photo'); await live(pg).locator('[data-slot=support] input:not([capture])').setInputFiles(PHOTO); await live(pg).locator('[data-slot=support] img:visible').waitFor(); await next(pg); }
      await at(pg, 'direction'); await next(pg); await element(app); await next(pg); await at(pg, 'taste'); await next(pg); await at(pg, 'artist');
      if (kind === 'artwork') { await choose(pg, 'local'); await next(pg); await at(pg, 'place'); await field(pg, 'place').fill('Lisbon, Portugal'); }
      await next(pg); await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill('short'); await live(pg).getByText('0.short is available.').waitFor(); await next(pg); await at(pg, 'review'); await live(pg).getByText('TOTEHM Paper · €300').waitFor();
      await send(pg); await at(pg, 'out'); dossier(kind + '_minimal', app.sent()[0]);
      await done(app, 'M · ' + kind + ', les seules réponses obligatoires suffisent');
    }
  },
  /* C — Discover ne coûte ni la question en cours, ni sa position, ni une réponse */
  async C(size) {
    const app = await open(size), { pg } = app;
    await pg.goto(space + '/materialize'); await pg.click('#discover');
    assert.deepEqual(await pg.locator('#discover-room .piece').evaluateAll(s => s.map(e => [e.dataset.piece, e.innerText.trim().toUpperCase()])), [['art', 'ARTWORKS'], ['bag', 'LUXURY']]);
    await pg.locator('#discover-room img').evaluateAll(all => Promise.all(all.map(i => i.decode())));
    assert(await pg.evaluate(() => { const room = document.getElementById('discover-room'); return room.scrollHeight <= room.clientHeight + 1 && [...room.querySelectorAll('.piece')].every(p => { const r = p.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.width > 110; }); }), 'les deux pièces tiennent sur un écran');
    await app.shot('discover'); await pg.locator('#discover-room>.in>[data-close]').click();
    await begin(pg, 'luxury'); await at(pg, 'piece'); await choose(pg, 'Gucci'); await choose(pg, 'Shoes');
    await next(pg); await at(pg, 'photo'); await field(pg, 'model').fill('Horsebit 1953');
    const before = await live(pg).evaluate(v => { v.scrollTop = 80; return [__totehm_materialize().step, v.scrollTop]; });
    for (const [k, name, box, words] of [['art', '0.road', 'visions', 'This Vision becomes an original artwork.'], ['bag', '0.timekiller', 'stories', 'This Story is painted on a luxury piece.']]) {
      await pg.click('#discover'); const small = await pg.locator(`.piece[data-piece=${k}] i`).evaluate(e => e.getBoundingClientRect().width);
      await pg.click(`.piece[data-piece=${k}]`); await pg.locator('#near-room.is-there').waitFor(); assert.equal(await pg.evaluate(() => __totehm_materialize().discover), 'piece'); await app.shot('discover_' + k + '_1');
      const plate = await pg.locator('#near i').evaluate(e => { const r = e.getBoundingClientRect(); return { w:r.width, seen:r.left > 0 && r.right < innerWidth && r.top > 0 && r.bottom < innerHeight }; });
      assert(plate.w > small * 1.4 && plate.seen, 'la pièce s’approche, sa plaque à l’écran ' + JSON.stringify([small, plate]));
      await pg.click('#near'); await pg.locator('.tour.is-near').waitFor(); await app.shot('discover_' + k + '_2');
      await pg.click('.tour-near'); await pg.locator('#cardName', { hasText:name }).waitFor(); await pg.locator('#lookup .settled27').waitFor(); await pg.waitForTimeout(1200); await app.shot('discover_' + k + '_3');
      assert.equal(await pg.locator('#lookup').getAttribute('data-view'), box); assert((await pg.locator('#page21').innerText()).includes(words));
      assert(await pg.evaluate(() => { const b = document.querySelector('#lookup .box27').getBoundingClientRect(), c = document.getElementById('lookup').getBoundingClientRect(); return b.width > c.width * .8 && b.height > 110; }), 'la box tient la première page');
      await pg.click('#dismiss19'); await pg.waitForFunction(() => __totehm_materialize().discover === 'room' && !document.getElementById('near-room').open);
      await pg.locator('#discover-room>.in>[data-close]').click();
    }
    assert.deepEqual(await live(pg).evaluate(v => [__totehm_materialize().step, v.scrollTop]), before, 'la même question, à la même hauteur');
    assert.equal(await field(pg, 'model').inputValue(), 'Horsebit 1953');
    await pg.click('#art-back'); await at(pg, 'piece');
    assert.deepEqual(await live(pg).locator('[data-order=luxury] [aria-pressed=true]').evaluateAll(b => b.map(e => e.dataset.value)), ['Gucci', 'Shoes']);
    await done(app, 'C · Discover : la pièce, sa plaque, le nom, la Card et sa box ; puis la question comme elle était');
  },
  /* D — Un mode ne contamine jamais l'autre */
  async D(size) {
    const app = await open(size), { pg } = app;
    await pg.goto(space + '/materialize'); await begin(pg, 'artwork'); await at(pg, 'piece'); await choose(pg, 'Sculpture');
    await live(pg).locator('[data-size=h]').fill('70'); await live(pg).locator('[data-size=w]').fill('40'); await live(pg).locator('[data-size=d]').fill('30');
    await next(pg); await at(pg, 'direction'); await choose(pg, 'Geometric'); await next(pg); await element(app, 'story');
    const hi = await pg.locator('#hi').boundingBox();
    await begin(pg, 'luxury'); await at(pg, 'piece'); assert.equal(new URL(pg.url()).pathname, '/luxury');
    assert.deepEqual(await pg.locator('#hi').boundingBox(), hi, 'l’encadré ne bouge pas d’un mode à l’autre');
    assert.equal(await live(pg).locator('[aria-pressed=true]:visible').count(), 0, 'Luxury commence vide');
    await choose(pg, 'Louis Vuitton'); await choose(pg, 'Trunk'); await next(pg); await at(pg, 'photo');
    await live(pg).locator('[data-slot=support] input:not([capture])').setInputFiles(PHOTO); await live(pg).locator('[data-slot=support] img:visible').waitFor();
    await next(pg); await at(pg, 'direction'); await choose(pg, 'Lettering'); await choose(pg, 'Whole piece'); await next(pg); await element(app, 'vision');
    await begin(pg, 'artwork'); await at(pg, 'element');
    await pg.locator('#art-picked .bp-text', { hasText:story.text }).waitFor();
    await next(pg); await at(pg, 'taste'); await next(pg); await at(pg, 'artist'); await choose(pg, 'local'); await next(pg); await at(pg, 'place');
    await next(pg); await at(pg, 'place'); await live(pg).locator('[data-alert]', { hasText:/city/i }).waitFor();
    await field(pg, 'place').fill('Porto, Portugal'); await next(pg); await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill('slow'); await live(pg).getByText('0.slow is available.').waitFor(); await next(pg); await at(pg, 'review');
    await live(pg).getByText('TOTEHM Paper · €300').waitFor(); await send(pg); await at(pg, 'out');
    const p = app.sent()[0], all = JSON.stringify(p);
    assert.equal(p.p_kind, 'artwork'); assert.equal(p.p_box_ref, story.id); assert.equal(p.p_brief.dimensions, 'H 70 × W 40 × D 30 cm'); assert.equal(p.p_brief.city, 'Porto');
    assert(!p.p_brief.support);
    for (const alien of ['Louis', 'Trunk', 'Lettering', 'Whole piece', vision.id]) assert(!all.includes(alien), 'rien de Luxury : ' + alien);
    assert.equal(app.log.upload.length, 0);
    await begin(pg, 'luxury'); await at(pg, 'element'); await pg.locator('#art-picked .bp-text', { hasText:vision.text }).waitFor();
    await done(app, 'D · changer de mode garde les deux questionnaires, chacun chez soi');
  },
  /* E — Molette, clavier, retour du navigateur, rechargement : la navigation de higher.boutique et le brouillon */
  async E(size) {
    const app = await open(size), { pg } = app;
    await pg.goto(space + '/materialize');
    await pg.click('#mine'); await pg.locator('#art-requests[open]').waitFor(); await pg.click('#art-new'); await at(pg, 'piece'); await pg.click('#tz-x'); await pg.waitForFunction(() => !__totehm_materialize().inside && !document.getElementById('tz').classList.contains('is-on'));
    await begin(pg, 'artwork'); await at(pg, 'piece'); await choose(pg, 'Medium painting');
    await live(pg).locator('[data-size=h]').fill('90'); await live(pg).locator('[data-size=w]').fill('70');
    const wheel = async dy => { await pg.mouse.move(size[0] / 2, size[1] * .7); for (let i = 0; i < 12; i++) await pg.mouse.wheel(0, dy * 90); };
    await live(pg).evaluate(v => v.scrollTo(0, 1e5)); await pg.waitForTimeout(450); await wheel(1); await at(pg, 'direction'); await pg.waitForTimeout(500);
    await live(pg).evaluate(v => v.scrollTo(0, 0)); await wheel(-1); await at(pg, 'piece'); await pg.waitForTimeout(500);
    await next(pg); await at(pg, 'direction'); await choose(pg, 'Surreal'); await begin(pg, 'luxury'); await at(pg, 'piece'); await choose(pg, 'Hermès'); await choose(pg, 'Handbag'); await next(pg); await at(pg, 'photo');
    await live(pg).locator('[data-slot=support] input:not([capture])').setInputFiles(PHOTO); await live(pg).locator('[data-slot=support] img:visible').waitFor(); await pg.waitForTimeout(500);
    await pg.reload(); await at(pg, 'photo'); await live(pg).locator('[data-slot=support] img:visible').waitFor();
    await begin(pg, 'artwork'); await at(pg, 'direction'); assert.equal(await live(pg).locator('[aria-pressed=true]:visible').getAttribute('data-value'), 'Surreal');
    await pg.click('#tz-x'); await pg.waitForFunction(() => !__totehm_materialize().inside && !document.getElementById('tz').classList.contains('is-on'));
    assert.equal(new URL(pg.url()).pathname, '/materialize'); await pg.locator('#answer', { hasText:'Your answers are kept.' }).waitFor();
    await begin(pg, 'luxury'); await at(pg, 'photo'); await pg.goBack(); await pg.waitForFunction(() => !__totehm_materialize().inside);
    await pg.click('#mine'); await pg.click('#art-new'); await pg.getByRole('button', { name:'Start again' }).click(); await at(pg, 'piece'); assert.equal(await pg.evaluate(() => __totehm_materialize().mode), 'luxury');
    assert.equal(await live(pg).locator('[aria-pressed=true]:visible').count(), 0);
    await done(app, 'E · molette, retour, rechargement et New request : le brouillon tient, et ne s’efface que sur demande');
  },
  /* F — Refus et pannes : jamais de faux succès, jamais d'attente sans fin, jamais une réponse perdue */
  async F(size) {
    let answer = { error:'paper_required' }, rows = [];
    const app = await open(size, { rows, rpc:{ totehmization_submit_v2:b => typeof answer === 'function' ? answer(b) : answer } }), { pg } = app;
    await pg.goto(space + '/luxury'); await luxury(app, { house:'Gucci', name:'night' });
    const said = async words => { await pg.waitForFunction(() => !document.getElementById('tz').hasAttribute('aria-busy')); await live(pg).getByText(words).locator('visible=true').first().waitFor(); assert.equal((await pg.evaluate(() => __totehm_materialize().step)) !== 'out', true); };
    await send(pg); await said(/Paper/);
    for (const [error, words] of [['active_request', /request/i], ['box_unavailable', /Element/i], ['rate_limited', /./]]) {
      if (await pg.evaluate(() => __totehm_materialize().step) !== 'review') break;
      answer = { error }; await send(pg); await said(words);
    }
    assert.equal(rows.length, 0);
    await done(app, 'F · un refus du serveur reste un refus, écrit à l’écran');
    const lost = await open(size, { rows:[], network:(url, req, log) => url.pathname.endsWith('/totehmization_submit_v2') ? (lost.rows.unshift({ id:'req-9', kind:'luxury', status:'requested', budget_cents:70000, creation_name:'0.lost', brief:JSON.parse(req.postData()).p_brief }), { status:504, contentType:'application/json', body:'{"message":"timeout"}' }) : null });
    await lost.pg.goto(space + '/luxury'); await luxury(lost, { name:'lost' }); await send(lost.pg); await at(lost.pg, 'out');
    lost.log.errors = lost.log.errors.filter(e => !/504/.test(e));
    await done(lost, 'F · réponse perdue après enregistrement : la demande est retrouvée, pas renvoyée');
    const down = await open(size, { network:url => url.pathname.includes('/storage/v1/object/creation-originals') ? { status:500, contentType:'application/json', body:'{"message":"down"}' } : null });
    await down.pg.goto(space + '/luxury'); await luxury(down, { name:'photo' }); await send(down.pg);
    await live(down.pg).getByText(/photo/i).last().waitFor(); await down.pg.waitForFunction(() => { const b = [...document.querySelectorAll('.tzv:not([inert]) .cta')].find(b => /Send/.test(b.textContent)); return b && !b.disabled; });
    assert.equal(down.sent().length, 0, 'aucune demande sans sa photo');
    down.log.errors = down.log.errors.filter(e => !/500/.test(e));
    await done(down, 'F · dépôt de la photo refusé : aucune demande créée, la touche revient');
  },
  /* G — Un visiteur configure, se connecte, revient à sa question avec ses réponses et sa photo */
  async G(size) {
    const code = 'a'.repeat(64); let ask;
    const app = await open(size, { session:false, functions:{ 'sso-redeem':{ token_hash:'proof' } }, network:(url, req) => {
      if (url.origin === 'https://www.totehm.com' && url.pathname === '/auth') { ask = url.searchParams; return { status:200, contentType:'text/html', body:'<h1>auth</h1>' }; }
      if (url.pathname === '/auth/v1/verify') return { status:200, contentType:'application/json', body:JSON.stringify({ access_token:'test-at', refresh_token:'test-rt', token_type:'bearer', expires_in:3600, user:USER }) };
      return null; } }), { pg } = app;
    await pg.goto(space + '/materialize'); await pg.locator('#conn-bar', { hasText:'CONNECT' }).waitFor();
    await begin(pg, 'luxury'); await at(pg, 'piece'); await choose(pg, 'Hermès'); await choose(pg, 'Travel bag'); await next(pg); await at(pg, 'photo');
    await live(pg).locator('[data-slot=support] input:not([capture])').setInputFiles(PHOTO); await live(pg).locator('[data-slot=support] img:visible').waitFor(); await next(pg); await at(pg, 'direction'); await choose(pg, 'Portrait'); await choose(pg, 'Whole piece'); await next(pg); await at(pg, 'element');
    await pg.click('#art-login'); await pg.waitForURL(/www\.totehm\.com\/auth/);
    assert.equal(ask.get('client'), 'space'); assert.equal(ask.get('return'), '/luxury');
    await pg.goto(space + '/luxury#sso=' + code + '&state=' + ask.get('state')); await at(pg, 'element');
    await pg.locator('#conn-bar.is-in').waitFor({ state:'attached' }); await element(app); await pg.click('#art-back'); await at(pg, 'direction'); await pg.click('#art-back'); await at(pg, 'photo'); await live(pg).locator('[data-slot=support] img:visible').waitFor();
    assert(!pg.url().includes('sso='));
    await done(app, 'G · la connexion ramène à la même question, réponses et photo gardées');
  }
};
Object.assign(suites, {
  /* H — Le brouillon est à son membre : un réseau muet ne l'efface pas, un autre membre ne le voit jamais */
  async H(size) {
    let down = false;
    const app = await open(size, { network:url => down && url.host === 'esm.sh' ? { status:503, body:'' } : null }), { pg } = app;
    await pg.goto(space + '/luxury'); await at(pg, 'piece'); await pg.locator('#conn-bar.is-in').waitFor({ state:'attached' }); await choose(pg, 'Hermès'); await choose(pg, 'Suitcase'); await pg.waitForTimeout(500);
    down = true; await pg.reload(); await at(pg, 'piece'); await pg.locator('#conn-bar', { hasText:'CONNECT' }).and(pg.locator('#conn-bar:not([hidden])')).waitFor({ state:'attached', timeout:15000 });
    const kept = () => live(pg).locator('[aria-pressed=true]:visible').evaluateAll(b => b.map(e => e.dataset.value));
    assert.deepEqual(await kept(), ['Hermès', 'Suitcase'], 'réseau muet : rien n’est effacé');
    down = false; await pg.reload(); await pg.locator('#conn-bar.is-in').waitFor({ state:'attached' }); assert.deepEqual(await kept(), ['Hermès', 'Suitcase']);
    await pg.addInitScript(user => localStorage.setItem('sb-abujjbkbbiumxrokozph-auth-token', JSON.stringify({ access_token:'other', refresh_token:'other', token_type:'bearer', expires_in:3600, expires_at:Math.floor(Date.now() / 1000) + 3600, user })), { ...USER, id:'22222222-2222-4222-8222-222222222222' });
    await pg.reload(); await pg.locator('#conn-bar.is-in').waitFor({ state:'attached' }); await pg.waitForTimeout(300); assert.deepEqual(await kept(), [], 'un autre membre commence à neuf');
    app.log.errors = app.log.errors.filter(e => !/503|\[client\]/.test(e));
    await done(app, 'H · le brouillon survit au réseau et ne passe jamais à un autre membre');
  },
  /* S — Un fichier de la page se perd en route : il est redemandé ; s'il manque pour de bon, la page le dit */
  async S(size) {
    for (const file of ['card', 'illustrations']) {
      let lost = 0; const app = await open(size), { pg } = app;
      await app.ctx.route(new RegExp('/' + file + '\\.js(\\?|$)'), r => lost++ < 2 ? r.abort() : r.fallback());
      await pg.goto(space + '/materialize'); await pg.locator('#conn-bar.is-in').waitFor(); await begin(pg, 'luxury'); await at(pg, 'piece'); await choose(pg, 'Hermès');
      app.log.errors = app.log.errors.filter(e => !/ERR_FAILED|Failed to load/.test(e)); await done(app, 'S · ' + file + '.js perdu deux fois, la page se répare seule');
    }
    let down = true; const app = await open(size), { pg } = app; await app.ctx.route(/\/card\.js/, r => down ? r.abort() : r.fallback());
    await pg.goto(space + '/materialize'); await pg.locator('#answer', { hasText:'The connection dropped.' }).waitFor(); down = false;
    await pg.getByRole('button', { name:'Try again' }).click(); await pg.locator('#conn-bar.is-in').waitFor();
    app.log.errors = app.log.errors.filter(e => !/ERR_FAILED|Failed to load|card\.js missing/.test(e)); await done(app, 'S · fichier introuvable : la page le dit, une touche la relance');
  },
  /* R — My requests : devis, paiement, annulation, et l'encadré retourné à la main */
  async R(size) {
    const quote = { artistic_cents:100000, support_cents:20000, total_cents:120000, terms:'Six weeks.' }, seen = [];
    let url = 'https://evil.example/pay';
    const rows = [{ id:'q1', kind:'artwork', status:'quoted', artist:'Emmanuelle Levesque', budget_cents:120000, creation_name:'0.paris', brief:{ format:'Sculpture', artist_choice:'known' }, quote }];
    const app = await open(size, { rows, rpc:{ totehmization_action:b => { seen.push(b); rows[0].status = b.p_action === 'accept_quote' ? 'customer_accepted' : b.p_action === 'cancel' ? 'cancelled' : rows[0].status; return rows[0]; } },
      functions:{ 'totehmization-checkout':b => b.action === 'status' ? { enabled:true } : { url } }, network:u => u.host === 'checkout.stripe.com' ? { status:200, contentType:'text/html', body:'<h1>Stripe test</h1>' } : null }), { pg } = app;
    await pg.goto(space + '/materialize');
    const hi = await pg.locator('#hi').boundingBox(), y = hi.y + hi.height / 2;
    await pg.mouse.move(hi.x + 30, y); await pg.mouse.down(); for (let i = 1; i <= 14; i++) await pg.mouse.move(hi.x + 30 + i * hi.width / 15, y); await pg.mouse.up();
    await pg.locator('#art-requests[open]').waitFor(); await pg.click('#art-requests [data-close]'); await pg.waitForFunction(() => __totehm_materialize().face === 0 && !__totehm_materialize().turning);
    await pg.click('#mine'); await pg.getByText('€1,200.00').first().waitFor(); await pg.getByRole('button', { name:'Accept this quote' }).click();
    await pg.getByRole('button', { name:'Pay accepted quote' }).click(); await pg.locator('#art-status', { hasText:'Checkout is unavailable' }).waitFor();
    assert.deepEqual(seen[0], { p_id:'q1', p_action:'accept_quote', p_details:{ quote } }); assert.equal(new URL(pg.url()).host, 'www.totehm.space', 'jamais ailleurs que chez Stripe');
    url = 'https://checkout.stripe.com/c/pay/cs_test'; await pg.getByRole('button', { name:'Pay accepted quote' }).click(); await pg.waitForURL(/checkout\.stripe\.com/);
    await pg.goto(space + '/artwork?requests=1&request_payment=cancelled'); await pg.locator('#art-status', { hasText:'Payment cancelled.' }).waitFor();
    pg.once('dialog', d => d.dismiss()); await pg.getByRole('button', { name:'Cancel request' }).click(); assert.equal(seen.length, 1, 'annuler demande confirmation');
    pg.once('dialog', d => d.accept()); await pg.getByRole('button', { name:'Cancel request' }).click(); await pg.locator('.ask .stage', { hasText:'Cancelled' }).waitFor();
    await done(app, 'R · devis accepté, paiement chez Stripe seulement, annulation confirmée, verso de l’encadré');
  }
});
const failed = [];
try {
  for (const [name, sizes] of Object.entries({ A:SIZES, B:SIZES, M:[[390, 844]], C:SIZES, D:[[320, 568], [390, 844], [1366, 768]], E:[[390, 844], [1366, 768]], F:[[390, 844]], G:[[390, 844]], H:[[390, 844]], S:[[390, 844]], R:[[390, 844], [1366, 768]] })) {
    if (only && !only.includes(name)) continue;
    await Promise.all(sizes.map(size => suites[name](size).catch(error => { failed.push(name + size[0]); console.log(`FAIL ${name} ${size[0]}px : ${String(error?.stack || error).slice(0, 900)}`); })));
  }
} finally { await browser.close(); }
if (failed.length) { console.log('FAIL', failed.join(' ')); process.exit(1); }
