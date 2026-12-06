// higher.boutique · le sélecteur cinq vues — LE + DE TOTEHM.COM, POUR AJOUTER UNE BOX SANS QUITTER LA BOUTIQUE (06/12).
// Wah : « à la fin de la liste de box, un plus — le plus de totehm.com — pour rajouter une box », même quand le
// TOTEHM est vide, et même quand il est rempli. Zéro réseau. LANCER : node boutique_add_box.mjs /tmp
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '';
const T = { habits:[{ t:'Run the hill', i:'fight' }], objectives:[], repulsions:[{ id:'r1', text:'Scrolling at night', is:['focus'] }],
  stories:[], visions:[] };
const APPELS = [];
let SANS_NOM = false;
const rpc = {
  my_totehm: () => JSON.parse(JSON.stringify(T)),
  totehm_complete: { complete:true, any:true }, my_streetwear_test_mode:false, my_media_shots:[], my_spot_shots:[], sso_epoch:1,
  luxury_access: { ok:true }, my_box_matter: b => ({ text: b.p_ref, view:'habits', palette:['#E24B4A'], matter:{}, extra:{} }), my_box_shots: [],
  habit_create: b => { APPELS.push(['habit_create', b]); if(SANS_NOM) return { error:'no_name' };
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
// 1 · Le + vit au BOUT de la liste, même rempli — la touche ronde de totehm.com, son mot dessous.
const bout = await pg.evaluate(() => { const k = [...document.getElementById('tz-boxes').children];
  return { dernier: k.at(-1).className, avant: k.at(-2)?.className, touche: !!k.at(-1).querySelector('button.k2[data-bv-plus] svg path'),
    mot: k.at(-1).textContent.trim() }; });
ok(/bv-add/.test(bout.dernier) && /bv-bx/.test(bout.avant) && bout.touche && bout.mot === 'Add a habit',
  'le + de totehm.com ferme la liste des Habits, même quand elle est remplie ' + JSON.stringify(bout));
// 2 · Tapé, il devient une BOX vierge au rendu natif, cerclée de pointillés, prête à écrire.
await pg.click('#tz-boxes [data-bv-plus].k2');
const neuve = await pg.evaluate(() => { const b = document.querySelector('#tz-boxes .bv-new'), cs = getComputedStyle(b);
  return { natif: b.classList.contains('dc-bx'), skin: b.style.getPropertyValue('--skin'), pointilles: cs.outlineStyle,
    focus: document.activeElement?.id }; });
ok(neuve.natif && neuve.skin === '#333366' && neuve.pointilles === 'dashed' && neuve.focus === 'bv-new-t',
  'le + devient une box Habit vierge (navy), en pointillés, le curseur dedans ' + JSON.stringify(neuve));
if(OUT) await pg.screenshot({ path: OUT + '/add_box_writing.png' });
await pg.click('[data-bv-save]');
ok(/Write your box first/.test(await pg.textContent('#bv-new-n')) && !APPELS.length, 'vide, rien ne part');
// 3 · Écrite, elle part dans le TOTEHM et devient LE CHOIX à totémiser.
await pg.fill('#bv-new-t', 'Cold shower at dawn');
await pg.keyboard.press('Enter');
await pg.waitForFunction(() => window.__totehm_boutique().tz.element === 'habit');
const apres = await pg.evaluate(() => [...document.querySelectorAll('#tz-boxes .bv-bx')].map(b => b.dataset.tzRef));
ok(APPELS[0][0] === 'habit_create' && APPELS[0][1].p_text === 'Cold shower at dawn',
  'la Habit part par habit_create, le compte vient de la session ' + JSON.stringify(APPELS[0]));
ok((await D()).project === 'box', 'la box écrite devient aussitôt le choix à totémiser ' + JSON.stringify(apres));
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
ok(!(await p2.$('#tz-boxes .bv-bx')) && /Add an objective/.test(await p2.textContent('#tz-boxes')),
  'une vue VIDE montre quand même son + : le premier objectif s\'écrit ici');
await p2.click('#tz-boxes [data-bv-plus].k2');
await p2.fill('#bv-new-t', 'Marathon in May');
await p2.click('[data-bv-save]');
ok(/deadline/.test(await p2.textContent('#bv-new-n')) && !APPELS.some(a => a[0] === 'objective_create'),
  'sans deadline, un objectif ne part pas — la page dit que ce serait une vision');
const dans90 = new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10);
await p2.fill('#bv-new-d', dans90);
await p2.click('[data-bv-save]');
await p2.waitForFunction(() => window.__totehm_boutique().tz.element === 'objective');
const o = APPELS.find(a => a[0] === 'objective_create');
ok(o && o[1].p_text === 'Marathon in May' && o[1].p_target.startsWith(dans90), 'l\'objectif part avec SA deadline ' + JSON.stringify(o));
// 5 · Sans nom de TOTEHM, une Habit ne naît pas : la page le dit et mène au nom.
SANS_NOM = true;
const { pg: p3, log: l3 } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network });
await p3.goto('https://www.higher.boutique/?mode=totehmize');
await p3.waitForFunction(() => window.__totehm_boutique?.().tz.on);
await p3.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key:'PageDown', bubbles:true })));
await p3.waitForTimeout(650);
await p3.click('#tz-kind'); await p3.click('#tz-cl-sizes .tz-sz:not([disabled])'); await p3.click('#tz-cl-next');
await p3.waitForFunction(() => window.__totehm_boutique().tz.ici === 'left');
await p3.click('#tz-totem'); await p3.waitForTimeout(700);
await p3.click('#bv-grind-toggle'); await p3.waitForTimeout(400);
await p3.click('[data-bv-view="habits"]');
await p3.click('#tz-boxes [data-bv-plus].k2');
await p3.fill('#bv-new-t', 'Read ten pages');
await p3.click('[data-bv-save]');
await p3.waitForFunction(() => /TOTEHM name/.test(document.getElementById('bv-new-n')?.textContent || ''));
ok(!!(await p3.$('#bv-new-n [data-tz-com]')) && (await p3.inputValue('#bv-new-t')) === 'Read ten pages',
  'sans nom, la Habit reste écrite et la page mène au choix du nom');
for(const L of [log, l2, l3]) L.errors = L.errors.filter(x => !/404|Failed to load|net::/.test(x));
ok(![...log.errors, ...l2.errors, ...l3.errors].length, 'aucune erreur ' + [...log.errors, ...l2.errors, ...l3.errors].join(' | '));
await browser.close();
