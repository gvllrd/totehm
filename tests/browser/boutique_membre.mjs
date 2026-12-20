// higher.boutique · L'ESPACE MEMBRE, AVEC ET SANS TOTEHM (06/12). Zéro réseau. LANCER : node boutique_membre.mjs /tmp
// Wah : « gros boulot au niveau de l'espace membre (avec un totehm et sans totehm) ». En tête, une phrase qui dit où l'on
// en est et UN geste pour avancer ; sans compte, seuls Dope news et Contact ; un geste d'atelier ferme le tableau et ouvre
// le losange sur le choix de l'élément.
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '';
const VIDE = { habits:[], objectives:[], visions:[], repulsions:[], stories:[] };
const PLEIN = { habits:[{ t:'Run the hill' }, { t:'Cold shower' }], objectives:[{ id:'o1', text:'Marathon in May' }], visions:[{ id:'v1', text:'A studio by the sea' }], repulsions:[], stories:[] };
const browser = await launch();
const ouvrir = async ({ session, board, totehm }) => {
  const r = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', session,
    rpc:{ my_boutique_board:() => board, my_totehm:() => totehm, sso_epoch:1, my_media_shots:[], my_spot_shots:[], luxury_access:{ ok:true },
      totehm_complete:{ complete:true, any:true } },
    tables:{ profiles:[{ pseudo:'Vallerand' }], totehm_cloth_support:[{ id:'s1', title:'Champion', max_pieces:50, claimed:3, price:170, active:true, position:1,
      printful_variant_map:{ M:{ variant_id:1, availability:'active' } } }], artistic_styles:[] } });
  await r.pg.goto('https://www.higher.boutique/experience');
  await r.pg.waitForFunction(() => window.__totehm_boutique);
  await r.pg.click('#bq-flip');
  await r.pg.waitForFunction(() => document.getElementById('hb').classList.contains('is-pret') && document.getElementById('hb-hero').childElementCount > 0);
  return r;
};
const vu = pg => pg.evaluate(() => ({ lead: document.querySelector('#hb-hero .hb-lead')?.textContent || '',
  cta: [...document.querySelectorAll('#hb-hero .hb-cta button')].map(b => b.textContent),
  onglets: [...document.querySelectorAll('#hb-tabs button')].filter(b => b.offsetParent).map(b => b.dataset.hbTab),
  tab: document.getElementById('hb').dataset.tab, puces: [...document.querySelectorAll('#hb-hero .hb-views span')].map(s => s.textContent) }));
// 1 · Sans compte : une promesse, UN bouton normal, et seulement Dope news + Contact.
{
  const { pg, log } = await ouvrir({ session:false, board:{ signed_in:false }, totehm:VIDE });
  const v = await vu(pg);
  ok(/Wear what drives you/.test(v.lead) && v.cta.join() === 'CONNECT WITH MY TOTEHM' && v.onglets.join() === 'news,contact' && v.tab === 'news',
    'sans compte : la promesse, CONNECT WITH MY TOTEHM, et seuls Dope news et Contact ' + JSON.stringify(v));
  if(OUT) await pg.screenshot({ path: OUT + '/membre_sans_compte.png' });
  log.errors = log.errors.filter(x => !/404|Failed to load|net::/.test(x));
  ok(!log.errors.length, 'sans compte : aucune erreur ' + log.errors.join(' | '));
}
// 2 · Connecté, TOTEHM vide : écrire sa première box, et le geste OUVRE l'atelier sur l'élément.
{
  const { pg, log } = await ouvrir({ session:true, board:{ signed_in:true, pseudo:'Vallerand', cloths:[], luxury:[] }, totehm:VIDE });
  const v = await vu(pg);
  ok(/starts with one box/.test(v.lead) && v.cta[0] === 'Write my first box' && v.onglets.length === 5 && !v.puces.length,
    'TOTEHM vide : « Your TOTEHM starts with one box » et le geste d\'écrire la première ' + JSON.stringify(v));
  ok(/Choose an element, an artist and a name/.test(await pg.textContent('#hb-cloths')) && !!(await pg.$('#hb-cloths [data-hb-go="streetwear"]')),
    'pas encore de pièce : la page dit comment en avoir une, avec son bouton');
  if(OUT) await pg.screenshot({ path: OUT + '/membre_vide.png' });
  await pg.click('#hb-hero [data-hb-go="write"]');
  await pg.waitForFunction(() => window.__totehm_boutique().tz.on && window.__totehm_boutique().tz.ici === 'center');
  ok(!(await pg.evaluate(() => document.getElementById('hb').classList.contains('is-on'))),
    'le geste ferme le tableau et ouvre l\'atelier sur le choix de l\'élément (où vit le +)');
  log.errors = log.errors.filter(x => !/404|Failed to load|net::/.test(x));
  ok(!log.errors.length, 'TOTEHM vide : aucune erreur ' + log.errors.join(' | '));
}
// 3 · Connecté, TOTEHM rempli : ce qu'il contient, en COMPTES, et le parcours Streetwear.
{
  const { pg, log } = await ouvrir({ session:true, board:{ signed_in:true, pseudo:'Vallerand', cloths:[], luxury:[] }, totehm:PLEIN });
  const v = await vu(pg);
  ok(/ready to be worn/.test(v.lead) && v.puces.join() === '1 objective,2 habits,1 vision' && v.cta.join() === 'Totehmize a box,Hand-paint a piece',
    'TOTEHM rempli : ses boxes en comptes, aux couleurs des vues, et un geste ' + JSON.stringify(v));
  await pg.click('[data-hb-tab="account"]');
  ok(!/Vallerand/.test(await pg.textContent('#hb-account')) && /wah@example\.test/.test(await pg.textContent('#hb-account'))
     && (await pg.textContent('#hb-nom')) === 'Vallerand',
    'MY ACCOUNT dit l\'adresse du compte ; le nom reste en tête du verso, seul');
  if(OUT) await pg.screenshot({ path: OUT + '/membre_plein.png' });
  await pg.click('#hb-hero [data-hb-go="streetwear"]');
  await pg.waitForFunction(() => window.__totehm_boutique().tz.on && window.__totehm_boutique().tz.ici === 'center');
  ok((await pg.evaluate(() => window.__totehm_boutique().tz.kind)) === 'streetwear', 'Request Streetwear opens the active request flow');
  log.errors = log.errors.filter(x => !/404|Failed to load|net::/.test(x));
  ok(!log.errors.length, 'TOTEHM rempli : aucune erreur ' + log.errors.join(' | '));
}
await browser.close();
