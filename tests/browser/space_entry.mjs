// L'entrée de totehm.space : un SELECT à deux modes, une recherche par mode gravée dans la plaquette.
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
    const state = () => pg.evaluate(() => ({ mode:__totehm_materialize().mode, hint:document.getElementById('name').placeholder,
      go:document.getElementById('go').getAttribute('href'), offer:document.getElementById('offer').textContent,
      shown:[...document.querySelectorAll('.piece')].filter(p => getComputedStyle(p).visibility === 'visible').map(p => p.dataset.m) }));
    await pg.goto(space + '/materialize');
    await pg.waitForTimeout(800);
    assert.deepEqual(await state(), { mode:'artwork', hint:'Search an artwork', go:'/artwork?from=materialize', offer:'An artist turns one Element of your TOTEHM into an original artwork. From €900.', shown:['artwork'] });
    const fits = async () => {
      const m = await pg.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), e = document.documentElement;
        return { x:e.scrollWidth - innerWidth, y:e.scrollHeight - innerHeight, piece:r('.piece[data-m=' + document.body.dataset.mode + ']>span').bottom, plaque:r('#plaque').top }; });
      assert(m.x <= 0 && m.y <= 1, 'tout tient sur un écran ' + JSON.stringify(m));
      assert(m.piece <= m.plaque, 'la plaquette ne couvre jamais la pièce ' + JSON.stringify(m));
    };
    await fits();
    if (out) await pg.screenshot({ path:`${out}/entry_${w}_artwork.png` });

    await pg.click('#mode');
    await pg.waitForTimeout(1100);
    assert.deepEqual(await state(), { mode:'luxury', hint:'Search a luxury piece', go:'/luxury?from=materialize', offer:'An artist paints your own Hermès, Louis Vuitton or Gucci piece by hand. From €700.', shown:['luxury'] });
    assert.equal(await pg.getAttribute('#mode', 'aria-checked'), 'true');
    assert.equal(new URL(pg.url()).search, '?mode=luxury');
    await fits();
    if (out) await pg.screenshot({ path:`${out}/entry_${w}_luxury.png` });
    await pg.click('#mode [data-m=artwork]');
    assert.equal((await state()).mode, 'artwork');
    await pg.focus('#mode'); await pg.keyboard.press('Space');
    assert.equal((await state()).mode, 'luxury');
    console.log(`PASS ${w}px : SELECT change la pièce, la plaquette, la recherche et la demande ; tout tient sur un écran`);

    assert(!(await pg.locator('main').innerText()).includes('€'), 'aucune explication sur la page : tout est derrière la touche i');
    await pg.click('#info');
    await pg.locator('#sheet', { hasText:'€300' }).waitFor();
    await pg.click('#shut');
    await pg.click('#seek');
    await pg.locator('#answer', { hasText:'Enter the name' }).waitFor();
    await pg.fill('#name', 'nobody'); await pg.press('#name', 'Enter');
    await pg.locator('#answer', { hasText:'No published piece' }).waitFor();
    await pg.fill('#name', ' 0.Road '); await pg.press('#name', 'Enter');
    await pg.locator('#answer', { hasText:'0.road is an artwork.' }).waitFor();
    assert.equal(new URL(pg.url()).pathname, '/materialize');
    console.log(`PASS ${w}px : la recherche Luxury ne montre pas une œuvre Artworks, elle la signale`);

    await pg.fill('#name', 'clock'); await pg.press('#name', 'Enter');
    await pg.locator('#cardName', { hasText:'0.clock' }).waitFor();
    assert.equal(new URL(pg.url()).pathname, '/materialize');
    await pg.waitForTimeout(1100);
    await pg.click('#dismiss19');
    await pg.waitForFunction(() => !document.getElementById('lookup').open);
    assert.equal((await state()).mode, 'luxury');
    console.log(`PASS ${w}px : la pièce trouvée ouvre sa TOTEHM Card sur la même page, la refermer laisse le même mode`);

    // Discover : la pièce zoome, l'étiquette projette son nom, le nom ouvre la TOTEHM Card ; la refermer ramène à la pièce.
    await pg.click('.piece[data-m=luxury]');
    await pg.waitForFunction(() => document.querySelector('.tour.is-near'));
    assert.equal(await pg.locator('.tour-name').isVisible(), false);
    await pg.click('.tour-near');
    await pg.click('.tour-name');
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
    console.log(`PASS ${w}px : Discover, de la pièce à son nom, puis à sa TOTEHM Card ; Quantico et Mono réservés au TOTEHM`);
    assert.deepEqual(log.errors, []);
    await pg.context().close();
  }
  const { pg } = await page(browser, { dir:'space', origin:space, session:false, network:url => url.pathname.endsWith('totehmization_decode') ? { status:503, body:'{}' } : null });
  await pg.goto(space + '/luxury?from=materialize');
  await pg.click('#tz-x');
  await pg.waitForURL(space + '/materialize?mode=luxury');
  console.log('PASS fermer la demande Luxury ramène à l’entrée, en mode Luxury');
} finally { await browser.close(); }
