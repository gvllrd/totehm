// higher.boutique/atelier + /conquer — VENDRE LA SOLUTION (12/11/2026). Zéro réseau.
// Wah : « crée-moi un système qui va vendre la solution… un superbe dashboard
// Commercial et communication — Conquer the world, gamifié, où ça envoie
// automatiquement en appuyant sur des boutons ».
// On MESURE : la page partenaire dit les chiffres et ne laisse rien partir de bancal ;
// le cockpit compte des VILLES, ses boutons appellent le serveur, et il ne s'ouvre
// qu'à un administrateur.
// LANCER : node conquer.mjs /tmp
import { launch, page, ok, USER } from './harness.mjs';
const OUT = process.argv[2] || '.';
const browser = await launch();

const BOARD = {
  score: { prospects: 14, to_contact: 9, contacted: 3, replied: 1, signed: 1, refused: 0 },
  cities: [
    { city:'Lisbon', country:'PT', prospects:9, to_contact:5, contacted:2, replied:1, signed:1, galleries:7, conquered:true },
    { city:'Paris',  country:'FR', prospects:5, to_contact:4, contacted:1, replied:0, signed:0, galleries:5, conquered:false },
  ],
  file: Array.from({ length: 9 }, (_, i) => ({ id:'p' + i, name:'Galeria ' + i, city: i < 5 ? 'Lisbon' : 'Paris',
    segment:'gallery', rank: 3 - (i % 3), email:'g' + i + '@x.test', site:'x.test' })),
  due_followup: 2,
  applications: [{ id:'a1', kind:'gallery', name:'Galeria da Porta', city:'Lisbon', email:'porta@x.test',
    link:'https://x.test', word:'We show three painters who work on leather.', status:'new', created_at:'2026-11-12' }],
  recent: [{ name:'Galeria 0', city:'Lisbon', kind:'first', ok:true, error:'', at:'2026-11-12T09:00:00Z' },
           { name:'Galeria 1', city:'Lisbon', kind:'first', ok:false, error:'invalid address', at:'2026-11-12T09:01:00Z' }],
  templates: [{ slug:'gallery_first', subject:'One gallery per city — {{city}}', body:'Hello,\n\nWe are opening {{city}} with one partner gallery. We would like it to be {{name}}.\n\nWah' },
              { slug:'hotel_first', subject:'Something your guests cannot buy — {{city}}', body:'Hello,\n\nFor {{name}} in {{city}}.\n\nWah' }],
};
let QUOTE = null, ADDED = null, MARKED = null, SAVED = null, SENT = null, SHELF_SET = null, SHELF_DEL = [];
/* LE RAYON (06/12) — une pièce vendue, une pièce neuve arrivée de Printful hors vente. */
const SHELF = [
  { id:'g1', title:'Higher Champion Sweatshirt', details:'Heavy cotton.', image_url:'https://cdn.test/sweat.png', price:170, currency:'€',
    max_pieces:177, claimed:3, position:1, active:true, printful:true, sizes:['L','M','S'], printful_retail:52, orders:3 },
  { id:'g2', title:'Unisex Hoodie', details:null, image_url:null, price:0, currency:'€', folder:'unisex-hoodie-9',
    max_pieces:0, claimed:0, position:0, active:false, printful:true, sizes:['M','L'], printful_retail:41.5, orders:0 },
];
/* Le seau des photos d'une pièce, en mémoire : list · upload · move · remove, comme l'API Storage. */
const SEAU = new Map([['unisex-hoodie-9/1765000000000-aaaaa.jpg', 1], ['unisex-hoodie-9/1765000000001-bbbbb.jpg', 1]]);
const STORE = '/storage/v1/object/';
const network = (url, req) => {
  const p = url.pathname, m = req.method(); if(!p.startsWith(STORE)) return null;
  const j = () => { try{ return JSON.parse(req.postData() || '{}'); }catch(_){ return {}; } };
  const rep = b => ({ status:200, contentType:'application/json', body: JSON.stringify(b) });
  if(p === STORE + 'list/totehm-cloth-support'){ const pre = j().prefix.replace(/\/$/, '') + '/';
    return rep([...SEAU.keys()].filter(k => k.startsWith(pre)).map(k => ({ name: k.slice(pre.length) })).sort((a, b) => a.name < b.name ? -1 : 1)); }
  if(p === STORE + 'move'){ const b = j(); SEAU.delete(b.sourceKey); SEAU.set(b.destinationKey, 1); return rep({ message:'ok' }); }
  if(p === STORE + 'totehm-cloth-support' && m === 'DELETE'){ for(const k of j().prefixes) SEAU.delete(k); return rep([]); }
  if(p.startsWith(STORE + 'totehm-cloth-support/') && m === 'POST'){ SEAU.set(decodeURIComponent(p.slice((STORE + 'totehm-cloth-support/').length)), 1); return rep({ Key:'x' }); }
  return null;
};
const rpc = {
  totehmization_queue:[{ id:'art-test',kind:'artwork',status:'artist_agreed',artist:'Artist fixture',budget_cents:80000,
    box:{kind:'habit',text:'Write a page each morning',is:['focus'],matter:[]} },
    {id:'lux-test',kind:'luxury',status:'requested',budget_cents:50000,deposit_cents:5000,deposit_paid_at:'2027-01-01',deposit_refunded_at:null,brief:{artist:'Ana Prata'},
      box:{kind:'story',text:'The winter I waited',is:[],matter:[]} }],
  totehmization_action:body=>{QUOTE=body;return {status:'quoted'};},
  totehmization_verified_supports:[],
  cloth_shelf: () => ({ pieces: SHELF }),
  cloth_shelf_set: b => { SHELF_SET = b; if(b.p_active && !(b.p_price > 0)) return { error:'no_price' };
    Object.assign(SHELF.find(p => p.id === b.p_id), { title:b.p_title, image_url:b.p_image_url, max_pieces:b.p_max_pieces,
      price:b.p_price, position:b.p_position, active:b.p_active }); return { ok:true }; },
  cloth_shelf_delete: b => { SHELF_DEL.push(b.p_id); if(b.p_id === 'g1') return { error:'has_orders' };
    SHELF.splice(SHELF.findIndex(p => p.id === b.p_id), 1); return { ok:true }; },
  outreach_board: () => BOARD,
  outreach_add: b => { ADDED = b.p_rows; return { ok:true, added: b.p_rows.length }; },
  outreach_application_mark: b => { MARKED = b; return { ok:true }; },
  outreach_template_set: b => { SAVED = b; return { ok:true }; },
};
const tables = { profiles: [{ pseudo:'Vallerand' }] };
const RENDUS = [];
const functions = { 'totehmization-checkout': b => { RENDUS.push(b); return { refunded:true }; }, atelier: b => { SENT = b; return b.action === 'send' ? { ok:true, claimed:9, sent:9, failed:[] } : { ok:true, to:'wah@example.test' }; } };

// ══ /atelier — LA PAGE QU'ON MET DANS UN EMAIL ════════════════════════
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique',
    rpc, tables, functions, session:false });
  let APPLY = null;
  pg.on('request', r => { if(r.url().includes('/functions/v1/atelier')) { try{ APPLY = JSON.parse(r.postData() || '{}'); }catch(_){} } });
  await pg.goto('https://www.higher.boutique/atelier');
  await pg.waitForFunction(() => window.__totehm_atelier);
  const txt = await pg.evaluate(() => document.body.textContent.replace(/\s+/g, ' '));
  ok(/TOTEHM Paper/.test(txt)&&/Artwork from €1,500/.test(txt)&&/Streetwear from €300/.test(txt)&&/Luxury hand-painting from €500/.test(txt),
    'the partner page describes the Paper and the three request formats');
  ok(!/55 %|20 %|770 €|city exclusivity|within 48 hours/.test(txt),
    'the page omits former commercial terms and unconfirmed commitments');
  // ⚠️ RIEN QUI NE SOIT VRAI : pas de nom emprunté, pas de « en pourparler avec ».
  ok(!/in talks|in discussion|partnership with (Herm|Louis|Gucci)|official partner/i.test(txt),
    '12/11 · aucune phrase qui emprunte un nom : la page ne dit que des choses vraies');
  // Les deux portes changent les mots, pas le formulaire.
  const p1 = await pg.getAttribute('#f-name', 'placeholder');
  await pg.click('#d-artist');
  const p2 = await pg.getAttribute('#f-name', 'placeholder');
  ok(/gallery/i.test(p1) && /your name/i.test(p2) && (await pg.evaluate(() => window.__totehm_atelier().kind)) === 'artist',
    'deux portes, un seul formulaire : seuls les mots changent');
  await pg.click('#d-gallery');
  // Rien de bancal ne part.
  await pg.click('#go');
  ok(/your name/i.test(await pg.textContent('#note')) && !APPLY, 'sans nom, rien ne part');
  await pg.fill('#f-name', 'Galeria da Porta');
  await pg.fill('#f-city', 'Lisbon');
  await pg.fill('#f-email', 'pas-un-email');
  await pg.click('#go');
  ok(/email/i.test(await pg.textContent('#note')) && !APPLY, 'sans email valable, rien ne part');
  await pg.fill('#f-email', 'porta@example.test');
  await pg.fill('#f-link', 'https://galeriadaporta.test');
  await pg.fill('#f-word', 'Three painters who work on leather.');
  await pg.click('#go');
  await pg.waitForFunction(() => window.__totehm_atelier().sent);
  ok(APPLY && APPLY.action === 'apply' && APPLY.kind === 'gallery' && APPLY.name === 'Galeria da Porta'
     && APPLY.city === 'Lisbon' && APPLY.email === 'porta@example.test' && APPLY.website === '',
    'une candidature part entière, et le pot de miel part VIDE ' + JSON.stringify({ k: APPLY?.kind, pot: APPLY?.website }));
  ok(/application received/i.test(await pg.textContent('#note')) && (await pg.inputValue('#f-name')) === '',
    'la page remercie et se vide — on ne renvoie pas deux fois la même candidature');
  await pg.screenshot({ path: OUT + '/atelier.png', fullPage: true });
  log.errors = log.errors.filter(e => !/404|Failed to load/.test(e));
  ok(!log.errors.length, 'atelier : aucune erreur ' + log.errors.join(' | '));
}

// ══ /conquer — LE COCKPIT ═════════════════════════════════════════════
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, functions, network });
  await pg.goto('https://www.higher.boutique/conquer');
  await pg.waitForFunction(() => window.__totehm_conquer && window.__totehm_conquer().admin);
  const d = await pg.evaluate(() => window.__totehm_conquer());
  ok(d.cities === 2 && d.won === 1 && d.due === 2 && d.apps === 1, 'le cockpit lit tout d\'une seule traite ' + JSON.stringify(d));
  // LE SEUL COMPTEUR QUI COMPTE : des villes, pas des emails.
  const hero = await pg.evaluate(() => ({ n: document.querySelector('#hero b').textContent,
    mot: document.querySelector('#hero span').textContent, rang: document.querySelector('#rank').textContent }));
  ok(hero.n === '1' && /city conquered/.test(hero.mot) && hero.rang === 'FIRST BLOOD',
    '12/11 · le chiffre en gros est une VILLE CONQUISE, et le rang monte avec elles ' + JSON.stringify(hero));
  const villes = await pg.evaluate(() => [...document.querySelectorAll('.city')].map(c => ({
    nom: c.querySelector('.n').textContent, etat: c.querySelector('.st').textContent,
    won: c.classList.contains('is-won'), barre: c.querySelector('.bar i').style.width })));
  ok(villes[0].nom === 'Lisbon' && villes[0].won && villes[0].etat === 'conquered'
     && !villes[1].won && villes[1].etat === 'in progress',
    'la carte dit l\'état de chaque ville ' + JSON.stringify(villes));
  ok(!await pg.locator('#b-first').isVisible() && !await pg.locator('#b-follow').isVisible()
     && !await pg.locator('.city [data-city="Lisbon"]').isVisible(), 'legacy campaign commands stay closed');
  await pg.getByRole('button',{name:'Validate quote'}).first().click();
  await pg.locator('#request-editor [name="artistic_cents"]').fill('700');
  await pg.locator('#request-editor [name="vat_cents"]').fill('140');
  await pg.locator('#request-editor [name="terms"]').fill('Delivery terms agreed in the fixture.');
  await pg.getByRole('button',{name:'Confirm',exact:true}).click();
  await pg.waitForFunction(()=>!document.getElementById('request-editor').open);
  ok(QUOTE?.p_action==='quote' && QUOTE.p_details.artistic_cents===70000 && QUOTE.p_details.vat_cents===14000,
    'the founder validates the detailed quote in the common queue');
  // Refuser une demande dont l'acompte est payé le rend aussitôt, une fois, et la page le dit avant puis après.
  const luxe=pg.locator('[data-request-id="lux-test"]');
  ok(/Artist in mind: Ana Prata/.test(await luxe.innerText())&&/Deposit €50\.00, paid/.test(await luxe.innerText()),'the queue shows the wished artist and the paid deposit');
  await luxe.getByRole('button',{name:'Decline'}).click();
  ok(/€50\.00, goes back to the member/.test(await pg.locator('#request-action-note').innerText()),'declining says that the deposit goes back');
  await pg.getByRole('button',{name:'Confirm',exact:true}).click();
  await pg.waitForFunction(()=>/Deposit returned/.test(document.getElementById('request-note').textContent));
  ok(RENDUS.length===1&&RENDUS[0].action==='refund'&&RENDUS[0].request_id==='lux-test','the deposit is returned once');
  ok(!log.functions.some(f=>f.body.action==='send'),'no campaign or artist message was sent');
  // Ajouter des prospects : on colle, on range.
  await pg.click('#d-add summary');
  await pg.selectOption('#a-segment', 'hotel');
  await pg.selectOption('#a-rank', '3');
  await pg.fill('#a-rows', 'Hotel Un ; Lisbon ; un@x.test ; un.test\nHotel Deux ; Lisbon ; deux@x.test\n\n');
  await pg.click('#b-add');
  await pg.waitForFunction(() => /added/.test(document.querySelector('#add-n').textContent));
  ok(ADDED && ADDED.length === 2 && ADDED[0].segment === 'hotel' && ADDED[0].rank === 3
     && ADDED[0].name === 'Hotel Un' && ADDED[0].city === 'Lisbon' && ADDED[1].email === 'deux@x.test',
    'une liste collée se range en prospects ' + JSON.stringify(ADDED && ADDED[0]));
  // Les candidatures, et les mots.
  await pg.click('[data-keep="a1"]');
  await pg.waitForTimeout(250);
  ok(MARKED && MARKED.p_id === 'a1' && MARKED.p_status === 'kept', 'une candidature se garde d\'un tap');
  await pg.click('#d-words summary');
  const mots = await pg.evaluate(() => ({ slug: document.querySelector('#w-slug').value,
    sujet: document.querySelector('#w-subject').value, corps: document.querySelector('#w-body').value.length }));
  ok(mots.slug === 'gallery_first' && /One gallery per city/.test(mots.sujet) && mots.corps > 30,
    'les mots se lisent et se changent sans déployer ' + JSON.stringify({ s: mots.slug }));
  await pg.fill('#w-subject', 'One gallery in {{city}}');
  await pg.click('#b-words');
  await pg.waitForFunction(() => /saved/.test(document.querySelector('#words-n').textContent));
  ok(SAVED && SAVED.p_slug === 'gallery_first' && SAVED.p_subject === 'One gallery in {{city}}',
    'les mots partent en base, pas dans le code');
  // ══ LE RAYON — tout ce que Wah tapait dans Supabase, ici (06/12) ══
  await pg.waitForFunction(() => window.__totehm_conquer().shelf === 2);
  const rayon = await pg.evaluate(() => [...document.querySelectorAll('#shelf .pc')].map(c => ({
    nom: c.querySelector('[data-k="title"]').value, on: c.classList.contains('is-on'), tags: c.querySelector('.m').textContent })));
  ok(rayon[0].on && /3 sold · 174 left/.test(rayon[0].tags) && !rayon[1].on && /Off sale/.test(rayon[1].tags) && /Printful 41.5/.test(rayon[1].tags),
    'le rayon montre chaque pièce, vendues, restantes, en vente ou non ' + JSON.stringify(rayon.map(r => r.tags)));
  const neuve = '#shelf .pc[data-id="g2"]';
  await pg.check(neuve + ' [data-k="on"]');
  await pg.click(neuve + ' [data-k="save"]');
  await pg.waitForFunction(s => /price/.test(document.querySelector(s + ' .note').textContent), neuve);
  ok(SHELF_SET && SHELF_SET.p_active === true && !SHELF[1].active, 'sans prix, le serveur refuse la mise en vente et la page le dit');
  // LES PHOTOS — ce que la vue Cloth fait défiler de haut en bas (06/12).
  const ph = neuve + ' .ph';
  await pg.waitForFunction(s => document.querySelectorAll(s + ' figure').length === 2, ph);
  await pg.setInputFiles(ph + ' [data-ph="add"]', [{ name:'dos.png', mimeType:'image/png', buffer: Buffer.from('89504e470d0a1a0a', 'hex') },
    { name:'face.jpg', mimeType:'image/jpeg', buffer: Buffer.from('ffd8ffe0', 'hex') }]);
  await pg.waitForFunction(s => document.querySelectorAll(s + ' figure').length === 4, ph);
  ok([...SEAU.keys()].filter(k => k.startsWith('unisex-hoodie-9/')).length === 4 && [...SEAU.keys()].some(k => /\.png$/.test(k)),
    'des photos s\'envoient d\'un geste dans le dossier de la pièce');
  await pg.click(ph + ' figure:nth-child(4) [data-ph="first"]');
  await pg.waitForFunction(s => document.querySelector(s + ' figure.is-first')?.dataset.n.startsWith('000-'), ph);
  ok(true, 'une photo choisie passe EN PREMIER : c\'est elle que la boutique montre d\'abord');
  await pg.click(ph + ' figure:nth-child(2) [data-ph="del"]');
  ok((await pg.$$(ph + ' figure')).length === 4 && [...SEAU.keys()].length === 4, 'retirer une photo demande un second geste');
  await pg.click(ph + ' figure:nth-child(2) [data-ph="del"]');
  await pg.waitForFunction(s => document.querySelectorAll(s + ' figure').length === 3, ph);
  ok([...SEAU.keys()].length === 3, 'au second geste, la photo quitte le dossier');
  await pg.fill(neuve + ' [data-k="title"]', 'Higher Hoodie');
  await pg.fill(neuve + ' [data-k="img"]', 'https://cdn.test/hoodie.png');
  await pg.fill(neuve + ' [data-k="units"]', '40');
  await pg.fill(neuve + ' [data-k="price"]', '120');
  await pg.fill(neuve + ' [data-k="pos"]', '2');
  await pg.check(neuve + ' [data-k="on"]');
  await pg.click(neuve + ' [data-k="save"]');
  await pg.waitForFunction(s => /saved/.test(document.querySelector(s + ' .note')?.textContent || ''), neuve);
  ok(SHELF_SET.p_title === 'Higher Hoodie' && SHELF_SET.p_image_url === 'https://cdn.test/hoodie.png' && SHELF_SET.p_max_pieces === 40
     && SHELF_SET.p_price === 120 && SHELF_SET.p_position === 2 && SHELF_SET.p_active === true
     && await pg.evaluate(s => document.querySelector(s).classList.contains('is-on'), neuve),
    'nom, photo, unités, prix, ordre et mise en vente partent en UN geste ' + JSON.stringify(SHELF_SET));
  await pg.click('#shelf .pc[data-id="g1"] [data-k="del"]');
  ok(!SHELF_DEL.length, 'supprimer demande un second geste : le premier n\'efface rien');
  await pg.click('#shelf .pc[data-id="g1"] [data-k="del"]');
  await pg.waitForFunction(() => /orders/.test(document.querySelector('#shelf .pc[data-id="g1"] .note').textContent));
  ok(SHELF_DEL[0] === 'g1' && SHELF.length === 2, 'une pièce qui a des commandes ne se supprime pas, la page dit pourquoi');
  await pg.click(neuve + ' [data-k="del"]');
  await pg.click(neuve + ' [data-k="del"]');
  await pg.waitForFunction(() => window.__totehm_conquer().shelf === 1);
  ok(SHELF_DEL[1] === 'g2' && !(await pg.$(neuve)), 'une pièce sans commande se supprime en deux gestes');
  await pg.screenshot({ path: OUT + '/conquer.png', fullPage: true });
  log.errors = log.errors.filter(e => !/404|Failed to load/.test(e));
  ok(!log.errors.length, 'conquer : aucune erreur ' + log.errors.join(' | '));
}

// ══ LA PORTE — le cockpit ne s'ouvre pas à n'importe qui ══════════════
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique',
    rpc: { ...rpc, outreach_board: () => ({ error:'forbidden' }) }, tables, functions });
  await pg.goto('https://www.higher.boutique/conquer');
  await pg.waitForFunction(() => /not an administrator/.test(document.querySelector('#gate-n').textContent));
  const vu = await pg.evaluate(() => ({ board: document.querySelector('#board').classList.contains('hide'),
    gate: !document.querySelector('#gate').classList.contains('hide'),
    rien: !document.querySelector('.city') && !document.querySelector('[data-city]') }));
  ok(vu.board && vu.gate && vu.rien, 'un compte qui n\'est pas administrateur ne voit RIEN ' + JSON.stringify(vu));
  log.errors = log.errors.filter(e => !/404|Failed to load/.test(e));
  ok(!log.errors.length, 'porte : aucune erreur ' + log.errors.join(' | '));
}
await browser.close();
