import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launch, page, USER } from './harness.mjs';

const origin = 'https://www.totehm.com';
const out = process.argv[2];
if (out) await mkdir(out, { recursive: true });
const browser = await launch();
const habit = { id: 'sunrise', t: 'Run before sunrise', t0: 'Run before sunrise', is: ['flow'] };
const tables = { profiles: [{ pseudo: 'tester' }], totehms: [{ user_id: USER.id, habits: [habit], vis: 'private' }] };
const take = (page, name) => out && page.screenshot({ path: join(out, name + '.png') });
const idle = (page, view) => page.waitForFunction(view => window.__totehm_lv?.().vue === view && !window.__totehm_lv().bouge, view);

try {
  for (const [device, viewport, hasTouch] of [['desktop', { width: 1280, height: 800 }, false], ['mobile', { width: 390, height: 844 }, true]]) {
    let owned = false, quoteAccepted = false, sent = false;
    const quote = { artistic_cents: 70000, support_cents: 5000, delivery_cents: 1500, fees_cents: 0,
      intermediary_cents: 0, vat_cents: 7550, total_cents: 84050, terms: 'Delivery after a signed proof.' };
    const { pg, log, ctx } = await page(browser, {
      dir: 'com', origin, tables, viewport, hasTouch,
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
    await pg.getByRole('button', { name: /Artwork/ }).click();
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
    await pg.getByRole('button', { name: /Streetwear/ }).click();
    const handoff = pg.waitForRequest(request => new URL(request.url()).hostname === 'www.higher.boutique');
    await pg.locator('#tz-list').getByRole('button', { name: /Run before sunrise/ }).click();
    const next = new URL((await handoff).url());
    assert.deepEqual([...next.searchParams], [['request', 'opaque-fixture']]);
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
  await pg.getByRole('button', { name: /Artwork/ }).click();
  await pg.waitForSelector('body.is-door');
  console.log('PASS guest · discovers Totehmize before sign-in');
  await ctx.close();
} finally { await browser.close(); }
