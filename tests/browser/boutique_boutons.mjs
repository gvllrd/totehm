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
  const entree = await dessinTicket(pg, '#bq-start .k2k');
  ok(ticket(entree) && /^rgb\((\d+), \1,/.test(entree.face), 'TOTEHMIZE porte un ticket gris perforé');
  // ↑ — le chantier d'une box : le titre, ce qui recule, ce qui avance.
  /* 03/12 — une seule page : le chemin d'une BOX vit dans le losange (`#tz-totem` → les 5 vues →
     `#tz-boxes` → le chantier `#tz-chantier`). Les photos et les spots gardent `#bv`. */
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
  const ajout = await dessin(pg, '#tz-chantier [data-bp="pick-file"]');
  ok(ajout.fond === 'rgba(0, 0, 0, 0)', 'les photos sont visibles dès le choix de l’élément et [+ Photo] garde son style');
  await pg.click('#tz-chantier [data-bp="pick-file"]');
  const prise = await dessinTicket(pg, '#tz-chantier [data-bp="camera"]'), choix = await dessinTicket(pg, '#tz-chantier [data-bp="library"]');
  await capture(pg, '3_prise');
  ok(prise.icone && choix.icone && ticket(prise) && ticket(choix) && prise.h >= 66 && Math.abs(prise.l - choix.l) <= 1,
    'les deux PRISES : les tuiles `.cap-b` de COM, une icône et le mot, côte à côte ' + JSON.stringify(prise));
  ok(await pg.getByRole('button', { name:'Take a photo' }).count() === 1, 'l’icône ne change pas le nom du bouton (Take a photo)');

  // ← — une photo : le choix « Include the box » s'allume comme un `.sfc.is-on` du panneau.
  await pg.goto('https://www.higher.boutique/?view=media&mode=streetwear');
  await pg.waitForSelector('#bv-list .sh-t');
  const plus = await dessin(pg, '#bv-add');
  await capture(pg, '4_medias');
  ok(plus.coins === '0px' && plus.fond === 'rgba(0, 0, 0, 0)' && plus.casse === 'uppercase', 'la vue ← : [+ Photo] a le dessin du panneau ' + JSON.stringify(plus));
  await pg.locator('#bv-list .sh-t').first().click();
  await pg.waitForSelector('#bv-project .bp-hero');
  const eteint = await dessinTicket(pg, '#bv-project [data-bp="include"]');
  await pg.click('#bv-project [data-bp="include"]');
  await pg.waitForSelector('#bv-project [data-bp="include"][aria-pressed="true"]');   /* le chantier se redessine */
  const allume = await dessinTicket(pg, '#bv-project [data-bp="include"]');
  await capture(pg, '5_photo_box');
  ok(ticket(eteint) && ticket(allume) && eteint.face !== allume.face,
    '[Include the box] : le ticket s’éclaircit quand la box est incluse ' + JSON.stringify({ eteint:eteint.face, allume:allume.face }));

  // → — World ⇄ Grid : UNE touche SELECT ; le lieu d'un spot : le champ du panneau.
  await pg.goto('https://www.higher.boutique/?view=spot&mode=luxury');
  await pg.waitForSelector('#bv-list .sh-t');
  const sel = pg.locator('#bv-layout');
  const avant = await sel.evaluate(b => ({ k2r:b.classList.contains('k2r') && b.classList.contains('is-select'), presse:b.getAttribute('aria-pressed'),
    mots:[...b.querySelectorAll('.k2l span')].map(s => s.textContent + ':' + getComputedStyle(s).color) }));
  await capture(pg, '6_spots');
  await sel.click();
  await pg.waitForFunction(() => !document.querySelector('#bv-map').hidden);
  const monde = await sel.getAttribute('aria-pressed');
  await sel.click();
  await pg.waitForFunction(() => !document.querySelector('#bv-list').hidden);
  ok(avant.k2r && avant.presse === 'true' && avant.mots.join() === 'World:rgb(138, 138, 146),Grid:rgb(255, 255, 255)' && monde === 'false'
    && await pg.locator('[data-bv-layout]').count() === 0,
    'World ⇄ Grid : UNE touche SELECT comme Map ⇄ Grid sur COM, le mode actif éclairé dessous ' + JSON.stringify(avant));
  await pg.click('#bv-add');
  await pg.locator('#bv-project [data-bp-input="camera"]').setInputFiles({ name:'s.png', mimeType:'image/png', buffer:PNG });
  await pg.locator('#bv-project [data-bp-place]').waitFor();
  const lieu = await pg.locator('#bv-project [data-bp-place]').evaluate(i => { const s = getComputedStyle(i);
    return { coins:s.borderTopLeftRadius, trait:s.borderBottomWidth + ' ' + s.borderBottomColor, focus:document.activeElement === i, contour:s.outlineStyle }; });
  await capture(pg, '7_spot_lieu');
  const repos = await pg.locator('#bv-project [data-bp-place]').evaluate(i => { i.blur(); return getComputedStyle(i).borderBottomColor; });
  ok(lieu.coins === '0px' && lieu.focus && lieu.trait === '2px rgb(255, 255, 255)' && lieu.contour === 'none' && repos === 'rgb(98, 98, 134)',
    'le lieu d’un spot : le champ du panneau, à angles droits ; le trait du rail au repos, blanc au focus, sans contour ' + JSON.stringify(lieu));
  ok(!log.errors.length, 'aucune erreur de page ' + log.errors.slice(0, 2).join(' | '));
}finally{ await browser.close(); }
