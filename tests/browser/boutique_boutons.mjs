// higher.boutique — LES BOUTONS DU PANNEAU DE TOTEHM.COM (01/12/2026). Zéro réseau.
// Wah : « les boutons ça ne va pas dans la boutique… je veux que ce soit dans le style de totehm.com ». On MESURE, dans
// le chantier d'un projet (les vues ↑ ← →) et sur la vue →, que chaque bouton a le dessin de la prise rapide de COM :
// l'action qui avance = `.take-primary`, celle qui recule = `.take-secondary`, les prises = `.cap-b`, un choix allumé =
// `.sfc.is-on` du panneau ; et que World ⇄ Grid est UNE touche SELECT, comme Map ⇄ Grid.
// LANCER : node boutique_boutons.mjs [dossier des captures]
import { launch, page, ok, USER } from './harness.mjs';
const OUT = process.argv[2] || '';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const photo = { id:'70a7e16d-e86d-49a3-b47a-97c973061ffd', kind:'w', ref:'w1', path:USER.id + '/photo.jpg', txt:'Morning light' };
const rpc = { my_totehm:{ stories:[{ id:'w1', text:'Slow is smooth', is:['focus'] }], habits:[{ t:'Run the hill', i:'fight' }] },
  my_media_shots:[photo], my_spot_shots:[{ id:'sp1', habit:'Run the hill', path:'u/s-1.jpg', txt:'Lisbon' }],
  my_box_matter:{ text:'Slow is smooth', view:'stories', is:['focus'], matter:{ stories:[{ text:'Start before dawn' }] } },
  my_box_shots:[{ kind:'media', id:photo.id, bucket:'element-media', path:photo.path, txt:photo.txt }],
  spot_get:() => ({ ok:true, spot:{ exact:{ lat:38.7223, lng:-9.1393 } } }) };
const tables = { totehm_cloth_support:[{ max_pieces:50, claimed:3 }], profiles:[{ pseudo:'Wah' }] };
const network = (u, req) => {
  const m = /^\/storage\/v1\/object\/sign\/([\w-]+)$/.exec(u.pathname);
  if(m && req.method() === 'POST'){ const b = JSON.parse(req.postData() || '{}');
    return { status:200, contentType:'application/json', body: JSON.stringify((b.paths || []).map(p => ({ path:p, error:null, signedURL:'/object/sign/' + m[1] + '/' + p + '?token=t' }))) }; }
  if(u.pathname.startsWith('/storage/v1/object/sign/') && req.method() === 'GET') return { status:200, contentType:'image/png', body:PNG };
  return null;
};
/* Le dessin d'un bouton, tel que le navigateur le calcule. */
const dessin = (pg, sel) => pg.locator(sel).evaluate(b => { const s = getComputedStyle(b), r = b.getBoundingClientRect();
  const face=getComputedStyle(b,'::before');
  return { decoupe:face.clipPath.startsWith('path(evenodd,'), face:face.backgroundColor, coins:s.borderTopLeftRadius, trait:s.borderBottomWidth + ' ' + s.borderBottomColor, fond:s.backgroundColor, casse:s.textTransform,
    police:s.fontFamily.split(',')[0].replace(/["']/g, ''), graisse:s.fontWeight, taille:s.fontSize, l:Math.round(r.width), h:Math.round(r.height),
    icone:!!b.querySelector('svg'), ombre:s.boxShadow }; });
const ticket = b => b.coins === '0px' && b.trait.startsWith('0px')
  && b.fond === 'rgba(0, 0, 0, 0)' && b.decoupe;
const dessinTicket = async (pg, sel) => {
  await pg.waitForFunction(sel => document.querySelector(sel)?.style.getPropertyValue('--ticket-decoupe'), sel);
  return dessin(pg, sel);
};
const capture = async (pg, nom) => { if(OUT){ await pg.waitForTimeout(350); await pg.screenshot({ path: OUT + '/boutons_' + nom + '.png' }); } };

const browser = await launch();
try{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network, hasTouch:true, deviceScaleFactor:2 });
  await pg.goto('https://www.higher.boutique/');
  const commande=await pg.evaluate(()=>{
    const play=document.querySelector('#bq-start'), select=document.querySelector('#bq-select');
    const face=b=>getComputedStyle(b.querySelector('.k2k'));
    return {start:play.classList.contains('is-start'),select:select.classList.contains('is-select'),
      triangle:face(play).clipPath, playWidth:face(play).width, selectWidth:face(select).width};
  });
  ok(commande.start&&commande.select&&commande.triangle.startsWith('polygon(')
    &&commande.playWidth==='24px'&&commande.selectWidth==='30px','les touches Play et Select reprennent les dimensions natives de COM');
  await pg.goto('https://www.higher.boutique/?view=box&mode=streetwear');
  await pg.waitForFunction(() => window.__totehm_boutique && window.__totehm_boutique().tz.on);
  await pg.click('#tz-totem');
  await pg.waitForFunction(() => document.getElementById('tz-papers').classList.contains('is-split'));
  await pg.getByRole('button', { name:'My story', exact:true }).click();
  await pg.waitForSelector('#tz-boxes .bv-bx');
  /* Le sélecteur se déplie en animant ses papiers : on attend la fin, sinon la liste bouge sous le doigt. */
  await pg.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running'));
  await pg.locator('#tz-boxes .bv-bx').click();
  await pg.waitForSelector('#tz-chantier .bp-box');
  const titre = await pg.locator('#tz-chantier h2').evaluate(h => { const s = getComputedStyle(h); return { casse:s.textTransform, taille:s.fontSize, graisse:s.fontWeight, espace:s.letterSpacing }; });
  const recule = await dessin(pg, '#tz-chantier [data-bp="back"]'), avance = await dessinTicket(pg, '#tz-chantier [data-bp="continue"]');
  await capture(pg, '1_box');
  ok(titre.casse === 'uppercase' && titre.taille === '14px' && titre.graisse === '700', 'le titre du chantier : Space Mono 14 px en capitales, comme le panneau de COM ' + JSON.stringify(titre));
  ok(ticket(avance) && avance.casse === 'uppercase'
    && avance.police === 'Space Mono' && avance.taille === '10px' && avance.l >= 270 && avance.h >= 44,
    '[Continue to the piece] reprend le ticket perforé de COM sur 280 px ' + JSON.stringify(avance));
  ok(recule.coins === '0px' && recule.fond === 'rgba(0, 0, 0, 0)' && recule.casse === 'uppercase' && recule.ombre === 'none',
    '[Choose another element] RECULE : la `.take-secondary` de COM — du texte seul, en capitales ' + JSON.stringify(recule));
  await pg.waitForSelector('#tz-chantier .bp-pic');
  ok(await pg.locator('#tz-chantier input[type=file], #tz-chantier [data-bp="pick-file"]').count()===0,
    'le chantier ne propose que les photos liées à la box');
  await pg.click('#tz-chantier [data-bp="continue"]');
  const select=pg.locator('#tz-kind');
  ok((await select.textContent()).includes('Streetwear')&&(await select.textContent()).includes('Hand Painting')
    &&await select.getAttribute('aria-pressed')==='false','une touche Select affiche les deux options');
  ok(await pg.locator('#tz-piece-title').textContent()==='Choose a cloth support'
    && await pg.locator('#tz-sw').evaluate(n=>n.children[0].id==='collab'&&n.children[1].id==='sw-col-sold'),
    'le titre, la collaboration et le stock ouvrent la vue Streetwear');
  await select.click();
  ok(await select.getAttribute('aria-pressed')==='true'
    &&await pg.locator('#tz-piece-title').textContent()==='Choose your own cloth or accessory','la touche Select change le mode et le titre');
  ok(!log.errors.length, 'aucune erreur de page ' + log.errors.slice(0, 2).join(' | '));
}finally{ await browser.close(); }
