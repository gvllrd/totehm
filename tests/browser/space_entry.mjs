// L'entrée de totehm.space : la phrase, l'encadré TOTEHM noir, le sélecteur sans défaut, quatre touches ; Decode, Discover, les Cards, la connexion.
// Les deux questionnaires et l'envoi sont dans space_request.mjs.
import assert from 'node:assert/strict';
import { launch, page } from './harness.mjs';

const space = 'https://www.totehm.space', out = process.argv[2];
const browser = await launch();
const record = { found:true, manual:true, public:true, level:'public', stage:'shipped', public_id:'p1', published_at:'2026-12-20T10:00:00Z', view:'visions', text:'Own my time' };
const pieces = { road:{ ...record, name:'0.road', line:'artwork' }, clock:{ ...record, name:'0.clock', line:'luxury' } };
const asked = [], asks = [], visits = [];
const garde = url => { if (url.hostname !== 'www.totehm.com') return null; visits.push(url.pathname); if (url.pathname === '/auth') asks.push(url.searchParams); return { status:200, contentType:'text/html', body:'com' }; };
const rpc = { totehmization_decode: b => { asked.push(b.p_name); return pieces[b.p_name.replace(/^0\./, '')] || { found:false }; } };

async function accueil(viewport) {
  const w = viewport.width, { pg, ctx, log } = await page(browser, { dir:'space', origin:space, session:false, viewport, hasTouch:w < 800, rpc });
  pg.setDefaultTimeout(7000);
  const state = () => pg.evaluate(() => { const { mode, inside, decode, discover, requests } = __totehm_materialize(); return { mode, inside, decode, discover, requests }; });
  const repos = { mode:null, inside:false, decode:false, discover:null, requests:false };
  await pg.goto(space + '/materialize'); await pg.waitForTimeout(500);
  assert.deepEqual(await state(), repos, 'aucun mode choisi d’avance');
  const seen = await pg.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect(), c = s => getComputedStyle(document.querySelector(s)), hi = r('#hi'), e = document.documentElement;
    const keys = [...document.querySelectorAll('#pick button,.dock button')].filter(b => b.checkVisibility());
    return { phrase:document.querySelector('h1').textContent.trim(), police:c('h1').fontFamily.split(',')[0], graisse:c('h1').fontWeight, couleur:c('h1').color, anime:c('h1').animationName,
      centre:Math.abs(hi.x + hi.width / 2 - innerWidth / 2) < 1, sous:r('#pick').top >= hi.bottom && r('h1').bottom <= hi.top, x:e.scrollWidth - innerWidth, touches:keys.map(b => b.innerText.trim().replace(/\s+/g, ' ').toUpperCase()),
      doigt:keys.every(b => { const k = b.getBoundingClientRect(); return k.height >= 44 && k.width >= 44 && k.left >= 0 && k.right <= innerWidth; }),
      separees:keys.every((a, i) => keys.every((b, j) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return i === j || p.right <= q.left + 1 || q.right <= p.left + 1 || p.bottom <= q.top + 1 || q.bottom <= p.top + 1; })) };
  });
  assert.deepEqual(seen, { phrase:'Materialize your TOTEHM', police:'Quantico', graisse:'700', couleur:'rgb(251, 213, 202)', anime:'none', centre:true, sous:true, x:0,
    touches:['ARTWORKS', 'LUXURY', 'DISCOVER', 'DECODE', 'MY REQUESTS', 'NEW REQUEST'], doigt:true, separees:true }, w + 'px ' + JSON.stringify(seen));
  if (out) await pg.screenshot({ path:`${out}/entry_${w}.png` });
  await pg.click('#info'); await pg.locator('#sheet', { hasText:'€300' }).waitFor(); await pg.click('#sheet [data-close]');
  // Les croix sont toutes la touche de Greatness sur totehm.com : 40 px, le même dessin, la même tranche navy.
  const croix = await pg.evaluate(() => ['#discover-room>.in>[data-close]', '#art-requests [data-close]', '#viewer [data-close]', '#sheet [data-close]', '#tz-x', '#fresh'].map(s => {
    const b = document.querySelector(s), svg = b.querySelector('svg'), c = getComputedStyle(svg); return [s, c.stroke, svg.getAttribute('viewBox')]; }));
  for (const [s, trait, vue] of croix) { assert.equal(trait, 'rgb(98, 98, 134)', s); assert.equal(vue, '0 0 16 16', s); }
  console.log(`PASS ${w}px : la phrase, l'encadré et six touches, aucun mode d'avance, une seule touche de fermeture`);

  await pg.click('#decode');
  await pg.waitForFunction(() => document.activeElement?.id === 'name' && !__totehm_materialize().turning);
  assert.equal(await pg.inputValue('#name'), '0.');
  for (const name of ['0.', '0.nobody', '0.timekillerseven']) {
    await pg.fill('#name', name);
    const off = await pg.evaluate(() => { const f = document.getElementById('hi').getBoundingClientRect(), i = document.getElementById('name'), b = i.getBoundingClientRect(), c = getComputedStyle(i), t = document.createElement('canvas').getContext('2d');
      t.font = c.fontSize + ' ' + c.fontFamily; return { axe:Math.abs(b.x + b.width / 2 - f.x - f.width / 2), align:c.textAlign, tient:t.measureText(i.value).width <= b.width + 1 }; });
    assert(off.axe < 1 && off.align === 'center' && off.tient, 'le nom reste au centre de son cadre ' + name + JSON.stringify(off));
  }
  await pg.fill('#name', '0.'); await pg.press('#name', 'Enter'); await pg.locator('#answer', { hasText:/name/i }).waitFor();
  await pg.fill('#name', '0.nobody'); await pg.press('#name', 'Enter'); await pg.locator('#answer', { hasText:'No published piece' }).waitFor();
  for (const [typed, name] of [[' 0.Road ', '0.road'], ['0.clock', '0.clock']]) {
    await pg.fill('#name', typed); await pg.press('#name', 'Enter'); await pg.locator('#cardName', { hasText:name }).waitFor(); await pg.waitForTimeout(1100);
    await pg.click('#dismiss19'); await pg.waitForFunction(() => !document.getElementById('lookup').open); assert((await state()).decode);
  }
  await pg.click('#undecode'); await pg.waitForFunction(() => { const m = __totehm_materialize(); return !m.decode && m.face === 0 && !m.turning; });
  console.log(`PASS ${w}px : Decode retourne l'encadré, trouve une œuvre comme un sac et ouvre leur TOTEHM Card sur place`);

  for (const [k, mode, name] of [['bag', 'luxury', '0.timekiller'], ['art', 'artwork', '0.road']]) {
    await pg.click('#discover'); await pg.locator(`[data-card=${k}]`).click();
    await pg.waitForFunction(() => document.querySelector('.tour.is-near')); await pg.click('.tour-near');
    await pg.locator('#cardName', { hasText:name }).waitFor(); await pg.locator('#lookup .settled27').waitFor();
    if (out && k === 'bag') await pg.screenshot({ path:`${out}/entry_${w}_card.png` });
    if (k === 'bag') { await pg.waitForTimeout(500); await pg.click('#dismiss19'); await pg.locator('.tour').waitFor({ state:'detached' }); assert(await pg.locator('#discover-room[open]').count()); await pg.click('#discover-room>.in>[data-close]'); assert.deepEqual(await state(), repos); continue; }
    for (let i = 0; i < 5; i++) await pg.keyboard.press('ArrowRight');
    await pg.waitForTimeout(450); await pg.click('#lookup .begin27');
    await pg.waitForFunction(m => __totehm_materialize().inside && __totehm_materialize().mode === m, mode); assert.equal(new URL(pg.url()).pathname, '/' + mode);
  }
  await pg.click('#tz-x'); await pg.waitForFunction(() => !__totehm_materialize().inside);
  console.log(`PASS ${w}px : Discover, de la pièce à sa Card ; son dernier chapitre ouvre le bon questionnaire dans la même page`);
  assert.deepEqual(log.errors, []); await ctx.close();
}
async function adresses() {
  const { pg, ctx } = await page(browser, { dir:'space', origin:space, session:false, network:url => url.pathname.endsWith('totehmization_decode') ? { status:503, body:'{}' } : garde(url) });
  pg.setDefaultTimeout(7000);
  const inside = m => pg.waitForFunction(m => typeof __totehm_materialize === 'function' && __totehm_materialize().inside && __totehm_materialize().mode === m, m);
  for (const [path, mode] of [['/luxury?from=materialize', 'luxury'], ['/artwork?from=materialize', 'artwork'], ['/materialize?mode=luxury', 'luxury']]) {
    await pg.goto(space + path); await inside(mode); assert.equal(new URL(pg.url()).pathname, '/' + mode);
    await pg.click('#tz-x'); await pg.waitForFunction(() => !__totehm_materialize().inside); assert.equal(new URL(pg.url()).pathname, '/materialize');
  }
  for (const [path, words] of [['/artwork?requests=1', ''], ['/luxury?paid=1', 'Connect with my TOTEHM'], ['/artwork?requests=1&request_payment=cancelled', 'Connect with my TOTEHM']]) {
    await pg.goto(space + path); await pg.locator('#art-requests[open]').waitFor(); if (words) await pg.locator('#art-status', { hasText:words }).waitFor();
    assert.equal(new URL(pg.url()).pathname, '/materialize');
  }
  await pg.goto(space + '/materialize?piece=timekiller'); await pg.locator('#discover-room[open]').waitFor(); assert(!pg.url().includes('piece='));
  await pg.click('#discover-room>.in>[data-close]'); await pg.click('#decode'); await pg.waitForFunction(() => document.activeElement?.id === 'name'); await pg.fill('#name', '0.road'); await pg.press('#name', 'Enter'); await pg.locator('#answer', { hasText:'Decode is unavailable' }).waitFor();
  console.log('PASS les anciennes adresses, les retours de paiement et ?piece= arrivent au bon endroit ; Decode en panne le dit');
  await pg.goto(space + '/materialize'); await pg.locator('#conn-bar', { hasText:'CONNECT' }).waitFor(); await pg.click('#conn-bar');
  await pg.waitForURL(u => u.hostname === 'www.totehm.com' && u.pathname === '/auth').catch(() => {});
  const auth = asks.at(-1); assert(auth && auth.get('client') === 'space' && auth.get('return') === '/materialize' && !auth.has('prompt'), 'CONNECT part vers totehm.com/auth ' + auth);
  await ctx.close();
}
async function membre(viewport) {
  const m = await page(browser, { dir:'space', origin:space, session:true, viewport, rpc:{ sso_epoch:1 }, tables:{ profiles:[{ pseudo:'Vallerand' }] }, functions:{ 'sso-mint':{ code:'c' } }, network:garde });
  await m.pg.goto(space + '/materialize'); await m.pg.locator('#conn-bar.is-in .mcp-b[data-nom=Vallerand]').waitFor();
  const angle = () => m.pg.evaluate(() => document.querySelector('.mcp').style.transform), avant = await angle();
  await m.pg.waitForTimeout(700); assert.notEqual(await angle(), avant, 'la pièce tourne');
  const libre = await m.pg.evaluate(() => { const b = document.getElementById('conn-bar').getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(document.querySelector('h1')); const t = g.getBoundingClientRect(), e = document.documentElement;
    return { titre:b.right <= t.left || b.bottom <= t.top, x:e.scrollWidth - innerWidth }; });
  assert.deepEqual(libre, { titre:true, x:0 }, viewport.width + 'px ' + JSON.stringify(libre));
  await m.pg.click('#conn-bar'); await m.pg.waitForTimeout(500); assert(visits.includes('/totehm')); assert.deepEqual(m.log.errors, []); await m.ctx.close();
}
try {
  await Promise.all([...[[320, 568], [360, 640], [390, 844], [768, 1024], [1366, 768]].map(([width, height]) => accueil({ width, height })), adresses(),
    ...[[320, 568], [390, 844], [1366, 768]].map(([width, height]) => membre({ width, height }))]);
  console.log('PASS CONNECT mène à totehm.com/auth ; connecté, le TOTEHM tourne en haut à gauche et ramène à totehm.com');
} finally { await browser.close(); }
