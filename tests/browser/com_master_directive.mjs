import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, page, USER } from './harness.mjs';

const origin = 'https://www.totehm.com';
const out = process.argv[2];
if (out) await mkdir(out, { recursive: true });
const browser = await launch();
const habit = { id: 'sunrise', t: 'Run before sunrise', t0: 'Run before sunrise', is: ['flow'] };
const photo = await readFile(new URL('../../boutique/assets/discover/cloth-front.webp', import.meta.url));
const photoUrl = 'https://www.higher.boutique/catalog-fixture.webp';
const garment = { id: '10000000-0000-4000-8000-000000000001', title: 'Higher Champion Sweatshirt',
  image_url: photoUrl, max_pieces: 177, claimed: 0, printful_variant_map: { L: { availability: 'active' }, S: {}, M: {}, XL: {}, '2XL': {} } };
const second = { id: '10000000-0000-4000-8000-000000000002', title: "Men's Champion T-Shirt",
  max_pieces: 155, claimed: 5, printful_variant_map: { S: { availability: 'inactive' }, XL: {} } };
const tables = { totehm_cloth_support: [garment, second], profiles: [{ pseudo: 'tester' }], totehms: [{ user_id: USER.id, habits: [habit], vis: 'private' }] };
const take = (page, name) => out && page.screenshot({ path: join(out, name + '.png') });
const openPicker = async (pg, motion = false) => {
  await pg.getByRole('button', { name: 'Unfold my TOTEHM' }).click();
  if (motion) {
    await pg.waitForFunction(() => Number(document.querySelector('#tz-ink-fibers').getAttribute('scale')) > 0);
    await take(pg, 'com-paper-ink');
  }
  await pg.getByRole('button', { name: 'My Grind', exact: true }).click();
  await pg.getByRole('button', { name: 'Habits', exact: true }).click();
};
const idle = (page, view) => page.waitForFunction(view => window.__totehm_lv?.().vue === view && !window.__totehm_lv().bouge, view);

try {
  for (const [device, viewport, hasTouch] of [['desktop', { width: 1280, height: 800 }, false], ['mobile', { width: 390, height: 844 }, true]]) {
    let owned = false, quoteAccepted = false, sent = false;
    const quote = { artistic_cents: 70000, support_cents: 5000, delivery_cents: 1500, fees_cents: 0,
      intermediary_cents: 0, vat_cents: 7550, total_cents: 84050, terms: 'Delivery after a signed proof.' };
    const { pg, log, ctx } = await page(browser, {
      dir: 'com', origin, tables, viewport, hasTouch,
      network: url => {
        if (url.href === photoUrl) return { status: 200, contentType: 'image/webp', body: photo };
        if (url.hostname === 'www.higher.boutique' && url.pathname === '/')
          return { status: 200, contentType: 'text/html', body: '<!doctype html><title>Higher fixture</title>' };
        return null;
      },
      rpc: {
        figher_access: { signed_in: true, member: true },
        my_landing: { signed_in: true, pseudo: 'tester', thp: true },
        my_totehm: { signed_in: true, objectives: [], objs: {}, repulsions: [], stories: [], visions: [] },
        paper_status: () => ({ owned, stoner: owned, totehmize: owned, edition_no: owned ? 15 : null }),
        totehmization_submit: () => {
          if (!owned) return { error: 'paper_required' };
          sent = true;
          return { id: 'art-request', status: 'requested' };
        },
        totehmization_mine: () => sent ? [{ id: 'art-request', kind: 'artwork', status: quoteAccepted ? 'customer_accepted' : 'quoted',
          artist: 'An artist selected by the member', budget_cents: 84050, quote },
          { id: 'other', kind: 'streetwear', status: 'quoted', artist: 'Streetwear test', budget_cents: 40000, quote }] : [],
        totehmization_action: request => {
          assert.deepEqual(request.p_details, { quote });
          quoteAccepted = true;
          return { id: 'art-request', status: 'customer_accepted' };
        },
        totehmization_handoff: { token: 'opaque-fixture' },
      },
      functions: { 'totehmization-checkout': { enabled: false }, 'sso-mint': { code: 'fixture-sso-code' } },
    });
    await pg.goto(origin + '/totehm');
    await pg.waitForSelector('body.member:not(.ses-attente)');
    await pg.locator('#lvn-dn').click();
    await idle(pg, 'b');
    await pg.locator('#stoner-paper').waitFor({ state: 'visible' });
    assert.equal(await pg.locator('#stoner-practise').isVisible(), false);
    await take(pg, `com-get-higher-${device}`);
    owned = true;
    await pg.evaluate(() => window.dispatchEvent(new Event('focus')));
    await pg.locator('#stoner-practise').waitFor({ state: 'visible' });
    assert.equal(await pg.locator('#stoner-practise').getAttribute('href'), 'https://www.totehm.space/stoner');
    await pg.keyboard.press('ArrowUp');
    await idle(pg, 'c');
    await pg.keyboard.press('ArrowUp');
    await idle(pg, 'h');
    if (device === 'desktop') await pg.emulateMedia({ reducedMotion: 'reduce' });
    await pg.getByText(garment.title, { exact: true }).waitFor();
    assert.equal(await pg.locator('#tz-collection-stock').textContent(), '327 pieces left');
    assert.equal(await pg.locator('#tz-garment-stock').textContent(), '177 / 177 pieces left');
    assert.deepEqual(await pg.getByRole('radio').allTextContents(), ['S', 'M', 'L', 'XL', '2XL']);
    await pg.waitForFunction(() => document.querySelector('#tz-garment-image img').naturalWidth > 0);
    await take(pg, `com-streetwear-${device}`);
    await pg.getByRole('button', { name: 'Next garment', exact: true }).click();
    await pg.getByText(second.title, { exact: true }).waitFor();
    assert.equal(await pg.getByRole('radio', { name: 'S', exact: true }).isDisabled(), true);
    await pg.getByRole('button', { name: 'Previous garment' }).click();
    await pg.getByRole('button', { name: 'Hand Painting', exact: true }).click();
    assert.equal(await pg.getByRole('link', { name: 'Open Hand Painting' }).getAttribute('href'), 'https://www.higher.boutique/luxury');
    await pg.getByRole('button', { name: 'Streetwear', exact: true }).click();
    await pg.locator('[data-tz="artwork"]').click();
    await openPicker(pg, device === 'mobile');
    if (device === 'desktop') assert.equal(await pg.locator('#tz-ink-fibers').getAttribute('scale'), '15.00');
    for (const label of ['Objectives', 'Repulsions', 'My Story', 'My Vision']) {
      const view = pg.getByRole('button', { name: label, exact: true });
      await view.click();
      assert.equal(await view.getAttribute('aria-pressed'), 'true');
      await pg.getByText('No saved elements in this view.').waitFor();
    }
    await pg.getByRole('button', { name: 'Habits', exact: true }).click();
    await take(pg, `com-paper-views-${device}`);
    await pg.locator('#tz-list').getByRole('button', { name: /Run before sunrise/ }).click();
    await pg.getByLabel('Artist').fill('An artist selected by the member');
    await pg.getByLabel('Budget in euros').fill('840.50');
    await pg.getByRole('button', { name: 'Review request' }).click();
    await pg.getByText('€840.50', { exact: true }).waitFor();
    assert.equal(log.rpc.some(e => e.name === 'totehmization_submit'), false);
    await take(pg, `com-artwork-review-${device}`);
    owned = false;
    await pg.getByRole('button', { name: 'Submit request' }).click();
    await pg.getByText('A confirmed TOTEHM Paper is required to submit this request.').waitFor();
    owned = true;
    await pg.getByRole('button', { name: 'Submit request' }).click();
    await pg.getByText('Artwork request sent.').waitFor();
    assert.deepEqual(log.rpc.filter(e => e.name === 'totehmization_submit').map(e => e.body), Array(2).fill({
      p_kind: 'artwork', p_box_kind: 'habit', p_box_ref: habit.t, p_artist: 'An artist selected by the member', p_budget_cents: 84050,
    }));
    await pg.getByRole('button', { name: 'My artwork requests' }).click();
    await pg.getByText('Delivery after a signed proof.').waitFor();
    assert.equal(await pg.getByText('Streetwear test').count(), 0);
    assert.equal(log.functions.some(entry => entry.name === 'totehmization-checkout'), false);
    await pg.getByRole('button', { name: 'Accept this quote' }).click();
    await pg.getByText('Payment is currently unavailable.').waitFor();
    assert.equal(log.functions.filter(entry => entry.name === 'totehmization-checkout').length, 1);
    await take(pg, `com-artwork-quote-${device}`);
    await pg.keyboard.press('Escape');
    await idle(pg, 'c');
    owned = false;
    await pg.locator('#lvn-lf').click();
    await idle(pg, 'g');
    await pg.getByRole('button', { name: 'Add a media', exact: true }).click();
    await pg.locator('#lv-sh-sf[aria-label="Add a media"]:visible').waitFor();
    await take(pg, `com-media-capture-${device}`);
    await pg.locator('#lv-sh-sf').getByRole('button', { name: 'Close', exact: true }).click();
    await pg.locator('#lvn-rt').click();
    await idle(pg, 'c');
    await pg.locator('#lvn-rt').click();
    await idle(pg, 'd');
    await pg.getByRole('button', { name: 'Add Spots to Grind', exact: true }).click();
    await pg.locator('#rdr-new:visible').waitFor();
    await take(pg, `com-spot-capture-${device}`);
    await pg.locator('#rdr-new').getByRole('button', { name: 'Close', exact: true }).click();
    await pg.locator('#lvn-lf').click();
    await idle(pg, 'c');
    await pg.locator('#gate-enter').click();
    await pg.waitForSelector('body:not(.gate)');
    await pg.locator('[data-open^="h:"]').first().click();
    assert.equal(await pg.locator('#stage [data-spotnew], #stage [data-cap], #stage [data-totehmize]').count(), 0);
    assert(await pg.locator('#stage .v-name').first().isVisible());
    assert.deepEqual(log.errors.filter(e => e.startsWith('pageerror:')), []);
    await pg.locator('#fold-x').click();
    await pg.waitForSelector('body.gate:not(.entered):not(.folding)');
    await pg.locator('#lvn-up').click();
    await idle(pg, 'h');
    await pg.getByRole('radio', { name: 'M', exact: true }).click();
    await pg.getByRole('button', { name: 'Choose an element', exact: true }).click();
    await openPicker(pg);
    const handoff = pg.waitForURL(url => url.hostname === 'www.higher.boutique', { waitUntil: 'commit' });
    await pg.locator('#tz-list').getByRole('button', { name: /Run before sunrise/ }).click();
    await handoff;
    const next = new URL(pg.url());
    assert.deepEqual([...next.searchParams], [['request', 'opaque-fixture']]);
    assert.deepEqual([...new URLSearchParams(next.hash.slice(1))].filter(([key])=>key!=='sso'),
      [['garment', garment.id], ['size', 'M']]);
    assert.deepEqual(log.rpc.find(entry => entry.name === 'totehmization_handoff').body, { p_box_kind: 'habit', p_box_ref: habit.t });
    console.log(`PASS ${device} · Paper, Artwork, native central boxes, Media, Spots and opaque handoff`);
    await ctx.close();
  }
  const { pg, ctx } = await page(browser, { dir: 'com', origin, session: false });
  await pg.goto(origin + '/totehm');
  await pg.waitForSelector('body:not(.ses-attente)');
  await pg.locator('#lvn-up').click();
  await idle(pg, 'h');
  await pg.getByRole('button', { name: /Streetwear/ }).waitFor();
  await pg.locator('[data-tz="artwork"]').click();
  await pg.waitForSelector('body.is-door');
  console.log('PASS guest · discovers Totehmize before sign-in');
  await ctx.close();
} finally { await browser.close(); }
