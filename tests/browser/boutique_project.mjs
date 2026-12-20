// La box lance les deux parcours. La photo de la pièce Hand Painting est prise dans la vue de gauche.
import { readFileSync } from 'node:fs';
import { launch, page, ok, USER } from './harness.mjs';

const origin='https://www.higher.boutique', checkout='https://checkout.stripe.test/project';
const out=process.argv[2];
const image={name:'photo.webp',mimeType:'image/webp',buffer:readFileSync(new URL('../../com/assets/discover/lisbon-1.webp',import.meta.url))};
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
    image_url:origin+'/assets/discover/cloth-front.webp',printful_variant_map:{M:{sync_variant_id:2}}}],
  artistic_styles:[{id:'st1',name:'Ink Realism',active:true,status:'active',position:1,remaining_capacity:7,
    image_url:'https://files.test/style.webp'}],
};
const network=(u,req)=>{
  if(u.href===checkout)return {status:200,contentType:'text/html',body:'<title>Test checkout</title>'};
  if(u.hostname==='files.test'||u.pathname.startsWith('/storage/v1/object/sign/')&&req.method()==='GET')
    return {status:200,contentType:image.mimeType,body:image.buffer};
  return null;
};
const D=pg=>pg.evaluate(()=>window.__totehm_boutique());
async function reviewSettled(pg){
  await pg.waitForFunction(()=>{
    const order=document.getElementById('tzv-order').getBoundingClientRect();
    const higher=document.getElementById('higher-anchor').getBoundingClientRect();
    return Math.abs(order.top-higher.bottom-18)<2;
  });
}
async function signer(pg){
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='right'&&window.__totehm_boutique().tz.styles>0);
  await pg.click('#tz-styles .tz-style:not([disabled])');
  if((await D(pg)).tz.kind==='hand'){
    /* 06/12 (Wah) : « la sélection d'un budget est obligatoire » — la touche reste, et DIT ce qui manque. */
    await pg.locator('[data-next="name"]').dispatchEvent('click');
    await pg.waitForTimeout(150);
    const reste=await pg.evaluate(()=>({ici:window.__totehm_boutique().tz.ici,dit:document.getElementById('tz-st-note').textContent,
      marque:document.getElementById('tz-budget').classList.contains('is-missing')}));
    ok(reste.ici==='right'&&/budget/.test(reste.dit)&&reste.marque,'sans budget, Hand Painting ne passe pas au nom et le dit '+JSON.stringify(reste));
    await pg.click('#tz-bg .tz-chip:nth-child(2)');
  }
  await pg.click('[data-next="name"]');
  await pg.waitForFunction(()=>document.activeElement?.id==='nm-q');
  await pg.fill('#nm-q','softlight');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.named);
  await pg.click('[data-next="down"]');
}
const browser=await launch();
try{
  // Streetwear ouvre le vêtement en haut, puis le chantier du Totehm à gauche.
  let sent;
  const {pg,log,ctx}=await page(browser,{dir:'boutique',origin,rpc,tables,network,hasTouch:true,
    functions:{'create-checkout':b=>{sent=b;return {url:checkout};}}});
  await pg.goto(origin+'/experience');
  await pg.waitForFunction(()=>window.__totehm_boutique);
  await pg.keyboard.press('PageDown');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='up');
  await pg.click('#tz-kind');
  ok(await pg.locator('#tz-sw').isVisible() && await pg.locator('#tz-cl-next').isDisabled(),
    'le vêtement se choisit avant le Totehm et le triangle attend la taille');
  await pg.click('#tz-cl-sizes .tz-sz:not([disabled])');
  await pg.getByRole('button',{name:'Choose a Totehm element'}).click();
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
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
    && await lieu.locator('.bp-image').evaluate(n=>getComputedStyle(n).borderTopLeftRadius==='50%'),
    'le média perforé et le spot rond sont désélectionnés au départ');
  await photoBox.click();
  ok(await chantier.locator('input[type=file], [data-bp=pick-file]').count()===0 && await pg.locator('#tz-sources').count()===0,
    'le choix de l’élément utilise uniquement les photos liées au Totehm');
  const avant=pg.url();
  await chantier.getByRole('button',{name:'Continue with this Totehm element'}).click();
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='right');
  ok(pg.url()===avant,'le chantier ouvre le style sans rechargement');
  await signer(pg);
  const recap=pg.locator('#tz-report');
  await pg.waitForFunction(()=>document.querySelector('#tz-review-box img')?.naturalWidth>0);
  ok(await recap.locator('.dc-bx .bp-mini').textContent()==='Start before dawn' &&
    await recap.locator('.tz-review-shots img').count()===1 &&
    await recap.locator('.tz-review-shots img').getAttribute('alt')==='Morning light',
    'le récapitulatif reprend la sous-box dans la box et montre uniquement la photo choisie');
  for(const viewport of [{width:320,height:640},{width:1440,height:900}]){
    await pg.setViewportSize(viewport);
    await reviewSettled(pg);
    ok(await recap.evaluate(e=>{
      const box=e.querySelector('[data-slot="box"]').getBoundingClientRect();
      const cloth=e.querySelector('[data-slot="cloth"]').getBoundingClientRect();
      const style=e.querySelector('[data-slot="style"]').getBoundingClientRect();
      const name=e.querySelector('[data-slot="name"]').getBoundingClientRect();
      return e.scrollWidth===e.clientWidth&&box.width===name.width&&box.bottom<cloth.top&&cloth.right<style.left&&
        style.top===cloth.top&&name.top>style.bottom;
    }), 'récapitulatif sans chevauchement ni débordement à '+viewport.width+' px');
    if(out) await pg.screenshot({path:out+'/higher_review_streetwear_'+viewport.width+'.png'});
  }
  ok(await recap.locator('#tz-review-mode').textContent()==='Streetwear' &&
    /Size M/.test(await recap.locator('#tz-review-cloth').textContent()) &&
    /Ink Realism/.test(await recap.locator('#tz-review-style').textContent()) &&
    /^\d+\.softlight$/.test(await recap.locator('#tz-review-name').textContent()) &&
    await recap.locator('#tz-review-name').evaluate(e=>getComputedStyle(e).color==='rgb(251, 213, 202)'),
    'Streetwear affiche le mode, la taille, le style et le nom complet');
  await recap.getByRole('button',{name:'Edit name'}).click();
  await pg.waitForFunction(()=>document.activeElement?.id==='nm-q');
  await pg.click('[data-next="down"]');
  await pg.click('#tz-od-go');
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
  await spg.goto(origin+'/luxury');
  await spg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='up');
  ok((await D(spg)).tz.kind==='hand' && await spg.locator('#tz-camera').isVisible(),
    'la route Luxury ouvre Hand Painting avec Snap your piece immédiatement visible');
  await spg.waitForFunction(()=>{
    const r=document.getElementById('tz-kind').getBoundingClientRect();
    const higher=document.getElementById('higher-anchor').getBoundingClientRect();
    return Math.abs(r.x+r.width/2-innerWidth/2)<2&&r.top>=higher.bottom&&r.top-higher.bottom<36;
  });
  ok(await spg.locator('#tz-hp').evaluate(e=>e.firstElementChild.className==='brand-names'&&e.children[1].className==='brand-legal'),
    'le nom des marques et la mention d’indépendance ouvrent la vue Hand Painting');
  const discover=spg.getByRole('button',{name:'Discover Hand Painting'});
  const study=spg.getByRole('dialog',{name:'WORK OF ART'});
  await discover.tap();
  await study.waitFor();
  await spg.waitForFunction(()=>document.querySelector('.hp-study img').naturalWidth>0);
  ok(await study.getByText('Fictional concept study').isVisible() && await study.getByText('Mira’s TOTEHM').isVisible()
    && await study.getByText('I walk to the river before the city wakes.').isVisible(),
    'Discover réunit le sac, le nom fictif et l’élément du Totehm');
  ok(await study.locator('.hp-study-piece').evaluate(piece=>{
    const face=piece.querySelector('.hp-study-brand'), verso=piece.querySelector('.hp-study-signature');
    const name=verso.querySelector('span');
    return face.querySelector('use').getAttribute('href')==='#higher-slogan' &&
      verso.querySelector('use').getAttribute('href')==='#higher-dos' && verso.offsetWidth<face.getBoundingClientRect().width &&
      name.textContent==='0.river' && getComputedStyle(name).color===getComputedStyle(document.getElementById('sl-name')).color;
  }), 'le sac porte le Higher original et son petit verso Decode avec 0.river en corail');
  if(out) await spg.screenshot({path:out+'/higher_hand_painting_discover.png',animations:'disabled'});
  await spg.keyboard.press('ArrowDown');
  await spg.keyboard.press('Escape');
  await study.waitFor({state:'hidden'});
  ok(await discover.evaluate(button=>document.activeElement===button) && (await D(spg)).tz.ici==='up',
    'Échap ferme Discover et restitue le focus sans changer de vue');
  await discover.focus();
  await spg.keyboard.press('Enter');
  await study.getByRole('button',{name:'Close Discover'}).tap();
  await study.waitFor({state:'hidden'});
  await discover.tap();
  await study.waitFor();
  const url=spg.url();
  await spg.goBack();
  await study.waitFor({state:'hidden'});
  ok(spg.url()===url && (await D(spg)).tz.ici==='up','le bouton précédent ferme Discover sur la même vue');
  await spg.locator('#tz-kind').tap();
  ok(await discover.isHidden(),'Streetwear présente le vêtement sans touche Discover');
  await spg.locator('#tz-kind').tap();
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
  const ville=spg.locator('#tz-city'), description=spg.locator('#tz-about');
  const versStyle=spg.locator('#tz-cl-next');
  ok(!(await ville.isVisible()) && !(await description.isVisible()) && !(await versStyle.isVisible()) &&
    await spg.locator('#tz-camera').evaluate(b=>{
      const paper=b.querySelector('svg'), mask=paper.querySelector('g').getAttribute('mask');
      const guide=paper.querySelector('.tz-camera-guide');
      return mask==='url(#hmask)' && mask===document.querySelector('#hi .hi-light').getAttribute('mask') &&
        paper.getAttribute('viewBox')===document.querySelector('#hi svg').getAttribute('viewBox') &&
        parseFloat(paper.querySelector('g>rect').getAttribute('fill-opacity'))<.1 &&
        getComputedStyle(guide).strokeDasharray!=='none' && getComputedStyle(guide).display!=='none';
    }),
    'la touche photo reprend les 18 perforations du Higher avec un fond discret et un pointillé au repos');
  if(out) await spg.screenshot({path:out+'/higher_photo_first.png',animations:'disabled'});
  const snap=spg.getByRole('button',{name:'Snap your piece'});
  ok(await snap.getAttribute('aria-describedby')==='tz-camera-hint' &&
    await spg.getByText('Hermès, Louis Vuitton & Gucci only. Clothing, bags or accessories. No other brand can be totehmized.').isVisible() &&
    await spg.locator('#tz-camera-hint .tz-warn').isVisible(),
    'la touche photo avertit, icône à l\'appui, que seules les trois maisons se totehmizent, vêtements, sacs ou accessoires');
  const capture=spg.waitForEvent('filechooser');
  await snap.click();
  await (await capture).setFiles(image);
  await spg.waitForFunction(()=>window.__totehm_boutique().tz.photo);
  ok(await spg.locator('#tz-camera-preview').isVisible() && await spg.getByRole('button',{name:'Retake photo'}).isVisible() &&
    await spg.locator('#tz-camera-paper').isVisible() && await spg.locator('#tz-camera-preview').evaluate(image=>
      image.tagName==='IMG' && !image.closest('svg,button') && image.complete && image.naturalWidth>0 &&
      Math.abs(image.clientWidth/image.clientHeight-image.naturalWidth/image.naturalHeight)<.02),
    'la photo apparaît à son format d\'origine, hors de la touche, et la touche perforée reste là pour la reprendre');
  ok(await spg.evaluate(()=>{ const p=document.getElementById('tz-camera-preview').getBoundingClientRect();
      return p.height<=innerHeight*.37 && document.getElementById('tz-camera').getBoundingClientRect().bottom<=innerHeight; }),
    'la photo tient dans l\'écran avec la touche perforée sous elle');
  if(out) await spg.screenshot({path:out+'/higher_photo_taken.png',animations:'disabled'});
  ok(await ville.isVisible() && !(await description.isVisible()) && !(await versStyle.isVisible()),
    'après la photo, seule la ville se dévoile');
  ok(await spg.locator('#tz-city-why').isVisible() &&
    /we find your artist in your city, through a partner gallery/.test(await spg.textContent('#tz-city-why')),
    'sous la ville, une phrase discrète dit pourquoi : on y trouve l\'artiste, par une galerie partenaire (Wah, 07/12)');
  if(out) await spg.screenshot({path:out+'/higher_city_why.png',animations:'disabled'});
  await ville.fill('Lisbon');
  ok(await description.isVisible() && await versStyle.isEnabled() &&
    await versStyle.evaluate(e=>e.querySelector('path').getAttribute('transform')==='rotate(-90 8 8)' && getComputedStyle(e).getPropertyValue('--key-color').trim()==='#333366'),
    'la ville renseignée révèle la description facultative et le triangle vers le Totehm');
  await description.fill('Leather accessory');
  await spg.getByRole('button',{name:'Choose a Totehm element'}).click();
  await spg.click('#tz-totem');
  await spg.click('#bv-story');
  await spg.locator('#tz-boxes .bv-bx').click();
  await spg.click('#tz-chantier [data-bp="continue"]');
  await signer(spg);
  await reviewSettled(spg);
  ok(await spg.locator('#tz-review-mode').textContent()==='Hand Painting' &&
    await spg.locator('#tz-review-cloth img').getAttribute('src')===await spg.locator('#tz-camera-preview').getAttribute('src') &&
    /Lisbon/.test(await spg.locator('#tz-review-cloth').textContent()) &&
    /Ink Realism.*Budget.*5,000/.test(await spg.locator('#tz-review-style').textContent()),
    'Hand Painting affiche la photo prise, la ville, le style et le budget choisi');
  if(out) await spg.screenshot({path:out+'/higher_review_hand_painting.png'});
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
    &&devis.photo.startsWith(USER.id+'/')&&devis.pick.shots.length===0&&devis.note==='Leather accessory'
    &&!Object.hasOwn(devis,'brand')&&!Object.hasOwn(devis,'product')
    &&droite.log.upload.some(x=>x.path.endsWith('luxury-pieces/'+devis.photo)&&x.size>0),
    'Hand Painting transmet la box et la photo privée au devis sans marque ni produit');
  ok(!/"price"|"amount"/.test(JSON.stringify(devis||{})),'le devis ne porte aucun prix');
  await droite.ctx.close();
}finally{await browser.close();}
