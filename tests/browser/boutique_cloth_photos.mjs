// higher.boutique · vue Cloth — LES VÊTEMENTS DE GAUCHE À DROITE, LEURS PHOTOS DE HAUT EN BAS (06/12). Zéro réseau.
// Wah : « un défilement horizontal pour les produits, et un défilement vertical pour afficher les autres images du
// produit ». Les photos viennent du dossier de la pièce (posées depuis /conquer · The shelf), rangées par nom.
// LANCER : node boutique_cloth_photos.mjs /tmp
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '';
const supports = [
  { id:'s1', title:'Higher Champion Sweatshirt', max_pieces:177, claimed:0, price:170, active:true, position:1, storage_folder:'sweat',
    image_url:'https://files.cdn.printful.test/sweat.png', printful_variant_map:{ M:{ variant_id:1, availability:'active' } } },
  { id:'s2', title:"Men's Champion T-Shirt", max_pieces:150, claimed:0, price:70, active:true, position:2, storage_folder:'tee',
    image_url:'https://files.cdn.printful.test/tee.png', printful_variant_map:{ M:{ variant_id:2, availability:'active' } } },
];
const PHOTOS = { sweat:['000-1.png','1765-a.png','1765-b.png'], tee:['1765-c.png','1765-d.png','1765-e.png'] };
const SVG = c => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="${c}"/></svg>`;
const network = (url, req) => {
  if(url.pathname === '/storage/v1/object/list/totehm-cloth-support'){
    const pre = (JSON.parse(req.postData() || '{}').prefix || '').replace(/\/$/, '');
    return { status:200, contentType:'application/json', body: JSON.stringify((PHOTOS[pre] || []).map(name => ({ name }))) };
  }
  if(url.pathname.startsWith('/storage/v1/object/public/totehm-cloth-support/'))
    return { status:200, contentType:'image/svg+xml', body: SVG('#' + (url.pathname.length * 997 % 0xffffff).toString(16).padStart(6, '0')) };
  if(/printful\.test|stoner-method/.test(url.href)) return { status:200, contentType:'image/svg+xml', body: SVG('#333') };
  return null;
};
const rpc = { totehm_complete:{ complete:true, any:true }, my_streetwear_test_mode:false, my_media_shots:[], my_spot_shots:[], sso_epoch:1,
  luxury_access:{ ok:true } };
const tables = { totehm_cloth_support: supports, artistic_styles: [], profiles:[{ pseudo:'Wah' }] };
const browser = await launch();
const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network });
await pg.goto('https://www.higher.boutique/?mode=totehmize');
await pg.waitForFunction(() => window.__totehm_boutique?.().tz.on);
await pg.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key:'PageDown', bubbles:true })));
await pg.waitForTimeout(650);
if(await pg.isVisible('#tz-kind')) await pg.click('#tz-kind');
await pg.waitForFunction(() => document.querySelectorAll('#tz-track .tz-model').length === 2
  && document.querySelectorAll('#tz-track .tz-model[data-i="0"] .tz-angles img').length === 3, null, { timeout: 8000 });
const etat = () => pg.evaluate(() => ({
  modele: [...document.querySelectorAll('#tz-m-dots i')].findIndex(i => i.classList.contains('is-on')),
  photo: [...document.querySelectorAll('#tz-a-dots i')].findIndex(i => i.classList.contains('is-on')),
  photos: document.querySelectorAll('#tz-a-dots i').length, titre: document.getElementById('tz-cl-title').textContent }));
const glisser = async (dx, dy) => {
  const r = await pg.evaluate(() => { const b = document.getElementById('tz-viewer').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
  await pg.mouse.move(r.x, r.y); await pg.mouse.down();
  for(let i = 1; i <= 8; i++){ await pg.mouse.move(r.x + dx * i / 8, r.y + dy * i / 8); await pg.waitForTimeout(16); }
  await pg.mouse.up(); await pg.waitForTimeout(500);
};
let e = await etat();
ok(e.modele === 0 && e.photo === 0 && e.photos === 3 && /Sweatshirt/.test(e.titre),
  'le premier vêtement s\'ouvre sur sa PREMIÈRE photo, et trois points disent qu\'il en a trois ' + JSON.stringify(e));
if(OUT) await pg.screenshot({ path: OUT + '/cloth_photo_1.png' });
await glisser(0, -220); e = await etat();
ok(e.modele === 0 && e.photo === 1, 'glisser vers le HAUT montre la photo suivante du MÊME vêtement ' + JSON.stringify(e));
if(OUT) await pg.screenshot({ path: OUT + '/cloth_photo_2.png' });
await glisser(0, -220); await glisser(0, -220); e = await etat();
ok(e.photo === 2, 'la dernière photo est une butée : on ne sort pas du vêtement par le bas ' + JSON.stringify(e));
await glisser(-260, 0); e = await etat();
ok(e.modele === 1 && e.photo === 0 && /T-Shirt/.test(e.titre), 'glisser vers la GAUCHE change de vêtement ' + JSON.stringify(e));
await glisser(260, 0); e = await etat();
ok(e.modele === 0 && e.photo === 2, 'revenir au vêtement d\'avant retrouve la photo où on l\'avait laissé ' + JSON.stringify(e));
log.errors = log.errors.filter(x => !/404|Failed to load|net::/.test(x));
ok(!log.errors.length, 'aucune erreur ' + log.errors.join(' | '));
await browser.close();
