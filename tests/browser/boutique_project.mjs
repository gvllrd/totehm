// La box lance les deux parcours. La photo de la pièce Hand Painting est prise dans la vue de gauche.
import { launch, page, ok, USER } from './harness.mjs';

const origin='https://www.higher.boutique', checkout='https://checkout.stripe.test/project';
const out=process.argv[2];
const image={name:'photo.png',mimeType:'image/png',buffer:Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')};
const photoId='70a7e16d-e86d-49a3-b47a-97c973061ffd';
const photo={id:photoId,kind:'w',ref:'w1',path:USER.id+'/photo.jpg',txt:'Morning light'};
const spot={kind:'spot',id:'bc67cf86-2082-4c33-85b3-2d12e8e695c2',bucket:'moments',path:USER.id+'/spot.jpg',txt:'Lisbon'};
const story={id:'w1',text:'Slow is smooth',is:['focus']};
const rpc={
  my_totehm:{stories:[story]},my_media_shots:[photo],my_spot_shots:[],
  my_box_matter:{text:story.text,view:'stories',is:story.is,matter:{stories:[{text:'Start before dawn'}]}},
  my_box_shots:[{kind:'media',id:photo.id,bucket:'element-media',path:photo.path,txt:photo.txt},spot],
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
const D=pg=>pg.evaluate(()=>window.__totehm_boutique());
async function signer(pg){
  await pg.click('[data-next="right"]');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.styles>0);
  await pg.click('#tz-styles .tz-style:not([disabled])');
  if((await D(pg)).tz.kind==='hand') await pg.click('#tz-bg .tz-chip:nth-child(2)');
  await pg.click('[data-next="name"]');
  await pg.waitForFunction(()=>document.activeElement?.id==='nm-q');
  await pg.fill('#nm-q','softlight');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.named);
  await pg.click('[data-next="down"]');
}
async function commander(pg){
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
  if((await D(pg)).tz.kind==='hand') await pg.click('#tz-kind');
  await pg.click('#tz-cl-sizes .tz-sz:not([disabled])');
  await signer(pg);
  await pg.click('#tz-od-go');
}

const browser=await launch();
try{
  // ══ ↑ LA BOX — le chantier vit DANS le losange (`#tz-chantier`), plus dans une page à part ═══════
  let sent;
  const {pg,log,ctx}=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true,
    functions:{'create-checkout':b=>{sent=b;return {url:checkout};}}});
  await pg.goto(origin+'/');
  await pg.waitForFunction(()=>window.__totehm_boutique);
  await pg.keyboard.press('PageDown');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='up');
  await pg.click('#tz-totem');
  await pg.waitForFunction(()=>document.getElementById('tz-papers').classList.contains('is-split'));
  await pg.getByRole('button',{name:'My story',exact:true}).click();
  await pg.waitForSelector('#tz-boxes .bv-bx');
  await pg.locator('#tz-boxes .bv-bx').click();
  const chantier=pg.locator('#tz-chantier');
  await chantier.locator('.bp-box').waitFor();
  await chantier.getByRole('button',{name:'Start before dawn'}).click();
  if(out)await pg.screenshot({path:out+'/higher_project_box.png'});
  ok(await chantier.locator('.bp-box .bp-image').count()===0, 'les photos vivent en dessous de la box');
  const photoBox=chantier.getByRole('button',{name:'Morning light'});
  const lieu=chantier.getByRole('button',{name:'Lisbon'});
  await Promise.all([photoBox.waitFor(),lieu.waitFor()]);
  ok(await photoBox.getAttribute('aria-pressed')==='false'&&await lieu.getAttribute('aria-pressed')==='false'
    && await photoBox.locator('.bp-image').evaluate(n=>getComputedStyle(n).maskImage!=='none')
    && await lieu.locator('.bp-image').evaluate(n=>getComputedStyle(n).borderTopLeftRadius==='10px'),
    'le média perforé et le spot aux coins arrondis sont désélectionnés au départ');
  await photoBox.click();
  ok(await chantier.locator('input[type=file], [data-bp=pick-file]').count()===0 && await pg.locator('#tz-sources').count()===0,
    'le choix de l’élément utilise uniquement les photos liées au Totehm');
  const avant=pg.url();
  await chantier.getByRole('button',{name:'Continue to the piece'}).click();
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
  ok(pg.url()===avant,'§0 · le chantier rend la main au losange SANS recharger : '+pg.url().replace(origin,''));
  await commander(pg);
  await pg.waitForURL(checkout);
  ok(sent&&sent.box.kind==='story'&&sent.project.source==='box'&&sent.project.uploads.length===0
    && sent.pick.shots.includes(photoId)
    && !sent.pick.shots.includes(spot.id)&&sent.pick.matter[0].text==='Start before dawn',
    'la commande transmet la box, ses sous-boxes retenues et la photo liée');
  ok(!/"price"|"amount"/.test(JSON.stringify(sent)),'aucun prix ne part de la page');
  await ctx.close();

  let devis;
  const droite=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true,
    functions:{'luxury-quote':b=>{if(b.action==='request'){devis=b;return {ok:true,id:'q1'};}return {};},
               'luxury-checkout':()=>({url:checkout})}});
  const spg=droite.pg;
  await spg.goto(origin+'/?view=spot');
  await spg.waitForFunction(()=>window.__totehm_boutique?.().tz.ici==='up');
  ok((await D(spg)).tz.kind==='hand' && !(await spg.locator('#bv').count()),'une ancienne adresse photo ouvre le Totehm et Hand Painting est actif par défaut');
  await spg.click('#tz-totem');
  await spg.click('#bv-story');
  await spg.locator('#tz-boxes .bv-bx').click();
  await spg.click('#tz-chantier [data-bp="continue"]');
  await spg.waitForFunction(()=>{
    const r=document.getElementById('tz-kind').getBoundingClientRect();
    return Math.abs(r.x+r.width/2-innerWidth/2)<2;
  });
  ok(await spg.locator('#tz-hp').evaluate(e=>e.firstElementChild.className==='brand-names'&&e.children[1].className==='brand-legal'),
    'le nom des marques et la mention d’indépendance ouvrent la vue Hand Painting');
  ok(await spg.locator('#tz-kind').evaluate(e=>{
    const r=e.getBoundingClientRect(), higher=document.getElementById('higher-anchor').getBoundingClientRect();
    return r.top>=higher.bottom && r.top-higher.bottom<36;
  }), 'les deux modes sont centrés à proximité du Higher');
  ok(!(await spg.locator('#tz-hp-why').isVisible()),'le processus reste dans le panneau d’aide');
  await spg.click('[aria-controls="tz-cl-info"]');
  ok(await spg.locator('#tz-cl-info #tz-hp-why').isVisible(),'la touche interrogation ouvre le processus Hand Painting');
  const drawers=spg.locator('#tz-faq details');
  await drawers.nth(0).locator('summary').click();
  await drawers.nth(1).locator('summary').click();
  ok(await spg.locator('#tz-faq details[open]').count()===1 && await drawers.nth(1).locator('p').evaluate(e=>{
    const style=getComputedStyle(e);
    return style.textAlign==='center' && parseFloat(style.fontSize)>=14;
  }), 'les questions se déplient une à la fois et les réponses sont centrées et lisibles');
  await spg.click('[aria-controls="tz-cl-info"]');
  ok(await spg.locator('#tz-camera-file').getAttribute('capture')==='environment' &&
    await spg.locator('#tz-product, #tz-br, #tz-piece-photos').count()===0,
    'la prise de photo ouvre la caméra arrière directement, sans champs de marque et de produit');
  const capture=spg.waitForEvent('filechooser');
  await spg.getByRole('button',{name:'Take a photo'}).click();
  await (await capture).setFiles(image);
  await spg.waitForFunction(()=>window.__totehm_boutique().tz.photo);
  ok(await spg.locator('#tz-camera-preview').isVisible() && await spg.getByRole('button',{name:'Retake photo'}).isVisible(),
    'la photo apparaît et la même touche peut la reprendre');
  await spg.fill('#tz-city','Lisbon');
  await signer(spg);
  ok(await spg.locator('#tz-od-public, #tz-terms-row, #tz-od-go').evaluateAll(nodes=>
    nodes.length===3&&nodes.every(n=>n.getClientRects().length&&parseFloat(getComputedStyle(n).fontSize)>=14)),
    'la mention Decode, les conditions et le prix sont lisibles dans le paiement');
  ok(!(await spg.locator('#tz-od-hand').isVisible()), 'le remboursement est dans Questionnement');
  await spg.click('[aria-controls="tz-od-why"]');
  ok(await spg.locator('#tz-od-hand').isVisible(), 'Questionnement affiche le remboursement de Hand Painting');
  await spg.click('[aria-controls="tz-od-why"]');
  await spg.check('#tz-terms');
  await spg.click('#tz-od-go');
  await spg.waitForURL(checkout);
  ok(devis&&devis.box?.ref===story.id&&devis.project.source==='box'
    &&devis.photo.startsWith(USER.id+'/')&&devis.pick.shots.length===0
    &&!Object.hasOwn(devis,'brand')&&!Object.hasOwn(devis,'product')
    &&droite.log.upload.some(x=>x.path.endsWith('luxury-pieces/'+devis.photo)&&x.size>0),
    'Hand Painting transmet la box et la photo privée au devis sans marque ni produit');
  ok(!/"price"|"amount"/.test(JSON.stringify(devis||{})),'le devis ne porte aucun prix');
  await droite.ctx.close();
}finally{await browser.close();}
