// higher.boutique — LA CROIX DE TOTEHM.COM (30/11/2026). Zéro réseau.
// Wah : « comme sur totehm.com on doit pouvoir changer de vue de n'importe quelle vue ». On MESURE : le manche reste
// dans les vues ↑ ← → et dans Decode, au-dessus de la vue, et seule la flèche du retour au centre y vit ; chaque geste
// (chevron, manche tiré, clavier, molette, doigt) ramène au centre ; LE CENTRE EST UN ARRÊT ; une liste qui peut
// défiler, la carte et le chantier d'un projet gardent leurs gestes.
// LANCER : node boutique_croix.mjs [dossier des captures]
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '';
const browser = await launch();

const habits = Array.from({ length:18 }, (_, i) => ({ t:'Habit number ' + (i + 1), i:'fight' }));
const TOT = { stories:[{ id:'w1', text:'Slow is smooth', is:['focus'] }], visions:[{ id:'v1', text:'A studio by the sea', is:['express'] }],
  objectives:[{ id:'o1', text:'Marathon in May', is:['flow'] }], repulsions:[{ id:'r1', text:'Scrolling at night', is:['focus'] }], habits };
const rpc = { my_totehm: TOT, my_boutique_board: () => ({ signed_in:true, pseudo:'Vallerand', cloths:[], luxury:[] }),
  my_media_shots: [{ id:'em1', kind:'w', ref:'w1', path:'u/m-1.jpg', txt:'sea' }, { id:'em2', kind:'h', ref:'Habit number 1', path:'u/m-2.jpg', txt:'hill' }],
  spot_get: () => ({ ok:true, spot:{ exact:{ lat:38.7223, lng:-9.1393 } } }),
  my_spot_shots: [{ id:'sp1', habit:'Habit number 1', path:'u/s-1.jpg', txt:'Lisbon' }],
  my_box_matter: { text:'Slow is smooth', view:'stories', is:['focus'], matter:{} }, my_box_shots: [] };
const tables = { totehm_cloth_support:[{ max_pieces:50, claimed:3 }], profiles:[{ pseudo:'Vallerand' }], subscribers:[] };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const network = (url, req) => {
  /* La signature GROUPÉE des vignettes (`createSignedUrls`) : un tableau, chemin par chemin. */
  const m = /^\/storage\/v1\/object\/sign\/([\w-]+)$/.exec(url.pathname);
  if(m && req.method() === 'POST'){ const b = JSON.parse(req.postData() || '{}');
    return { status:200, contentType:'application/json', body: JSON.stringify((b.paths || []).map(p => ({ path:p, error:null, signedURL:'/object/sign/' + m[1] + '/' + p + '?token=t' }))) }; }
  if(url.pathname.startsWith('/storage/v1/object/sign/') && req.method() === 'GET') return { status:200, contentType:'image/png', body:PNG };
  if(url.host === 'www.totehm.com') return { status:200, contentType:'text/html', body:'<!doctype html><title>auth</title>' };
  return null;
};
/* L'état de la croix : la vue, le manche (visible, au-dessus, touchable) et les flèches VIVANTES. */
const croix = pg => pg.evaluate(() => {
  const vit = id => { const s = getComputedStyle(document.getElementById(id)); return s.opacity === '1' && s.pointerEvents !== 'none'; };
  const j = getComputedStyle(document.querySelector('#bjoy')), r = document.querySelector('#bj-box').getBoundingClientRect();
  const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return { vue: window.__totehm_boutique().vue || (document.querySelector('#hi.is-ecrit') ? 'decode' : null), manche: j.visibility,
    fleches: [['bn-up','↑'],['bn-lf','←'],['bn-rt','→'],['bn-dn','↓']].filter(([id]) => vit(id)).map(([, f]) => f).join(''),
    touchable: !!(dessus && dessus.closest('#bjoy')) };
});
const vueOuverte = (pg, v) => pg.waitForFunction(v => window.__totehm_boutique().vue === v && document.querySelector('#bv.is-open'), v);
const auCentre = pg => pg.waitForFunction(() => !window.__totehm_boutique().vue && !document.querySelector('#bv.is-on'));

const { pg, ctx, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network, session:true, hasTouch:true });
const cdp = await ctx.newCDPSession(pg);
const pt = (x, y) => [{ x, y, radiusX:10, radiusY:10, force:1, id:1 }];
async function doigt(x0, y0, x1, y1){
  await cdp.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints: pt(x0, y0) });
  for(let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints: pt(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8) });
  await cdp.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints: [] });
}
try{
  await pg.goto('https://www.higher.boutique/');
  await pg.waitForFunction(() => window.__totehm_boutique && document.body.classList.contains('is-in'));
  const c0 = await croix(pg);
  ok(c0.vue === null && c0.fleches === '↑←→↓' && c0.manche === 'visible', 'au centre, les quatre flèches vivent ' + JSON.stringify(c0));

  // ↑ — le manche reste ; seule ↓ (le centre) vit. Le chevron ↓ y ramène.
  await pg.click('#bn-up'); await vueOuverte(pg, 'h'); await pg.waitForTimeout(450);
  const c1 = await croix(pg);
  if(OUT) await pg.screenshot({ path: OUT + '/croix_haut.png' });
  ok(c1.manche === 'visible' && c1.touchable && c1.fleches === '↓', '↑ ma box : le manche reste au-dessus de la vue, seule la flèche ↓ (le centre) vit ' + JSON.stringify(c1));
  await pg.click('#bn-dn'); await auCentre(pg);
  ok((await croix(pg)).fleches === '↑←→↓', '↓ ramène de ↑ au centre, et le centre rend les quatre flèches');

  // ← — au clavier : la flèche morte ne fait rien, → ramène au centre.
  await pg.keyboard.press('ArrowLeft'); await vueOuverte(pg, 'g'); await pg.waitForTimeout(450);
  const c2 = await croix(pg);
  if(OUT) await pg.screenshot({ path: OUT + '/croix_gauche.png' });
  await pg.keyboard.press('ArrowLeft'); await pg.keyboard.press('ArrowUp'); await pg.waitForTimeout(450);
  ok(c2.fleches === '→' && (await croix(pg)).vue === 'g', '← mon média : seule → vit ; ← et ↑ n’y font rien ' + JSON.stringify(c2));
  await pg.keyboard.press('ArrowRight'); await auCentre(pg);
  ok(true, '→ (clavier) ramène de ← au centre');

  // LE CENTRE EST UN ARRÊT : un second geste pendant le retour est perdu ; une touche tenue ne traverse pas.
  await pg.keyboard.press('ArrowLeft'); await vueOuverte(pg, 'g');
  await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('ArrowRight');
  await auCentre(pg); await pg.waitForTimeout(500);
  const arret = (await croix(pg)).vue;
  await pg.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key:'ArrowRight', repeat:true, bubbles:true, cancelable:true })));
  await pg.waitForTimeout(500);
  ok(arret === null && (await croix(pg)).vue === null, 'le centre est un arrêt : le second → pendant le retour est perdu, une touche tenue ne rouvre rien');

  // → — le manche tiré à gauche ramène au centre ; sur la carte, le doigt fait tourner le globe et la vue reste.
  await pg.keyboard.press('ArrowRight'); await vueOuverte(pg, 'd');
  const c3 = await croix(pg);
  await pg.click('#bv-guide [data-bv-layout="world"]');
  await pg.waitForFunction(() => document.querySelector('#bv-map-note').textContent.includes('Choose a point'));
  const globe = await pg.locator('#rdr-map').boundingBox();
  await doigt(globe.x + globe.width * .8, globe.y + globe.height / 2, globe.x + globe.width * .2, globe.y + globe.height / 2);
  await pg.waitForTimeout(500);
  ok(c3.fleches === '←' && (await croix(pg)).vue === 'd', '→ mon spot : seule ← vit ; sur le globe, le doigt le fait tourner et la vue reste ' + JSON.stringify(c3));
  await pg.click('#bv-guide [data-bv-layout="grid"]');
  const jb = await pg.evaluate(() => { const r = document.querySelector('#bj-box').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await pg.mouse.move(jb.x, jb.y); await pg.mouse.down();
  for(let i = 1; i <= 6; i++) await pg.mouse.move(jb.x - i * 6, jb.y);
  await pg.mouse.up(); await auCentre(pg);
  ok(true, 'le manche tiré à gauche ramène de → au centre');

  // ← au DOIGT : glisser vers la droite ramène au centre ; vers la gauche (flèche morte), rien.
  await pg.keyboard.press('ArrowLeft'); await vueOuverte(pg, 'g');
  await doigt(300, 420, 80, 420); await pg.waitForTimeout(500);
  const resteG = (await croix(pg)).vue;
  await doigt(80, 420, 300, 420); await auCentre(pg);
  ok(resteG === 'g', '← au doigt : glisser vers la gauche ne fait rien, vers la droite ramène au centre');

  // ↑ — une liste qui peut DÉFILER garde la molette ; arrivée en haut, la molette vers le haut ramène au centre.
  await pg.keyboard.press('ArrowUp'); await vueOuverte(pg, 'h');
  await pg.getByRole('button', { name:'Unfold my TOTEHM' }).click();
  await pg.getByRole('button', { name:'My grind', exact:true }).click();
  await pg.waitForFunction(() => document.querySelectorAll('#bv-list .bv-bx').length > 12);
  const liste = await pg.evaluate(() => { const l = document.querySelector('#bv-list'); l.scrollTop = 300; const r = l.getBoundingClientRect();
    return { haut: l.scrollHeight > l.clientHeight + 300, x: r.left + r.width / 2, y: r.top + r.height / 2, bas: r.bottom,
      manche: document.querySelector('#bjoy').getBoundingClientRect().top }; });
  await pg.mouse.move(liste.x, liste.y); await pg.mouse.wheel(0, -120); await pg.waitForTimeout(450);
  const apres = await pg.evaluate(() => ({ vue: window.__totehm_boutique().vue, top: document.querySelector('#bv-list').scrollTop }));
  ok(liste.haut && apres.vue === 'h' && apres.top < 300, '↑ : la liste qui peut défiler garde la molette (la vue reste) ' + JSON.stringify(apres));
  ok(liste.bas <= liste.manche + 1, 'la liste s’arrête au-dessus du manche (' + Math.round(liste.bas) + ' ≤ ' + Math.round(liste.manche) + ')');
  await pg.evaluate(() => { document.querySelector('#bv-list').scrollTop = 0; });
  await pg.mouse.wheel(0, -240); await auCentre(pg);
  ok(true, '↑ : la liste en haut, la molette vers le haut ramène au centre');

  // Le CHANTIER d'un projet : ses boutons, pas de manche ; revenu à la liste, le manche revient.
  await pg.keyboard.press('ArrowLeft'); await vueOuverte(pg, 'g');
  await pg.locator('#bv-list .sh-t').first().click();
  await pg.waitForSelector('#bv-project .bp-hero');
  const chantier = await croix(pg);
  await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(400);
  const toujours = await pg.evaluate(() => !!document.querySelector('#bv-project .bp-hero') && window.__totehm_boutique().vue === 'g');
  await pg.keyboard.press('Escape');
  await pg.waitForFunction(() => !document.querySelector('#bv.is-edit'));
  const revenu = await croix(pg);
  ok(chantier.manche === 'hidden' && toujours && revenu.manche === 'visible' && revenu.fleches === '→',
    'le chantier d’un projet garde ses boutons (pas de manche, → n’y fait rien) ; revenu à la liste, le manche revient');
  await pg.click('#bn-rt'); await auCentre(pg);

  // ↓ DECODE : le Higher se retourne, le manche reste, seule ↑ vit et le referme.
  await pg.keyboard.press('ArrowDown');
  await pg.waitForFunction(() => document.querySelector('#hi.is-ecrit') && document.activeElement?.id === 'decode-q');
  await pg.waitForTimeout(300);
  const c4 = await croix(pg);
  if(OUT) await pg.screenshot({ path: OUT + '/croix_decode.png' });
  await pg.click('#bn-up');
  await pg.waitForFunction(() => !document.querySelector('#hi.is-ecrit'));
  await pg.waitForTimeout(300);   /* les flèches reviennent en fondu (.2 s) */
  const c5 = await croix(pg);
  ok(c4.vue === 'decode' && c4.manche === 'visible' && c4.fleches === '↑' && c5.fleches === '↑←→↓',
    '↓ Decode garde le manche : seule ↑ vit, et elle referme Decode ' + JSON.stringify({ decode:c4, apres:c5 }));
  ok(!log.errors.length, 'aucune erreur de page ' + log.errors.slice(0, 2).join(' | '));
}finally{ await browser.close(); }
