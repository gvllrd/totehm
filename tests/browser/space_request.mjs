// totehm.space : le losange, un seul écran pour demander une œuvre (/artwork-totehmisation) ou une pièce de luxe (/luxury-totehmisation).
// Budget en haut, photo de la pièce à gauche, box au centre, style à droite, Totehmize en bas ; puis l'acompte et My requests.
// LANCER : node space_request.mjs [dossier de captures]
import assert from 'node:assert/strict';
import { launch, page, USER } from './harness.mjs';

const space = 'https://www.totehm.space', out = process.argv[2], ART = space + '/artwork-totehmisation', LUX = space + '/luxury-totehmisation';
const PIECE = new URL('../../space/assets/materialize/before.webp', import.meta.url).pathname, STYLE = new URL('../../space/assets/materialize/nebula.webp', import.meta.url).pathname;
const story = { id:'11111222-3333-4444-8555-666667777777', text:'Learning to slow down', is:['focus'] }, vision = { id:'77777777-7777-4777-8777-777777777777', text:'Walk through Paris at dusk', is:['love'] };
const totehm = { signed_in:true, habits:[{ text:'Run before sunrise', is:['flow'] }], stories:[story], visions:[vision] };
const id = 'aaaaaaaa-1111-4111-8111-111111111111', stripe = url => url.hostname === 'checkout.stripe.com' ? { status:200, contentType:'text/html', body:'<title>Stripe</title>' } : url.hostname === 'www.totehm.com' ? { status:200, contentType:'text/html', body:'<title>com</title>' } : null;
const sent = { id, status:'deposit', name:'0.learning-to', deposit_cents:5000 };
const browser = await launch(), failed = [];
const run = (name, job) => job().then(() => console.log('PASS ' + name), error => { failed.push(name); console.log(`FAIL ${name} : ${String(error?.stack || error).slice(0, 900)}`); });
async function open(path, { size = [390, 844], paper = true, session = true, rpc = {}, functions = {}, ...rest } = {}) {
  const app = await page(browser, { dir:'space', origin:space, session, viewport:{ width:size[0], height:size[1] }, hasTouch:size[0] < 800, network:stripe, tables:{ profiles:[{ pseudo:'kai' }] },
    rpc:{ sso_epoch:1, my_totehm:totehm, my_box_shots:[], paper_status:{ totehmize:paper }, my_boutique_board:{}, totehmization_mine:[], totehmization_submit_v3:sent, ...rpc },
    functions:{ 'totehmization-checkout':b => b.action === 'deposit' ? { url:'https://checkout.stripe.com/c/deposit' } : { enabled:true }, ...functions }, ...rest });
  const { pg } = app; pg.setDefaultTimeout(6000); await pg.goto(path);
  await pg.waitForFunction(m => typeof __totehm_losange === 'function' && __totehm_losange().member === m, session);
  app.state = () => pg.evaluate(() => __totehm_losange());
  app.photo = async (side, file) => { const [chooser] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('.photo.' + side)]); await chooser.setFiles(file); await pg.waitForFunction(r => __totehm_losange().photos.includes(r), side === 'left' ? 'support' : 'reference'); };
  app.box = async text => { await pg.click('.mid'); await pg.locator('#list button', { hasText:text }).click(); await pg.waitForFunction(() => !document.getElementById('boxes').open && !!__totehm_losange().box); };
  app.calls = name => app.log.rpc.filter(c => c.name === name).map(c => c.body); app.paid = () => app.log.functions.filter(c => c.name === 'totehmization-checkout').map(c => c.body);
  app.says = text => pg.locator('#say', { hasText:text }).waitFor(); app.note = text => pg.locator('#note', { hasText:text }).waitFor();
  return app;
}
const path = (role) => new RegExp(`^${USER.id}/${role}/[0-9a-f-]{36}\\.webp$`);

const jobs = [];
for (const size of [[320, 568], [360, 640], [390, 844], [768, 1024], [1366, 768]]) jobs.push(run(size[0] + 'px : tout tient dans un écran, une seule chose demandée à la fois, dans l\'ordre du losange', async () => {
  const { pg, log, ctx, state, says, photo, box } = await open(LUX, { size });
  const seen = await pg.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), e = document.documentElement, [t, l, m, d, b] = ['.top', '.left', '.mid', '.right', '.bottom'].map(r), hit = [...document.querySelectorAll('button,a,input:not([type=file])')].filter(x => x.checkVisibility()).map(x => x.getBoundingClientRect());
    return { x:e.scrollWidth - innerWidth, y:e.scrollHeight <= innerHeight + 90, losange:t.bottom < m.top && m.bottom < b.top && l.left < m.left && d.right > m.right && Math.abs(l.top - d.top) < 1, centre:[t, m, b].every(q => Math.abs(q.x + q.width / 2 - innerWidth / 2) < 2),
      bords:l.left >= 0 && d.right <= innerWidth, police:[...document.querySelectorAll('h1,#hint,.cta,.photo span,#modes a')].every(x => getComputedStyle(x).fontFamily.startsWith('Futura')), dehors:hit.filter(q => q.left < -1 || q.right > innerWidth + 1).length, un:document.querySelectorAll('.is-now').length }; });
  assert.deepEqual(seen, { x:0, y:true, losange:true, centre:true, bords:true, police:true, dehors:0, un:1 }, JSON.stringify(seen));
  if (out) await pg.screenshot({ path:`${out}/losange_${size[0]}.png` });
  await says('Your piece'); await photo('left', PIECE); await says('Your Story or your Vision'); await box('Learning'); await says('A style you love'); await photo('right', STYLE); await says('The rest is a surprise.');
  await pg.locator('#hint', { hasText:'€50 today, taken off the final price' }).waitFor(); assert.equal(await pg.locator('.on.is-lit').count(), 4, 'le fil se ferme');
  await pg.locator('#duo', { hasText:'kai × artist' }).waitFor(); assert.equal((await state()).next, '');
  if (out) await pg.screenshot({ path:`${out}/losange_${size[0]}_plein.png` });
  assert.deepEqual(log.errors, []); await ctx.close();
}));
jobs.push(run('Luxe : la demande part une fois, avec ses deux photos ; l\'acompte de 10 % ouvre Stripe', async () => {
  const { pg, log, ctx, photo, box, calls, paid } = await open(LUX);
  await photo('left', PIECE); await box('Learning'); await photo('right', STYLE);
  for (let i = 0; i < 3; i++) await pg.click('[data-by="1"]'); await pg.locator('#today', { hasText:'€80 today' }).waitFor();
  await pg.click('#artist-open'); await pg.fill('#artist-in', 'Ana Prata'); await pg.press('#artist-in', 'Enter'); await pg.locator('#duo', { hasText:'kai × Ana Prata' }).waitFor();
  await pg.evaluate(() => { document.getElementById('send').click(); document.getElementById('send').click(); });
  await pg.waitForURL('https://checkout.stripe.com/c/deposit');
  const [body, ...more] = calls('totehmization_submit_v3'); assert.equal(more.length, 0, 'jamais deux fois');
  const { p_brief:{ support, reference, artist }, ...rest } = body; assert.deepEqual(rest, { p_kind:'luxury', p_box_kind:'story', p_box_ref:story.id, p_budget_cents:80000 });
  assert(path('support').test(support.path) && path('reference').test(reference.path) && support.width > 0 && reference.height > 0); assert.equal(artist, 'Ana Prata');
  assert.deepEqual(paid(), [{ action:'deposit', request_id:id }]); assert.deepEqual(log.errors, []); await ctx.close();
}));
jobs.push(run('Artwork : le souvenir est facultatif, les mots écrits ici rejoignent le TOTEHM une seule fois', async () => {
  const { pg, ctx, says, photo, calls, state } = await open(ART, { rpc:{ vision_create:() => 'new-vision' } });
  assert.equal(await pg.inputValue('#budget'), '1,500'); await says('Your Vision or your Story'); await pg.click('#send'); await says('Your Vision or your Story'); assert.equal(calls('totehmization_submit_v3').length, 0);
  await pg.click('.mid'); await pg.fill('#write textarea', '  A lighthouse  for the lost '); await pg.click('#write button'); await says('A style you love'); await photo('right', STYLE); await says('The rest is a surprise.');
  await pg.click('#send'); await pg.waitForURL('https://checkout.stripe.com/c/deposit');
  assert.deepEqual(calls('vision_create'), [{ p_text:'A lighthouse for the lost' }]); const body = calls('totehmization_submit_v3')[0];
  assert.deepEqual([body.p_kind, body.p_box_kind, body.p_box_ref, body.p_budget_cents, Object.keys(body.p_brief)], ['artwork', 'vision', 'new-vision', 150000, ['reference']]);
  await ctx.close();
}));
jobs.push(run('Le budget : jamais sous le minimum, un chiffre se tape, la branche change sans rien perdre', async () => {
  const { pg, ctx, photo, box, state } = await open(LUX);
  assert.equal(await pg.locator('[data-by="-1"]').isDisabled(), true); await pg.fill('#budget', '120'); await pg.press('#budget', 'Enter'); await pg.locator('#note', { hasText:'From €500' }).waitFor(); assert.equal(await pg.inputValue('#budget'), '500');
  await pg.fill('#budget', '4250'); await pg.press('#budget', 'Enter'); assert.equal((await state()).deposit, 42500); await pg.fill('#budget', ''); await pg.press('#budget', 'Enter'); assert.equal((await state()).deposit, 5000);
  await photo('left', PIECE); await box('Learning'); await pg.click('#modes [data-mode=artwork]');
  assert.deepEqual(await state().then(({ mode, box, photos, deposit }) => ({ mode, box, photos, deposit })), { mode:'artwork', box:'story', photos:['support'], deposit:15000 }); assert.equal(new URL(pg.url()).pathname, '/artwork-totehmisation');
  await ctx.close();
}));
jobs.push(run('Sans compte : les réponses attendent le retour de connexion ; le brouillon d\'un autre ne se montre pas', async () => {
  const { pg, ctx, photo, state } = await open(LUX, { session:false });
  await photo('left', PIECE); await pg.click('.mid'); await pg.locator('#list-note button', { hasText:'Connect' }).waitFor(); await pg.fill('#write textarea', 'The winter I waited'); await pg.click('#write button'); await photo('right', STYLE);
  assert.equal(await pg.locator('#send').innerText(), 'Connect and totehmize'); await pg.click('#send'); await pg.waitForURL(u => u.pathname === '/auth' && u.searchParams.get('return') === '/luxury-totehmisation' && u.searchParams.get('client') === 'space');
  await pg.goto(LUX); await pg.waitForFunction(() => __totehm_losange().photos.length === 2); assert.equal((await state()).box, 'story');
  await ctx.close();
  const autre = await open(LUX); await autre.photo('left', PIECE); await autre.box('Learning');
  await autre.pg.evaluate(() => { const d = JSON.parse(sessionStorage.totehmize); sessionStorage.totehmize = JSON.stringify({ ...d, owner:'someone-else' }); }); await autre.pg.reload(); await autre.pg.waitForFunction(() => typeof __totehm_losange === 'function' && __totehm_losange().member);
  await autre.pg.waitForTimeout(300); assert.deepEqual(await autre.state().then(s => [s.box, s.photos]), [null, []]); await autre.ctx.close();
}));
jobs.push(run('Sans Paper : rien ne part, la touche mène au Paper signé', async () => {
  const { pg, ctx, photo, box, calls } = await open(LUX, { paper:false }); await photo('left', PIECE); await box('Learning'); await photo('right', STYLE);
  await pg.locator('#hint', { hasText:'The signed Paper, €500' }).waitFor(); assert.equal(await pg.locator('#send').innerText(), 'Get the signed Paper'); await pg.click('#send'); await pg.waitForURL('https://www.totehm.com/paper?for=luxury'); assert.equal(calls('totehmization_submit_v3').length, 0); await ctx.close();
}));
for (const [name, options, note] of [['une demande déjà en cours', { rpc:{ totehmization_submit_v3:{ error:'active_request' } } }, 'You already have a request in progress.'], ['un réseau coupé', { network:url => url.pathname.endsWith('totehmization_submit_v3') ? { status:503, body:'{}' } : stripe(url) }, 'We could not confirm your request.'],
  ['une photo refusée', { network:url => url.pathname.includes('/storage/v1/object/creation-originals') ? { status:500, body:'{}' } : stripe(url) }, 'Nothing was sent.']]) jobs.push(run('Un refus se dit : ' + name, async () => {
  const { pg, ctx, photo, box, note:said, state } = await open(LUX, options); await photo('left', PIECE); await box('Learning'); await photo('right', STYLE); await pg.click('#send'); await said(note); assert.equal((await state()).photos.length, 2, 'les réponses restent'); await ctx.close();
}));
jobs.push(run('Paiement fermé : la demande est écrite, son nom s\'affiche, l\'acompte attend dans My requests', async () => {
  const { pg, ctx, photo, box, says, state } = await open(LUX, { functions:{ 'totehmization-checkout':() => ({ error:'checkout_closed' }) } }); await photo('left', PIECE); await box('Learning'); await photo('right', STYLE); await pg.click('#send');
  await says('0.learning-to'); await pg.locator('#hint', { hasText:'It leaves for the atelier with its deposit, €50.' }).waitFor(); assert.equal(await pg.locator('#sent a').getAttribute('href'), '/materialize?requests=1'); assert((await state()).sent); if (out) await pg.screenshot({ path:`${out}/losange_envoyee.png` }); await ctx.close();
}));
jobs.push(run('Une box qui arrive de totehm.com est posée au centre ; une Strategy part vers higher.boutique', async () => {
  const a = await open(ART + '?wear=vision:' + vision.id); await a.says('A style you love'); assert.equal((await a.state()).box, 'vision'); assert.equal(new URL(a.pg.url()).search, ''); await a.ctx.close();
  const b = await open(ART + '?request=token', { rpc:{ totehmization_redeem:{ kind:'story', ref:story.id } } }); await b.pg.waitForFunction(() => __totehm_losange().box === 'story'); await b.ctx.close();
  const c = await open(ART + '?wear=habit:Run%20before%20sunrise'); assert.equal(await c.pg.locator('#note a').getAttribute('href'), 'https://www.higher.boutique/streetwear?wear=habit%3ARun%20before%20sunrise'); await c.ctx.close();
}));
jobs.push(run('My requests : l\'acompte se paie, se déduit du prix final et revient quand la demande s\'arrête', async () => {
  const base = { id, kind:'luxury', status:'deposit', budget_cents:50000, creation_name:'0.learning-to', deposit_cents:5000, box:{ ...story, kind:'story', shots:[] }, brief:{ artist:'Ana Prata' } }, rows = [base];
  const quote = { artistic_cents:60000, support_cents:0, delivery_cents:0, fees_cents:0, intermediary_cents:0, vat_cents:0, total_cents:60000, terms:'Eight weeks.' };
  const app = await page(browser, { dir:'space', origin:space, session:true, viewport:{ width:390, height:844 }, hasTouch:true, network:stripe, tables:{ profiles:[{ pseudo:'kai' }] },
    rpc:{ sso_epoch:1, my_boutique_board:{}, totehmization_mine:() => rows, totehmization_action:() => { rows[0] = { ...rows[0], status:'cancelled' }; return { status:'cancelled' }; } },
    functions:{ 'totehmization-checkout':b => { if (b.action === 'refund') { rows[0] = { ...rows[0], deposit_refunded_at:'2027-01-02' }; return { refunded:true }; } return b.action === 'status' ? { enabled:true } : { url:'https://checkout.stripe.com/c/' + (b.action || 'rest') }; } } }), { pg } = app;
  const mine = async row => { rows[0] = row; await pg.goto(space + '/materialize?requests=1'); return pg.locator('#art-request-list article'); }, paid = { ...base, status:'requested', deposit_paid_at:'2027-01-01' }; pg.on('dialog', d => d.accept()); pg.setDefaultTimeout(6000);
  let card = await mine(base); await card.getByText('Waiting for its deposit').waitFor(); await card.getByText('You think of Ana Prata').waitFor(); assert.equal(await card.locator('.dc-bx .nm').innerText(), story.text); if (out) await pg.screenshot({ path:`${out}/demandes.png` });
  await card.getByRole('button', { name:'Pay the deposit, €50.00' }).click(); await pg.waitForURL('https://checkout.stripe.com/c/deposit');
  card = await mine({ ...paid, status:'customer_accepted', quote, due_cents:55000 }); await card.getByText('Deposit paid, €50.00. €550.00 left to pay.').waitFor(); await card.getByRole('button', { name:'Pay €550.00' }).click(); await pg.waitForURL('https://checkout.stripe.com/c/rest');
  card = await mine(paid); await card.getByRole('button', { name:'Cancel request' }).click(); await pg.locator('#art-status', { hasText:'Your deposit is on its way back.' }).waitFor(); await card.getByText('Your deposit, €50.00, was returned.').waitFor();
  assert.equal(await card.getByRole('button', { name:'Get my deposit back' }).count(), 0); card = await mine({ ...paid, status:'declined' }); await card.getByRole('button', { name:'Get my deposit back' }).click(); await pg.locator('#art-status', { hasText:'on its way back' }).waitFor();
  assert.deepEqual(app.log.errors, []); await app.ctx.close();
}));
for (let i = 0; i < jobs.length; i++) await jobs[i];
await browser.close();
if (failed.length) { console.log(failed.length + ' échec(s)'); process.exit(1); }
