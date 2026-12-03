// higher.boutique — LE MANCHE DU LOSANGE (03/12/2026). Zéro réseau.
// §9 : le losange `#bjoy` de l'accueil n'existe plus ; la croix de totehm.com vit dans `#tz-joy`.
// `streetwear.mjs` mesure la molette, l'inertie et le clavier ; ici on mesure ce qu'il ne touche pas :
// LE DOIGT, les CHEVRONS, et la règle du § 6 — dans une liste le geste suit le défilement, et seul
// le BORD change de vue. On ne traverse jamais le milieu.
// LANCER : node boutique_croix.mjs [dossier des captures]
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '';
const habits = Array.from({ length:18 }, (_, i) => ({ t:'Habit number ' + (i + 1), i:'fight' }));
const rpc = {
  my_totehm:{ habits, stories:[{ id:'w1', text:'Slow is smooth', is:['focus'] }],
    objectives:[{ id:'o1', text:'Marathon in May', is:['flow'] }],
    repulsions:[{ id:'r1', text:'Scrolling at night', is:['focus'] }],
    visions:[{ id:'v1', text:'A studio by the sea', is:['express'] }] },
  my_box_matter:{ text:'Habit number 1', view:'habits', is:['fight'], matter:{} }, my_box_shots:[],
  my_media_shots:[{ id:'em1', kind:'w', ref:'w1', path:'u/m-1.jpg', txt:'sea' }], my_spot_shots:[],
  totehm_complete:{ any:true }, my_streetwear_test_mode:true,
  luxury_access:{ signed_in:true, thp:true, open:true, price_cents:77000, currency:'eur', quotes:[] } };
const tables = { totehm_cloth_support:[{ id:'s1', title:'Champion', max_pieces:50, claimed:3, price:170, active:true, position:1 }],
  artistic_styles:[{ id:'st1', name:'Ink Realism', active:true, status:'active', position:1, remaining_capacity:7 }],
  profiles:[{ pseudo:'Vallerand' }] };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const network = (url, req) => {
  const m = /^\/storage\/v1\/object\/sign\/([\w-]+)$/.exec(url.pathname);
  if(m && req.method() === 'POST'){ const b = JSON.parse(req.postData() || '{}');
    return { status:200, contentType:'application/json', body: JSON.stringify((b.paths || []).map(p => ({ path:p, error:null, signedURL:'/object/sign/' + m[1] + '/' + p + '?token=t' }))) }; }
  if(url.pathname.startsWith('/storage/v1/object/sign/') && req.method() === 'GET') return { status:200, contentType:'image/png', body:PNG };
  if(url.host === 'www.totehm.com') return { status:200, contentType:'text/html', body:'<!doctype html><title>auth</title>' };
  return null;
};
const browser = await launch();
try{
  const { pg, ctx, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network, hasTouch:true });
  const cdp = await ctx.newCDPSession(pg);
  const pt = (x, y) => [{ x, y, radiusX:10, radiusY:10, force:1, id:1 }];
  /* Un vrai doigt : 8 pas, puis on lâche. Le losange lit le DÉPART et l'ARRIVÉE. */
  async function doigt(x0, y0, x1, y1){
    await cdp.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints: pt(x0, y0) });
    for(let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints: pt(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8) });
    await cdp.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints: [] });
    await pg.waitForTimeout(640);
  }
  const ou = async () => (await pg.evaluate(() => window.__totehm_boutique().tz.ici));
  await pg.goto('https://www.higher.boutique/?mode=totehmize');
  await pg.waitForFunction(() => window.__totehm_boutique().tz.on);

  // ══ LE DOIGT — glisser vers le HAUT va en HAUT, vers la GAUCHE à GAUCHE ═════════════════════════
  await doigt(195, 620, 195, 300);
  ok(await ou() === 'up', '§6 · le doigt vers le HAUT ouvre la vue du haut (Name)');
  await doigt(195, 300, 195, 620);
  ok(await ou() === 'center', '§6 · le doigt vers le bas revient au centre');
  await doigt(320, 500, 70, 500);
  ok(await ou() === 'left', '§6 · le doigt vers la GAUCHE ouvre la vue de gauche (Cloth)');
  await doigt(70, 500, 70, 200);
  ok(await ou() === 'left', '§6 · ON NE TRAVERSE JAMAIS LE MILIEU : de gauche, le haut n’existe pas');
  await doigt(70, 500, 320, 500);
  ok(await ou() === 'center', '§6 · le doigt vers la droite revient au centre');
  await doigt(195, 500, 195, 460);
  ok(await ou() === 'center', '§6 · 40 px ne suffisent pas : il en faut 60');
  if(OUT) await pg.screenshot({ path: OUT + '/croix_doigt.png' });

  // ══ LES CHEVRONS ET LE MANCHE — ils POUSSENT, comme POUSSE_JOY sur totehm.com ═══════════════════
  /* La poussée dure 240 ms : on la lit dans le MÊME tour que le clic. */
  const pousse = await pg.evaluate(() => { document.querySelector('#tz-joy .tz-dir[data-dir="left"]').click();
    const s = document.querySelector('#tz-joy .tz-stick');
    return { mx:s.style.getPropertyValue('--mx'), tenu:!!document.querySelector('#tz-joy .tz-dir.is-aimed') }; });
  await pg.waitForTimeout(600);
  ok(await ou() === 'left' && pousse.mx === '-15.0px' && pousse.tenu,
    '§6 · le chevron POUSSE le manche de 15 px, puis ouvre la vue ' + JSON.stringify(pousse));
  await pg.waitForTimeout(300);
  await pg.click('#tz-joy .tz-stick');
  await pg.waitForTimeout(500);
  ok(await ou() === 'center', 'le manche pressé ramène au centre');

  // ══ UNE LISTE QUI PEUT DÉFILER GARDE LE GESTE ; SEUL LE BORD CHANGE DE VUE (§ 6) ════════════════
  await pg.click('#tz-totem');
  await pg.waitForFunction(() => !document.getElementById('tz-papers').hidden);
  await pg.click('#bv-grind'); await pg.waitForTimeout(350);
  await pg.click('#bv-grind'); await pg.waitForTimeout(350);
  await pg.click('.bv-grind-habits');
  await pg.waitForFunction(() => document.querySelectorAll('#tz-boxes .bv-bx').length > 12);
  const liste = await pg.evaluate(() => { const l = document.getElementById('tz-boxes'); const r = l.getBoundingClientRect();
    return { defile:l.scrollHeight > l.clientHeight + 40, x:Math.round(r.left + r.width / 2), y:Math.round(r.top + r.height / 2) }; });
  await pg.mouse.move(liste.x, liste.y);
  await pg.mouse.wheel(0, 120); await pg.waitForTimeout(500);
  const dedans = await pg.evaluate(() => ({ vue:window.__totehm_boutique().tz.ici, top:document.getElementById('tz-boxes').scrollTop }));
  ok(liste.defile && dedans.vue === 'center' && dedans.top > 0,
    '§6 · dans la liste, la molette DÉFILE et la vue reste ' + JSON.stringify(dedans));
  await pg.evaluate(() => { const l = document.getElementById('tz-boxes'); l.scrollTop = l.scrollHeight; });
  await pg.mouse.wheel(0, 120); await pg.waitForTimeout(640);
  ok(await ou() === 'up', '§6 · AU BORD de la liste, le même geste change de vue');
  await pg.waitForTimeout(400);
  await pg.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key:'ArrowDown', bubbles:true })));
  await pg.waitForTimeout(640);
  const bas = await pg.evaluate(() => ({ vue:window.__totehm_boutique().tz.ici, top:document.getElementById('tz-boxes').scrollTop }));
  ok(bas.vue === 'center' && bas.top > 0, 'le retour au centre garde la liste où elle était ' + JSON.stringify(bas));
  if(OUT) await pg.screenshot({ path: OUT + '/croix_liste.png' });

  // ══ LA CROIX REND L'ACCUEIL NEUTRE (§ 4) ════════════════════════════════════════════════════════
  await pg.click('#tz-x');
  await pg.waitForFunction(() => document.body.dataset.mode === 'neutre');
  ok(await pg.evaluate(() => !window.__totehm_boutique().tz.on && !document.getElementById('tz').classList.contains('is-on')),
    '§4 · la CROIX ferme le losange et rend l’accueil neutre');

  // ══ LE SÉLECTEUR DE SOURCE (`?view=media`) EST UNE MODALE : Échap la referme ════════════════════
  await pg.goto('https://www.higher.boutique/?view=media&mode=streetwear');
  await pg.waitForSelector('#bv-list .sh-t');
  await pg.keyboard.press('Escape');
  await pg.waitForFunction(() => document.getElementById('bv').getAttribute('aria-hidden') === 'true');
  ok(true, 'le sélecteur de source se referme sur Échap, sans quitter la page');
  ok(!log.errors.length, 'aucune erreur de page ' + log.errors.slice(0, 2).join(' | '));
}finally{ await browser.close(); }
