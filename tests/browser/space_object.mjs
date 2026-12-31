// totehm.space, le mode Object : d'un objet que l'on possède à sa TOTEHM Card, avec ou sans le TOTEHM Paper. Photos, films, voix,
// intention, musique, nom, certification ; ce qui se refuse, ce qui se perd en route, ce qui revient après la connexion.
// LANCER : node space_object.mjs [dossier de captures | -] [parcours|voix|box|visiteur|fermée|perdue|refus|modes]
import assert from 'node:assert/strict';
import { launch, page, USER } from './harness.mjs';

const space = 'https://www.totehm.space', out = process.argv[2] === '-' ? '' : process.argv[2], only = process.argv[3];
const PHOTO = new URL('../../space/assets/materialize/before.webp', import.meta.url).pathname;
const SECOND = new URL('../../space/assets/materialize/nebula.webp', import.meta.url).pathname;
const story = { id:'11111222-3333-4444-8555-666667777777', text:'My grandfather wore it the day he left Lisbon', is:['love'] };
const said = { id:'22222222-3333-4444-8555-666667777777', text:'Voice · 0:07', is:['focus'] };
const vision = { id:'77777777-7777-4777-8777-777777777777', text:'My daughter carries it to her first exhibition', is:['express'] };
const totehm = { signed_in:true, habits:[], objectives:[], objs:{}, repulsions:[], stories:[story, said], visions:[vision] };
const TRACK = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC', OTHER = 'https://youtu.be/dQw4w9WgXcQ';
const browser = await launch();

/* Un vrai film court, filmé sur un canevas : il porte, comme celui d'un téléphone, le lieu où il a été tourné. */
const FILM = await (async () => {
  const pg = await browser.newPage(); await pg.goto('about:blank');
  const bytes = await pg.evaluate(async () => { const c = document.createElement('canvas'); c.width = 240; c.height = 320; const x = c.getContext('2d'), r = new MediaRecorder(c.captureStream(20), { mimeType:'video/webm' }), parts = [];
    r.ondataavailable = e => parts.push(e.data); const end = new Promise(ok => r.onstop = ok); r.start(); for (let i = 0; i < 12; i++) { x.fillStyle = `rgb(${i * 20},60,120)`; x.fillRect(0, 0, 240, 320); await new Promise(ok => setTimeout(ok, 40)); } r.stop(); await end;
    return [...new Uint8Array(await new Blob(parts).arrayBuffer())]; });
  await pg.close(); return { name:'clip.webm', mimeType:'video/webm', buffer:Buffer.concat([Buffer.from(bytes), Buffer.from('+38.7223-009.1393+012.000/')]) };
})();

async function open([width, height] = [390, 844], { rpc = {}, paper = true, session = true, network = null, taken = [], ...rest } = {}) {
  const cards = [], app = await page(browser, { dir:'space', origin:space, session, totehmPaper:paper, viewport:{ width, height }, hasTouch:width < 800, deviceScaleFactor:width < 800 ? 2 : 1, network, tables:{ profiles:[{ pseudo:'wah' }] }, ...rest,
    rpc:{ sso_epoch:1, my_totehm:totehm, my_box_shots:[], my_boutique_board:{ luxury:[] }, my_box_matter:null, totehmization_mine:[], story_create:'made-story', vision_create:'made-vision', intentions_set:null,
      name_available:b => !taken.includes(b.candidate), intention_sounds:{ love:{ kind:'Silence no sound', url:TRACK } },
      element_media_list:b => ({ ok:true, items:b.p_ref === said.id ? [{ id:'m1', kind:'w', ref:said.id, path:USER.id + '/w/voice.weba', mime:'audio/webm', name:'Voice · 0:07', created_at:'2026-12-30T10:00:00Z' }] : [] }),
      totehm_card_mine:() => ({ paper, cards }),
      totehm_card_save:({ p_card:c }) => { const card = { id:'c' + (cards.length + 1), kind:'object', ...c, name:'0.' + c.name, owner:'wah', media:c.media.map(m => ({ ...m, type:/\.(webm|mp4|mov)$/.test(m.path) ? 'video' : 'image' })), paper }; cards.push(card); return card; },
      totehm_card_certify:({ p_id }) => { const card = cards.find(c => c.id === p_id); card.certified = { at:'2026-12-31T10:00:00Z', sealed_at:'2026-12-31T10:00:00Z', paper_no:7, seal:'a'.repeat(64) }; return card; }, ...rpc } });
  /* Ce qui part vraiment : le type, la taille, et le lieu si le fichier le dit encore. */
  await app.ctx.addInitScript(() => { window.__files = []; const real = window.fetch; window.fetch = (url, init) => { if (init?.body instanceof FormData) for (const v of init.body.values()) if (v instanceof Blob) window.__files.push(v.text().then(t => ({ type:v.type, size:v.size, place:t.match(/[+-]\d\d\.\d{4}[+-]\d{3}\.\d{4}/)?.[0] || '' }))); return real(url, init); }; });
  app.pg.setDefaultTimeout(6000); app.w = width; app.cards = cards;
  app.saves = () => app.log.rpc.filter(c => c.name === 'totehm_card_save').map(c => c.body.p_card);
  app.calls = name => app.log.rpc.filter(c => c.name === name).length;
  app.files = () => app.pg.evaluate(() => Promise.all(window.__files));
  app.shot = async name => { if (out) { await app.pg.waitForTimeout(700); await app.pg.screenshot({ path:`${out}/object_${name}_${width}.png` }); } };
  return app;
}
const live = pg => pg.locator('.tzv:not([inert])'), mine = pg => live(pg).locator('[data-order=object]');
const at = (pg, step) => pg.waitForFunction(s => __totehm_materialize().step === s && !document.getElementById('tz-roll').getAnimations().some(a => a.playState === 'running'), step);
const next = pg => live(pg).locator('.tz-advance:visible').click();
const choose = (pg, value) => live(pg).locator(`[data-value="${value}"]:visible`).click();
const field = (pg, key) => live(pg).locator(`[data-key=${key}]:visible`);
const alert = (pg, words) => live(pg).locator('[data-alert]', { hasText:words }).waitFor();
const detail = pg => live(pg).locator('.soin:not(.side):visible').click();
const gallery = pg => mine(pg).locator('.snap input:not([capture])'), adds = pg => mine(pg).locator('.lien-add input');
const shown = (pg, n) => pg.waitForFunction(n => document.querySelectorAll('.tzv:not([inert]) [data-order=object] [data-media]').length === n, n);
const colour = pg => mine(pg).locator('.tcf').evaluate(e => getComputedStyle(e).getPropertyValue('--int').trim());
/* À chaque étape : rien ne déborde, l'encadré n'a pas bougé, et Quantico reste dans le TOTEHM, ses boxes et le nom gravé. */
const frames = new WeakMap();
async function steady(app, where) {
  const m = await app.pg.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect(), v = document.querySelector('.tzv:not([inert])'), hi = r('#hi');
    return { x:document.documentElement.scrollWidth - innerWidth, vx:v.scrollWidth - v.clientWidth, hi:[hi.x, hi.y, hi.width, hi.height].map(Math.round), under:v.getBoundingClientRect().top >= hi.bottom - 1,
      wide:[...v.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width && !e.closest('.ill,svg,.lien-rang>*,.tcf') && (b.left < -1 || b.right > innerWidth + 1); }).map(e => e.className || e.tagName),
      face:[...v.querySelectorAll('*')].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !e.closest('.dc-bx,.plate,.tcf,.nom,.voix,.sfv,.tdiv-root,.slot-art') && /quantico|mono/i.test(getComputedStyle(e).fontFamily)).map(e => e.className || e.tagName) };
  });
  assert(m.x <= 0 && m.vx <= 0 && !m.wide.length && !m.face.length && m.under, `${app.w}px ${where} ${JSON.stringify(m)}`);
  if (!frames.has(app)) frames.set(app, m.hi); assert.deepEqual(m.hi, frames.get(app), `${app.w}px ${where} : l'encadré reste en place`);
}
async function begin(app, { what = 'Watch', path = '/object' } = {}) { const { pg } = app; await pg.goto(space + path); await at(pg, 'piece'); await choose(pg, what); await next(pg); await at(pg, 'photo'); }
async function snap(app) { const { pg } = app; await gallery(pg).setInputFiles(PHOTO); await mine(pg).locator('.snap img').waitFor(); }
/* De l'étape de l'intention jusqu'au récapitulatif, sans rien ajouter. */
async function finish(app, intention) { const { pg } = app; await at(pg, 'direction'); if (intention) await choose(pg, intention); await next(pg); await at(pg, 'taste'); await next(pg); await at(pg, 'artist'); await next(pg); await at(pg, 'name'); await mine(pg).getByText(/ is available\./).waitFor(); await next(pg); await at(pg, 'review'); }
const make = pg => mine(pg).getByRole('button', { name:'Make its TOTEHM Card' }).click();
const done = async (app, message) => { assert.deepEqual(app.log.errors, [], message); console.log(`PASS ${app.w}px : ${message}`); await app.ctx.close(); };

const suites = {
  /* Avec le Paper : trois images, une Story du TOTEHM, sa musique, une certification. */
  async parcours(size) {
    const app = await open(size), { pg } = app;
    await pg.goto(space + '/materialize'); await pg.locator('#conn-bar.is-in').waitFor(); await pg.click('#mode [data-m=Object]'); assert.equal(await pg.locator('#mode').getAttribute('aria-label'), 'Object. Change mode');
    await pg.click('#begin'); await at(pg, 'piece'); assert.equal(new URL(pg.url()).pathname, '/object'); await steady(app, 'objet'); await next(pg); await alert(pg, 'Choose your object.');
    await choose(pg, 'Bag'); await field(pg, 'title').fill('The Lisbon bag'); await app.shot('1_piece'); await next(pg); await at(pg, 'photo');
    await next(pg); await alert(pg, 'Show it. One photo is enough.'); await snap(app); await adds(pg).setInputFiles([SECOND]); await shown(pg, 2); await adds(pg).setInputFiles([FILM]); await shown(pg, 3); await steady(app, 'photos et film');
    await detail(pg); await field(pg, 'caption').fill('The day it came back'); assert(!await mine(pg).locator('[data-first]').isVisible(), 'un film n’est jamais la première image'); await app.shot('2_photo');
    await mine(pg).locator('[data-media]').nth(1).click(); await mine(pg).locator('[data-first]').click(); await mine(pg).locator('[data-media]').nth(1).click(); await mine(pg).locator('[data-first]').click(); await detail(pg);
    await next(pg); await at(pg, 'element'); assert(!await live(pg).locator('[data-next]').isVisible(), 'pas de suite sans box ni voix'); await steady(app, 'box');
    await pg.locator('#tz-totem').click(); const boxes = pg.locator('#art-elements [data-tz-kind]'); await boxes.first().waitFor(); assert.deepEqual(await boxes.evaluateAll(b => [...new Set(b.map(e => e.dataset.tzKind))]), ['story']);
    await boxes.first().click(); await pg.locator('#art-picked .dc-bx .nm', { hasText:story.text }).waitFor(); assert(!await pg.locator('#art-side').isVisible(), 'la box choisie dit déjà Story'); await app.shot('3_element');
    /* L'intention et la musique viennent du TOTEHM ; la carte prend la couleur sous les yeux. */
    await next(pg); await at(pg, 'direction'); assert.equal(await mine(pg).locator('[data-value=love]').getAttribute('aria-pressed'), 'true'); assert.equal(await field(pg, 'music').inputValue(), TRACK); assert.equal(await field(pg, 'track').inputValue(), 'Silence no sound');
    await pg.waitForFunction(() => /639922|99, 153, 34/.test(getComputedStyle(document.querySelector('.tzv:not([inert]) .tcf')).getPropertyValue('--int')));
    const love = await colour(pg); await choose(pg, 'focus'); await pg.waitForTimeout(650); assert.notEqual(await colour(pg), love); assert.equal(await field(pg, 'music').inputValue(), '', 'Focus n’a pas de musique dans ce TOTEHM');
    await field(pg, 'music').fill('https://example.com/a'); await next(pg); await alert(pg, 'Paste a link from Spotify, YouTube or SoundCloud.'); await choose(pg, 'love'); await field(pg, 'music').fill(OTHER); await field(pg, 'track').fill('A song'); await field(pg, 'by').fill('Someone'); await steady(app, 'intention'); await app.shot('4_direction');
    await next(pg); await at(pg, 'taste'); await field(pg, 'maker').fill('Hermès'); await field(pg, 'year').fill('1974'); await detail(pg); await field(pg, 'number').fill('AB-1974-0042'); await steady(app, 'l’objet, exactement'); await detail(pg);
    await next(pg); await at(pg, 'artist'); await mine(pg).getByRole('heading', { name:'Where has it been?' }).waitFor(); await field(pg, 'place').fill('Lisbon'); await steady(app, 'son lieu');
    await next(pg); await at(pg, 'name'); await mine(pg).getByText('0.the-lisbon-bag is available.').waitFor(); await mine(pg).getByText('It opens its Card: totehm.space/0.the-lisbon-bag').waitFor(); await steady(app, 'nom'); await app.shot('7_name');
    await next(pg); await at(pg, 'review'); await mine(pg).getByText('Your TOTEHM Paper certifies it: who tells this Story, and when.').waitFor(); await steady(app, 'sa Card'); await app.shot('8_review');
    /* La carte composée s'ouvre comme tout le monde l'ouvrira : l'intention, la Story, ses autres images, ce qu'elle est. */
    await mine(pg).locator('.tcf').click(); await pg.waitForFunction(() => window.TCARD?.state()); const card = await pg.evaluate(() => TCARD.state()); assert.deepEqual([card.name, card.slides], ['0.the-lisbon-bag', ['int', 'box', 'med', 'med', 'med', 'id']]); await pg.keyboard.press('Escape'); await pg.waitForFunction(() => !TCARD.state());
    assert.equal(await mine(pg).locator('[data-value="Only me"]').getAttribute('aria-pressed'), 'true', 'privée, tant qu’on ne dit rien'); assert(!await mine(pg).locator('[data-oui=exhibitions]').isVisible());
    await choose(pg, 'Anyone with its name'); await mine(pg).locator('[data-oui=exhibitions]').click(); await mine(pg).locator('[data-oui=mine]').click();
    await mine(pg).getByRole('button', { name:'Make its TOTEHM Card' }).evaluate(b => { b.click(); b.click(); }); await at(pg, 'out'); await pg.locator('#sent-title', { hasText:'Its TOTEHM Card is certified.' }).waitFor(); assert.equal(await pg.locator('#sent-say').textContent(), 'Anyone with its name opens it, on Decode.', 'sa box existait : rien à dire d’elle'); await steady(app, 'faite'); await app.shot('9_out');
    assert.equal(app.saves().length, 1, 'une seule Card malgré deux touchers'); assert.equal(app.calls('totehm_card_certify'), 1); const c = app.saves()[0], own = new RegExp('^' + USER.id + '/[0-9a-f-]{36}\\.');
    assert.deepEqual({ ...c, media:c.media.length }, { name:'the-lisbon-bag', title:'The Lisbon bag', intention:'love', view:'story', box_ref:story.id, words:story.text, voice:null, music:{ url:c.music.url, title:'A song', artist:'Someone' }, media:3, facts:{ what:'Bag', maker:'Hermès', year:'1974', number:'AB-1974-0042', place:'Lisbon' }, shown:true, exhibitions:true });
    assert(c.music.url.includes('dQw4w9WgXcQ') && c.media.every(m => own.test(m.path)) && /\.jpg$/.test(c.media[0].path) && /\.webm$/.test(c.media[2].path), JSON.stringify(c.media)); assert.equal(c.media[2].text, 'The day it came back');
    const files = await app.files(); assert.deepEqual(files.map(f => f.type), ['image/jpeg', 'image/jpeg', 'video/webm']); assert.equal(files[2].place, '+00.0000-000.0000', 'le film ne dit plus où il a été tourné');
    assert.deepEqual(app.log.upload.map(u => u.path.split('/')[0]), ['totehm-cards', 'totehm-cards', 'totehm-cards']);
    await pg.reload(); await pg.waitForFunction(() => typeof __totehm_materialize === 'function' && __totehm_materialize().requests); assert.equal(await pg.evaluate(() => /lisbon/i.test(sessionStorage.getItem('totehm-request') || '')), false, 'la Card faite, son brouillon s’efface'); assert.equal(app.saves().length, 1);
    await done(app, 'Object, de l’objet à sa Card certifiée : photos, film, Story, intention, musique, nom');
  },
  /* Sans Paper : dite au lieu d'être écrite, un film refusé, un nom déjà pris. */
  async voix(size) {
    const app = await open(size, { paper:false, taken:['0.my-watch'] }), { pg } = app; await begin(app); await snap(app); await adds(pg).setInputFiles([FILM]); await shown(pg, 2);
    await mine(pg).locator('[data-photo-note]', { hasText:'Films come with the TOTEHM Paper.' }).waitFor(); assert.equal(await mine(pg).locator('[data-photo-note] a').getAttribute('href'), 'https://www.totehm.com/paper?for=object'); await next(pg); await alert(pg, 'Remove the film, or continue with your TOTEHM Paper.'); await mine(pg).locator('[data-remove]').click();
    await next(pg); await at(pg, 'element'); await pg.locator('#art-side').click(); await live(pg).getByRole('heading', { name:'Begin with its Vision' }).waitFor(); await pg.locator('[data-voix=dire]').click(); await pg.locator('.voix.is-rec .voix-d', { hasText:'0:01' }).waitFor(); await app.shot('voix'); await pg.locator('[data-voix=fin]').click(); await pg.locator('[data-voix=joue]').waitFor();
    await pg.locator('[data-voix=joue]').click(); await pg.locator('.voix.is-joue').waitFor(); await steady(app, 'sa voix'); await next(pg); await at(pg, 'direction'); assert.equal(await mine(pg).locator('.tile.is-on').count(), 0); await next(pg); await alert(pg, 'Choose its intention.'); await finish(app, 'enrich');
    assert.equal(await live(pg).locator('.tz-review-name, [data-slot=name]').first().innerText().then(t => t.includes('0.my-watch2')).catch(() => true), true); await mine(pg).getByText(/The signed TOTEHM Paper adds the TOTEHM Certification: who tells this Vision, and when\./).waitFor(); assert(!await mine(pg).locator('[data-oui=mine]').isVisible(), 'rien à certifier sans Paper');
    await make(pg); await at(pg, 'out'); await pg.locator('#sent-title', { hasText:'Its TOTEHM Card is made.' }).waitFor(); const c = app.saves()[0]; assert.deepEqual([c.name, c.view, c.words, c.box_ref, c.intention, c.shown], ['my-watch2', 'vision', null, null, 'enrich', false]); assert.match(c.voice.path, new RegExp('^' + USER.id + '/[0-9a-f-]{36}\\.(m4a|weba|webm|ogg)$')); assert(Number(c.voice.seconds) >= 1);
    assert.equal(app.calls('totehm_card_certify'), 0); assert.match((await app.files())[1].type, /^audio\//); await done(app, 'sans Paper : sa Vision dite de vive voix, le film refusé avant l’envoi, un nom libre proposé');
  },
  /* La box choisie apporte sa voix : la Card en garde une copie, la box garde la sienne. */
  async box(size) {
    const app = await open(size, { network:url => url.pathname.startsWith('/storage/v1/object/element-media/') ? { status:200, contentType:'audio/webm', body:Buffer.alloc(3000, 1) } : null }), { pg } = app; await begin(app); await snap(app); await next(pg); await at(pg, 'element'); await pg.locator('#tz-totem').click();
    await pg.locator(`#art-elements [data-tz-ref="${said.id}"]`).click(); await pg.locator('#art-voix .voix-d', { hasText:'0:07' }).waitFor(); await next(pg); await at(pg, 'direction'); assert.equal(await mine(pg).locator('.tile.is-on').getAttribute('data-value'), 'focus'); await finish(app); await make(pg); await at(pg, 'out');
    const c = app.saves()[0]; assert.deepEqual([c.words, c.box_ref, c.voice.seconds], [null, said.id, '7']); assert(c.voice.path.startsWith(USER.id + '/') && !c.voice.path.endsWith('voice.weba')); assert(!app.log.upload.some(u => u.method === 'DELETE'), 'la voix de la box reste dans la box'); await done(app, 'une Story dite dans le TOTEHM garde sa voix sur la Card');
  },
  /* Un visiteur compose tout, se connecte, retrouve tout. */
  async visiteur(size) {
    const app = await open(size, { session:false, network:url => url.hostname === 'www.totehm.com' ? { status:200, contentType:'text/html', body:'com' } : null }), { pg } = app; await begin(app, { what:'Jewel' }); await snap(app); await next(pg); await at(pg, 'element'); await pg.locator('#art-blank').click(); await pg.locator('#art-picked textarea').fill('She wore it every Sunday.');
    await pg.locator('[data-voix=dire]').click(); await pg.locator('.voix.is-rec .voix-d', { hasText:'0:01' }).waitFor(); await next(pg); await finish(app, 'love'); await mine(pg).getByText('Connect to make your Card. Your answers stay here.').waitFor(); await pg.waitForTimeout(400);
    await mine(pg).getByRole('button', { name:'Connect and make its Card' }).click(); await pg.waitForURL(u => u.hostname === 'www.totehm.com' && u.pathname === '/auth'); assert.equal(new URL(pg.url()).searchParams.get('return'), '/object'); assert.equal(app.saves().length, 0); assert.equal(app.log.upload.length, 0, 'rien ne part avant la connexion');
    await app.ctx.addInitScript(u => { if (location.hostname === 'www.totehm.space') localStorage.setItem('sb-abujjbkbbiumxrokozph-auth-token', JSON.stringify({ access_token:'test-at', refresh_token:'test-rt', token_type:'bearer', expires_in:3600, expires_at:Math.floor(Date.now() / 1000) + 3600, user:u })); }, USER);
    await pg.goto(space + '/object'); await at(pg, 'review'); await mine(pg).locator('.tcf img').waitFor(); await mine(pg).getByText('Your TOTEHM Paper certifies it: who tells this Story, and when.').waitFor(); await make(pg); await at(pg, 'out'); assert.equal(await pg.locator('#sent-say').textContent(), 'Only you see it. Its Story joined your TOTEHM, private.');
    const c = app.saves()[0]; assert.deepEqual([c.name, c.intention, c.words, c.box_ref, c.facts.what], ['my-jewel', 'love', 'She wore it every Sunday.', 'made-story', 'Jewel']); assert(c.voice?.path && c.media.length === 1); assert.equal(app.calls('totehm_card_certify'), 0, 'rien n’est certifié sans sa parole'); await done(app, 'un visiteur compose, se connecte et retrouve sa photo, sa voix et ses mots');
  },
  /* La base des Cards n'est pas encore ouverte : la page le dit, rien ne part. */
  async fermée(size) {
    const shut = url => /\/rpc\/totehm_card/.test(url.pathname) ? { status:404, contentType:'application/json', body:'{"code":"PGRST202","message":"no function"}' } : null, app = await open(size, { network:shut }), { pg } = app; await begin(app); await snap(app); await next(pg); await at(pg, 'element'); await pg.locator('#art-blank').click(); await pg.locator('#art-picked textarea').fill('Ten years of early trains.'); await next(pg); await finish(app, 'flow');
    await mine(pg).getByText('TOTEHM Cards open soon. Your answers stay here.').waitFor(); assert(!await mine(pg).locator('button[type=submit]').isVisible()); assert.equal(app.log.upload.length, 0); app.log.errors = app.log.errors.filter(e => !/404/.test(e)); await done(app, 'base fermée : la page le dit, rien ne part, les réponses restent');
  },
  /* Le serveur a fait la Card, sa réponse s'est perdue : on relit avant de parler, on ne la refait pas. */
  async perdue(size) {
    let cut = true; const app = await open(size, { paper:false, network:(url, req, log) => { if (cut && url.pathname.endsWith('/rpc/totehm_card_save')) { cut = false; const c = JSON.parse(req.postData()).p_card; log.rpc.push({ name:'totehm_card_save', body:{ p_card:c } }); app.cards.push({ id:'kept', kind:'object', ...c, name:'0.' + c.name, media:c.media.map(m => ({ ...m, type:'image' })) }); return { status:502, contentType:'text/plain', body:'' }; } return null; } }), { pg } = app;
    await begin(app); await snap(app); await next(pg); await at(pg, 'element'); await pg.locator('#art-blank').click(); await pg.locator('#art-picked textarea').fill('Ten years of early trains.'); await next(pg); await finish(app, 'flow'); await make(pg); await at(pg, 'out'); assert.equal(app.saves().length, 1, 'une seule fois'); app.log.errors = app.log.errors.filter(e => !/502/.test(e)); await done(app, 'réponse perdue : la Card relue dans mes Cards, jamais refaite');
  },
  /* Un refus du serveur ramène à la question qui le règle, et rien n'est annoncé. */
  async refus(size) {
    let error = 'name_taken'; const app = await open(size, { paper:false, rpc:{ totehm_card_save:() => ({ error }) } }), { pg } = app; await begin(app); await snap(app); await next(pg); await at(pg, 'element'); await pg.locator('#art-blank').click(); await pg.locator('#art-picked textarea').fill('Ten years of early trains.'); await next(pg); await finish(app, 'flow');
    await make(pg); await at(pg, 'name'); await alert(pg, 'This name is already taken.'); await next(pg); await at(pg, 'review'); error = 'full'; await make(pg); await mine(pg).getByText('Your Cards are full. Remove one, then try again.').waitFor(); await at(pg, 'review'); assert.equal(app.log.upload.length, 1, 'la photo ne part qu’une fois'); await done(app, 'un refus du serveur ramène à la bonne question ; la photo ne repart pas');
  },
  /* Trois modes, une touche : chacun garde ses réponses et sa question. */
  async modes(size) {
    const app = await open(size), { pg } = app; await begin(app, { what:'Trophy' }); await snap(app); await pg.click('#mode .k2k', { force:true }); await at(pg, 'piece'); assert.equal(new URL(pg.url()).pathname, '/artwork'); await choose(pg, 'Sculpture'); await pg.click('#mode [data-m=Luxury]'); await at(pg, 'piece'); assert.equal(new URL(pg.url()).pathname, '/luxury');
    await pg.click('#mode [data-m=Object]'); await at(pg, 'photo'); await mine(pg).locator('.snap img').waitFor(); await pg.reload(); await at(pg, 'photo'); await mine(pg).locator('.snap img').waitFor(); await done(app, 'trois modes, une touche : chacun garde ses réponses, même rechargé');
  }
};
const failed = [], SIZES = { parcours:[[320, 568], [390, 844], [768, 1024], [1366, 768]], voix:[[390, 844], [1366, 768]] };
try {
  await Promise.all(Object.keys(suites).filter(name => !only || only === name).flatMap(name => (SIZES[name] || [[390, 844]]).map(size => suites[name](size).catch(error => { failed.push(name + size[0]); console.log(`FAIL ${name} ${size[0]}px : ${String(error?.stack || error).slice(0, 900)}`); }))));
} finally { await browser.close(); }
if (failed.length) { console.log('FAIL', failed.join(' ')); process.exit(1); }
