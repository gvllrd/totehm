// higher.boutique — Le défilement tactile du losange et la fermeture des vues.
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
  await pg.goto('https://www.higher.boutique/experience');
  await pg.waitForFunction(() => window.__totehm_boutique);

  ok(await pg.locator('#tz-joy').count()===0, 'le losange se parcourt sans joystick');
  await doigt(195, 500, 195, 460);
  ok(await ou()==='center', 'un mouvement court garde l’écran d’entrée');
  const higher=await pg.locator('#hi').boundingBox();
  const centre=higher.y+higher.height/2;
  await doigt(195, centre, 195, centre-160);
  ok(await ou()==='up', 'le premier geste ouvre les options du vêtement en haut');
  await doigt(195, 620, 195, 300);
  ok(await ou()==='left', 'le deuxième geste ouvre le choix du Totehm à gauche');
  await doigt(8, 400, 8, 670);
  ok(await ou()==='up', 'le geste inverse revient au vêtement');
  if(OUT) await pg.screenshot({path:OUT+'/croix_doigt.png'});

  await pg.keyboard.press('PageDown');
  await pg.click('#tz-totem');
  await pg.click('#bv-grind-toggle');            // le Grind s'ouvre en trois vues (objectives · habits · repulsions)
  await pg.click('#bv-grind-views [data-bv-view="habits"]');
  await pg.waitForFunction(()=>document.querySelectorAll('#tz-boxes .bv-bx').length>12);
  await pg.mouse.move(195,680);
  await pg.mouse.wheel(0,120);
  await pg.waitForFunction(()=>document.getElementById('tzv-element').scrollTop>0);
  ok(await ou()==='left', 'lorsque la liste peut défiler, le geste y reste');
  await pg.evaluate(()=>{const l=document.getElementById('tzv-element');l.scrollTop=l.scrollHeight;});
  await pg.mouse.wheel(0,120);
  ok(await ou()==='left', 'la molette au bord attend le choix d’un élément');
  await pg.keyboard.press('PageUp');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='up');
  await pg.keyboard.press('PageDown');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
  ok(await pg.locator('#tzv-element').evaluate(n=>n.scrollTop>0), 'le retour garde la position de la liste');
  if(OUT) await pg.screenshot({path:OUT+'/croix_liste.png'});

  // ══ LA CROIX REND L'ACCUEIL NEUTRE (§ 4) ════════════════════════════════════════════════════════
  await pg.click('#tz-x');
  await pg.waitForFunction(() => document.body.dataset.mode === 'neutre');
  ok(await pg.evaluate(() => !window.__totehm_boutique().tz.on && !document.getElementById('tz').classList.contains('is-on')),
    '§4 · la CROIX ferme le losange et rend l’accueil neutre');

  await pg.goto('https://www.higher.boutique/?view=media&mode=streetwear');
  await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.ici==='left');
  await pg.keyboard.press('Escape');
  await pg.waitForFunction(()=>document.body.dataset.mode==='neutre');
  ok(true,'Échap ferme le Totehm ouvert par une ancienne adresse photo');
  ok(!log.errors.length, 'aucune erreur de page ' + log.errors.slice(0, 2).join(' | '));
}finally{ await browser.close(); }
