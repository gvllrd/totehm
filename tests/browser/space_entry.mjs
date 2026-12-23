// L'entrée de totehm.space : le menu de higher.boutique, avec l'encadré TOTEHM gravé au centre (laiton ou cuir).
import assert from 'node:assert/strict';
import { launch, page } from './harness.mjs';

const space = 'https://www.totehm.space', out = process.argv[2];
const browser = await launch();
const record = { found:true, manual:true, public:true, level:'public', stage:'shipped', public_id:'p1', published_at:'2026-12-20T10:00:00Z', view:'visions', text:'Own my time' };
const pieces = { road:{ ...record, name:'0.road', line:'artwork' }, clock:{ ...record, name:'0.clock', line:'luxury' } };
const asked = [];
const rpc = { totehmization_decode: b => { asked.push(b.p_name); return pieces[b.p_name.replace(/^0\./, '')] || { found:false }; } };

try {
  for (const viewport of [{ width:360, height:640 }, { width:390, height:844 }, { width:1366, height:768 }]) {
    const w = viewport.width;
    const { pg, log } = await page(browser, { dir:'space', origin:space, session:false, viewport, rpc });
    const state = () => pg.evaluate(() => { const { mode, decode, shown } = __totehm_materialize(); return { mode, decode, shown, go:document.getElementById('go').getAttribute('href'),
      mine:document.getElementById('mine').getAttribute('href'), pieces:[...document.querySelectorAll('.piece')].filter(p => p.checkVisibility({ visibilityProperty:true })).map(p => p.dataset.m) }; });
    const settle = () => pg.waitForFunction(() => { const m = __totehm_materialize(); return !m.turning && !document.getAnimations().some(a => a.playState === 'running' && a.effect.getTiming().iterations === 1); });
    await pg.goto(space + '/materialize');
    await pg.waitForTimeout(800);
    // Le menu de higher.boutique : l'encadré au centre, ses touches dessous, aucune pièce, aucun Paper.
    assert.deepEqual(await state(), { mode:'artwork', decode:false, shown:false, go:'/artwork?from=materialize', mine:'/artwork?requests=1', pieces:[] });
    const seen = await pg.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), hi = r('#hi'), k = r('#bq-keys'), e = document.documentElement, f = s => { const c = getComputedStyle(document.querySelector(s)); return [c.fontFamily.split(',')[0].replaceAll('"', ''), c.fontSize, c.textTransform, c.fontWeight].join(' '); };
      return { centre:Math.abs(hi.x + hi.width / 2 - innerWidth / 2) < 1, dessous:k.top >= hi.bottom, dedans:k.left >= 0 && k.right <= innerWidth, x:e.scrollWidth - innerWidth, y:e.scrollHeight - innerHeight,
        labels:['#discover .k2l', '#mode [data-m=artwork]', '#mode [data-m=luxury]', '#decode .k2l'].map(f), titre:f('h1').split(' ')[0] }; });
    assert.deepEqual(seen, { centre:true, dessous:true, dedans:true, x:0, y:0, labels:['Space Mono 9px uppercase 400', 'Space Mono 9px uppercase 700', 'Space Mono 9px uppercase 400', 'Space Mono 9px uppercase 400'], titre:'Futura' });
    assert(!/Paper|€/.test(await pg.locator('main').innerText()), 'ni Paper ni explication sur le premier écran');
    if (out) await pg.screenshot({ path:`${out}/entry_${w}_artwork.png` });

    await pg.click('#mode');
    await settle();
    assert.deepEqual(await state(), { mode:'luxury', decode:false, shown:false, go:'/luxury?from=materialize', mine:'/luxury?requests=1', pieces:[] });
    assert.equal(await pg.getAttribute('#mode', 'aria-checked'), 'true');
    assert.equal(new URL(pg.url()).search, '?mode=luxury');
    if (out) await pg.screenshot({ path:`${out}/entry_${w}_luxury.png` });
    await pg.click('#mode [data-m=artwork]');
    assert.equal((await state()).mode, 'artwork');
    await pg.focus('#mode'); await pg.keyboard.press('Space');
    assert.equal((await state()).mode, 'luxury');
    await settle();
    await pg.click('#info');
    await pg.locator('#sheet', { hasText:'€300' }).waitFor();
    await pg.click('#shut');
    console.log(`PASS ${w}px : l'encadré TOTEHM, ses quatre touches et le sélecteur de totehm.com, sur un seul écran`);

    await pg.click('#decode');
    await pg.waitForFunction(() => document.activeElement?.id === 'name' && !__totehm_materialize().turning);
    assert.equal(await pg.inputValue('#name'), '0.');
    for (const name of ['0.', '0.nobody', '0.timekillerseven']) {
      await pg.fill('#name', name);
      const off = await pg.evaluate(() => { const f = document.getElementById('hi').getBoundingClientRect(), i = document.getElementById('name'), b = i.getBoundingClientRect(), c = getComputedStyle(i), t = document.createElement('canvas').getContext('2d');
        t.font = c.fontSize + ' ' + c.fontFamily; return { axe:Math.abs(b.x + b.width / 2 - f.x - f.width / 2), align:c.textAlign, tient:t.measureText(i.value).width <= b.width + 1 }; });
      assert(off.axe < 1 && off.align === 'center' && off.tient, 'le nom reste au centre de son cadre ' + name + JSON.stringify(off));
    }
    await pg.fill('#name', '0.'); await pg.press('#name', 'Enter');
    await pg.locator('#answer', { hasText:/name/i }).waitFor();
    await pg.fill('#name', '0.nobody'); await pg.press('#name', 'Enter');
    await pg.locator('#answer', { hasText:'No published piece' }).waitFor();
    await pg.fill('#name', ' 0.Road '); await pg.press('#name', 'Enter');
    await pg.locator('#answer', { hasText:'0.road is an artwork.' }).waitFor();
    assert.equal(new URL(pg.url()).pathname, '/materialize');
    console.log(`PASS ${w}px : Decode retourne l'encadré, le nom y reste centré, Luxury signale une œuvre Artworks`);

    await pg.fill('#name', '0.clock'); await pg.press('#name', 'Enter');
    await pg.locator('#cardName', { hasText:'0.clock' }).waitFor();
    assert.equal(new URL(pg.url()).pathname, '/materialize');
    await pg.waitForTimeout(1100);
    await pg.click('#dismiss19');
    await pg.waitForFunction(() => !document.getElementById('lookup').open);
    assert.equal((await state()).mode, 'luxury');
    await pg.click('#back');
    await pg.waitForFunction(() => { const m = __totehm_materialize(); return !m.decode && m.face === 0 && !m.turning; });
    console.log(`PASS ${w}px : la pièce trouvée ouvre sa TOTEHM Card sur la même page, puis l'encadré revient`);

    await pg.click('#discover');
    await settle();
    assert.deepEqual((await state()).pieces, ['luxury']);
    assert(await pg.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); return r('.piece[data-m=luxury]>span').top >= r('#bq-keys').bottom - 1 && r('#go').top >= r('.piece[data-m=luxury]>span').bottom - 1; }), 'la pièce sous les touches, Materialize sous la pièce');
    if (out) await pg.screenshot({ path:`${out}/entry_${w}_piece.png` });
    // Discover : la pièce zoome sur son étiquette, le nom gravé ouvre la TOTEHM Card ; la refermer ramène à la pièce.
    await pg.click('.piece[data-m=luxury]');
    await pg.waitForFunction(() => document.querySelector('.tour.is-near'));
    await pg.click('.tour-near');
    await pg.locator('#cardName', { hasText:'0.timekiller' }).waitFor();
    await pg.locator('#lookup .settled27').waitFor();
    const card = await pg.evaluate(() => { const c = s => getComputedStyle(document.querySelector('#lookup ' + s)).fontFamily.split(',')[0], r = document.getElementById('record19');
      return { words:c('.words27'), name:c('#cardName'), box:c('.native27 .picked27'), rest:[...new Set(['.bridge27', '#roles22 span', '.dots20 button', '#demo19', '#class20'].map(c))], cut:r.scrollHeight - r.clientHeight > 1 }; });
    assert.deepEqual(card, { words:'Quant', name:'Quant', box:'Space', rest:['Futura'], cut:false });
    for(let i = 0; i < 5; i++) await pg.keyboard.press('ArrowRight');
    assert.equal(await pg.locator('#lookup .begin27').getAttribute('href'), '/luxury?from=materialize');
    await pg.waitForTimeout(450);
    await pg.click('#dismiss19');
    await pg.locator('.tour').waitFor({ state:'detached' });
    console.log(`PASS ${w}px : Discover, de la pièce à son nom gravé, qui ouvre sa TOTEHM Card ; Quantico et Mono réservés au TOTEHM`);
    assert.deepEqual(log.errors, []);
    await pg.context().close();
  }
  const { pg } = await page(browser, { dir:'space', origin:space, session:false, network:url => url.pathname.endsWith('totehmization_decode') ? { status:503, body:'{}' } : null });
  await pg.goto(space + '/luxury?from=materialize');
  await pg.click('#tz-x');
  await pg.waitForURL(space + '/materialize?mode=luxury');
  console.log('PASS fermer la demande Luxury ramène à l’entrée, en mode Luxury');
} finally { await browser.close(); }
