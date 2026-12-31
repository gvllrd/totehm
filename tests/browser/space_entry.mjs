// L'entrée de totehm.space, celle de higher.boutique : l'encadré TOTEHM noir, le slogan dessous, une rangée de touches dont UNE pour Artworks · Luxury · Object ;
// le défilement, Decode, Discover, les Cards, la connexion.
// Les questionnaires et l'envoi sont dans space_request.mjs (Artworks, Luxury) et space_object.mjs (Object).
import assert from 'node:assert/strict';
import { launch, page } from './harness.mjs';

const space = 'https://www.totehm.space', out = process.argv[2];
const browser = await launch();
const record = { found:true, manual:true, public:true, level:'public', stage:'shipped', public_id:'p1', published_at:'2026-12-20T10:00:00Z', view:'visions', text:'Own my time' };
const pieces = { road:{ ...record, name:'0.road', line:'artwork' }, clock:{ ...record, name:'0.clock', line:'luxury' },
  blue:{ ...record, name:'0.blue', line:'artwork', owner:'kai', artist:'Ana Prata', title:'Blue hour', technique:'Oil on linen', dimensions:'H 100 × W 80 cm', created_at:'2026-11-02' } };
const asked = [], asks = [], visits = [];
const garde = url => { if (url.hostname !== 'www.totehm.com') return null; visits.push(url.pathname); if (url.pathname === '/auth') asks.push(url.searchParams); return { status:200, contentType:'text/html', body:'com' }; };
const rpc = { totehmization_decode: b => { asked.push(b.p_name); return pieces[b.p_name.replace(/^0\./, '')] || { found:false }; } };

async function accueil(viewport) {
  const w = viewport.width, { pg, ctx, log } = await page(browser, { dir:'space', origin:space, session:false, viewport, hasTouch:w < 800, rpc });
  pg.setDefaultTimeout(7000);
  const state = () => pg.evaluate(() => { const { mode, inside, decode, discover, requests } = __totehm_materialize(); return { mode, inside, decode, discover, requests }; });
  const repos = { mode:'artwork', inside:false, decode:false, discover:null, requests:false };
  await pg.goto(space + '/materialize'); await pg.waitForTimeout(500);
  assert.deepEqual(await state(), repos);
  const seen = await pg.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect(), c = s => getComputedStyle(document.querySelector(s)), hi = r('#hi'), e = document.documentElement;
    const keys = [...document.querySelectorAll('#keys button')].filter(b => b.checkVisibility());
    return { phrase:document.querySelector('h1').textContent.trim(), police:c('h1').fontFamily.split(',')[0], graisse:c('h1').fontWeight, couleur:c('h1').color, anime:c('h1').animationName,
      centre:Math.abs(hi.x + hi.width / 2 - innerWidth / 2) < 1, sous:r('h1').top >= hi.bottom && r('#keys').top >= r('h1').bottom, vide:e.scrollHeight <= innerHeight, noir:c('.hi-front').backgroundImage.includes('43, 43, 49') && c('.mark').stroke, x:e.scrollWidth - innerWidth, touches:keys.map(b => (b.innerText.trim() || b.getAttribute('aria-label')).replace(/\s+/g, ' ').toUpperCase()), rangee:new Set(keys.map(b => { const k = b.getBoundingClientRect(); return Math.round((k.top + k.bottom) / 20); })).size,
      doigt:keys.every(b => { const k = b.getBoundingClientRect(); return k.height >= 40 && k.width >= 40 && k.left >= 0 && k.right <= innerWidth; }),
      separees:keys.every((a, i) => keys.every((b, j) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return i === j || p.right <= q.left + 1 || q.right <= p.left + 1 || p.bottom <= q.top + 1 || q.bottom <= p.top + 1; })) };
  });
  assert.deepEqual(seen, { phrase:'Your Greatness in art.', police:'Futura', graisse:'400', couleur:'rgb(242, 242, 244)', anime:'none', centre:true, sous:true, vide:true, noir:'rgb(255, 255, 255)', x:0, rangee:1,
    touches:['DISCOVER', 'ARTWORKS LUXURY OBJECT', 'DECODE', 'TURN IT OVER, MY TOTEHM CARDS'], doigt:true, separees:true }, w + 'px ' + JSON.stringify(seen));
  if (out) await pg.screenshot({ path:`${out}/entry_${w}.png` });
  // Une seule touche pour les trois modes : elle dit lequel, sans rien ouvrir ; un autre mot se touche aussi.
  const dit = () => pg.evaluate(() => [...document.querySelectorAll('#mode [data-m]')].filter(e => getComputedStyle(e).fontWeight === '600').map(e => e.dataset.m).join());
  assert.equal(await dit(), 'Artworks'); for (const [label, mode] of [['Luxury', 'luxury'], ['Object', 'object'], ['Artworks', 'artwork']]) { await pg.locator('#mode').evaluate(b => b.click()); assert.equal(await dit(), label); assert.deepEqual(await state(), { ...repos, mode }); }
  await pg.click('#mode [data-m=Object]'); assert.equal(await dit(), 'Object'); await pg.click('#mode [data-m=Artworks]'); assert.deepEqual(await state(), repos);
  // Le défilement, le doigt, la flèche, la phrase du bas ou l'encadré : tous lancent le même questionnaire ; la touche monte sous l'encadré.
  const lance = { molette:async () => { await pg.mouse.move(w / 2, viewport.height * .8); await pg.mouse.wheel(0, 200); }, fleche:() => pg.keyboard.press('ArrowDown'), phrase:() => pg.click('#begin'), encadre:() => pg.click('#hi') };
  if (w < 800) lance.doigt = () => pg.evaluate(() => { const t = y => new Touch({ identifier:1, target:document.body, clientX:100, clientY:y }), say = (n, on, y) => document.body.dispatchEvent(new TouchEvent(n, { bubbles:true, touches:on ? [t(y)] : [], changedTouches:[t(y)] })); say('touchstart', 1, 400); say('touchend', 0, 250); });
  for (const [nom, geste] of Object.entries(lance)) {
    await geste(); await pg.waitForFunction(() => __totehm_materialize().inside); await pg.waitForTimeout(560);
    const haut = await pg.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), hi = r('#hi'), m = r('#mode'), d = r('#discover'), i = r('#info'), v = r('.tzv:not([inert]) h2');
      return { place:hi.top < 30 && m.top >= hi.bottom && m.bottom <= v.top + 1, axe:Math.abs(m.x + m.width / 2 - innerWidth / 2) < 2, cotes:d.right <= m.left && i.left >= m.right && i.right <= innerWidth }; });
    assert.deepEqual(haut, { place:true, axe:true, cotes:true }, `${w}px ${nom} ${JSON.stringify(haut)}`);
    if (nom === 'phrase') { await pg.click('#info'); await pg.locator('#sheet', { hasText:'10% today.' }).waitFor(); await pg.click('#sheet [data-close]'); await pg.click('#mode [data-m=Luxury]'); await pg.waitForFunction(() => __totehm_materialize().mode === 'luxury'); await pg.locator('.tzv:not([inert]) [data-value=Gucci]:visible').waitFor(); await pg.click('#mode [data-m=Object]'); await pg.locator('.tzv:not([inert]) [data-value=Watch]:visible').waitFor(); await pg.click('#mode [data-m=Artworks]'); await pg.locator('.tzv:not([inert]) [data-value=Sculpture]:visible').waitFor(); }
    await pg.click('#tz-x'); await pg.waitForFunction(() => !__totehm_materialize().inside && !document.getElementById('tz').classList.contains('is-on')); await pg.waitForTimeout(400);
  }
  await pg.goto(space + '/materialize'); await pg.waitForTimeout(400);
  // Les croix sont une seule touche : noire, le même dessin, et le rouge-violet de ce qui ferme dans son ombre seulement.
  const croix = await pg.evaluate(() => ['#discover-room>.in>[data-close]', '#art-requests [data-close]', '#near-room [data-back]', '#sheet [data-close]', '#tz-x'].map(s => {
    const b = document.querySelector(s), svg = b.querySelector('svg'), k = getComputedStyle(b, '::before'); return [s, getComputedStyle(svg).stroke, svg.getAttribute('viewBox'), k.boxShadow.includes('rgb(116, 49, 105)'), /116, 49, 105|743169/.test(k.backgroundImage)]; }));
  for (const [s, ...dessin] of croix) assert.deepEqual(dessin, ['rgb(236, 236, 242)', '0 0 16 16', true, false], s);
  console.log(`PASS ${w}px : l'arrivée de Higher, UNE touche Artworks · Luxury · Object, cinq façons de commencer, une seule touche de fermeture`);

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
  // La pièce publiée d'abord ; sinon l'exemple du Discover, qui se dit exemple. Une fiche courte n'a pas de page vide ; une fiche pleine dit l'artiste, la date et qui l'a rêvée.
  const known = '20 December 2026.', book = [[' 0.Road ', '0.road', ['int', 'box', 'id'], {}, true], ['0.clock', '0.clock', ['int', 'box', 'id'], {}, true],
    ['0.blue', '0.blue', ['int', 'box', 'id'], { Artist:'Ana Prata', Technique:'Oil on linen', Size:'H 100 × W 80 cm', Finished:'2 November 2026' }, true], ['timekiller', '0.timekiller', ['int', 'box', 'med', 'med', 'id'], { Artist:'Anastasia Vandycheva', Technique:'Acrylic on Epsom calfskin', Signature:'Laser-engraved terracotta leather' }, false]];
  for (const [typed, name, slides, facts, real] of book) {
    await pg.fill('#name', typed); await pg.press('#name', 'Enter'); await pg.waitForFunction(n => window.TCARD?.state()?.name === n, name);
    assert.deepEqual(await pg.evaluate(() => TCARD.state().slides), slides); assert.equal(new URL(pg.url()).pathname, '/' + name, 'la Card a son adresse');
    await pg.keyboard.press('End'); await pg.waitForFunction(() => TCARD.state().slide === 'id');
    const card = await pg.locator('.tc').evaluate(d => ({ facts:Object.fromEntries([...d.querySelectorAll('.tc-facts div')].map(r => [...r.children].map(e => e.textContent))), example:/example/i.test(d.querySelector('.tc-foot').textContent), seal:d.querySelector('.tc-seal')?.innerText || '', by:d.querySelector('.tc-who')?.innerText.replace(/\s+/g, ' ') || '', go:d.querySelector('.tc-acts .cta').textContent }));
    assert.deepEqual([card.facts, card.example, card.seal.endsWith(known), card.go], [facts, !real, real, 'Totehmize'], name + ' ' + JSON.stringify(card)); if (name === '0.blue') assert.equal(card.by, 'Vision by kai');
    if (out && name === '0.blue') { await pg.waitForTimeout(700); await pg.screenshot({ path:`${out}/entry_${w}_decode.png` }); }
    /* La croix ou le retour du téléphone : la même chose, et l'adresse revient. */
    if (name === '0.clock') await pg.goBack(); else await pg.click('.tc-x');
    await pg.waitForFunction(() => !TCARD.state() && location.pathname === '/materialize'); assert((await state()).decode);
  }
  await pg.click('#undecode'); await pg.waitForFunction(() => { const m = __totehm_materialize(); return !m.decode && m.face === 0 && !m.turning; });
  console.log(`PASS ${w}px : Decode retourne l'encadré, trouve une œuvre comme un sac et ouvre leur TOTEHM Card sur place, sans page vide`);

  for (const [k, mode, name] of [['bag', 'luxury', '0.timekiller'], ['art', 'artwork', '0.road']]) {
    await pg.click('#discover'); await pg.click(`.piece[data-piece=${k}]`); await pg.locator('#near-room.is-there').waitFor(); await pg.click('#near');
    await pg.waitForFunction(() => document.querySelector('.tour.is-near')); await pg.click('.tour-near');
    await pg.waitForFunction(n => window.TCARD?.state()?.name === n, name); await pg.waitForTimeout(800);
    if (out && k === 'bag') await pg.screenshot({ path:`${out}/entry_${w}_card.png` });
    if (k === 'bag') { await pg.click('.tc-x'); await pg.locator('.tour').waitFor({ state:'detached' }); await pg.waitForFunction(() => !document.getElementById('near-room').open); assert(await pg.locator('#discover-room[open]').count()); await pg.click('#discover-room>.in>[data-close]'); assert.deepEqual(await state(), repos); continue; }
    assert.equal(await pg.locator('.tc-foot').innerText(), 'Example', 'la Card du Discover se dit exemple'); await pg.keyboard.press('End'); await pg.waitForFunction(() => TCARD.state().slide === 'id'); assert.equal(await pg.locator('.tc-acts .cta').innerText(), 'Totehmize'); await pg.click('.tc-acts .cta');
    await pg.waitForFunction(m => __totehm_materialize().inside && __totehm_materialize().mode === m, mode); assert.equal(new URL(pg.url()).pathname, '/' + mode);
  }
  await pg.click('#tz-x'); await pg.waitForFunction(() => !__totehm_materialize().inside);
  console.log(`PASS ${w}px : Discover, de la pièce à sa Card ; son dernier chapitre ouvre le bon questionnaire dans la même page`);
  // Jamais de surlignement ni de corail ; Quantico et Space Mono nulle part hors du TOTEHM et de ses boxes.
  const faute = await pg.evaluate(() => { const say = [], chez = '.dc-bx,.plate,.nom,#lookup,.tc,.tour,#conn-bar,#name,.sfv,.tdiv-root';
    for (const e of document.querySelectorAll('body *')) { const c = getComputedStyle(e), mots = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()); if (!mots || /^(SCRIPT|STYLE|TITLE)$/.test(e.tagName) || e.closest(chez)) continue;
      if (c.textDecorationLine !== 'none' || c.color === 'rgb(251, 213, 202)' || /quantico|mono/i.test(c.fontFamily)) say.push([e.tagName, e.id || e.className, c.textDecorationLine, c.color, c.fontFamily.slice(0, 20)]); } return say; });
  assert.deepEqual(faute, []);
  assert.deepEqual(log.errors, []); await ctx.close();
}
async function adresses() {
  const { pg, ctx } = await page(browser, { dir:'space', origin:space, session:false, network:url => url.pathname.endsWith('totehmization_decode') ? { status:503, body:'{}' } : garde(url) });
  pg.setDefaultTimeout(7000);
  const inside = m => pg.waitForFunction(m => typeof __totehm_materialize === 'function' && __totehm_materialize().inside && __totehm_materialize().mode === m, m);
  for (const [path, mode] of [['/object?from=materialize', 'object'], ['/luxury?from=materialize', 'luxury'], ['/artwork?from=materialize', 'artwork'], ['/materialize?mode=luxury', 'luxury']]) {
    await pg.goto(space + path); await inside(mode); assert.equal(new URL(pg.url()).pathname, '/' + mode);
    await pg.click('#tz-x'); await pg.waitForFunction(() => !__totehm_materialize().inside); assert.equal(new URL(pg.url()).pathname, '/materialize');
  }
  for (const [path, words] of [['/artwork?requests=1', ''], ['/luxury?paid=1', 'Connect with my TOTEHM'], ['/artwork?requests=1&request_payment=cancelled', 'Connect with my TOTEHM']]) {
    await pg.goto(space + path); await pg.locator('#art-requests[open]').waitFor(); if (words) await pg.locator('#art-status', { hasText:words }).waitFor();
    assert.equal(new URL(pg.url()).pathname, '/cards'); await pg.click('#art-requests [data-close]'); await pg.waitForFunction(() => location.pathname === '/materialize');
  }
  await pg.goto(space + '/materialize?piece=timekiller'); await pg.locator('#discover-room[open]').waitFor(); assert(!pg.url().includes('piece='));
  await pg.click('#discover-room>.in>[data-close]'); await pg.click('#decode'); await pg.waitForFunction(() => document.activeElement?.id === 'name'); await pg.fill('#name', '0.road'); await pg.press('#name', 'Enter'); await pg.locator('#answer', { hasText:'Decode is unavailable' }).waitFor();
  /* L'adresse d'une Card : `/0.road` ; un nom inconnu le dit et rend l'accueil. La base sans `totehm_card` (404) laisse le Decode entier. */
  const card = await page(browser, { dir:'space', origin:space, session:false, network:url => url.pathname.endsWith('/rpc/totehm_card') ? { status:404, body:'{}' } : garde(url), rpc }); card.pg.setDefaultTimeout(7000);
  await card.pg.goto(space + '/0.blue'); await card.pg.waitForFunction(() => window.TCARD?.state()?.name === '0.blue'); assert.equal(new URL(card.pg.url()).pathname, '/0.blue'); await card.pg.click('.tc-x'); await card.pg.waitForFunction(() => !TCARD.state() && location.pathname === '/materialize');
  await card.pg.goto(space + '/0.nobody'); await card.pg.locator('#answer', { hasText:'No published piece' }).waitFor({ state:'attached' }); await card.pg.waitForFunction(() => location.pathname === '/materialize'); await card.ctx.close();
  console.log('PASS les anciennes adresses, les retours de paiement et ?piece= arrivent au bon endroit ; `/0.nom` ouvre sa Card ; Decode en panne le dit');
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
