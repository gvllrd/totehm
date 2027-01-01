// totehm.space : les deux parcours de bout en bout, du choix du mode à My TOTEHM Cards, avec leurs refus et leurs pannes.
// Scénarios A (Luxury), B (Artworks), C (Discover) et D (changement de mode), à toutes les largeurs.
// LANCER : node space_request.mjs [dossier de captures] [A|B|M|C|K|D|E|F|G|H|L|N|P|Q|R|S|T|V|W|X]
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
/* Le serveur des tests garde les demandes comme la vraie base : une seule active, relue par My TOTEHM Cards. */
async function open([width, height] = [390, 844], { rpc = {}, session = true, paper = true, network = null, rows = [], ...rest } = {}) {
  const app = await page(browser, { dir:'space', origin:space, session, totehmPaper:paper, viewport:{ width, height }, hasTouch:width < 800, deviceScaleFactor:width < 800 ? 2 : 1, network,
    tables:{ profiles:[{ pseudo:'Vallerand' }] }, ...rest,
    rpc:{ sso_epoch:1, name_available:true, my_totehm:totehm, my_box_shots:[], my_boutique_board:{ luxury:[] },
      my_box_matter:b => b.p_kind === 'vision' ? { text:vision.text, matter:{ habits:[{ text:'Run before sunrise' }] } } : { text:story.text, matter:{ habits:[{ text:'Run before sunrise' }] } },
      totehmization_mine:() => rows,
      totehmization_submit_v3:b => { const { name, pick, artist = null, ...brief } = b.p_brief, cents = Math.ceil(b.p_budget_cents / 10), id = 'req-' + rows.length;
        for (const r of rows) if (r.status === 'deposit') r.status = 'cancelled';
        rows.unshift({ id, kind:b.p_kind, status:'deposit', deposit_cents:cents, artist, budget_cents:b.p_budget_cents, creation_name:'0.' + name, brief,
          box:{ kind:b.p_box_kind, text:b.p_box_kind === 'vision' ? vision.text : story.text, is:['love'], matter:pick, shots:(app.boxShots?.() || []).filter(x => brief.shots.includes(x.id)) } });
        return { id, status:'deposit', name:'0.' + name, deposit_cents:cents }; },
      ...rpc } });
  await app.ctx.addInitScript(() => { window.__files = []; const real = window.fetch; window.fetch = (url, init) => { if (init?.body instanceof FormData) for (const v of init.body.values()) if (v instanceof Blob) window.__files.push({ type:v.type, size:v.size }); return real(url, init); }; });
  app.pg.setDefaultTimeout(6000);
  app.rows = rows; app.w = width;
  app.sent = () => app.log.rpc.filter(c => c.name === 'totehmization_submit_v3').map(c => c.body);
  app.shot = async name => { if (out) { await app.pg.waitForTimeout(700); await app.pg.screenshot({ path:`${out}/${name}_${width}.png` }); } };
  return app;
}
const live = pg => pg.locator('.tzv:not([inert])');
const at = (pg, step) => pg.waitForFunction(s => window.__totehm_materialize?.().step === s && !document.getElementById('tz-roll').getAnimations().some(a => a.playState === 'running'), step);
const next = pg => live(pg).locator('.tz-advance:visible').click();
const choose = (pg, value) => live(pg).locator(`[data-value="${value}"]:visible`).click();
/* Simple d'abord, partout ; une touche sous le titre ouvre l'étape entière, et le choix vaut pour tout le parcours. */
const detail = async pg => { const key = live(pg).locator('.soin:visible'); assert.equal(await key.getAttribute('aria-checked'), 'false', 'Simple, tant qu’on ne demande rien'); await key.click(); assert.equal(await key.getAttribute('aria-checked'), 'true'); };
const field = (pg, key) => live(pg).locator(`[data-key=${key}]:visible`);
/* Un visiteur neuf : le brouillon en cours d'écriture d'abord posé, puis effacé. */
const oubli = async pg => { await pg.waitForTimeout(350); await pg.evaluate(() => sessionStorage.clear()); };
/* UNE touche SELECT dit le mode ; à l'arrivée le défilement ouvre son questionnaire, dedans la même touche en change. */
async function begin(pg, kind) {
  const state = () => pg.evaluate(() => { const { mode, inside } = __totehm_materialize(); return { mode, inside }; });
  if ((await state()).mode !== kind) await pg.click(`#mode [data-m=${kind === 'luxury' ? 'Luxury' : 'Artworks'}]`);
  if (!(await state()).inside) { await pg.mouse.move(160, 440); await pg.mouse.wheel(0, 200); }
  await pg.waitForFunction(k => __totehm_materialize().inside && __totehm_materialize().mode === k, kind);
  assert.equal(await pg.locator('#mode .is-on').innerText().then(t => t.toUpperCase()), kind === 'luxury' ? 'LUXURY' : 'ARTWORKS');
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
    const wide = [...v.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width && !e.closest('.ill,svg,.plate-scene,.lien-rang>*') && (b.left < -1 || b.right > innerWidth + 1); }).map(e => e.className || e.tagName);
    /* Aucun bleu navy pour saisir : une box de saisie est noire ou grise. */
    const navy = [...v.querySelectorAll('.say')].filter(e => e.offsetParent).map(e => getComputedStyle(e).backgroundColor).filter(c => { const [r, g, b] = c.match(/\d+/g).map(Number); return b - Math.min(r, g) > 8; });
    return { navy, x:document.documentElement.scrollWidth - innerWidth, vx:v.scrollWidth - v.clientWidth, wide, hi:[hi.x, hi.y, hi.width, hi.height].map(Math.round), centre:Math.abs(hi.x + hi.width / 2 - innerWidth / 2) < 1.5, dessous:v.getBoundingClientRect().top >= hi.bottom - 1 };
  });
  assert(m.x <= 0 && m.vx <= 0 && !m.wide.length && !m.navy.length && m.centre && m.dessous, `${app.w}px ${where} ${JSON.stringify(m)}`);
  if (!frames.has(app)) frames.set(app, m.hi);
  assert.deepEqual(m.hi, frames.get(app), `${app.w}px ${where} : l'encadré reste en place`);
}
/* Les papiers du TOTEHM sont carrés, dans Safari aussi : une rangée qui les étire (align-items:stretch) leur y ôte leur hauteur. */
const papers = () => { window.squares = where => { const all = [...where.querySelectorAll('.sfv-sq')].filter(e => e.offsetParent); return !!all.length && getComputedStyle(all[0].parentElement).alignItems !== 'stretch' && all.every(e => Math.abs(e.offsetWidth - e.offsetHeight) <= 1 && e.offsetWidth > 24); }; };
/* La TOTEHM Card prend tout l'écran, page après page : rien ne dépasse, ses mots se lisent, sa croix est à portée. */
async function carte(pg) {
  await pg.waitForFunction(() => window.TCARD?.state() && !TCARD.state().leaving && !document.querySelector('.tc').getAnimations().length && !document.querySelector('.tc-rail').style.scrollSnapType);
  const card = await pg.evaluate(() => { const at = e => e.getBoundingClientRect(), d = document.querySelector('.tc'), s = TCARD.state(), p = d.querySelectorAll('.tc-s')[s.at], r = at(p), k = at(d.querySelector('.tc-x')), w = p.querySelector('.tc-words'), l = p.querySelector('.tc-l'), first = l && at(l), imgs = [...p.querySelectorAll('img')], label = p.querySelector('.tc-slogan svg'), g = label && at(label);
    return { ...s, full:Math.abs(r.left) < 1 && Math.abs(r.width - innerWidth) < 1 && Math.abs(r.top) < 1 && Math.abs(r.height - innerHeight) < 1, close:k.left >= 0 && k.right <= innerWidth && k.top >= 0 && !!document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2)?.closest('.tc-x'), page:document.documentElement.scrollWidth <= innerWidth,
      shots:imgs.every(i => i.naturalWidth > 0), slogan:!g || (g.left >= 0 && g.right <= innerWidth && g.top > 0 && g.bottom < innerHeight), whole:!w || w.scrollHeight <= w.clientHeight + 2, words:l ? parseFloat(getComputedStyle(l).fontSize) : 0, read:!first || (first.left >= 0 && first.right <= innerWidth && first.top > k.bottom - 2) }; });
  assert(card.full && card.close && card.page && card.shots && card.slogan && card.read, 'la Card tient l’écran ' + JSON.stringify(card));
  if (card.slide === 'box') assert(card.words >= 24, 'ses mots se lisent de loin ' + card.words);
  return card;
}
const slide = async (pg, i) => { await pg.locator('.tc-bars button').nth(i).click(); await pg.waitForFunction(i => TCARD.state()?.at === i && Math.abs(document.querySelector('.tc-rail').scrollLeft - i * innerWidth) < 1, i); return carte(pg); };
const fermer = async pg => { await pg.click('.tc-x'); await pg.waitForFunction(() => !TCARD.state()); };
/* Le TOTEHM s'ouvre tout seul sur la vue du mode : My Vision pour Artworks, My Story pour Luxury. */
const BOX = '#art-picked .dc-bx .nm';
async function element(app) {
  const { pg } = app, view = await pg.evaluate(() => __totehm_materialize().mode) === 'luxury' ? 'story' : 'vision';
  await at(pg, 'element'); assert.equal(await live(pg).locator('[data-next]').isVisible(), false, 'pas de suite sans box');
  await pg.evaluate(papers); assert(await pg.evaluate(() => squares(document.querySelector('.tzv:not([inert])'))), 'le TOTEHM est carré');
  await pg.locator('#tz-totem').click();
  const boxes = pg.locator('#art-elements [data-tz-kind]'); await boxes.first().waitFor();
  assert.deepEqual(await boxes.evaluateAll(b => [...new Set(b.map(e => e.dataset.tzKind))]), [view], 'seules les boxes du mode');
  await boxes.first().click(); await pg.locator(BOX).waitFor();
}
async function luxury(app, { house = 'Hermès', name = 'dusk' } = {}) {
  const { pg } = app;
  await begin(pg, 'luxury'); await at(pg, 'piece'); await steady(app, 'maison');
  await next(pg); await live(pg).locator('[data-alert]', { hasText:/./ }).waitFor(); await at(pg, 'piece');
  await choose(pg, house); await choose(pg, 'Handbag'); await app.shot('luxury_1_piece'); await next(pg); await at(pg, 'photo');
  await next(pg); await live(pg).locator('[data-alert]', { hasText:/photo/i }).waitFor(); await at(pg, 'photo');
  assert.equal(await field(pg, 'model').count(), 0, 'Simple : la photo, rien d’autre'); await app.shot('luxury_2_simple'); await detail(pg);
  await field(pg, 'model').focus(); await steady(app, 'photo, au focus'); await field(pg, 'model').fill('Kelly 28, 2019');
  await live(pg).locator('[data-slot=support] input[capture=environment]').setInputFiles(PHOTO);
  await live(pg).locator('[data-slot=support] img:visible').waitFor(); await steady(app, 'photo'); await app.shot('luxury_2_photo');
  await next(pg); await at(pg, 'direction'); await next(pg); await live(pg).locator('[data-alert]', { hasText:/style/i }).waitFor(); await at(pg, 'direction'); await choose(pg, 'Symbolic'); await choose(pg, 'Flap'); await steady(app, 'direction'); await app.shot('luxury_3_direction');
  await next(pg); await element(app); await steady(app, 'element'); await app.shot('luxury_4_element');
  await next(pg); await at(pg, 'taste'); await choose(pg, 'Vivid'); await steady(app, 'preferences'); await app.shot('luxury_5_preferences');
  await next(pg); await at(pg, 'artist'); await steady(app, 'budget');
  assert.equal(await live(pg).locator('[data-value=studio]:visible').getAttribute('aria-pressed'), 'true', 'TOTEHM choisit tant qu’on ne dit rien');
  await live(pg).locator('[data-step="1"]:visible').click(); await live(pg).getByText('€55 today, taken off the final price.').waitFor(); await field(pg, 'place').fill('Lisbon'); await app.shot('luxury_6_budget');
  await next(pg); await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill(name);
  await live(pg).getByText(`0.${name} is available.`).waitFor(); await steady(app, 'nom'); await app.shot('luxury_7_nom');
  await next(pg); await at(pg, 'review'); await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); await steady(app, 'recapitulatif'); await app.shot('luxury_8_recapitulatif');
}
async function artwork(app, { name = 'paris' } = {}) {
  const { pg } = app;
  await begin(pg, 'artwork'); await at(pg, 'piece'); await steady(app, 'œuvre');
  await choose(pg, 'Large painting'); assert.equal(await live(pg).locator('[data-size=h]:visible').count(), 0, 'Simple : l’œuvre, rien d’autre'); await detail(pg);
  await live(pg).locator('[data-size=h]').fill('200'); await live(pg).locator('[data-size=w]').fill('160,5'); await steady(app, 'dimensions'); await app.shot('artwork_1_piece');
  await next(pg); await at(pg, 'direction'); await choose(pg, 'Abstract'); await app.shot('artwork_2_direction');
  await next(pg); await element(app); await app.shot('artwork_3_element');
  await next(pg); await at(pg, 'taste'); await choose(pg, 'Dark'); await live(pg).locator('[data-topic=reference]:visible').click();
  await live(pg).locator('[data-order=artwork] [data-slot=reference] input:not([capture])').setInputFiles(REFERENCE); await live(pg).locator('[data-slot=reference] img:visible').waitFor(); await steady(app, 'reference'); await app.shot('artwork_4_reference');
  await next(pg); await at(pg, 'artist'); await next(pg); await at(pg, 'artist'); await live(pg).locator('[data-alert]', { hasText:/city/i }).waitFor();
  await choose(pg, 'known'); await field(pg, 'artist').fill('Emmanuelle Levesque'); await field(pg, 'place').fill('Paris'); await app.shot('artwork_5_artist');
  await next(pg); await at(pg, 'place'); await live(pg).getByText('€150 today, taken off the final price.').waitFor(); await choose(pg, 'Found for me'); await steady(app, 'budget'); await app.shot('artwork_6_budget');
  await next(pg); await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill(name); await live(pg).getByText(`0.${name} is available.`).waitFor();
  await next(pg); await at(pg, 'review'); await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); await steady(app, 'recapitulatif'); await app.shot('artwork_8_recapitulatif');
}
/* Les seules réponses obligatoires, jusqu'à la question voulue. */
async function walk(app, kind, until) {
  const { pg } = app, luxe = kind === 'luxury';
  await pg.goto(space + '/' + kind); await at(pg, 'piece'); if (until === 'piece') return;
  await choose(pg, luxe ? 'Louis Vuitton' : 'Medium painting'); await next(pg);
  if (luxe) { await at(pg, 'photo'); if (until === 'photo') return; await live(pg).locator('[data-slot=support] input:not([capture])').setInputFiles(PHOTO); await live(pg).locator('[data-slot=support] img:visible').waitFor(); await next(pg); }
  await at(pg, 'direction'); if (until === 'direction') return; await choose(pg, 'Minimal'); await next(pg);
  await at(pg, 'element'); if (until === 'element') return; await element(app); await next(pg);
  await at(pg, 'taste'); if (until === 'taste') return; await next(pg); await at(pg, 'artist');
}
const send = pg => live(pg).getByRole('button', { name:'Totehmize', exact:true }).click();
async function found(app, words) {
  const { pg } = app;
  if (!await pg.locator('#art-requests[open]').count()) await pg.locator('#sent-requests').click();
  /* Une demande est une carte noire ; elle s'ouvre sur son dossier. */
  const face = pg.locator('#my-cards .tcf').first(); await face.waitFor(); assert(await face.evaluate(f => f.classList.contains('is-made')), 'une demande en cours est une carte noire');
  await face.click(); const page = pg.locator('.tc-id'), ask = page.locator('.ask'); await ask.waitFor(); await pg.waitForFunction(() => TCARD.state()?.slide === 'id'); await carte(pg); await ask.locator('summary').click(); assert.equal(await pg.evaluate(() => TCARD.state().slide), 'id', 'ouvrir ses réponses ne tourne pas la page');
  const text = await page.innerText() + ' ' + (await pg.locator('.tc-words').textContent()).replace(/\s+/g, ' ');   // ses mots ont leur page, plein écran
  for (const word of words) assert(text.includes(word), `${app.w}px sa Card montre « ${word} »\n${text}`);
  assert.match(text, /Waiting for its deposit/);
}
const done = async (app, message) => { assert.deepEqual(app.log.errors, [], message); console.log(`PASS ${app.w}px : ${message}`); await app.ctx.close(); };

const suites = {
  /* A — Luxury de bout en bout */
  async A(size) {
    const app = await open(size), { pg } = app;
    await pg.goto(space + '/materialize'); await luxury(app);
    const recap = await live(pg).innerText();
    for (const word of ['Hermès', 'Handbag', 'Kelly 28, 2019', 'Symbolic', 'Flap', story.text, 'Vivid', 'Lisbon, Portugal', '0.dusk', 'delivered as the artist made it']) assert(recap.includes(word), 'le récapitulatif montre ' + word);
    const button = live(pg).getByRole('button', { name:'Totehmize', exact:true });
    await button.evaluate(b => { b.click(); b.click(); });   // double toucher
    await at(pg, 'out'); await app.shot('luxury_9_envoyee');
    assert.equal(app.sent().length, 1, 'une seule demande malgré deux touchers');
    const p = app.sent()[0]; dossier('luxury', p);
    assert.equal(p.p_kind, 'luxury'); assert.equal(p.p_box_kind, 'story'); assert.equal(p.p_box_ref, story.id); assert(p.p_budget_cents > 50000);
    assert.equal(p.p_brief.brand, 'Hermès'); assert.equal(p.p_brief.item, 'Handbag · Kelly 28, 2019'); assert.equal(p.p_brief.artist_choice, 'studio');
    assert.match(p.p_brief.support.path, new RegExp('^' + USER.id + '/support/[0-9a-f-]{36}\\.(jpg|png|webp)$'));
    assert.deepEqual([p.p_brief.city, p.p_brief.country, p.p_brief.name], ['Lisbon', 'Portugal', 'dusk']);
    for (const line of ['Style: Symbolic', 'Zone: Flap']) assert(p.p_brief.preferences.includes(line), line + '\n' + p.p_brief.preferences);
    for (const alien of ['format', 'dimensions', 'medium', 'technique', 'brief']) assert(!(alien in p.p_brief), 'aucun champ Artworks : ' + alien);
    assert.equal(app.log.upload.length, 1); assert(app.log.upload[0].path.startsWith('creation-originals/' + USER.id + '/support/'), app.log.upload[0].path);
    assert.deepEqual(await pg.evaluate(() => window.__files.map(f => /^image\/(jpeg|png|webp)$/.test(f.type) && f.size > 1000)), [true], 'les octets de la photo partent');
    await found(app, ['0.dusk', 'Hermès', 'Kelly 28, 2019', story.text]); await app.shot('luxury_10_my_cards'); await fermer(pg); await app.shot('luxury_11_my_cards');
    await pg.click('#art-requests [data-close]'); await pg.goto(space + '/materialize'); await pg.click('#mine'); await pg.locator('#my-cards .tcf').first().waitFor();
    await done(app, 'A · Luxury, du choix à My TOTEHM Cards, photo déposée, une seule demande');
  },
  /* B — Artworks de bout en bout */
  async B(size) {
    const app = await open(size), { pg } = app;
    await pg.goto(space + '/materialize'); await artwork(app); await send(pg); await at(pg, 'out');
    await pg.reload(); await pg.locator('#my-cards .tcf').first().waitFor(); assert.equal(new URL(pg.url()).pathname, '/cards'); await pg.click('#art-requests [data-close]'); assert.equal(await pg.evaluate(() => sessionStorage.getItem('totehm-request')?.includes('Levesque') || false), false, 'le brouillon envoyé est effacé');
    const p = app.sent()[0]; dossier('artwork', p);
    assert.equal(p.p_kind, 'artwork'); assert.equal(p.p_box_kind, 'vision'); assert.equal(p.p_brief.artist, 'Emmanuelle Levesque'); assert.equal(p.p_budget_cents, 150000); assert.equal(p.p_brief.way, 'Found for me');
    assert.equal(p.p_brief.format, 'Large painting'); assert.equal(p.p_brief.dimensions, 'H 200 × W 160.5 cm'); assert.equal(p.p_brief.artist_choice, 'known');
    assert.match(p.p_brief.reference.path, /\/reference\//); assert(p.p_brief.brief.includes('Style: Abstract') && p.p_brief.city === 'Paris', p.p_brief.brief);
    for (const alien of ['brand', 'item', 'support', 'preferences']) assert(!(alien in p.p_brief), 'aucun champ Luxury : ' + alien);
    await pg.click('#mine'); await pg.locator('#art-requests[open]').waitFor(); await found(app, ['0.paris', 'Large painting', 'Emmanuelle Levesque', vision.text]);
    await done(app, 'B · Artworks, du choix à My TOTEHM Cards, dimensions, référence et artiste');
  },
  /* M — Simple : une question par étape, le nom vient de la box, et le dossier part entier */
  async M(size) {
    for (const kind of ['luxury', 'artwork']) {
      const app = await open(size), { pg } = app, luxe = kind === 'luxury', shot = n => app.shot(kind + '_simple_' + n);
      /* Aucune étape simple ne demande plus d'un écran, ni ne montre une précision. */
      const simple = async step => { await at(pg, step); await steady(app, step + ', simple'); const seen = await live(pg).evaluate(v => ({ more:[...v.querySelectorAll('[data-more]')].filter(e => e.getClientRects().length).length, keys:v.querySelectorAll('.soin').length })); assert.equal(seen.more, 0, step + ' : aucune précision en Simple'); };
      await pg.goto(space + '/' + kind); await simple('piece'); await choose(pg, luxe ? 'Louis Vuitton' : 'Fine-art photography'); await shot(1); await next(pg);
      if (luxe) { await simple('photo'); await live(pg).locator('[data-slot=support] input:not([capture])').setInputFiles(PHOTO); await live(pg).locator('[data-slot=support] img:visible').waitFor(); await shot(2); await next(pg); }
      await simple('direction'); await choose(pg, 'Minimal'); await shot(3); await next(pg); await element(app); await simple('element'); await shot(4); await next(pg);
      await simple('taste'); await live(pg).getByRole('heading', { name:'A style you love' }).waitFor(); await shot(5); await next(pg); await simple('artist'); await field(pg, 'place').fill('Lisbon'); await live(pg).locator('[data-echo] span').first().waitFor(); await shot(6); await next(pg);
      if (!luxe) { await simple('place'); await shot(7); await next(pg); }
      const named = luxe ? 'learning-to' : 'walk-through'; await simple('name'); await live(pg).getByText(`0.${named} is available.`).waitFor(); assert.equal(await live(pg).locator('[name=signature]:visible').inputValue(), named, 'le nom vient de la box'); await shot(8); await next(pg);
      await simple('review'); await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); await shot(9);
      await send(pg); await at(pg, 'out'); await live(pg).getByText('It leaves for the atelier with its deposit, €' + (luxe ? '50' : '150') + '.').waitFor(); await shot(10); dossier(kind + '_minimal', app.sent()[0]);
      await done(app, 'M · ' + kind + ', Simple : une question par étape, le nom vient de la box, le dossier part');
    }
    /* L'acompte ouvert : la demande mène chez Stripe, nulle part ailleurs ; elle attend dans mes demandes si l'on revient. */
    const asked = [], app = await open(size, { functions:{ 'totehmization-checkout':b => { asked.push(b); return b.action === 'status' ? { enabled:true } : { url:'https://checkout.stripe.com/c/pay/cs_test' }; } }, network:u => u.host === 'checkout.stripe.com' ? { status:200, contentType:'text/html', body:'<h1>Stripe test</h1>' } : null }), { pg } = app;
    await walk(app, 'luxury'); await field(pg, 'place').fill('Lisbon'); await next(pg); await at(pg, 'name'); await live(pg).getByText('0.learning-to is available.').waitFor(); await next(pg); await at(pg, 'review'); await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor();
    await send(pg); await pg.waitForURL(/checkout\.stripe\.com/); assert.deepEqual(asked.filter(b => b.action === 'deposit'), [{ action:'deposit', request_id:'req-0' }]);
    await pg.goto(space + '/luxury?requests=1&request_payment=cancelled'); await pg.locator('#art-status', { hasText:'Payment cancelled.' }).waitFor(); await pg.locator('#my-cards .tcf.is-due', { hasText:'Deposit' }).click(); await pg.getByRole('button', { name:'Pay the deposit, €50.00' }).click(); await pg.waitForURL(/checkout\.stripe\.com/);
    await done(app, 'M · l’acompte se paie chez Stripe, tout de suite ou plus tard');
  },
  /* C — Discover ne coûte ni la question en cours, ni sa position, ni une réponse */
  async C(size) {
    const app = await open(size), { pg } = app;
    await pg.goto(space + '/materialize'); await pg.click('#discover');
    assert.deepEqual(await pg.locator('#discover-room .piece').evaluateAll(s => s.map(e => [e.dataset.piece, e.innerText.trim().toUpperCase()])), [['art', 'ARTWORKS'], ['bag', 'LUXURY'], ['object', 'OBJECT']]);
    await pg.locator('#discover-room img').evaluateAll(all => Promise.all(all.map(i => i.decode())));
    assert(await pg.evaluate(() => { const room = document.getElementById('discover-room'); return room.scrollHeight <= room.clientHeight + 1 && [...room.querySelectorAll('.piece')].every(p => { const r = p.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.width > 70; }); }), 'les trois pièces tiennent sur un écran');
    await app.shot('discover'); await pg.locator('#discover-room>.in>[data-close]').click();
    await begin(pg, 'luxury'); await at(pg, 'piece'); await choose(pg, 'Gucci'); await choose(pg, 'Shoes');
    await next(pg); await at(pg, 'photo'); await detail(pg); await field(pg, 'model').fill('Horsebit 1953');
    const before = await live(pg).evaluate(v => { v.scrollTop = 80; return [__totehm_materialize().step, v.scrollTop]; });
    for (const [k, name, box, words, intention, artist] of [['art', '0.road', 'My Vision', 'I dream of walking through Paris at dusk', 'Love Higher', 'Emmanuelle Levesque'], ['bag', '0.timekiller', 'My Story', 'No more social media.', 'Focus Higher', 'Anastasia Vandycheva']]) {
      await pg.click('#discover'); const small = await pg.locator(`.piece[data-piece=${k}] i`).evaluate(e => e.getBoundingClientRect().width);
      await pg.click(`.piece[data-piece=${k}]`); await pg.locator('#near-room.is-there').waitFor(); assert.equal(await pg.evaluate(() => __totehm_materialize().discover), 'piece'); await app.shot('discover_' + k + '_1');
      const plate = await pg.locator('#near i').evaluate(e => { const r = e.getBoundingClientRect(); return { w:r.width, seen:r.left > 0 && r.right < innerWidth && r.top > 0 && r.bottom < innerHeight }; });
      assert(plate.w > small * 1.4 && plate.seen, 'la pièce s’approche, sa plaque à l’écran ' + JSON.stringify([small, plate]));
      await pg.click('#near'); await pg.locator('.tour.is-near').waitFor(); await app.shot('discover_' + k + '_2');
      await pg.click('.tour-near'); await pg.waitForFunction(n => window.TCARD?.state()?.name === n, name); const card = await carte(pg); await app.shot('discover_' + k + '_3');
      /* l'intention, la box, les deux images, puis qui raconte : chaque page tient l'écran */
      assert.deepEqual(card.slides, ['int', 'box', 'med', 'med', 'id']); assert.equal(await pg.locator('.tc-slogan svg').getAttribute('aria-label'), intention); assert.equal(await pg.locator('.tc-foot').innerText(), 'Example');
      await pg.click('.tc-obj'); await pg.waitForFunction(() => TCARD.state().true); await pg.click('.tc-obj'); await pg.waitForFunction(() => !TCARD.state().true);
      for (let i = 1; i < card.slides.length; i++) { await slide(pg, i); if (i !== 3) await app.shot('card_' + k + '_' + i); if (card.slides[i] === 'box') { assert.equal(await pg.locator('.tc-h').innerText(), box); assert((await pg.locator('.tc-words').innerText()).startsWith(words)); } }
      const who = await pg.locator('.tc-id').evaluate(e => { const go = e.querySelector('.tc-acts .cta'); go.scrollIntoView({ block:'nearest' }); const g = go.getBoundingClientRect(); return { name:e.querySelector('.tc-name').textContent, by:e.querySelector('a.tc-who').href, artist:e.querySelector('.tc-facts dd').textContent, go:go.textContent, seen:g.top > 0 && g.bottom <= innerHeight && document.elementFromPoint(g.left + g.width / 2, g.top + g.height / 2) === go }; });
      assert.deepEqual(who, { name, by:'https://www.totehm.com/@wah', artist, go:'Totehmize', seen:true });
      await fermer(pg); await pg.waitForFunction(() => __totehm_materialize().discover === 'room' && !document.getElementById('near-room').open);
      await pg.locator('#discover-room>.in>[data-close]').click();
    }
    assert.deepEqual(await live(pg).evaluate(v => [__totehm_materialize().step, v.scrollTop]), before, 'la même question, à la même hauteur');
    assert.equal(await field(pg, 'model').inputValue(), 'Horsebit 1953');
    await pg.click('#art-back'); await at(pg, 'piece');
    assert.deepEqual(await live(pg).locator('[data-order=luxury] [aria-pressed=true]').evaluateAll(b => b.map(e => e.dataset.value)), ['Gucci', 'Shoes']);
    await done(app, 'C · Discover : la pièce, sa plaque, le nom, la Card et sa box ; puis la question comme elle était');
  },
  /* K — La Card se manie : au clavier, à la molette, au doigt, sans mouvement ; une fiche très longue, une fiche de deux mots */
  async K(size) {
    const base = { found:true, manual:true, public:true, level:'public', stage:'shipped', published_at:'2026-12-20T10:00:00Z', line:'artwork', view:'visions', owner:'kai', is:['love'], exhibits:{} };
    const long = 'Unhurried afternoons along the river, everyone I love at the same table, laughing about the years we thought we had lost. '.repeat(3).slice(0, 300).trim();
    const cards = { '0.long':{ ...base, name:'0.long', public_id:'p1', text:long, matter:{ objective:[{ text:'Cook for twelve people every last Sunday of the month' }], habit:[{ text:'Call one friend before breakfast' }] } }, '0.calm':{ ...base, name:'0.calm', public_id:'p2', view:'stories', line:'luxury', text:'Slow down' } };
    const app = await open(size, { session:false, rpc:{ totehmization_decode:b => cards[b.p_name] || { found:false } } }), { pg } = app;
    const page = () => pg.evaluate(() => TCARD.state()?.at);
    const turned = async (n, say) => { await pg.waitForFunction(k => TCARD.state()?.at === k && Math.abs(document.querySelector('.tc-rail').scrollLeft - k * innerWidth) < 1, n).catch(async () => assert.fail(say + ' : page ' + await page() + ' au lieu de ' + n)); await pg.waitForTimeout(640); };
    const decode = async name => { await pg.fill('#name', name); await pg.press('#name', 'Enter'); await pg.waitForFunction(n => TCARD.state()?.name === n, name); return carte(pg); };
    await pg.goto(space + '/materialize'); await pg.click('#discover'); await pg.click('.piece[data-piece=art]'); await pg.locator('#near-room.is-there').waitFor(); await pg.click('#near'); await pg.locator('.tour.is-near').waitFor(); await pg.click('.tour-near');
    await pg.waitForFunction(() => window.TCARD?.state()); await carte(pg);
    await pg.keyboard.press('ArrowRight'); await turned(1, 'flèche droite'); await pg.keyboard.press('End'); await turned(4, 'fin'); await pg.keyboard.press('ArrowLeft'); await turned(3, 'flèche gauche'); await pg.keyboard.press('Home'); await turned(0, 'début');
    const x = size[0] * .6, y = size[1] / 2;
    if (size[0] >= 700) { await pg.mouse.move(x, y); await pg.mouse.wheel(0, 120); await turned(1, 'molette'); await pg.keyboard.press('PageDown'); await turned(2, 'page suivante'); await pg.mouse.wheel(0, -120); await turned(1, 'molette arrière'); }
    else { const hand = await app.ctx.newCDPSession(pg), touch = (type, dx) => hand.send('Input.dispatchTouchEvent', { type, touchPoints:type === 'touchEnd' ? [] : [{ x:x + dx, y:y + dx / 12 }] });
      for (const [dx, n] of [[-110, 1], [-110, 2], [110, 1]]) { await touch('touchStart', 0); for (const part of [.15, .3, .5, .75, 1]) { await touch('touchMove', dx * part); await pg.waitForTimeout(16); } await touch('touchEnd'); await turned(n, 'glissé du doigt'); } }
    await pg.keyboard.press('Escape'); await pg.waitForFunction(() => !TCARD.state()); await pg.waitForFunction(() => __totehm_materialize().discover === 'room' && !document.getElementById('near-room').open);
    await pg.locator('#discover-room>.in>[data-close]').click();
    /* sans mouvement : la même Card, ses mots là d'emblée */
    await pg.emulateMedia({ reducedMotion:'reduce' }); await pg.click('#decode'); await pg.waitForFunction(() => document.activeElement?.id === 'name' && !__totehm_materialize().turning);
    await decode('0.long'); await slide(pg, 1); await app.shot('card_long');
    assert.equal(await pg.evaluate(() => document.querySelector('.tc').getAnimations({ subtree:true }).filter(a => a.playState === 'running' && a.effect.getComputedTiming().duration > 1).length), 0, 'rien ne bouge');
    /* 300 caractères : lus en entier, ou en défilant dans la box sans tourner la page */
    if (!(await carte(pg)).whole) { await pg.mouse.move(x, y); await pg.mouse.wheel(0, 2400); await pg.waitForFunction(() => { const e = document.querySelector('.tc-words'); return e.scrollTop + e.clientHeight >= e.scrollHeight - 2; }); assert.equal(await page(), 1, 'la molette lit les mots, elle ne tourne pas la page'); }
    assert((await pg.locator('.tc-words').innerText()).replace(/\s+/g, ' ').includes(long.slice(-40)), 'les 300 caractères');
    /* ce qui l'entoure, avec les mots d'aujourd'hui, et qui l'a faite */
    await slide(pg, 2); const facts = await pg.locator('.tc-facts div').allInnerTexts(); assert(facts.some(f => /^Objectives\nCook for twelve/.test(f)) && facts.some(f => /^Actions\nCall one friend/.test(f)), facts.join(' / ')); assert.equal(await pg.locator('.tc-who').getAttribute('href'), 'https://www.totehm.com/@kai');
    await fermer(pg); if (await pg.evaluate(() => matchMedia('(hover:hover) and (pointer:fine)').matches)) await pg.waitForFunction(() => document.activeElement?.id === 'name'); else assert.notEqual(size[0], 1366, 'un ordinateur a un clavier');
    /* deux mots tiennent la page, en grand */
    await pg.emulateMedia({ reducedMotion:'no-preference' }); await decode('0.calm'); const short = await slide(pg, 1); assert(short.whole && short.words >= 30, 'deux mots se lisent en grand ' + short.words); await app.shot('card_calm');
    await done(app, 'K · la Card au clavier, à la molette ou au doigt, sans mouvement ; 300 caractères, puis deux mots');
  },
  /* D — Un mode ne contamine jamais l'autre */
  async D(size) {
    const app = await open(size), { pg } = app;
    await pg.goto(space + '/materialize'); await begin(pg, 'artwork'); await at(pg, 'piece'); await choose(pg, 'Sculpture'); await detail(pg);
    await live(pg).locator('[data-size=h]').fill('70'); await live(pg).locator('[data-size=w]').fill('40'); await live(pg).locator('[data-size=d]').fill('30');
    await next(pg); await at(pg, 'direction'); await choose(pg, 'Geometric'); await next(pg); await element(app);
    const hi = await pg.locator('#hi').boundingBox();
    await begin(pg, 'luxury'); await at(pg, 'piece'); assert.equal(new URL(pg.url()).pathname, '/luxury');
    assert.deepEqual(await pg.locator('#hi').boundingBox(), hi, 'l’encadré ne bouge pas d’un mode à l’autre');
    assert.equal(await live(pg).locator('[aria-pressed=true]:visible').count(), 0, 'Luxury commence vide');
    await choose(pg, 'Louis Vuitton'); await choose(pg, 'Trunk'); await next(pg); await at(pg, 'photo');
    await live(pg).locator('[data-slot=support] input:not([capture])').setInputFiles(PHOTO); await live(pg).locator('[data-slot=support] img:visible').waitFor();
    await next(pg); await at(pg, 'direction'); await choose(pg, 'Lettering'); await choose(pg, 'Whole piece'); await next(pg); await element(app);
    await begin(pg, 'artwork'); await at(pg, 'element');
    await pg.locator(BOX, { hasText:vision.text }).waitFor();
    await next(pg); await at(pg, 'taste'); await next(pg); await at(pg, 'artist'); await choose(pg, 'local'); await next(pg);
    await at(pg, 'artist'); await live(pg).locator('[data-alert]', { hasText:/city/i }).waitFor();
    await field(pg, 'place').fill('Porto'); await next(pg); await at(pg, 'place'); await next(pg); await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill('slow'); await live(pg).getByText('0.slow is available.').waitFor(); await next(pg); await at(pg, 'review');
    await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); await send(pg); await at(pg, 'out');
    const p = app.sent()[0], all = JSON.stringify(p);
    assert.equal(p.p_kind, 'artwork'); assert.equal(p.p_box_ref, vision.id); assert.equal(p.p_brief.dimensions, 'H 70 × W 40 × D 30 cm'); assert.equal(p.p_brief.city, 'Porto');
    assert(!p.p_brief.support);
    for (const alien of ['Louis', 'Trunk', 'Lettering', 'Whole piece', story.id]) assert(!all.includes(alien), 'rien de Luxury : ' + alien);
    assert.equal(app.log.upload.length, 0);
    await begin(pg, 'luxury'); await at(pg, 'element'); await pg.locator(BOX, { hasText:story.text }).waitFor();
    await done(app, 'D · changer de mode garde les deux questionnaires, chacun chez soi');
  },
  /* E — Molette, clavier, retour du navigateur, rechargement : la navigation de higher.boutique et le brouillon */
  async E(size) {
    const app = await open(size), { pg } = app;
    await pg.goto(space + '/materialize');
    await pg.click('#mine'); await pg.locator('#art-requests[open]').waitFor(); await pg.click('#my-places [data-place=artwork]'); await at(pg, 'piece'); await pg.click('#tz-x'); await pg.waitForFunction(() => !__totehm_materialize().inside && !document.getElementById('tz').classList.contains('is-on'));
    await begin(pg, 'artwork'); await at(pg, 'piece'); await choose(pg, 'Medium painting'); await detail(pg);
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
    await pg.click('#mine'); await pg.click('#my-places [data-place=luxury]'); await pg.getByRole('button', { name:'Start again' }).click(); await at(pg, 'piece'); assert.equal(await pg.evaluate(() => __totehm_materialize().mode), 'luxury');
    assert.equal(await live(pg).locator('[aria-pressed=true]:visible').count(), 0);
    await done(app, 'E · molette, retour, rechargement et une nouvelle place : le brouillon tient, et ne s’efface que sur demande');
  },
  /* F — Refus et pannes : jamais de faux succès, jamais d'attente sans fin, jamais une réponse perdue */
  async F(size) {
    let answer = { error:'paper_required' }, rows = [];
    const app = await open(size, { rows, rpc:{ totehmization_submit_v3:b => typeof answer === 'function' ? answer(b) : answer } }), { pg } = app;
    await pg.goto(space + '/luxury'); await luxury(app, { house:'Gucci', name:'night' });
    const said = async words => { await pg.waitForFunction(() => !document.getElementById('tz').hasAttribute('aria-busy')); await live(pg).getByText(words).locator('visible=true').first().waitFor(); assert.equal((await pg.evaluate(() => __totehm_materialize().step)) !== 'out', true); };
    await send(pg); await said(/Paper/);
    for (const [error, words] of [['active_request', /request/i], ['box_unavailable', /available box/i], ['rate_limited', /./]]) {
      if (await pg.evaluate(() => __totehm_materialize().step) !== 'review') break;
      answer = { error }; await send(pg); await said(words);
    }
    assert.equal(rows.length, 0);
    await done(app, 'F · un refus du serveur reste un refus, écrit à l’écran');
    const lost = await open(size, { rows:[], network:(url, req, log) => url.pathname.endsWith('/totehmization_submit_v3') ? (lost.rows.unshift({ id:'req-9', kind:'luxury', status:'deposit', deposit_cents:5000, budget_cents:50000, creation_name:'0.lost', brief:JSON.parse(req.postData()).p_brief }), { status:504, contentType:'application/json', body:'{"message":"timeout"}' }) : null });
    await lost.pg.goto(space + '/luxury'); await luxury(lost, { name:'lost' }); await send(lost.pg); await at(lost.pg, 'out');
    lost.log.errors = lost.log.errors.filter(e => !/504/.test(e));
    await done(lost, 'F · réponse perdue après enregistrement : la demande est retrouvée, pas renvoyée');
    const down = await open(size, { network:url => url.pathname.includes('/storage/v1/object/creation-originals') ? { status:500, contentType:'application/json', body:'{"message":"down"}' } : null });
    await down.pg.goto(space + '/luxury'); await luxury(down, { name:'photo' }); await send(down.pg);
    await live(down.pg).getByText(/photo/i).locator('visible=true').last().waitFor(); await down.pg.waitForFunction(() => { const b = [...document.querySelectorAll('.tzv:not([inert]) .cta')].find(b => b.textContent === 'Totehmize'); return b && !b.disabled; });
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
    await live(pg).locator('[data-slot=support] input:not([capture])').setInputFiles(PHOTO); await live(pg).locator('[data-slot=support] img:visible').waitFor(); await next(pg); await at(pg, 'direction'); await choose(pg, 'Portrait'); await next(pg); await at(pg, 'element');
    await pg.click('#art-login'); await pg.waitForURL(/www\.totehm\.com\/auth/);
    assert.equal(ask.get('client'), 'space'); assert.equal(ask.get('return'), '/luxury');
    await pg.goto(space + '/luxury#sso=' + code + '&state=' + ask.get('state')); await at(pg, 'element');
    await pg.locator('#conn-bar.is-in').waitFor({ state:'attached' }); await element(app); await pg.click('#art-back'); await at(pg, 'direction'); await pg.click('#art-back'); await at(pg, 'photo'); await live(pg).locator('[data-slot=support] img:visible').waitFor();
    assert(!pg.url().includes('sso='));
    await done(app, 'G · la connexion ramène à la même question, réponses et photo gardées');
  }
};
Object.assign(suites, {
  /* P — le TOTEHM Paper ferme le parcours : il se découvre sur totehm.com, se vend sur higher.boutique, et la demande attend, entière, au retour */
  async P(size) {
    const pay = 'https://www.totehm.com/paper?for=', shop = 'https://www.higher.boutique/paper', stripe = 'https://checkout.stripe.com/c/pay/cs_test_fixture', rows = [];
    const sale = { amount:50000, currency:'eur', left:771, primary_open:true, resale_open:false, consent_version:'paper-immediate-access-2026-12-12', consent_text:'I request immediate access to the digital content and acknowledge that I lose my right of withdrawal once access begins.' };
    let mine = false;
    const right = () => ({ owned:mine, edition_id:mine ? 'ed-FIXTURE' : null, edition_no:mine ? 11 : null, stoner:mine, totehmize:mine, art_experiences:mine, primary_open:true });
    const app = await open(size, { rows, ecosystem:true, rpc:{ paper_status:right }, functions:{ 'higher-checkout':b => b.quote ? sale : { url:stripe }, 'sso-mint':{} }, network:url => url.href === stripe ? { contentType:'text/html', body:'<h1>Stripe</h1>' } : null }), { pg } = app;
    const keys = () => live(pg).locator('.cta:visible,.quiet:visible').allTextContents(), known = state => live(pg).locator('[data-due=' + state + ']:visible').waitFor();
    /* Un membre qui revient du Paper n'est jamais traité en visiteur, même le temps que sa session se relise. */
    await pg.addInitScript(() => new MutationObserver(() => { if (document.querySelector('.tzv:not([inert]) [data-due=guest]')) sessionStorage.setItem('vu-visiteur', '1'); }).observe(document, { subtree:true, childList:true, attributes:true, attributeFilter:['data-due'] }));
    await walk(app, 'luxury'); await field(pg, 'place').fill('Lisbon'); await next(pg); await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill('amber'); await live(pg).getByText('0.amber is available.').waitFor();
    await next(pg); await at(pg, 'review'); const link = live(pg).getByRole('link', { name:'Discover the TOTEHM Paper' }); await link.waitFor();
    assert.deepEqual(await keys(), ['Discover the TOTEHM Paper'], 'sans Paper, une seule suite : le découvrir');
    assert.deepEqual(await live(pg).locator('a[href*="/paper"]:visible').evaluateAll(all => all.map(a => a.href)), [pay + 'luxury', pay + 'luxury']);
    await live(pg).locator('.due:visible').scrollIntoViewIfNeeded(); await pg.waitForFunction(() => { const s = [...document.querySelectorAll('.tzv:not([inert]) .due .paper-sheet')].find(e => e.getClientRects().length); return getComputedStyle(s).opacity === '1' && !s.getAnimations().length; }); await steady(app, 'le Paper au bout du parcours'); await app.shot('paper_1_recapitulatif');
    await link.click(); await pg.waitForURL(pay + 'luxury'); await pg.getByRole('heading', { name:'TOTEHM Paper' }).waitFor(); await pg.getByText('€500').first().waitFor(); await app.shot('paper_2_page');
    await pg.locator('#return').click(); await at(pg, 'review'); await live(pg).locator('.tz-slot', { hasText:'0.amber' }).waitFor(); await live(pg).locator('.tz-review-image').first().waitFor();
    /* Acheté dans un autre onglet : au retour, le droit se relit sans recharger la page. */
    await known('missing'); assert.deepEqual(await keys(), ['Discover the TOTEHM Paper']); mine = true; await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); assert.deepEqual(await keys(), ['Totehmize']);
    /* Acheté dans cet onglet : la page du Paper, la vente, Stripe, puis la touche qui rend le membre à sa demande. */
    mine = false; await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await link.click(); await pg.waitForURL(pay + 'luxury'); await pg.getByRole('link', { name:'Get my TOTEHM Paper' }).click(); await pg.waitForURL(shop + '?for=luxury');
    await pg.getByRole('checkbox').check(); await pg.getByRole('button', { name:'Continue to checkout' }).click(); await pg.waitForURL(stripe); mine = true; await pg.goto(shop + '?payment=success'); await pg.getByText('Your Paper № 11').waitFor(); await app.shot('paper_3_achete');
    await pg.getByRole('link', { name:'Back to my request' }).click(); await pg.waitForURL(space + '/luxury'); await at(pg, 'review'); await live(pg).locator('.tz-slot', { hasText:'0.amber' }).waitFor(); await live(pg).locator('.tz-review-image').first().waitFor();
    await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); assert.deepEqual(await keys(), ['Totehmize']);
    assert.equal(await pg.evaluate(() => sessionStorage.getItem('vu-visiteur')), null, 'un membre ne lit jamais « Connect »');
    await send(pg); await at(pg, 'out'); assert.equal(app.sent().length, 1); assert.equal(app.sent()[0].p_brief.name, 'amber');
    await done(app, 'P · le Paper au bout du parcours, sa page sur totehm.com, sa vente sur higher.boutique, la demande intacte au retour');
    const guest = await open(size, { session:false, ecosystem:true }); await walk(guest, 'artwork', 'element');
    await guest.pg.evaluate(() => sessionStorage.setItem('totehm-request', JSON.stringify({ id:'11111111-1111-4111-8111-111111111111', at:Date.now(), owner:null, kind:'artwork', steps:{ artwork:'review' }, data:{ artwork:{ format:'Medium painting', direction:'Minimal', budget:'1500', artist_choice:'studio', place:'Lisbon', signature:'amber' } }, source:{} })));
    await guest.pg.reload(); await at(guest.pg, 'review');
    await live(guest.pg).getByText('Connect to send your request.').waitFor(); assert.deepEqual(await live(guest.pg).locator('.cta:visible,.quiet:visible').allTextContents(), ['Discover the TOTEHM Paper', 'Connect and totehmize']);
    await done(guest, 'P · un visiteur voit le Paper, puis se connecte');
    const mute = await open(size, { network:url => url.pathname.endsWith('/paper_status') ? { status:500, contentType:'application/json', body:'{"message":"down"}' } : null }); await mute.pg.addInitScript(() => { if (!sessionStorage.getItem('totehm-request')) sessionStorage.setItem('totehm-request', JSON.stringify({ id:'11111111-1111-4111-8111-111111111111', at:Date.now(), owner:null, kind:'artwork', steps:{ artwork:'review' }, data:{ artwork:{ format:'Medium painting' } }, source:{} })); });
    await mute.pg.goto(space + '/artwork'); await at(mute.pg, 'review'); await live(mute.pg).getByText('Your TOTEHM Paper could not be checked. Try again.').waitFor(); assert.deepEqual(await live(mute.pg).locator('.cta:visible').allTextContents(), ['Totehmize']);
    mute.log.errors = mute.log.errors.filter(e => !/500/.test(e)); await done(mute, 'P · droit illisible : la page le dit, sans rien affirmer');
  },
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
  /* L — Les Spots et les médias : ceux de la box, ceux du reste du TOTEHM, une photo neuve ; tout part avec la demande */
  async L(size) {
    const box = [{ id:'m1', kind:'media', bucket:'element-media', path:USER.id + '/m-1.jpg', txt:'Courtyard', at:'2026-11-02' }], spots = [{ id:'s1', habit:'Run before sunrise', path:USER.id + '/s-1.jpg', txt:'Lisbon', at:'2026-12-10' }];
    const media = [{ id:'m2', kind:'h', ref:'x', path:USER.id + '/m-2.jpg', mime:'image/jpeg', name:'Nebula', created_at:'2026-10-10T10:00:00Z' }, { id:'v2', kind:'h', ref:'x', path:USER.id + '/v.mp4', mime:'video/mp4', name:'Film', created_at:'2026-10-11T10:00:00Z' }];
    let full = false, lent = false, n = 0;
    const octets = readFileSync(REFERENCE), seen = [];
    const app = await open(size, { network:async (url, req) => { if (lent && url.host === 'esm.sh') await new Promise(r => setTimeout(r, 900)); const lu = req.method() === 'GET' && /\/storage\/v1\/object\/.*(element-media|moments)\//.test(url.pathname); if (lu) seen.push(url.pathname); return lu ? { status:200, contentType:'image/webp', body:octets } : null; },
      rpc:{ my_box_shots:() => box.slice(0, full ? 1 : 12), my_spot_shots:spots, element_media_list:() => ({ ok:true, items:media }),
        element_media_add:b => { const id = 'new' + ++n; box.unshift({ id, kind:'media', bucket:'element-media', path:b.p_path, txt:b.p_name || '', at:'2026-12-25' }); return { ok:true, id }; } } }), { pg } = app;
    app.boxShots = () => box;
    const shot = id => pg.locator(`#art-picked [data-shot="${id}"]`), pris = () => pg.locator('#art-picked .lien[aria-pressed=true]').evaluateAll(b => b.map(e => e.dataset.shot).sort());
    await pg.goto(space + '/artwork'); await at(pg, 'piece'); await choose(pg, 'Medium painting'); await next(pg); await at(pg, 'direction'); await choose(pg, 'Dreamlike'); await next(pg); await element(app); assert.equal(await pg.locator('#art-picked [data-shot]:visible').count(), 0, 'Simple : la box, rien d’autre'); await detail(pg);
    await shot('m1').waitFor(); await shot('s1').waitFor(); await shot('m2').waitFor(); assert.equal(await shot('v2').count(), 0, 'une vidéo ne se lie pas à une œuvre');
    assert.deepEqual(await pris(), [], 'rien n’est lié sans un geste');
    await pg.locator('#art-picked [data-word]').first().click();
    for (const id of ['m1', 's1', 'm2']) await shot(id).click();
    await pg.locator('#art-picked .lien-add input').setInputFiles(PHOTO); await shot('new1').waitFor(); assert.deepEqual(await pris(), ['m1', 'm2', 'new1', 's1']);
    await pg.locator('[data-lien-note]', { hasText:/^$/ }).waitFor({ state:'attached' }); await shot('new1').click(); await shot('new1').click(); await pg.locator('[data-lien-note]', { hasText:'also saved in this box' }).waitFor();
    await pg.waitForFunction(() => [...document.querySelectorAll('#art-picked .lien img')].filter(i => i.naturalWidth > 0).length >= 3); await steady(app, 'liens'); await app.shot('artwork_liens');
    await pg.waitForTimeout(500); lent = true; await pg.reload(); await at(pg, 'element'); await shot('s1').waitFor();   // le membre est reconnu bien après la page
    lent = false; await shot('m2').waitFor(); await shot('m1').waitFor(); await pg.waitForTimeout(300); assert.deepEqual(await pris(), ['m1', 'm2', 'new1', 's1'], 'le brouillon garde les liens');
    await next(pg); await at(pg, 'taste'); await next(pg); await at(pg, 'artist'); await choose(pg, 'local'); await field(pg, 'place').fill('Lisbon'); await next(pg); await at(pg, 'place'); await next(pg); await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill('links'); await live(pg).getByText('0.links is available.').waitFor();
    await next(pg); await at(pg, 'review'); await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); assert.equal(await live(pg).locator('[data-slot=element]:visible .bp-image').count(), 4, 'le récapitulatif montre les quatre photos'); await app.shot('artwork_liens_recap');
    full = true; await send(pg); await live(pg).locator('[data-alert]', { hasText:'Too many photos' }).waitFor(); await at(pg, 'element'); assert.equal(app.sent().length, 0, 'jamais une demande sans ses photos');
    full = false; await pg.evaluate(() => 0); for (const step of ['taste', 'artist', 'place', 'name', 'review']) { await next(pg); await at(pg, step); }
    await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); await send(pg); await at(pg, 'out');
    const p = app.sent()[0], ajouts = app.log.rpc.filter(c => c.name === 'element_media_add').map(c => c.body);
    assert.deepEqual([...p.p_brief.shots].sort(), ['m1', 'new1', 'new2', 'new3'], 'les quatre partent, tous lisibles par le serveur'); assert.equal(p.p_brief.pick.length, 1);
    assert.deepEqual(ajouts.map(a => [a.p_kind, a.p_ref, a.p_name]), [['v', vision.id, null], ['v', vision.id, 'Spot · Lisbon · 10 Dec 2026'], ['v', vision.id, 'Nebula']]); assert(ajouts.every(a => a.p_path.startsWith(USER.id + '/m-')));
    await pg.locator('#sent-requests').click(); await pg.locator('#my-cards .tcf').click(); await pg.locator('.ask summary').click(); await pg.locator('.ask [data-linked] .bp-image').nth(3).waitFor(); await pg.locator('.ask .etui .nm', { hasText:vision.text }).waitFor(); await app.shot('artwork_liens_demande');
    await done(app, 'L · Spots, médias et photo neuve : liés, gardés, montrés, envoyés');
  },
  /* N — Vision → Artworks, Story → Luxury, Grind → Streetwear : le TOTEHM explique la totehmisation */
  async N(size) {
    const app = await open(size, { rpc:{ totehmization_redeem:b => b.p_token.startsWith('a') ? { kind:'story', ref:story.id } : { kind:'habit', ref:'Run before sunrise' } } }), { pg } = app, mode = () => pg.evaluate(() => __totehm_materialize().mode);
    for (const [path, want, text, words] of [['/luxury?wear=vision:' + vision.id, 'artwork', vision.text, 'It becomes an artwork.'], ['/artwork?request=aaaaaaaa-1111-4111-8111-111111111111', 'luxury', story.text, 'It becomes a luxury piece.']]) {
      await pg.goto(space + path); await live(pg).locator('[data-alert]', { hasText:words }).waitFor(); assert.equal(await mode(), want); assert(!/wear=|request=/.test(pg.url()), pg.url());
      await pg.locator('#art-picked .dc-bx .nm', { hasText:text }).waitFor({ state:'attached' }); await oubli(pg);
    }
    await pg.goto(space + '/artwork?request=bbbbbbbb-1111-4111-8111-111111111111'); const lien = pg.getByRole('link', { name:'Take this box to higher.boutique' }); await lien.waitFor();
    assert.equal(await lien.getAttribute('href'), 'https://www.higher.boutique/streetwear?wear=habit%3ARun%20before%20sunrise');
    await oubli(pg); await pg.goto(space + '/artwork'); await at(pg, 'piece'); await choose(pg, 'Street-art mural'); await next(pg); await at(pg, 'direction'); await choose(pg, 'Abstract'); await next(pg); await at(pg, 'element');
    await live(pg).getByText('My Vision is abstract and dreamlike. It becomes an artwork.').waitFor(); /* Artworks ne lit que My Vision, Luxury que My Story : au doigt comme au clavier, aucune autre vue ne s'ouvre. */
    const views = () => pg.locator('#art-views').evaluate(v => [...v.querySelectorAll('[data-bv-view],#bv-grind-toggle,#tz-totem')].filter(b => b.checkVisibility({ opacityProperty:true, visibilityProperty:true })).map(b => b.dataset.bvView || b.id));
    assert.deepEqual(await views(), ['tz-totem']); await pg.locator('#tz-totem').focus(); await pg.keyboard.press('Enter');
    await pg.locator('#art-elements [data-tz-kind=vision]').first().waitFor(); await pg.waitForTimeout(900);
    assert.deepEqual(await views(), ['visions']); assert.equal(await pg.evaluate(() => document.activeElement.dataset.bvView), 'visions', 'le clavier suit'); assert.equal(await pg.locator('#art-elements [data-tz-kind]:not([data-tz-kind=vision])').count(), 0); await steady(app, 'My Vision seule'); await app.shot('artwork_une_vue');
    await walk(app, 'luxury', 'element'); await live(pg).getByText('My Story is what made you. It becomes a luxury piece.').waitFor(); await pg.locator('#tz-totem').click(); await pg.locator('#art-elements [data-tz-kind=story]').first().waitFor(); await pg.waitForTimeout(900);
    assert.deepEqual(await views(), ['stories']); assert.equal(await pg.locator('#art-elements [data-tz-kind]:not([data-tz-kind=story])').count(), 0); await app.shot('luxury_une_vue');
    await pg.locator('#art-elements [data-tz-kind]').first().click(); assert.equal(await pg.locator('#art-title').innerText(), 'Your Story');
    await done(app, 'N · chaque mode ne lit que sa vue ; un lien mène à la sienne');
  },
  /* W — Une box s'écrit dans le parcours, sans passer par le TOTEHM : gardée, reprise à la connexion, créée une seule fois, à l'envoi */
  /* X · la faisabilité : ce qui ne tient pas se dit sur place, avec la touche qui le règle ; ce qui ferme la porte ferme la suite. */
  async X(size) {
    /* Le navigateur date parfois la première image d'avant le geste : la pièce ne passe jamais sous zéro. */
    const early = pg => pg.addInitScript(() => { const frame = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => frame(now => f(now - 60)); });
    const date = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), long = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' });
    const reach = pg => live(pg).locator('[data-reach]:visible'), fix = async (pg, name) => { await reach(pg).getByRole('button', { name, exact:true }).click(); assert.equal(await live(pg).locator('[data-alert]').textContent(), '', 'réglé, l’avertissement se retire'); };
    const stop = async (pg, step, words) => { await reach(pg).getByText(words).waitFor(); await next(pg); await at(pg, step); await live(pg).locator('[data-alert]', { hasText:'One detail to settle first.' }).waitFor(); };
    const sizes = pg => live(pg).locator('[data-size]:visible').evaluateAll(all => all.map(i => i.value)), write = async (pg, all) => { for (const [k, v] of Object.entries(all)) await live(pg).locator(`[data-size=${k}]:visible`).fill(v); await live(pg).locator('[data-size=d]:visible').blur(); };
    { const app = await open(size), { pg } = app; await pg.goto(space + '/artwork'); await at(pg, 'piece'); await choose(pg, 'Large painting'); await detail(pg);
      await write(pg, { h:'400', w:'300' }); await stop(pg, 'piece', 'Paintings are made up to 300 × 200 cm, so they can travel.'); await steady(app, 'trop grand'); await app.shot('possible_1');
      await fix(pg, 'Make it 266.5 × 200 cm'); assert.deepEqual(await sizes(pg), ['266.5', '200', '']); await reach(pg).getByText('As large as a painting is made here.').waitFor();
      /* Le doigt et les flèches s'arrêtent d'eux-mêmes au possible. */
      await live(pg).locator('.size-grip:visible').focus(); for (let i = 0; i < 6; i++) await pg.keyboard.press('Shift+ArrowUp'); assert.deepEqual(await sizes(pg), ['300', '200', ''], 'la peinture s’arrête à 300 × 200');
      await write(pg, { h:'250', w:'350' }); await fix(pg, 'Make it a mural'); assert.equal(await live(pg).locator('[data-tiles=format] .is-on').getAttribute('data-value'), 'Street-art mural'); assert.deepEqual(await sizes(pg), ['250', '350', '']); assert.equal(await live(pg).locator('[data-reach] p:visible').innerText(), 'The wall must be yours, or its owner must agree.', 'un mural : le mur, et rien d’autre');
      await write(pg, { h:'2600' }); await stop(pg, 'piece', 'Murals go up to 20 × 10 m.'); await write(pg, { h:'250' });
      await choose(pg, 'Medium painting'); await write(pg, { h:'100', w:'80', d:'30' }); await stop(pg, 'piece', 'Keep it under 10 cm deep.'); await fix(pg, 'Make it 100 × 80 × 10 cm'); await next(pg); await at(pg, 'direction'); await choose(pg, 'Minimal'); await next(pg); await element(app); await next(pg); await at(pg, 'taste');
      /* Le matériau et sa technique, puis la date. */
      const topic = async key => { const b = live(pg).locator(`[data-topic=${key}]:visible`); await pg.waitForTimeout(560); if (await b.getAttribute('aria-expanded') !== 'true') await b.click(); };
      await topic('technique'); await choose(pg, 'Watercolour'); await topic('surface'); await choose(pg, 'Metal'); await stop(pg, 'taste', 'Watercolour does not hold on metal.'); await app.shot('possible_2');
      await fix(pg, 'Choose Acrylic'); await topic('surface'); await choose(pg, 'Canvas');
      await topic('date'); await field(pg, 'date').fill(date(3)); await stop(pg, 'taste', 'The work itself takes about two weeks.'); await fix(pg, 'Choose ' + long(date(14))); assert.equal(await field(pg, 'date').inputValue(), date(14));
      await reach(pg).getByText('your date is a wish.').waitFor(); await steady(app, 'date'); await app.shot('possible_3'); await next(pg); await at(pg, 'artist');
      await choose(pg, 'local'); await field(pg, 'place').fill('Paris'); await pg.waitForTimeout(900); await next(pg); await at(pg, 'place'); assert.equal(await live(pg).getByText(/indoors|outdoors/i).count(), 0, 'le budget ne demande plus où vit l’œuvre'); await app.shot('possible_4');
      await next(pg); await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill('reach'); await live(pg).getByText('0.reach is available.').waitFor(); await next(pg); await at(pg, 'review'); await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor();
      const kept = await live(pg).locator('[data-within]:visible').innerText(); assert.match(kept, /your date is a wish/); await live(pg).locator('.freedom:visible', { hasText:'you receive another proposal. You approve the quote before work begins.' }).scrollIntoViewIfNeeded(); await app.shot('possible_5');
      await send(pg); await at(pg, 'out'); const b = app.sent()[0].p_brief; assert.deepEqual([b.dimensions, b.medium, b.technique], ['H 100 × W 80 × D 10 cm', 'Canvas', 'Acrylic']); assert.match(b.brief, new RegExp('Needed by: ' + long(date(14))));
      await done(app, 'X · Artworks : taille, matière et date, chacune réglée d’une touche'); }
    { const app = await open(size), { pg } = app; await pg.goto(space + '/artwork'); await at(pg, 'piece'); await choose(pg, 'Sculpture'); await next(pg); await at(pg, 'direction'); await choose(pg, 'Minimal'); await next(pg); await element(app); await next(pg); await at(pg, 'taste'); await detail(pg);
      await live(pg).locator('[data-topic=technique]:visible').click(); await choose(pg, 'Cast'); await pg.waitForTimeout(560); await choose(pg, 'Stone'); await stop(pg, 'taste', 'Stone is carved.'); await fix(pg, 'Choose Carved'); await next(pg); await at(pg, 'artist');
      await done(app, 'X · Sculpture : la pierre se taille'); }
    { const app = await open(size), { pg } = app; await early(pg); await walk(app, 'luxury', 'photo'); await live(pg).locator('[data-slot=support] input:not([capture])').setInputFiles(PHOTO); await live(pg).locator('[data-slot=support] img:visible').waitFor(); await detail(pg);
      await live(pg).locator('[data-topic=size]:visible').click(); await write(pg, { h:'300', w:'250' }); await stop(pg, 'photo', 'A piece of this size? Check the numbers.'); await fix(pg, 'Leave its size open'); assert.deepEqual(await sizes(pg), ['', '', '']);
      await live(pg).locator('[data-topic=condition]:visible').click(); await choose(pg, 'Damaged'); await reach(pg).getByText('Paint covers, it does not repair.').waitFor(); await steady(app, 'abîmée'); await next(pg); await at(pg, 'direction');
      await done(app, 'X · Luxury : une erreur de frappe s’arrête, une pièce abîmée se dit'); }
  },
  async W(size) {
    const NEW = '99999999-9999-4999-8999-999999999999';
    const world = (view, more = {}) => {
      const made = [], add = b => { made.push({ id:NEW, text:b.p_text, is:[] }); return NEW; };
      return { made, rpc:{ paper_status:{ owned:true, totehmize:true }, my_totehm:() => ({ ...totehm, [view]:[...made, ...totehm[view]] }), vision_create:add, story_create:add,
        vision_rename:b => { made.find(x => x.id === b.p_id).text = b.p_text; return null; }, my_box_matter:() => ({ text:made[0]?.text || '', matter:{} }), ...more } };
    };
    const calls = (app, name) => app.log.rpc.filter(c => c.name === name).map(c => c.body);
    const finish = async (app, luxe, name) => {
      const { pg } = app; await next(pg); await at(pg, 'taste'); await next(pg); await at(pg, 'artist'); await field(pg, 'place').fill('Lisbon'); await next(pg);
      if (!luxe) { await at(pg, 'place'); await next(pg); } await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill(name); await live(pg).getByText(`0.${name} is available.`).waitFor(); await next(pg); await at(pg, 'review');
    };
    for (const kind of ['artwork', 'luxury']) {
      const luxe = kind === 'luxury', view = luxe ? 'stories' : 'visions', words = luxe ? 'I left the bank with one suitcase' : 'A sea that glows when nobody looks', w = world(view);
      let down = 1;
      const app = await open(size, { session:false, rpc:w.rpc, network:url => url.pathname.endsWith('/rpc/totehmization_submit_v3') && down-- > 0 ? { status:500, contentType:'application/json', body:'{"message":"down"}' } : null }), { pg } = app;
      await walk(app, kind, 'element'); await pg.locator('#art-login').waitFor(); await steady(app, 'feuille vierge'); await app.shot(kind + '_ecrire_1');
      await next(pg).catch(() => {}); await at(pg, 'element');
      await pg.locator('#art-blank').click(); assert.equal(await pg.evaluate(() => document.activeElement.tagName), 'TEXTAREA', 'un toucher et l’on écrit');
      await next(pg); await at(pg, 'element'); await live(pg).locator('[data-alert]', { hasText:'Write a few words first.' }).waitFor();
      await pg.locator('#art-picked textarea').click(); await pg.keyboard.type(words + '  ', { delay:8 }); await pg.keyboard.press('Enter');
      assert.equal(await pg.locator('#art-picked textarea').inputValue(), words); assert.equal(await pg.locator('#art-title').innerText(), luxe ? 'Your Story' : 'Your Vision');
      await live(pg).getByText('It stays here until you send.').waitFor(); assert.equal(await live(pg).locator('[data-lien]').count(), 0); await steady(app, 'box écrite'); await app.shot(kind + '_ecrire_2');
      await finish(app, luxe, 'words'); await live(pg).getByText('Connect to send your request.').waitFor(); assert((await live(pg).locator('[data-slot=element]:visible').innerText()).includes(words)); await app.shot(kind + '_ecrire_3');
      await pg.waitForTimeout(400); await pg.reload(); await at(pg, 'review'); await live(pg).locator('[data-slot=element]:visible .nm', { hasText:words }).waitFor();
      /* Le membre se connecte : ses mots l'attendent, rien n'est encore créé. */
      await pg.evaluate(u => localStorage.setItem('sb-abujjbkbbiumxrokozph-auth-token', JSON.stringify({ access_token:'test-at', refresh_token:'test-rt', token_type:'bearer', expires_in:3600, expires_at:Math.floor(Date.now() / 1000) + 3600, user:u })), USER);
      await pg.reload(); await at(pg, 'review'); await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); await live(pg).locator('[data-slot=element]:visible .nm', { hasText:words }).waitFor();
      assert.equal(w.made.length, 0, 'rien dans le TOTEHM avant l’envoi');
      await send(pg); await live(pg).locator('[data-alert],[data-note],.tz-note', { hasText:'Your request was not recorded. Try again.' }).first().waitFor();
      await send(pg); await at(pg, 'out');
      assert.deepEqual(calls(app, luxe ? 'story_create' : 'vision_create'), [{ p_text:words }], 'une seule box, malgré l’envoi repris'); assert.equal(calls(app, luxe ? 'vision_create' : 'story_create').length, 0);
      const p = app.sent().at(-1); assert.equal(p.p_box_kind, luxe ? 'story' : 'vision'); assert.equal(p.p_box_ref, NEW); assert.deepEqual(p.p_brief.pick, []);
      app.log.errors = app.log.errors.filter(e => !/500/.test(e)); await done(app, 'W · ' + kind + ' : une box écrite dans le parcours part avec la demande, une seule fois');
    }
    /* Les mots d'une box déjà là : c'est elle. */
    { const w = world('visions'), app = await open(size, { rpc:w.rpc }), { pg } = app; await walk(app, 'artwork', 'element'); await pg.locator('#art-blank').click(); await pg.keyboard.type(vision.text); await finish(app, false, 'same');
      await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); await send(pg); await at(pg, 'out'); assert.equal(w.made.length, 0); assert.equal(app.sent()[0].p_box_ref, vision.id); await done(app, 'W · les mots d’une box existante la reprennent'); }
    /* Une photo ajoutée crée la box ; retouchée ensuite, elle est renommée, jamais doublée. */
    { const media = [], w = world('visions', { my_spot_shots:[], element_media_list:() => ({ ok:true, items:media }), my_box_shots:() => media, element_media_add:b => { media.push({ id:'m1', kind:'media', bucket:'element-media', path:b.p_path, txt:'', at:'2026-12-26' }); return { ok:true, id:'m1' }; } });
      const app = await open(size, { rpc:w.rpc }), { pg } = app; await walk(app, 'artwork', 'element'); await pg.locator('#art-blank').click(); await detail(pg);
      const file = live(pg).locator('.lien-add input'); await file.setInputFiles(REFERENCE); await live(pg).getByText('Write a few words first, then add your photo.').waitFor();
      await pg.locator('#art-picked textarea').fill('A garden above the clouds'); await file.setInputFiles(REFERENCE); await live(pg).locator('.lien[data-shot=m1][aria-pressed=true]').waitFor(); await live(pg).getByText('It is now in My Vision in your TOTEHM, private.').waitFor(); await steady(app, 'photo dans la box écrite'); await app.shot('artwork_ecrire_photo');
      await pg.locator('#art-picked textarea').fill('A garden far above the clouds'); await finish(app, false, 'garden'); await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); await send(pg); await at(pg, 'out');
      assert.equal(w.made.length, 1); assert.equal(w.made[0].text, 'A garden far above the clouds'); assert.equal(calls(app, 'element_media_add')[0].p_ref, NEW); assert.equal(app.sent()[0].p_box_ref, NEW); assert.deepEqual(app.sent()[0].p_brief.shots, ['m1']);
      await done(app, 'W · une photo crée la box, une retouche la renomme'); }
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
  /* T — la taille : c'est l'objet qui grandit, sous le doigt, au clavier ou au chiffre ; ou elle reste ouverte */
  async T(size) {
    const app = await open(size), { pg } = app, sizer = pg.locator('.sizer:visible'), grip = pg.locator('.size-grip:visible');
    const said = () => sizer.locator('[data-size]').evaluateAll(all => all.map(i => i.value));
    const corner = () => grip.evaluate(g => [parseFloat(g.style.left), parseFloat(g.style.top)]);
    const calme = async () => { let a = await corner(); for (;;) { await pg.waitForTimeout(90); const b = await corner(); if (a.join() === b.join()) return b; a = b; } };
    const pull = async (dx, dy) => { await sizer.scrollIntoViewIfNeeded(); await calme(); const b = await grip.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
      await pg.mouse.move(x, y); await pg.mouse.down(); for (let i = 1; i <= 6; i++) await pg.mouse.move(x + dx * i / 6, y + dy * i / 6);
      const c = await grip.boundingBox(); await pg.mouse.up(); return [c.x - b.x, c.y - b.y]; };
    const on = () => live(pg).locator('[data-tiles=format] .is-on').getAttribute('data-value');
    await pg.goto(space + '/materialize'); await begin(pg, 'artwork'); await at(pg, 'piece'); await choose(pg, 'Small painting'); await detail(pg);
    await sizer.waitFor(); const petit = await calme(); assert.deepEqual(await said(), ['', '', ''], 'rien n’est dit tant qu’on n’y touche pas');
    const moved = await pull(18, -16); assert(Math.abs(moved[0] - 18) < 3 && Math.abs(moved[1] + 16) < 3, 'le coin suit le doigt ' + moved);
    const [h, w] = (await said()).map(Number); assert(h > 40 && w > 50, 'l’objet a grandi ' + [h, w]); assert.equal(await on(), 'Medium painting', 'la peinture change de nom en grandissant');
    await steady(app, 'taille'); await app.shot('taille_oeuvre');
    await sizer.locator('[data-size=h]').fill('180'); await sizer.locator('[data-size=w]').fill('150'); await sizer.locator('[data-size=w]').blur();
    assert.equal(await on(), 'Large painting'); const grand = await calme(); assert(grand[0] > petit[0] + 8 && grand[1] < petit[1], 'le chiffre écrit fait grandir l’objet');
    await grip.focus(); await pg.keyboard.press('ArrowUp'); await pg.keyboard.press('ArrowLeft'); assert.deepEqual(await said(), ['181', '149', '']); assert.equal(await pg.evaluate(() => __totehm_materialize().step), 'piece', 'les flèches tirent l’objet, pas la page');
    await pg.reload(); await at(pg, 'piece'); await sizer.waitFor(); assert.deepEqual(await said(), ['181', '149', ''], 'la taille survit au rechargement');
    await choose(pg, 'Sculpture'); assert.deepEqual(await said(), ['', '', ''], 'la taille d’une peinture n’est pas celle d’une sculpture');
    await calme(); await pull(10, -20); const [sh, sw] = (await said()).map(Number); assert(sh > 70 && Math.abs(sh / sw - 70 / 34) < .12, 'un objet garde ses proportions ' + [sh, sw]);
    await sizer.getByRole('button', { name:'Leave its size open' }).click(); assert.deepEqual(await said(), ['', '', '']); assert.equal(await sizer.getByRole('button', { name:'Leave its size open' }).isVisible(), false);
    await next(pg); await at(pg, 'direction');
    await begin(pg, 'luxury'); await at(pg, 'piece'); await choose(pg, 'Hermès'); await choose(pg, 'Trunk'); await next(pg); await at(pg, 'photo');
    await live(pg).locator('[data-topic=size]').click(); await sizer.waitFor(); assert.match(await sizer.locator('.size-view').getAttribute('aria-label'), /^Trunk next to a person/); await pull(14, -8);
    assert((await said())[0] > 55); assert.match(await live(pg).locator('[data-topic=size] b').innerText(), /^\d+ × \d+$/); await steady(app, 'taille de la malle'); await app.shot('taille_malle');
    await done(app, 'T · l’objet grandit sous le doigt, au clavier et au chiffre ; sa taille peut rester ouverte');
  },
  /* V — La ville, rien que la ville : tapée au doigt, elle ouvre la suite. Le pays se trouve seul ; une ville inconnue ne bloque rien */
  async V(size) {
    for (const [kind, typed, city, country, after] of [['artwork', 'lisbon', 'Lisbon', 'Portugal', 'place'], ['luxury', 'Montreal', 'Montréal', 'Canada', 'name'], ['artwork', 'Saint-Loup-des-Bois', 'Saint-Loup-des-Bois', 'To confirm', 'place'], ['luxury', 'Paris, Texas', 'Paris', 'Texas', 'name']]) {
      const app = await open(size), { pg } = app;
      await walk(app, kind, 'artist'); await detail(pg); await choose(pg, 'local'); await next(pg); await at(pg, 'artist'); await live(pg).locator('[data-alert]', { hasText:/city/i }).waitFor();
      await field(pg, 'place').click(); await pg.keyboard.type(typed, { delay:15 }); assert.equal(await field(pg, 'place').inputValue(), typed, 'la ville s’écrit');
      /* La phrase arrive, le champ reprend le nom exact : la touche ne se dérobe jamais. */
      const key = () => live(pg).locator('.tz-advance:visible').evaluate(b => { const v = b.closest('.tzv'); return Math.round(b.getBoundingClientRect().top + v.scrollTop); }), place = await key();
      await steady(app, 'ville'); await pg.waitForTimeout(700); assert.equal(await key(), place, 'la phrase ne déplace pas la suite');
      /* Le cœur ouvre « The same space. », sur la ville écrite, et rend la main où elle était. */
      const heart = live(pg).locator('[data-heart]:visible'), sheet = pg.locator('#same-space'); await heart.click(); await sheet.locator('.verse', { hasText:city }).first().waitFor();
      assert.equal(await sheet.locator('#same-art svg').count(), 1); assert.equal(await sheet.evaluate(d => d.scrollWidth <= d.clientWidth), true); await pg.keyboard.press('Escape'); await sheet.waitFor({ state:'hidden' });
      assert.equal(await heart.evaluate(b => b === document.activeElement), true); await at(pg, 'artist'); await next(pg); await at(pg, after);
      if (after === 'place') { await next(pg); await at(pg, 'name'); }
      await live(pg).locator('[name=signature]:visible').fill('near'); await live(pg).getByText('0.near is available.').waitFor(); await next(pg); await at(pg, 'review');
      await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor(); await send(pg); await at(pg, 'out');
      const { p_brief:b } = app.sent()[0]; assert.deepEqual([b.artist_choice, b.city, b.country], ['local', city, country]);
      await done(app, 'V · ' + kind + ' : « ' + typed + ' » suffit, le dossier dit ' + city + ', ' + country);
    }
  },
  /* Q — L'appel d'offres : le récapitulatif dit à qui la demande part et ce qui s'y lit, une touche la retient. Fermé côté serveur, ou l'artiste nommé, il n'en dit rien */
  async Q(size) {
    for (const [kind, who, how, sends, ready] of [['artwork', 'every gallery in Lisbon', /then create your piece or propose one they already have\./, true, true], ['luxury', 'every tattoo studio in Lisbon', /then propose their hand and their price\./, false, true], ['luxury', 'every tattoo studio in Lisbon', null, false, false]]) {
      const app = await open(size, { rpc:{ gallery_ready:ready } }), { pg } = app, call = live(pg).locator('[data-call]:visible');
      await walk(app, kind, 'artist'); await field(pg, 'place').fill('Lisbon'); await next(pg); if (kind === 'artwork') { await at(pg, 'place'); await next(pg); }
      await at(pg, 'name'); await live(pg).locator('[name=signature]:visible').fill('call'); await live(pg).getByText('0.call is available.').waitFor(); await next(pg); await at(pg, 'review');
      await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor();
      if (!ready) { assert(app.log.rpc.some(c => c.name === 'gallery_ready')); assert.equal(await call.count(), 0, 'le chemin fermé ne se promet pas'); }
      else {
        await call.getByRole('heading', { name:'Sent to ' + who }).waitFor(); assert.match(await call.locator('p').innerText(), how); assert.match(await call.locator('p').innerText(), /^They read your words, your photos, your city and your budget,[\s\S]+They never read your name\.$/);
        const ask = call.getByRole('switch', { name:'Ask them' }); assert.equal(await ask.getAttribute('aria-checked'), 'true'); await steady(app, 'appel ' + kind); await call.scrollIntoViewIfNeeded(); await app.shot('appel_' + kind);
        if (!sends) { const whole = await pg.evaluate(() => document.querySelector('.is-detailed') !== null); await ask.click(); assert.deepEqual([await ask.getAttribute('aria-checked'), await pg.evaluate(() => document.querySelector('.is-detailed') !== null)], ['false', whole], 'cette touche ne change que l’appel'); }
      }
      await send(pg); await at(pg, 'out');
      assert.equal(app.sent()[0].p_brief.call, sends ? true : undefined);
      await pg.locator('#sent-say', { hasText:'It leaves for ' + (sends ? who : 'the atelier') + ' with its deposit, €' + (kind === 'artwork' ? 150 : 50) + '. The deposit comes off the final price.' }).waitFor();
      await done(app, 'Q · ' + kind + (sends ? ' : la demande part à ' + who : ready ? ' : retenue d’une touche' : ' : chemin fermé, rien ne s’affiche'));
    }
    const app = await open(size, { rpc:{ gallery_ready:true } }), { pg } = app;
    await walk(app, 'artwork', 'artist'); await detail(pg); await choose(pg, 'known'); await field(pg, 'artist').fill('Emmanuelle Levesque'); await field(pg, 'place').fill('Lisbon'); await next(pg); await at(pg, 'place'); await next(pg); await at(pg, 'name');
    await live(pg).locator('[name=signature]:visible').fill('known'); await live(pg).getByText('0.known is available.').waitFor(); await next(pg); await at(pg, 'review'); await live(pg).getByText('Your TOTEHM Paper opens this request.').waitFor();
    assert.equal(await live(pg).locator('[data-call]:visible').count(), 0); await send(pg); await at(pg, 'out'); assert.equal(app.sent()[0].p_brief.call, undefined); await done(app, 'Q · un artiste nommé : la demande va à lui, à personne d’autre');
  },
  /* R — My TOTEHM Cards : devis, paiement, annulation, et l'encadré retourné à la main */
  async R(size) {
    const quote = { artistic_cents:100000, support_cents:20000, total_cents:120000, terms:'Six weeks.' }, seen = [];
    let url = 'https://evil.example/pay';
    const rows = [{ id:'q1', kind:'artwork', status:'quoted', artist:'Emmanuelle Levesque', budget_cents:120000, due_cents:120000, creation_name:'0.paris', brief:{ format:'Sculpture', artist_choice:'known' }, quote }];
    const app = await open(size, { rows, rpc:{ totehmization_action:b => { seen.push(b); rows[0].status = b.p_action === 'accept_quote' ? 'customer_accepted' : b.p_action === 'cancel' ? 'cancelled' : rows[0].status; return rows[0]; } },
      functions:{ 'totehmization-checkout':b => b.action === 'status' ? { enabled:true } : { url } }, network:u => u.host === 'checkout.stripe.com' ? { status:200, contentType:'text/html', body:'<h1>Stripe test</h1>' } : null }), { pg } = app;
    await pg.goto(space + '/materialize');
    const hi = await pg.locator('#hi').boundingBox(), y = hi.y + hi.height / 2;
    await pg.mouse.move(hi.x + 30, y); await pg.mouse.down(); for (let i = 1; i <= 14; i++) await pg.mouse.move(hi.x + 30 + i * hi.width / 15, y); await pg.mouse.up();
    await pg.locator('#art-requests[open]').waitFor(); await pg.click('#art-requests [data-close]'); await pg.waitForFunction(() => __totehm_materialize().face === 0 && !__totehm_materialize().turning);
    await pg.click('#mine'); await pg.locator('#my-cards .tcf.is-due', { hasText:'Quote ready' }).click(); await pg.getByText('€1,200.00').first().waitFor(); await pg.getByRole('button', { name:'Accept this quote' }).click();
    await pg.getByRole('button', { name:'Pay €1,200.00' }).click(); await pg.locator('.ask [data-said]', { hasText:'Checkout is unavailable' }).waitFor();
    assert.deepEqual(seen[0], { p_id:'q1', p_action:'accept_quote', p_details:{ quote } }); assert.equal(new URL(pg.url()).host, 'www.totehm.space', 'jamais ailleurs que chez Stripe');
    url = 'https://checkout.stripe.com/c/pay/cs_test'; await pg.getByRole('button', { name:'Pay €1,200.00' }).click(); await pg.waitForURL(/checkout\.stripe\.com/);
    await pg.goto(space + '/artwork?requests=1&request_payment=cancelled'); await pg.locator('#art-status', { hasText:'Payment cancelled.' }).waitFor(); await pg.locator('#my-cards .tcf').click();
    pg.once('dialog', d => d.dismiss()); await pg.getByRole('button', { name:'Cancel request' }).click(); assert.equal(seen.length, 1, 'annuler demande confirmation');
    pg.once('dialog', d => d.accept()); await pg.getByRole('button', { name:'Cancel request' }).click(); await pg.locator('.ask .stage', { hasText:'Cancelled' }).waitFor(); await fermer(pg); await pg.locator('#art-closed summary').click(); await pg.locator('#art-closed .tcf', { hasText:'Cancelled' }).waitFor(); assert(!await pg.locator('#my-cards').isVisible(), 'une demande close passe derrière');
    await done(app, 'R · devis accepté, paiement chez Stripe seulement, annulation confirmée, verso de l’encadré');
  }
});
const failed = [];
try {
  for (const [name, sizes] of Object.entries({ A:SIZES, B:SIZES, M:[[390, 844]], C:SIZES, K:[[320, 568], [390, 844], [768, 1024], [1366, 768]], D:[[320, 568], [390, 844], [1366, 768]], E:[[390, 844], [1366, 768]], F:[[390, 844]], G:[[390, 844]], Q:[[320, 568], [390, 844], [1366, 768]], P:[[320, 568], [390, 844], [1366, 768]], H:[[390, 844]], L:[[320, 568], [390, 844], [1366, 768]], N:[[320, 568], [390, 844], [1366, 768]], T:[[320, 568], [390, 844], [1366, 768]], S:[[390, 844]], V:[[320, 568], [390, 844]], W:[[320, 568], [390, 844], [1366, 768]], X:[[320, 568], [390, 844], [1366, 768]], R:[[390, 844], [1366, 768]] })) {
    if (only && !only.includes(name)) continue;
    await Promise.all(sizes.map(size => suites[name](size).catch(error => { failed.push(name + size[0]); console.log(`FAIL ${name} ${size[0]}px : ${String(error?.stack || error).slice(0, 900)}`); })));
  }
} finally { await browser.close(); }
if (failed.length) { console.log('FAIL', failed.join(' ')); process.exit(1); }
