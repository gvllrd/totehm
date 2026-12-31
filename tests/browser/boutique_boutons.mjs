// higher.boutique — LES BOUTONS DU PANNEAU DE TOTEHM.COM (01/12/2026). Zéro réseau.
// Vérifie les dimensions des touches de COM, le triangle du chantier et le sélecteur de mode.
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
const capture = async (pg, nom) => { if(OUT){ await pg.waitForTimeout(350); await pg.screenshot({ path: OUT + '/boutons_' + nom + '.png' }); } };

const browser = await launch();
try{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network, hasTouch:true, deviceScaleFactor:2 });
  await pg.goto('https://www.higher.boutique/cloths');
  const commande=await pg.evaluate(()=>{
    const play=document.querySelector('#bq-start'), select=document.querySelector('#bq-select');
    const face=b=>getComputedStyle(b.querySelector('.k2k'));
    return {start:play.classList.contains('is-start'),select:select.classList.contains('is-select'),
      triangle:getComputedStyle(play.querySelector('.k2k'),'::before').backgroundImage, playWidth:face(play).width, selectWidth:face(select).width};
  });
  ok(commande.start&&commande.select&&commande.triangle.includes('svg')
    &&commande.playWidth==='25px'&&commande.selectWidth==='34px','les touches Play et Select reprennent les dimensions natives de COM');
  ok(await pg.locator('#hi .hi-front svg').evaluate(svg=>svg.children.length===2 &&
    svg.firstElementChild.getAttribute('href')==='#higher-slogan' && svg.lastElementChild.classList.contains('hi-light')),
    'le recto de Higher est le papier natif et sa lumière de retournement');
  await pg.goto('https://www.higher.boutique/?view=box&mode=streetwear');
  await pg.waitForFunction(() => window.__totehm_boutique && window.__totehm_boutique().tz.on);
  await pg.click('#tz-totem');
  await pg.waitForFunction(() => document.getElementById('tz-papers').classList.contains('is-split'));
  const grind=pg.getByRole('button',{name:'My Strategic Actions',exact:true});
  ok(await grind.isVisible() && await grind.getAttribute('aria-expanded')==='false' &&
    await pg.locator('#bv-grind-views').evaluate(pile=>pile.inert), 'My Grind apparaît avant ses trois choix');
  await capture(pg, 'grind_ferme');
  await grind.tap();
  await pg.waitForFunction(()=>document.getElementById('tz-papers').classList.contains('is-grind-open'));
  ok(await pg.locator('#tz-papers').evaluate(papers=>{
    const views=[...papers.querySelectorAll('[data-bv-view]')];
    return views.length===5 && [...papers.querySelectorAll('.sfv-sq')].length===3 &&
      [...papers.querySelectorAll('.sfv-sq')].every(paper=>{
        const face=getComputedStyle(paper,'::after');
        return face.maskImage!=='none' && face.backgroundImage.includes('linear-gradient');
      });
  }), 'les cinq vues sont inscrites sur les trois papiers perforés, en relief');
  ok(await pg.locator('#bv-grind-views').evaluate(pile=>{
    const buttons=[...pile.children];
    const [objective,habit,repulsion]=buttons.map(button=>getComputedStyle(button,'::before'));
    return objective.backgroundColor==='rgb(54, 73, 140)' && habit.backgroundColor==='rgb(58, 58, 112)' &&
      repulsion.backgroundColor==='rgb(116, 49, 105)' &&
      buttons.map(button=>button.textContent.trim()).join('|')==='My Objectives|My Actions|My Repulsions' &&
      Math.abs(parseFloat(objective.height)-parseFloat(habit.height))<.1 && Math.abs(parseFloat(repulsion.height)-parseFloat(habit.height))<.1 &&
      buttons.slice(1).every((b,i)=>b.getBoundingClientRect().top-buttons[i].getBoundingClientRect().bottom>=4) && [objective,habit,repulsion].every(s=>s.boxShadow!=='none');
  }), 'les trois touches TOTEHM ont la même hauteur, un relief et un écart (pièce jointe de Wah, 31/12)');
  ok(await grind.count()===0 && await pg.locator('#bv-grind-toggle').evaluate(b=>{ b.hidden=false; const p=b.parentElement.getBoundingClientRect(), r=document.createRange(); r.selectNodeContents(b.firstElementChild);
    const tient=[...r.getClientRects()].every(x=>x.left>=p.left+p.width*.07&&x.right<=p.right-p.width*.07); b.hidden=true; return tient; }), '« My Strategic Actions » tient dans son papier');
  const views=pg.locator('#tz-papers [data-bv-view]');
  ok(await views.evaluateAll(nodes=>nodes.every(node=>{
    const type=getComputedStyle(node);
    return type.fontFamily.includes('Space Mono') && type.fontWeight==='700' && parseFloat(type.fontSize)<=12;
  })), 'les cinq libellés sont petits, en Space Mono gras');
  const story=pg.locator('#bv-story');
  const paperStyle=view=>view.evaluate(button=>{
    const label=getComputedStyle(button.firstElementChild);
    const stacked=button.closest('.sfpile');
    const paper=getComputedStyle(stacked?button:button.parentElement,stacked?'::before':'::after');
    const control=getComputedStyle(button);
    return [label.color,label.textDecorationLine,paper.filter,paper.backgroundColor,paper.boxShadow,control.outlineStyle,control.backgroundColor];
  });
  const rested=await paperStyle(story);
  await story.hover();
  ok(JSON.stringify(await paperStyle(story))===JSON.stringify(rested),'le survol conserve les couleurs et les ombres du papier');
  await capture(pg, 'papiers');
  const habits=pg.locator('[data-bv-view="habits"]');
  const habitRepos=await paperStyle(habits);
  await habits.tap();
  ok(await habits.getAttribute('aria-pressed')==='true' &&
    JSON.stringify((await paperStyle(habits)).toSpliced(4,1))===JSON.stringify(habitRepos.toSpliced(4,1)) && (await paperStyle(habits))[4].includes('inset'), 'le toucher enfonce Actions sans le surligner');
  await story.click();
  ok(await story.getAttribute('aria-pressed')==='true' &&
    JSON.stringify(await paperStyle(story))===JSON.stringify(rested), 'le clic sélectionne My story sans le surligner');
  await pg.waitForSelector('#tz-boxes .bv-bx');
  /* Le sélecteur se déplie en animant ses papiers : on attend la fin, sinon la liste bouge sous le doigt. */
  await pg.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running'));
  await pg.locator('#tz-boxes .bv-bx').click();
  await pg.waitForSelector('#tz-chantier .bp-pic');
  const titre = await pg.locator('#tz-chantier').evaluate(panel=>getComputedStyle(panel.querySelector('h2')).clipPath);
  const avance=await pg.locator('#tz-chantier [data-bp="continue"]').evaluate(b=>({
    triangle:b.querySelector('path').getAttribute('d')==='M3 5h10l-5 8Z'&&getComputedStyle(b).getPropertyValue('--key-color').trim()==='#36498c',
    nom:b.getAttribute('aria-label'),texte:b.textContent.trim(),hauteur:b.offsetHeight
  }));
  await capture(pg, '1_box');
  ok(titre==='inset(50%)','le titre du chantier reste réservé aux lecteurs d’écran');
  ok(avance.triangle && avance.nom==='Continue with this Totehm element' && !avance.texte && avance.hauteur===40,
    'le chantier avance par une touche à l’ombre bleue, avec triangle, et garde son libellé accessible '+JSON.stringify(avance));
  ok(await pg.locator('#tz-chantier .bp-actions > button').count()===1,
    'le chantier propose une seule action pour continuer');
  await pg.getByRole('button',{name:'Change Element'}).click();
  await pg.locator('#tz-chantier').waitFor({state:'hidden'});
  await pg.locator('#tz-boxes .bv-bx').waitFor();
  ok(await pg.locator('#tz-totem').getAttribute('aria-expanded')==='true',
    'Change Element replie le chantier et rouvre le sélecteur');
  await pg.locator('#tz-boxes .bv-bx').click();
  await pg.waitForSelector('#tz-chantier .bp-pic');
  ok(await pg.locator('#tz-chantier input[type=file], #tz-chantier [data-bp="pick-file"]').count()===0,
    'le chantier propose les photos liées à la box');
  await pg.click('#tz-chantier [data-bp="continue"]');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
  ok((await pg.locator('#tz-example h2').innerText()).includes('TOTEHM × Champion 2026')&&await pg.getByText('Choose your garment').isVisible(),
    'le losange mène à la collection et au choix du vêtement');
  await pg.locator('#tz-joy .td-stick').tap();
  ok(await pg.locator('#tz-chantier .bp-box').isVisible(),'le manche ramène au même choix');
  ok(!log.errors.length, 'aucune erreur de page ' + log.errors.slice(0, 2).join(' | '));
}finally{ await browser.close(); }
