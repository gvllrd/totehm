// higher.boutique · le sélecteur cinq vues — LE + DE TOTEHM.COM, POUR AJOUTER UNE BOX SANS QUITTER LA BOUTIQUE (06/12).
// Wah : « à la fin de la liste de box, un plus — le plus de totehm.com — pour rajouter une box », même quand le
// TOTEHM est vide, et même quand il est rempli. Zéro réseau. LANCER : node boutique_add_box.mjs /tmp
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '';
const T = { habits:[{ t:'Run the hill', i:'fight' }], objectives:[], repulsions:[{ id:'r1', text:'Scrolling at night', is:['focus'] }],
  stories:[], visions:[] };
const APPELS = [];
const rpc = {
  my_totehm: () => JSON.parse(JSON.stringify(T)),
  totehm_complete: { complete:true, any:true }, my_streetwear_test_mode:false, my_media_shots:[], my_spot_shots:[], sso_epoch:1,
  luxury_access: { ok:true }, my_box_matter: b => ({ text: b.p_ref, view:'habits', palette:['#E24B4A'], matter:{}, extra:{} }), my_box_shots: [],
  habit_create: b => { APPELS.push(['habit_create', b]);
    if(!T.habits.some(h => h.t === b.p_text)) T.habits.push({ t: b.p_text }); return { ok:true, ref: b.p_text }; },
  objective_create: b => { APPELS.push(['objective_create', b]); T.objectives.push({ id:'o9', text: b.p_text, is:[] }); return 'o9'; },
  vision_create: b => { APPELS.push(['vision_create', b]); T.visions.push({ id:'v9', text: b.p_text, is:[] }); return 'v9'; },
};
const tables = { totehm_cloth_support:[{ id:'s1', title:'Champion', max_pieces:50, claimed:3, price:170, active:true, position:1,
  printful_variant_map:{ M:{ variant_id:1, availability:'active' } } }], artistic_styles:[], profiles:[{ pseudo:'Wah' }] };
const network = url => /printful\.test|stoner-method/.test(url.href) ? { status:200, contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg"/>' } : null;
const browser = await launch();
const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network });
const D = () => pg.evaluate(() => window.__totehm_boutique().tz);
await pg.goto('https://www.higher.boutique/?mode=totehmize');
await pg.waitForFunction(() => window.__totehm_boutique?.().tz.on);
await pg.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key:'PageDown', bubbles:true })));
await pg.waitForTimeout(650);
await pg.click('#tz-kind'); await pg.click('#tz-cl-sizes .tz-sz:not([disabled])'); await pg.click('#tz-cl-next');
await pg.waitForFunction(() => window.__totehm_boutique().tz.ici === 'left');
await pg.click('#tz-totem'); await pg.waitForTimeout(700);
await pg.click('#bv-grind-toggle'); await pg.waitForTimeout(400);
await pg.click('[data-bv-view="habits"]');
await pg.waitForSelector('#tz-boxes .bv-bx');
// 1 · Le + vit au BOUT de la liste, même rempli — la touche du TOTEHM déployé de totehm.com, à la couleur de la vue.
const bout = await pg.evaluate(() => { const k = [...document.getElementById('tz-boxes').children], b = k.at(-1).querySelector('button[data-bv-plus]');
  return { dernier: k.at(-1).className, avant: k.at(-2)?.className, capuchon: b?.classList.contains('bq-paper-key'),
    couleur: b?.style.getPropertyValue('--key-color'), plus: !!b?.querySelector('svg path'), mot: k.at(-1).textContent.trim(), label: b?.getAttribute('aria-label') }; });
ok(/bv-add/.test(bout.dernier) && /bv-bx/.test(bout.avant) && bout.capuchon && bout.couleur === '#333366' && bout.plus && bout.mot === '' && bout.label === 'Add a habit',
  'le + du TOTEHM déployé (capuchon en relief, arête navy des Habits, rien d\'écrit dessous) ferme la liste ' + JSON.stringify(bout));
if(OUT){ await pg.locator('#tz-boxes .bv-add').scrollIntoViewIfNeeded(); await pg.screenshot({ path: OUT + '/add_box_plus.png' }); }
// 2 · Tapé, il ouvre une COUCHE plein écran, la box neuve EN HAUT : le clavier monte dessous.
await pg.click('#tz-boxes [data-bv-plus]');
await pg.waitForFunction(() => document.getElementById('bv-write').open);
const neuve = await pg.evaluate(() => { const b = document.getElementById('bv-write-box'), r = b.getBoundingClientRect(), cs = getComputedStyle(b);
  return { natif: b.classList.contains('dc-bx'), skin: b.style.getPropertyValue('--skin'), pointilles: cs.outlineStyle,
    focus: document.activeElement?.id, haut: Math.round(r.top), bas: Math.round(r.bottom), ecran: innerHeight, kicker: document.getElementById('bv-write-k').textContent }; });
ok(neuve.natif && neuve.skin === '#333366' && neuve.pointilles === 'dashed' && neuve.focus === 'bv-new-t' && neuve.kicker === 'my habits'
   && neuve.bas < neuve.ecran * 0.4,
  'la box Habit vierge s\'ouvre au-dessus de tout, dans le tiers haut de l\'écran (le clavier ne la cache pas) ' + JSON.stringify(neuve));
await pg.waitForTimeout(400);
if(OUT) await pg.screenshot({ path: OUT + '/add_box_writing.png' });
await pg.click('#bv-write-go');
ok(/Write your box first/.test(await pg.textContent('#bv-new-n')) && !APPELS.length, 'vide, rien ne part');
// 3 · LE PIÈGE DU TÉLÉPHONE : une touche Entrée PENDANT la frappe ne valide rien (« Boit d », 06/12).
await pg.fill('#bv-new-t', 'Cold shower at da');
await pg.evaluate(() => document.getElementById('bv-new-t').dispatchEvent(new KeyboardEvent('keydown', { key:'Enter', keyCode:229, isComposing:true, bubbles:true })));
await pg.evaluate(() => document.getElementById('bv-new-t').dispatchEvent(new KeyboardEvent('keydown', { key:'Enter', bubbles:true })));
await pg.waitForTimeout(200);
ok(!APPELS.length && (await pg.evaluate(() => document.getElementById('bv-write').open)), 'une touche Entrée seule n\'envoie jamais une box à moitié écrite');
// …le retour à la ligne, lui, arrive une fois le mot fini : la box part entière.
await pg.fill('#bv-new-t', 'Cold shower at dawn');
await pg.press('#bv-new-t', 'Enter');
await pg.waitForFunction(() => window.__totehm_boutique().tz.element === 'habit');
ok(APPELS[0][0] === 'habit_create' && APPELS[0][1].p_text === 'Cold shower at dawn' && APPELS.length === 1,
  'la Habit part ENTIÈRE, une seule fois, par habit_create ' + JSON.stringify(APPELS));
ok((await D()).project === 'box' && !(await pg.evaluate(() => document.getElementById('bv-write').open)),
  'la couche se referme et la box écrite devient aussitôt le choix à totémiser');
// 4 · Un objectif exige sa deadline (sinon c'est une vision) ; une vision n'en a pas.
await pg.evaluate(() => window.__test_reset = 1);
const { pg: p2, log: l2 } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network });
await p2.goto('https://www.higher.boutique/?mode=totehmize');
await p2.waitForFunction(() => window.__totehm_boutique?.().tz.on);
await p2.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key:'PageDown', bubbles:true })));
await p2.waitForTimeout(650);
await p2.click('#tz-kind'); await p2.click('#tz-cl-sizes .tz-sz:not([disabled])'); await p2.click('#tz-cl-next');
await p2.waitForFunction(() => window.__totehm_boutique().tz.ici === 'left');
await p2.click('#tz-totem'); await p2.waitForTimeout(700);
await p2.click('#bv-grind-toggle'); await p2.waitForTimeout(400);
await p2.click('[data-bv-view="objectives"]');
await p2.waitForSelector('#tz-boxes .bv-add');
ok(!(await p2.$('#tz-boxes .bv-bx')) && (await p2.getAttribute('#tz-boxes [data-bv-plus]', 'aria-label')) === 'Add an objective'
   && (await p2.evaluate(() => document.querySelector('#tz-boxes [data-bv-plus]').style.getPropertyValue('--key-color'))) === '#36498c',
  'une vue VIDE montre quand même son + : le premier objectif s\'écrit ici');
await p2.click('#tz-boxes [data-bv-plus]');
await p2.waitForFunction(() => document.getElementById('bv-write').open);
await p2.fill('#bv-new-t', 'Marathon in May');
await p2.click('#bv-write-go');
ok(/deadline/.test(await p2.textContent('#bv-new-n')) && !APPELS.some(a => a[0] === 'objective_create'),
  'sans deadline, un objectif ne part pas — la page dit que ce serait une vision');
const dans90 = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);
await p2.fill('#bv-new-d', dans90);
await p2.click('#bv-write-go');
await p2.waitForFunction(() => window.__totehm_boutique().tz.element === 'objective');
const o = APPELS.find(a => a[0] === 'objective_create');
ok(o && o[1].p_text === 'Marathon in May' && o[1].p_target.startsWith(dans90), 'l\'objectif part avec SA deadline ' + JSON.stringify(o));
for(const L of [log, l2]) L.errors = L.errors.filter(x => !/404|Failed to load|net::/.test(x));
ok(![...log.errors, ...l2.errors].length, 'aucune erreur ' + [...log.errors, ...l2.errors].join(' | '));
await browser.close();
