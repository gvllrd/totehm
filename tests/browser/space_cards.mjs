// totehm.space, My TOTEHM Cards : la grille du membre. Une demande en cours est une carte noire, une Card a la couleur de son intention ;
// chacune s'ouvre plein écran, avec son dossier ou ses outils : la montrer, copier son lien, la certifier, la changer, la retirer.
// LANCER : node space_cards.mjs [dossier de captures | -] [grille|outils|changer|certifiée|livrée|rechargée|visiteur|fermée|panne]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launch, page, USER } from './harness.mjs';

const space = 'https://www.totehm.space', out = process.argv[2] === '-' ? '' : process.argv[2], only = process.argv[3];
const PHOTO = new URL('../../space/assets/materialize/nebula.webp', import.meta.url).pathname, bytes = readFileSync(PHOTO);
const TRACK = 'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC', WORDS = 'My grandfather wore it the day he left Lisbon.';
const box = (kind, text, is) => ({ kind, text, is, matter:[], shots:[] }), at = day => `2026-12-${day}T10:00:00Z`;
const requests = () => [
  { id:'tide', kind:'artwork', status:'in_production', artist:'Ana Prata', budget_cents:150000, creation_name:'0.tide', created_at:at('01'), brief:{ format:'Sculpture', city:'Porto' }, box:box('vision', 'The sea takes back what it lent.', ['flow']) },
  { id:'old', kind:'luxury', status:'cancelled', budget_cents:55000, creation_name:'0.old', created_at:at('02'), brief:{ brand:'Gucci', item:'Trunk' }, box:box('story', 'An old story.', ['fight']) },
  { id:'road', kind:'artwork', status:'delivered', artist:'Ana Prata', budget_cents:150000, creation_name:'0.road', decode_consent_at:at('03'), decode_published_at:at('03'), created_at:at('03'), brief:{ format:'Medium painting', dimensions:'H 90 × W 70 cm' }, box:box('vision', 'I dream of walking through Paris at dusk.', ['love']) },
  { id:'dusk', kind:'luxury', status:'quoted', artist:'Ana Prata', budget_cents:55000, creation_name:'0.dusk', created_at:at('04'), brief:{ brand:'Hermès', item:'Handbag', support:{ path:USER.id + '/support/a.jpg' } }, quote:{ total_cents:55000, terms:'Six weeks.' }, box:box('story', WORDS, ['love']) }];
const own = name => USER.id + '/' + name;
const deck = () => [
  { id:'gold', name:'0.gold', kind:'object', title:'Lisbon trophy', intention:'enrich', view:'story', words:'We lost every match that year, then this one.', box_ref:null, voice:null, music:{ url:'https://youtu.be/dQw4w9WgXcQ', title:'Gold on the ceiling', artist:'The Black Keys' }, media:[{ path:own('g1.jpg'), type:'image' }, { path:own('g2.jpg'), type:'image', text:'The final' }], facts:{ what:'Trophy', year:'1998' }, created_at:at('10'), shown:false, exhibitions:false, hidden:false, owner:'wah' },
  { id:'lisbon', name:'0.lisbon', kind:'object', title:'The Lisbon bag', intention:'love', view:'story', words:WORDS, box_ref:'s1', voice:null, music:{ url:TRACK, title:'Silence no sound', artist:'Wah' }, media:[{ path:own('l1.jpg'), type:'image' }], facts:{ what:'Bag', maker:'Hermès', year:'1974' }, created_at:at('12'), shown:true, exhibitions:true, hidden:false, owner:'wah', certified:{ at:at('12'), sealed_at:at('12'), paper_no:7, seal:'a'.repeat(64) } }];
const browser = await launch();

async function open([width, height] = [390, 844], { paper = true, session = true, rpc = {}, rows = requests(), cards = deck(), network = null, ...rest } = {}) {
  const gone = [], app = await page(browser, { dir:'space', origin:space, session, totehmPaper:paper, viewport:{ width, height }, hasTouch:width < 800, deviceScaleFactor:width < 800 ? 2 : 1, tables:{ profiles:[{ pseudo:'wah' }] }, functions:{ 'totehmization-checkout':{ enabled:true } }, ...rest,
    network:(url, req, log) => { const own = network?.(url, req, log); if (own) return own;
      if (req.method() === 'DELETE' && url.pathname.startsWith('/storage/v1/object/')) gone.push(...JSON.parse(req.postData()).prefixes);
      return /\/object\/sign\/.*token/.test(url.pathname + url.search) ? { status:200, contentType:'image/webp', body:bytes } : /spotify|youtube/.test(url.hostname) ? { status:200, contentType:'text/html', body:'<p>player</p>' } : null; },
    rpc:{ sso_epoch:1, my_totehm:{ signed_in:true, habits:[], objectives:[], objs:{}, repulsions:[], stories:[{ id:'s1', text:WORDS, is:['love'] }], visions:[] }, my_box_shots:[], my_box_matter:null, my_boutique_board:{ luxury:[] }, intention_sounds:{ love:{ kind:'Silence no sound', url:TRACK } }, element_media_list:{ ok:true, items:[] }, intentions_set:null, story_create:'made-story', name_available:true,
      totehmization_mine:() => rows, totehm_card_mine:() => ({ paper, cards }),
      totehmization_decode:b => b.p_name === '0.road' ? { found:true, manual:true, public:true, stage:'shipped', level:'public', public_id:'p1', published_at:at('03'), name:'0.road', line:'artwork', view:'visions', text:'I dream of walking through Paris at dusk.', artist:'Ana Prata' } : { found:false },
      totehm_card_show:b => Object.assign(cards.find(c => c.id === b.p_id), { shown:b.p_shown }),
      totehm_card_certify:b => Object.assign(cards.find(c => c.id === b.p_id), { certified:{ at:at('31'), sealed_at:at('31'), paper_no:7, seal:'b'.repeat(64) } }),
      totehm_card_remove:b => { const [card] = cards.splice(cards.findIndex(c => c.id === b.p_id), 1); return { ok:true, files:card.media.map(m => m.path) }; },
      totehm_card_save:({ p_card:c }) => { const old = cards.find(x => x.id === c.id), r = rows.find(x => x.id === c.request), card = { ...(old || { id:'new', kind:r?.kind || 'object', name:r?.creation_name || '0.' + c.name, created_at:at('31'), owner:'wah', hidden:false, request_id:r?.id }), ...c, name:old?.name || r?.creation_name || '0.' + c.name, id:old?.id || 'new', media:c.media.map(m => ({ ...m, type:'image' })) }; if (old) cards[cards.indexOf(old)] = card; else cards.push(card); return card; }, ...rpc } });
  await app.ctx.addInitScript(() => { window.__deal = []; const real = Element.prototype.animate; Element.prototype.animate = function (...a) { const move = real.apply(this, a); if (this.classList?.contains('tcf')) move.finished.then(() => window.__deal.push(this.isConnected)); return move; }; Object.defineProperty(navigator, 'clipboard', { value:{ writeText:async t => { window.__copied = t; } } }); });
  app.pg.setDefaultTimeout(6000); app.w = width; app.cards = cards; app.gone = gone;
  app.calls = name => app.log.rpc.filter(c => c.name === name).map(c => c.body);
  app.shot = async name => { if (out) { await app.pg.waitForTimeout(700); await app.pg.screenshot({ path:`${out}/cards_${name}_${width}.png` }); } };
  app.enter = async (path = '/cards') => { await app.pg.goto(space + path); await app.pg.locator('#my-cards .tcf').first().waitFor(); };
  return app;
}
const paperOf = (pg, id) => pg.locator(`.tcf[data-id=${id}]`);
const quiet = pg => pg.waitForFunction(() => window.TCARD?.state() && !TCARD.state().leaving && !document.querySelector('.tc').getAnimations().length && !document.querySelector('.tc-rail').style.scrollSnapType && Math.abs(document.querySelector('.tc-rail').scrollLeft - TCARD.state().at * innerWidth) < 1);
const show = async (pg, id) => { await paperOf(pg, id).click(); await quiet(pg); };
const last = async pg => { await pg.keyboard.press('End'); await pg.waitForFunction(() => TCARD.state()?.slide === 'id'); await quiet(pg); };
const shut = async pg => { await pg.click('.tc-x'); await pg.waitForFunction(() => !TCARD.state()); };
const step = (pg, name) => pg.waitForFunction(s => __totehm_materialize().step === s && !document.getElementById('tz-roll').getAnimations().some(a => a.playState === 'running'), name);
const live = pg => pg.locator('.tzv:not([inert])'), mine = pg => live(pg).locator('[data-order=object]'), next = pg => live(pg).locator('.tz-advance:visible').click();
/* Une réponse du récapitulatif se touche : sa question s'ouvre. */
const cell = (pg, name) => mine(pg).locator(`[data-slot=${name}] .tz-review-edit`).click();
const tool = (pg, name) => pg.locator(`.tc [data-do=${name}]`), said = (pg, words) => pg.locator('.tc .outils [data-said]', { hasText:words }).waitFor();
const says = (pg, yes) => new Promise(ok => pg.once('dialog', async d => { ok(d.message()); await (yes ? d.accept() : d.dismiss()); }));
const done = async (app, message) => { assert.deepEqual(app.log.errors, [], message); console.log(`PASS ${app.w}px : ${message}`); await app.ctx.close(); };

const suites = {
  /* Ce qui attend le membre d'abord, puis ce qui se fait, puis ses Cards ; ce qui est clos est rangé. */
  async grille(size) {
    const app = await open(size), { pg } = app, wide = size[0] >= 600; await app.enter();
    assert.deepEqual(await pg.locator('#my-cards .tcf').evaluateAll(all => all.map(f => f.dataset.id)), ['dusk', 'tide', 'lisbon', 'gold', 'road']); assert.equal(new URL(pg.url()).pathname, '/cards'); await pg.waitForFunction(() => __deal.length > 3 && !document.getAnimations().some(a => a.effect?.target?.classList?.contains('tcf')));
    assert(await pg.evaluate(() => __deal.every(Boolean)), 'la donne va jusqu’au bout : aucun papier redessiné en route'); await pg.waitForTimeout(200);
    const seen = await pg.evaluate(() => { const all = [...document.querySelectorAll('#my-cards .tcf')], r = all.map(e => e.getBoundingClientRect()), d = document.getElementById('art-requests'), text = s => document.querySelector(s).innerText;
      return { front:r.filter(x => Math.abs(x.top - r[0].top) < 2).length, inside:r.every(x => x.left >= 0 && x.right <= innerWidth), over:d.scrollWidth - d.clientWidth, making:all.map(e => +e.classList.contains('is-made')).join(''), due:all.map(e => +e.classList.contains('is-due')).join(''), sealed:all.map(e => +!!e.querySelector('.tcf-seal,.is-certified,[data-sealed]') || +/certified/i.test(e.getAttribute('aria-label') || '')).join(''),
        colour:all.map(e => getComputedStyle(e).getPropertyValue('--int').trim()), dusk:text('.tcf[data-id=dusk]'), lisbon:text('.tcf[data-id=lisbon]'), places:[...document.querySelectorAll('#my-places .tcf')].map(e => e.innerText.trim()), closed:document.querySelector('#art-closed .tcf').checkVisibility() }; });
    assert.deepEqual([seen.inside, seen.over, seen.making, seen.due, seen.closed], [true, 0, '11000', '10000', false], JSON.stringify(seen)); assert(wide ? seen.front >= 3 : seen.front === 2, 'colonnes ' + seen.front); assert.equal(seen.sealed, '00101', 'la Card certifiée et la pièce faite par l’atelier portent leur sceau, elles seules');
    assert.match(seen.dusk, /0\.dusk[^]*Quote ready/); assert.match(seen.lisbon, /0\.lisbon[^]*Love[^]*Silence/); assert.deepEqual(seen.places, ['Artwork', 'Luxury', 'Object']); assert.notEqual(seen.colour[2], seen.colour[3], 'chaque Card a la couleur de son intention'); await app.shot('grille');
    /* La pièce publiée prend la photo ou le dessin de l'atelier, et s'ouvre comme une Card. */
    await paperOf(pg, 'dusk').focus(); await pg.keyboard.press('Enter'); await quiet(pg); assert.equal(await pg.evaluate(() => TCARD.state().slide), 'id', 'une demande s’ouvre sur son dossier'); await pg.locator('.tc .ask .stage', { hasText:'Quote ready' }).waitFor(); await pg.keyboard.press('Escape'); await pg.waitForFunction(() => !TCARD.state()); assert.equal(await pg.evaluate(() => document.activeElement.dataset.id), 'dusk', 'le clavier retrouve sa carte');
    await show(pg, 'lisbon'); assert.deepEqual(await pg.evaluate(() => [TCARD.state().slide, TCARD.state().slides]), ['int', ['int', 'box', 'med', 'id']]); await app.shot('ouverte'); await last(pg);
    const keys = await pg.evaluate(() => { const p = document.querySelector('.tc-id .tc-in'), all = [...p.querySelectorAll('.outils button')].map(b => b.getBoundingClientRect()); return { n:all.length, touch:all.every(r => r.width >= 44 && r.height >= 44), inside:all.every(r => r.left >= 0 && r.right <= innerWidth), x:p.scrollWidth - p.clientWidth, seal:p.querySelector('.tc-seal').innerText }; });
    assert.deepEqual([keys.n, keys.touch, keys.inside, keys.x], [4, true, true, 0], JSON.stringify(keys)); assert.match(keys.seal, /Certified by its owner on 12 December 2026, with Paper 7 of 777\./); await app.shot('outils'); await shut(pg);
    await pg.locator('#art-closed summary').click(); assert(await paperOf(pg, 'old').isVisible()); await pg.locator('#art-requests').evaluate(d => { d.scrollTop = 0; }); await pg.waitForTimeout(150);
    /* « + » n'est là que si les trois places sont hors de l'écran, et les y ramène. */
    const plus = await pg.evaluate(() => { const r = document.getElementById('my-places').getBoundingClientRect(); return [!document.getElementById('art-new').hidden, r.top + r.height * .4 >= innerHeight]; }); assert.equal(plus[0], plus[1]); if (plus[0]) await pg.locator('#art-new').click(); await pg.waitForFunction(() => { const r = document.getElementById('my-places').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    await pg.click('#art-requests [data-close]'); await pg.waitForFunction(() => location.pathname === '/materialize'); await done(app, 'la grille : ce qui attend, ce qui se fait, ses Cards en couleur, trois places, ce qui est clos rangé');
  },
  /* Montrer, copier, certifier, retirer : chaque geste dit ce qu'il a fait ; ce qui ne se défait pas demande d'abord. */
  async outils(size) {
    const app = await open(size), { pg } = app; await app.enter(); await show(pg, 'gold'); await last(pg); await said(pg, 'Only you see it.'); assert(await tool(pg, 'copy').isDisabled(), 'rien à copier tant que personne ne peut l’ouvrir');
    await tool(pg, 'show').click(); await said(pg, 'Anyone with its name opens it, on Decode.'); assert.deepEqual(app.calls('totehm_card_show'), [{ p_id:'gold', p_shown:true }]); assert(await tool(pg, 'show').evaluate(b => b === document.activeElement), 'le doigt et le clavier restent sur la touche'); await tool(pg, 'copy').click(); await said(pg, 'Its link is copied.'); assert.equal(await pg.evaluate(() => window.__copied), space + '/0.gold');
    let ask = says(pg, false); await tool(pg, 'certify').click(); assert.equal(await ask, 'Certify 0.gold? You say that it is yours, and that this is its true Story.'); assert.equal(app.calls('totehm_card_certify').length, 0); ask = says(pg, true); await tool(pg, 'certify').click(); await ask; await pg.locator('.tc-seal', { hasText:'Certified by its owner on 31 December 2026' }).waitFor(); assert.deepEqual(app.calls('totehm_card_certify'), [{ p_id:'gold', p_mine:true }]); assert.equal(await tool(pg, 'certify').count(), 0); assert.equal(await pg.evaluate(() => TCARD.state().slide), 'id'); await app.shot('certifiée');
    ask = says(pg, false); await tool(pg, 'remove').click(); assert.match(await ask, /^Remove 0\.gold\?/); assert.equal(app.calls('totehm_card_remove').length, 0); ask = says(pg, true); await tool(pg, 'remove').click(); await ask; await pg.locator('#art-status', { hasText:'0.gold is removed.' }).waitFor(); await pg.waitForFunction(() => !TCARD.state()); assert.equal(await paperOf(pg, 'gold').count(), 0); await pg.waitForTimeout(150); assert.deepEqual(app.gone, [own('g1.jpg'), own('g2.jpg')], 'ses fichiers partent avec elle');
    await done(app, 'montrer, copier, certifier, retirer : un geste, une phrase, une confirmation pour ce qui ne se défait pas');
  },
  /* Changer une Card : ses réponses reviennent, ce qu'on enlève ne part du serveur qu'une fois la Card enregistrée. */
  async changer(size) {
    const app = await open(size, { paper:false }), { pg } = app; await app.enter(); await show(pg, 'gold'); await last(pg); assert.equal(await pg.locator('.tc .outils a').getAttribute('href'), 'https://www.totehm.com/paper?for=object', 'la Certification vient avec le Paper'); await tool(pg, 'edit').click(); await step(pg, 'review'); assert.equal(new URL(pg.url()).pathname, '/object');
    await mine(pg).getByRole('button', { name:'Save its TOTEHM Card' }).waitFor(); await mine(pg).locator('.tcf img').waitFor(); assert.match(await mine(pg).locator('.tcf').innerText(), /0\.gold/); await app.shot('changer');
    await cell(pg, 'photo'); await step(pg, 'photo'); await mine(pg).locator('[data-media]').nth(1).waitFor(); await mine(pg).locator('[data-remove]').click(); await mine(pg).locator('.lien-add input').setInputFiles(PHOTO); await pg.waitForFunction(() => document.querySelectorAll('.tzv:not([inert]) [data-order=object] [data-media]').length === 2);
    await next(pg); await step(pg, 'review'); assert.deepEqual(app.gone, [], 'rien ne quitte le serveur avant l’enregistrement'); await cell(pg, 'direction'); await step(pg, 'direction'); await live(pg).locator('[data-key=music]:visible').fill(''); await live(pg).locator('[data-value=love]:visible').click(); assert.equal(await live(pg).locator('[data-key=music]:visible').inputValue(), '', 'une musique effacée ne revient pas'); await next(pg); await step(pg, 'review');
    await mine(pg).getByRole('button', { name:'Save its TOTEHM Card' }).click(); await step(pg, 'out'); await pg.locator('#sent-title', { hasText:'Its TOTEHM Card is saved.' }).waitFor(); const [c] = app.calls('totehm_card_save').map(b => b.p_card);
    assert.deepEqual([c.id, c.intention, c.music, c.words, c.media.length, c.facts], ['gold', 'love', null, 'We lost every match that year, then this one.', 2, { what:'Trophy', year:'1998' }]); assert.equal(app.calls('name_available').length, 0, 'elle garde son nom'); assert.equal(app.calls('story_create').length, 0, 'des mots inchangés n’écrivent rien dans le TOTEHM'); assert.equal(app.log.upload.filter(u => u.method === 'POST').length, 1, 'seule la nouvelle photo part');
    await pg.waitForTimeout(150); assert.equal(app.gone.length, 1); assert(!c.media.some(m => m.path === app.gone[0]) && /g[12]\.jpg$/.test(app.gone[0]), 'la photo enlevée s’efface, elle seule'); await pg.click('#sent-requests'); await paperOf(pg, 'gold').waitFor(); assert.match(await paperOf(pg, 'gold').innerText(), /Love/); await done(app, 'changer : ses réponses reviennent, une étape ramène au récapitulatif, rien ne se perd');
  },
  /* Certifiée, elle garde son nom et se scelle de nouveau. */
  async certifiée(size) {
    const app = await open(size), { pg } = app; await app.enter(); await show(pg, 'lisbon'); await last(pg); await tool(pg, 'edit').click(); await step(pg, 'review'); await mine(pg).getByText('It is certified. What you change here is sealed with today’s date.').waitFor(); assert(!await mine(pg).locator('[data-oui=mine]').isVisible());
    await cell(pg, 'name'); await step(pg, 'name'); await mine(pg).getByText('Its name is sealed with it.').waitFor(); assert(await live(pg).locator('[name=signature]:visible').evaluate(i => i.readOnly)); await next(pg); await step(pg, 'review');
    await mine(pg).getByRole('button', { name:'Save its TOTEHM Card' }).click(); await step(pg, 'out'); const [c] = app.calls('totehm_card_save').map(b => b.p_card); assert.deepEqual([c.id, c.box_ref, c.words, c.music?.title], ['lisbon', 's1', WORDS, 'Silence no sound']); assert.equal(app.calls('totehm_card_certify').length, 0); assert.deepEqual(app.gone, []); await done(app, 'une Card certifiée garde son nom ; ce qui change est scellé à la date du jour');
  },
  /* Une pièce livrée a sa Card : son nom est gravé, ses mots la suivent, il manque sa photo. */
  async livrée(size) {
    const app = await open(size, { rows:requests().map(r => r.id === 'road' ? { ...r, decode_published_at:null } : r) }), { pg } = app; await app.enter(); await show(pg, 'road'); assert.equal(await pg.evaluate(() => TCARD.state().slide), 'int'); await last(pg); await pg.getByRole('button', { name:'Make its TOTEHM Card' }).click(); await step(pg, 'photo');
    await mine(pg).locator('.snap input:not([capture])').setInputFiles(PHOTO); await mine(pg).locator('.snap img').waitFor(); await next(pg); await step(pg, 'review'); await cell(pg, 'name'); await step(pg, 'name'); await mine(pg).getByText('Its name is engraved on the piece.').waitFor(); await next(pg); await step(pg, 'review');
    await mine(pg).getByRole('button', { name:'Make its TOTEHM Card' }).click(); await step(pg, 'out'); const [c] = app.calls('totehm_card_save').map(b => b.p_card); assert.deepEqual([c.request, c.id, c.view, c.intention, c.facts.what, c.facts.maker], ['road', undefined, 'vision', 'love', 'Artwork', 'Ana Prata']); await pg.click('#sent-requests'); await paperOf(pg, 'new').waitFor(); assert.equal(await paperOf(pg, 'road').count(), 0, 'sa Card prend sa place'); await show(pg, 'new'); await last(pg); await pg.locator('.tc .ask .stage', { hasText:'Delivered' }).waitFor(); await done(app, 'une pièce livrée reçoit sa Card, et garde son dossier');
  },
  /* Un rechargement pendant un changement : la Card, ses photos et sa box sont là. */
  async rechargée(size) {
    const app = await open(size), { pg } = app; await app.enter(); await show(pg, 'gold'); await last(pg); await tool(pg, 'edit').click(); await step(pg, 'review'); await pg.waitForTimeout(450); await pg.reload(); await step(pg, 'review'); await mine(pg).locator('.tcf img').waitFor(); const save = mine(pg).getByRole('button', { name:'Save its TOTEHM Card' }); await save.waitFor(); await save.click(); await step(pg, 'out');
    const [c] = app.calls('totehm_card_save').map(b => b.p_card); assert.deepEqual([c.id, c.media.map(m => m.path), c.words], ['gold', [own('g1.jpg'), own('g2.jpg')], 'We lost every match that year, then this one.']); assert.deepEqual([app.gone, app.log.upload.filter(u => u.method === 'POST').length], [[], 0], 'rien ne repart, rien ne s’efface'); await done(app, 'un rechargement au milieu d’un changement ne perd rien');
  },
  async visiteur(size) {
    const app = await open(size, { session:false, network:url => url.hostname === 'www.totehm.com' ? { status:200, contentType:'text/html', body:'com' } : null }), { pg } = app; await pg.goto(space + '/cards'); await pg.locator('#my-places [data-place=object]').click(); await step(pg, 'piece'); assert.equal(new URL(pg.url()).pathname, '/object'); await pg.goto(space + '/cards'); await pg.locator('#art-status').getByRole('button', { name:'Connect with my TOTEHM' }).click(); await pg.waitForURL(u => u.pathname === '/auth'); assert.equal(new URL(pg.url()).searchParams.get('return'), '/cards'); await done(app, 'un visiteur voit les trois places, essaie, ou se connecte et revient à ses Cards');
  },
  /* La base des Cards n'est pas encore ouverte : les demandes vivent comme avant, rien ne promet une Card. */
  async fermée(size) {
    const app = await open(size, { network:url => /\/rpc\/totehm_card/.test(url.pathname) ? { status:404, contentType:'application/json', body:'{"code":"PGRST202","message":"no function"}' } : null }), { pg } = app; await app.enter(); assert.deepEqual(await pg.locator('#my-cards .tcf').evaluateAll(all => all.map(f => f.dataset.id)), ['dusk', 'tide', 'road']); assert.equal(await pg.locator('#art-status').textContent(), ''); await show(pg, 'road'); await last(pg); assert.equal(await pg.getByRole('button', { name:'Make its TOTEHM Card' }).count(), 0); app.log.errors = app.log.errors.filter(e => !/404/.test(e)); await done(app, 'base fermée : les demandes restent, rien n’est promis');
  },
  async panne(size) {
    let down = true; const app = await open(size, { network:url => down && url.pathname.endsWith('/rpc/totehmization_mine') ? { status:503, contentType:'application/json', body:'{"message":"down"}' } : null }), { pg } = app; await app.enter(); await pg.locator('#art-status', { hasText:'Your requests are unavailable.' }).waitFor(); assert.equal(await pg.locator('#my-cards .tcf').count(), 2, 'ses Cards restent'); down = false; await pg.getByRole('button', { name:'Try again' }).click(); await paperOf(pg, 'dusk').waitFor(); assert.equal(await pg.locator('#art-status').textContent(), ''); app.log.errors = app.log.errors.filter(e => !/503/.test(e)); await done(app, 'une panne le dit, garde le reste, et se répare d’une touche');
  }
};
const failed = [], SIZES = { grille:[[320, 568], [390, 844], [768, 1024], [1366, 768]], outils:[[320, 568], [1366, 768]], changer:[[390, 844], [1366, 768]] };
try {
  await Promise.all(Object.keys(suites).filter(name => !only || only === name).flatMap(name => (SIZES[name] || [[390, 844]]).map(size => suites[name](size).catch(error => { failed.push(name + size[0]); console.log(`FAIL ${name} ${size[0]}px : ${String(error?.stack || error).slice(0, 900)}`); }))));
} finally { await browser.close(); }
if (failed.length) { console.log('FAIL', failed.join(' ')); process.exit(1); }
