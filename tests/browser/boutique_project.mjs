// higher.boutique — LES TROIS SOURCES D'UN PROJET, EN UNE SEULE PAGE (03/12/2026). Zéro réseau.
// Un projet part d'une BOX (↑), d'un MÉDIA (←) ou d'un SPOT (→). Depuis le 03/12 il n'y a plus de tour
// de page vers /streetwear ni /luxury : le chantier rend la main AU LOSANGE, dans le même document.
// On mesure ici ce que `streetwear.mjs` ne mesure pas : la source, ce que le chantier retient, et la
// CHARGE envoyée au paiement (`create-checkout`, `luxury-quote`) — jamais un prix.
// LANCER : node boutique_project.mjs [dossier des captures]
import { launch, page, ok, USER } from './harness.mjs';

const origin='https://www.higher.boutique', checkout='https://checkout.stripe.test/project';
const out=process.argv[2];
const image={name:'photo.png',mimeType:'image/png',buffer:Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')};
const photoId='70a7e16d-e86d-49a3-b47a-97c973061ffd';
const photo={id:photoId,kind:'w',ref:'w1',path:USER.id+'/photo.jpg',txt:'Morning light'};
const story={id:'w1',text:'Slow is smooth',is:['focus']};
const rpc={
  my_totehm:{stories:[story]},my_media_shots:[photo],my_spot_shots:[],
  my_box_matter:{text:story.text,view:'stories',is:story.is,matter:{stories:[{text:'Start before dawn'}]}},
  my_box_shots:[{kind:'media',id:photo.id,bucket:'element-media',path:photo.path,txt:photo.txt}],
  totehm_complete:{any:true},my_streetwear_test_mode:true,name_available:true,
  luxury_access:{signed_in:true,thp:true,open:true,price_cents:77000,currency:'eur',quotes:[],admin:false,test_mode:true},
};
const tables={
  profiles:[{pseudo:'Wah'}],
  totehm_cloth_support:[{id:'s1',title:'Higher Champion Sweatshirt',max_pieces:177,claimed:0,price:170,active:true,position:1,
    image_url:'https://files.test/champion.png',printful_variant_map:{M:{sync_variant_id:2}}}],
  artistic_styles:[{id:'st1',name:'Ink Realism',active:true,status:'active',position:1,remaining_capacity:7}],
};
const network=(u,req)=>{
  if(u.href===checkout)return {status:200,contentType:'text/html',body:'<title>Test checkout</title>'};
  if(u.hostname==='files.test'||u.pathname.startsWith('/storage/v1/object/sign/')&&req.method()==='GET')
    return {status:200,contentType:image.mimeType,body:image.buffer};
  return null;
};
/* Le MANCHE au clavier, comme sur totehm.com : un geste = une vue, jamais par le milieu. */
const geste=async(pg,k)=>{ await pg.evaluate(t=>window.dispatchEvent(new KeyboardEvent('keydown',{key:t,bubbles:true})),k);
  await pg.waitForTimeout(620); };
const D=pg=>pg.evaluate(()=>window.__totehm_boutique());
/* ← taille · ↑ nom · → style · ↓ commande : la course du losange, sans un seul rechargement. */
async function commander(pg){
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.supports>0);
  await pg.click('#tz-cl-sizes .tz-sz:not([disabled])');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.size);
  await geste(pg,'ArrowRight'); await geste(pg,'ArrowUp');
  await pg.fill('#nm-q','softlight');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.named);
  await geste(pg,'ArrowDown'); await geste(pg,'ArrowRight');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.styles>0);
  await pg.click('#tz-styles .tz-style:not([disabled])');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.style);
  await geste(pg,'ArrowLeft'); await geste(pg,'ArrowDown');
  await pg.check('#tz-terms');
  await pg.click('#tz-od-go');
}

const browser=await launch();
try{
  // ══ ↑ LA BOX — le chantier vit DANS le losange (`#tz-chantier`), plus dans une page à part ═══════
  let sent;
  const {pg,log,ctx}=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true,
    functions:{'create-checkout':b=>{sent=b;return {url:checkout};}}});
  await pg.goto(origin+'/?view=box&mode=streetwear');
  await pg.waitForFunction(()=>window.__totehm_boutique&&window.__totehm_boutique().tz.on);
  await pg.click('#tz-totem');
  await pg.waitForFunction(()=>!document.getElementById('tz-papers').hidden);
  await pg.click('#bv-grind');
  await pg.waitForFunction(()=>document.getElementById('tz-papers').classList.contains('is-split'));
  await pg.getByRole('button',{name:'My story',exact:true}).click();
  await pg.waitForSelector('#tz-boxes .bv-bx');
  await pg.locator('#tz-boxes .bv-bx').click();
  const chantier=pg.locator('#tz-chantier');
  await chantier.locator('.bp-box').waitFor();
  await chantier.getByRole('button',{name:'Start before dawn'}).click();
  if(out)await pg.screenshot({path:out+'/higher_project_box.png'});
  ok(await chantier.locator('.bp-box .bp-image').count()===0,'↑ la box montre ses sous-boxes ; la photo a son étape');
  await chantier.getByRole('button',{name:'Next · Photos'}).click();
  await chantier.getByRole('button',{name:'Morning light'}).click();
  await chantier.getByRole('button',{name:'+ Photo'}).click();
  await chantier.locator('[data-bp-input="library"]').setInputFiles(image);
  await chantier.getByRole('button',{name:'Project photo'}).waitFor();
  ok(log.upload.some(x=>x.path.startsWith('element-media/'+USER.id+'/higher-projects/'))
    && !log.rpc.some(x=>/element_media_add|spot_create/.test(x.name)),'l’ajout Higher produit une photo de projet');
  const avant=pg.url();
  await chantier.getByRole('button',{name:'Continue to Streetwear'}).click();
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
  ok(pg.url()===avant,'§0 · le chantier rend la main au losange SANS recharger : '+pg.url().replace(origin,''));
  await commander(pg);
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='out'
    ||document.getElementById('tz-od-note').textContent);
  ok(sent&&sent.box.kind==='story'&&sent.project.source==='box'&&sent.project.uploads.length===1
    && sent.pick.shots[0]===sent.project.uploads[0].id&&sent.pick.matter[0].text==='Start before dawn',
    'la commande transmet la box, ses sous-boxes retenues et la photo ajoutée');
  ok(!/"price"|"amount"/.test(JSON.stringify(sent)),'aucun prix ne part de la page');
  await ctx.close();

  // ══ ← LE MÉDIA SEUL — la box est exclue, ses sous-boxes avec ═════════════════════════════════════
  let media;
  const gauche=await page(browser,{dir:'boutique',origin,rpc,tables,network,
    functions:{'create-checkout':b=>{media=b;return {url:checkout};}}});
  const mpg=gauche.pg;
  await mpg.goto(origin+'/?view=media&mode=streetwear');
  await mpg.locator('#bv-list .sh-t').click();
  const compose=mpg.locator('#bv-project');
  await compose.getByRole('button',{name:'Include the box'}).click();
  await compose.getByRole('button',{name:'Start before dawn'}).click();
  await compose.getByRole('button',{name:'Include the box'}).click();
  await compose.getByRole('button',{name:'Continue to Streetwear'}).click();
  await mpg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
  ok(await mpg.evaluate(()=>{const b=document.getElementById('bv');
    return b.getAttribute('aria-hidden')==='true'&&b.inert&&!document.body.classList.contains('is-bv');}),
    '← le sélecteur de média se retire quand le losange prend la main');
  await commander(mpg);
  await mpg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='out'
    ||document.getElementById('tz-od-note').textContent);
  ok(media&&media.box===null&&media.project.source==='media'&&media.project.primary.id===photoId
    && media.pick.matter.length===0,'← la photo seule part sans box ni sous-box');
  await gauche.ctx.close();

  // ══ → LE SPOT — son LIEU voyage jusqu'au devis Hand Painting ═════════════════════════════════════
  let devis;
  const droite=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true,
    functions:{'luxury-quote':b=>{if(b.action==='request'){devis=b;return {ok:true,id:'q1'};}return {};},
               'luxury-checkout':()=>({url:checkout})}});
  const spg=droite.pg;
  await spg.goto(origin+'/?view=spot&mode=luxury');
  await spg.click('#bv-add');
  const prise=spg.locator('#bv-project');
  await prise.locator('[data-bp-input="camera"]').setInputFiles(image);
  await prise.locator('[data-bp-place]').waitFor();
  await spg.waitForFunction(()=>document.querySelector('#bv-project .bp-hero img')?.naturalWidth>0);
  ok(await prise.getByRole('button',{name:'Continue to Hand Painting'}).isDisabled(),
    '→ le lieu se choisit avec la photo du spot, avant de continuer');
  await prise.locator('[data-bp-place]').fill('Lisbon');
  if(out)await spg.screenshot({path:out+'/higher_project_spot.png'});
  await prise.getByRole('button',{name:'Continue to Hand Painting'}).click();
  await spg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
  ok((await D(spg)).tz.kind==='hand','→ un projet venu de /?mode=luxury arrive en Hand Painting');
  await spg.setInputFiles('#tz-ph-file',image);
  await spg.click('#tz-br .tz-chip:nth-child(1)');
  await spg.fill('#tz-product','Birkin 30');
  await spg.fill('#tz-city','Lisbon');
  await geste(spg,'ArrowRight'); await geste(spg,'ArrowUp');
  await spg.fill('#nm-q','softlight');
  await spg.waitForFunction(()=>window.__totehm_boutique().tz.named);
  await geste(spg,'ArrowDown'); await geste(spg,'ArrowRight');
  await spg.waitForFunction(()=>window.__totehm_boutique().tz.styles>0);
  await spg.click('#tz-styles .tz-style:not([disabled])');
  /* Hand Painting pose le BUDGET avec le style, pas sur la commande. */
  await spg.click('#tz-bg .tz-chip:nth-child(2)');
  await geste(spg,'ArrowLeft'); await geste(spg,'ArrowDown');
  await spg.check('#tz-terms');
  await spg.click('#tz-od-go');
  await spg.waitForFunction(()=>!!window.__TZ_DEVIS__||document.getElementById('tz-od-note').textContent
    ||window.__totehm_boutique().tz.ici==='out');
  ok(devis&&devis.box===null&&devis.project.primary.place==='Lisbon'&&devis.project.primary.uploaded
    && devis.photo.includes(USER.id)&&!devis.photo.includes(devis.project.primary.id),
    'Hand Painting sépare la référence d’inspiration et la photo de la pièce à étudier');
  ok(!/"price"|"amount"/.test(JSON.stringify(devis||{})),'le devis ne porte aucun prix');
  await droite.ctx.close();
}finally{await browser.close();}
