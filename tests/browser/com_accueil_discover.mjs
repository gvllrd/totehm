// V3.1 · preuve Playwright locale. Passer un dossier pour produire les captures.
// TOTEHM_RECORD=1 enregistre les transitions en WebM dans le même dossier.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {launch,page,USER} from './harness.mjs';

const origin='https://www.totehm.com', out=process.argv[2], browser=await launch();
const record=out&&process.env.TOTEHM_RECORD==='1';
if(out) await mkdir(out,{recursive:true});
const capture=(pg,nom)=>out&&pg.screenshot({path:join(out,nom+'.png')});
const etat=pg=>pg.evaluate(()=>window.__totehm_discover());
const pret=(pg,scene)=>pg.waitForSelector('#lvd.is-open[data-scene="'+scene+'"][data-etape="2"]');
const calme=pg=>pg.waitForFunction(()=>!window.__totehm_lv().bouge);
const transitions=pg=>pg.waitForFunction(()=>!document.getElementById('lvd').getAnimations({subtree:true})
  .some(a=>a instanceof CSSTransition&&(a.pending||a.playState==='running')));
const badge=(pg,mode)=>pg.waitForFunction(mode=>{
  const autocollant=document.querySelector('#lvd [data-badge="'+mode+'"]');
  return getComputedStyle(autocollant).opacity==='1';
},mode);
const photo=async(pg,nom)=>{
  if(!out) return;
  await transitions(pg);
  await capture(pg,nom);
};
const host=viewport=>record?{newContext:options=>browser.newContext({...options,recordVideo:{dir:out,size:viewport}})}:browser;
const gestes=async(pg,versHaut)=>{
  const cdp=await pg.context().newCDPSession(pg);
  const x=175,y=versHaut?610:200,d=versHaut?-200:200;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let pas=1;pas<=6;pas++){
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+d*pas/6}]});
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await cdp.detach();
};
async function info(pg,mode){
  const bouton=pg.locator('#lvd-tab-'+mode);
  const fiche=pg.locator('#'+await bouton.getAttribute('aria-controls'));
  assert(await fiche.isVisible());
  assert.equal(await pg.locator('#lvd .lvh-copy p[aria-hidden="false"]:visible').count(),1);
  await bouton.click();
  await fiche.waitFor({state:'hidden'});
  assert.equal(await bouton.getAttribute('aria-expanded'),'false');
  await bouton.click();
  assert(await fiche.isVisible());
  assert.equal(await bouton.getAttribute('aria-expanded'),'true');
}
async function verifierComposition(pg){
  const mesures=await pg.evaluate(()=>{
    const actif=document.querySelector('#lvd .lvh-screen.is-on');
    return [...actif.querySelectorAll('.lvh-frame,.lvh-tabs,.lvh-copy')]
      .map(e=>{ const r=e.getBoundingClientRect(); return {centre:r.x+r.width/2,haut:r.top,bas:r.bottom}; });
  });
  assert(mesures.every(r=>Math.abs(r.centre-(pg.viewportSize().width/2))<1&&r.haut>=0&&r.bas<=pg.viewportSize().height),JSON.stringify(mesures));
}
async function retourContinu(pg,{interrompre=false}={}){
  const vol=await pg.evaluate(async interrompre=>{
    const recit=document.getElementById('lvd'), trajet=recit.querySelector('.lvh-travel');
    const paper=trajet.querySelector('#gate-logo,.lvh-center-copy');
    const position=n=>{
      const {x,y,width,height}=n.getBoundingClientRect();
      return {x:x+width/2,y:y+height/2,w:width};
    };
    const depart=position(paper), cible=position(document.getElementById('ast-front')), images=[];
    if(interrompre) document.getElementById('lvd-x').click();
    else window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
    const limite=performance.now()+2400;
    while(!recit.hidden&&performance.now()<limite){
      images.push({...position(paper),enPlace:trajet.contains(paper)});
      await new Promise(requestAnimationFrame);
    }
    return {depart,cible,images,masque:recit.hidden,arrivee:position(document.getElementById('gate-logo'))};
  },interrompre);
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  assert(vol.masque&&vol.images.length>8&&vol.images.every(i=>i.enPlace));
  assert(distance(vol.images[0],vol.depart)<5&&Math.abs(vol.images[0].w-vol.depart.w)<4,JSON.stringify(vol.images[0]));
  assert(distance(vol.images.at(-1),vol.cible)<2&&distance(vol.arrivee,vol.cible)<2);
  assert(Math.abs(vol.images.at(-1).w-vol.cible.w)<1);
}

try{
  for(const [nom,viewport,mobile] of [['desktop',{width:1280,height:800},false],['mobile',{width:390,height:844},true]]){
    const {pg,log}=await page(host(viewport),{dir:'com',origin,viewport,hasTouch:mobile,session:false});
    const video=pg.video();
    await pg.goto(origin+'/totehm'); await pg.waitForSelector('body.lv-c:not(.ses-attente)');
    await pg.evaluate(()=>{window.__papierV31=document.getElementById('gate-logo');});
    assert.equal(await pg.locator('#lv-keys, #lvd-cta, #lvd .dc-sig').count(),0);
    assert.equal(await pg.getByText('Build your strategy',{exact:true}).count(),0);
    assert(await pg.getByRole('button',{name:'Search',exact:true}).isVisible());
    assert(await pg.locator('#lv-great.is-start .k2k').isVisible());
    const {largeur,...commandes}=await pg.evaluate(()=>{
      const rect=id=>document.getElementById(id).getBoundingClientRect();
      const paper=rect('gate-logo'), select=rect('lv-search-k'), play=rect('lv-great'), tree=rect('lv-tree-home');
      const centre=r=>(r.left+r.right)/2;
      return {largeur:document.getElementById('gate-logo').offsetWidth,
        sousPapier:Math.min(select.top,play.top)>paper.bottom,
        symetrie:Math.abs(centre(select)+centre(play)-2*centre(paper))<2,
        niveau:Math.abs(select.top-play.top)<1,
        tree:tree.height===0||(tree.top>Math.max(select.bottom,play.bottom)&&Math.abs(centre(tree)-centre(paper))<1),
        auDessusDuManche:Math.max(select.bottom,play.bottom,tree.bottom)<rect('lvjoy').top};
    });
    assert(Object.values(commandes).every(Boolean),JSON.stringify(commandes));
    if(!mobile){
      await pg.locator('#lv-tree-home').click();
      assert(await pg.locator('#lv-ram').isVisible());
      assert.equal(await pg.evaluate(()=>localStorage.getItem('totehm_tree')),'1');
      assert.equal(await pg.locator('#lv-tree-k').getAttribute('aria-pressed'),'true');
      await pg.locator('#lv-tree-home').click();
    }else assert(!(await pg.locator('#lv-tree-home').isVisible()));
    await photo(pg,'atterrissage-'+nom);
    const depart=await pg.locator('#gate-logo').boundingBox();
    await pg.locator('#lv-great').click();
    const voyage=await pg.evaluate(()=>{
      const paper=document.querySelector('#lvd #gate-logo');
      const animation=document.querySelector('#lvd .lvh-travel').getAnimations()[0];
      const instant=animation.currentTime;
      const lire=temps=>{
        animation.currentTime=temps;
        const {left,top,width,height}=paper.getBoundingClientRect();
        return {x:left,y:top,width,height};
      };
      const duree=animation.effect.getTiming().duration;
      const premier=lire(0), milieu=lire(duree/2), dernier=lire(duree-1);
      if(duree<1500) throw new Error('Le glissement est trop court');
      animation.currentTime=instant;
      return {premier,milieu,dernier,grindFerme:document.getElementById('lvd-sf').classList.contains('is-logo'),
        texteMasque:getComputedStyle(document.getElementById('lvd-copy-intro').parentNode).visibility==='hidden',
        fondMasque:getComputedStyle(paper.parentNode,'::after').visibility==='hidden'};
    });
    assert(voyage.grindFerme&&voyage.texteMasque&&voyage.fondMasque,JSON.stringify(voyage));
    const {premier,milieu,dernier}=voyage;
    assert(Math.abs(premier.x-depart.x)<3&&Math.abs(premier.y-depart.y)<3,JSON.stringify({depart,voyage}));
    assert(Math.abs(dernier.y-premier.y)>20&&Math.abs(milieu.y-premier.y)<Math.abs(dernier.y-premier.y));
    for(const etape of [premier,milieu,dernier]){
      assert(Math.abs(etape.width-largeur)<.5&&Math.abs(etape.height-largeur)<.5,JSON.stringify(voyage));
    }
    await pret(pg,'intro'); await calme(pg);
    const intro=await etat(pg);
    assert.equal(intro.i,0);
    assert.equal(intro.n,4);
    assert(await pg.locator('#lvd-copy-intro').isVisible());
    assert(await pg.locator('#lvd-sf.is-logo:not(.is-melt)').count());
    assert.equal(await pg.locator('#lvd .lvh-ink').evaluate(n=>getComputedStyle(n).opacity),'1');
    const tempo=await pg.evaluate(()=>{
      const recit=document.getElementById('lvd');
      return ['.lvh-anchor','.lvh-pp','.lvh-companion'].map(sel=>{
        const style=getComputedStyle(recit.querySelector(sel));
        return style.transitionDuration.split(',').map(d=>parseFloat(d));
      });
    });
    assert(tempo.every(n=>n.includes(1.55)),JSON.stringify(tempo));
    assert(await pg.evaluate(()=>window.__papierV31===document.querySelector('#lvd .sfv-g #gate-logo')));
    assert.equal(await pg.locator('#lv #lvd').getAttribute('role'),'region');
    assert(await pg.locator('#lvd-x').isVisible());
    assert.equal(await pg.locator('#lvn-dn:visible,#lvd .dc-rail:visible,#lvd .dc-next:visible,#lvd .lvh-title,#lvd .k2l').count(),0);
    assert.equal(await pg.locator('#lvd-tree,#lvd-info-key,#lvd-tab-totehm .lvh-sticker').count(),0);
    await transitions(pg);
    await verifierComposition(pg);
    await photo(pg,'slide-0-intro-'+nom);
    if(mobile) await gestes(pg,true);
    else await pg.keyboard.press('ArrowUp');
    await pret(pg,'totehm');
    await pg.waitForFunction(()=>document.querySelector('#lvd .lvh-ink.is-diffusing')&&
      +document.getElementById('lvd-ink-fibers').getAttribute('scale')>6);
    assert.equal(await pg.locator('#lvd .lvh-ink-mask').evaluate(n=>n.offsetWidth),largeur);
    await pg.waitForSelector('#lvd-sf.is-logo.is-melt');
    assert.equal(await pg.locator('#lvd .lvh-ink').evaluate(n=>getComputedStyle(n).opacity),'0');
    assert.equal(await pg.locator('#lvd-sf .sf-lab').innerText(),'My Grind');
    await pg.waitForSelector('#lvd-sf.is-grind');
    assert.equal(await pg.locator('#lvd-sf :is(.sfv-s>.sf-key,.sfv-v>.sf-key,.sfpile .sf-key)').count(),5);
    await pg.waitForFunction(()=>getComputedStyle(document.querySelector('#lvd-sf .sfv-s')).opacity==='1');
    assert.match(await pg.locator('#lvd-copy-totehm').evaluate(n=>getComputedStyle(n).fontFamily),/Futura, Jost/);
    await verifierComposition(pg);
    await photo(pg,'slide-1-strategy-'+nom);
    await info(pg,'totehm');
    for(const mode of ['telegram','chatgpt']){
      await pg.locator('#lvd-tab-'+mode).click(); await pret(pg,'totehm');
      await badge(pg,mode);
      await transitions(pg);
      assert.equal(await pg.locator('#lvd .lvh-talk').count(),0);
      assert(await pg.locator('#lvd-sf.is-logo:not(.is-melt)').count());
      const liaison=await pg.evaluate(mode=>{
        const paper=document.querySelector('#lvd #gate-logo'), logo=document.querySelector('[data-service="'+mode+'"]');
        const a=paper.getBoundingClientRect(), b=logo.getBoundingClientRect();
        return {width:a.width,cote:a.right<b.left,alignes:Math.abs(a.y+a.height/2-(b.y+b.height/2))<1};
      },mode);
      assert(liaison.cote&&liaison.alignes&&Math.abs(liaison.width-largeur)<.5,JSON.stringify(liaison));
      await info(pg,mode);
      await photo(pg,'mode-'+mode+'-'+nom);
    }
    await pg.locator('#lvd-tab-totehm').click(); await pret(pg,'totehm');
    await pg.waitForSelector('#lvd-sf.is-grind');
    await pg.keyboard.press('ArrowUp'); await pret(pg,'inspiration');
    assert.equal((await etat(pg)).i,2);
    assert.equal(await pg.locator('#lvd').getAttribute('data-sticker'),'');
    assert.equal(await pg.locator('#lvd .lvh-nom').innerText(),'kai');
    const nomKai=await pg.locator('#lvd .lvh-nom').evaluate(n=>{
      const s=getComputedStyle(n);
      return {taille:parseFloat(s.fontSize),police:s.fontFamily,couleur:s.color,graisse:s.fontWeight};
    });
    assert(nomKai.taille<=18&&nomKai.police.includes('Quantico')&&nomKai.couleur==='rgb(251, 213, 202)'&&nomKai.graisse==='400');
    const offre=pg.locator('#lvd .lvh-pap .lvh-offer');
    assert(await offre.isVisible());
    assert.match(await offre.innerText(),/555€ \/ year/);
    assert.equal(await offre.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(0, 0, 0)');
    assert.equal(await pg.locator('#lvd .lvh-pap').evaluate(e=>e.offsetWidth),largeur);
    await verifierComposition(pg);
    await pg.locator('#lvd-tab-inspiration').click();
    await badge(pg,'inspiration');
    await info(pg,'inspiration');
    await photo(pg,'slide-2-inspiration-'+nom);
    await pg.locator('#lvd-tab-inspiration').press('ArrowRight'); await pret(pg,'inspiration');
    await badge(pg,'money');
    assert.equal((await etat(pg)).preview,'money');
    await offre.waitFor({state:'hidden'});
    assert.match(await pg.locator('#lvd-copy-creators').innerText(),/own annual price/);
    assert(await pg.evaluate(()=>window.__papierV31===document.getElementById('gate-logo')));
    assert.equal(new URL(pg.url()).pathname,'/totehm');
    await info(pg,'money');
    await photo(pg,'mode-money-'+nom);
    await transitions(pg);
    /* Quatrième scène : les spots du créateur, avec le pass de l'abonné, sur le radar du Club. */
    await pg.keyboard.press('ArrowUp'); await pret(pg,'club');
    assert.equal((await etat(pg)).i,3);
    assert(await pg.locator('#lvd-copy-club').isVisible());
    assert.match(await pg.locator('#lvd-copy-club').innerText(),/pass to show on site/);
    await photo(pg,'slide-3-club-'+nom);
    await transitions(pg);
    assert(!(await pg.getByRole('button',{name:'Next',exact:true}).isVisible()));
    await retourContinu(pg);
    await pg.waitForSelector('body.lv-c:not(.is-dc)');
    assert(await pg.evaluate(()=>window.__papierV31===document.querySelector('#ast-front #gate-logo')));
    assert(!(await pg.locator('body.is-door').count()));
    if(!mobile){
      await pg.locator('#lv-great').click();
      await pg.mouse.move(400,370);
      await pret(pg,'intro'); await calme(pg);
      await transitions(pg);
      await pg.mouse.wheel(0,100); await pret(pg,'totehm');
      await pg.waitForSelector('#lvd-sf.is-grind');
      await transitions(pg);
      await pg.mouse.wheel(0,-100); await pret(pg,'intro');
      await transitions(pg);
      assert.equal(await pg.locator('#lvd .lvh-ink').evaluate(n=>getComputedStyle(n).opacity),'1');
      await pg.mouse.wheel(0,-100);
      await pg.waitForSelector('body.lv-c:not(.is-dc)');
    }else{
      await pg.locator('#lv-great').click(); await pret(pg,'intro'); await calme(pg);
      await gestes(pg,false); await pg.waitForSelector('body.lv-c:not(.is-dc)');
    }
    if(!mobile){
      await pg.locator('#lv-great').click();
      await pg.waitForFunction(()=>document.querySelector('#lvd .lvh-travel').getAnimations()[0]?.currentTime>260);
      await retourContinu(pg,{interrompre:true});
      await pg.locator('#lv-great').click(); await pret(pg,'intro'); await calme(pg);
      await pg.locator('#lvd #gate-enter').click();
    }else await pg.locator('#gate-enter').click();
    await pg.waitForSelector('body.is-door');
    assert(await pg.evaluate(()=>window.__papierV31===document.getElementById('gate-logo')));
    await pg.locator('#mw-tname').press('Escape');
    await pg.locator('#lv-search-k').click();
    await pg.waitForSelector('body.is-door');
    assert(!log.errors.some(e=>e.startsWith('pageerror')),JSON.stringify(log.errors));
    assert(!log.rpc.some(e=>['creator_page','totehm_read','creator_universe'].includes(e.name)));
    await pg.context().close();
    if(video){const fichier=await video.path();await video.saveAs(join(out,'transitions-'+nom+'.webm'));if(fichier.endsWith('.webm')&&!fichier.endsWith('transitions-'+nom+'.webm')) await video.delete();}
    console.log('PASS '+nom+' · ouverture, quatre scènes, cinq vues, géométrie, retour et connexion depuis le Paper');
  }

  const tables={profiles:[{pseudo:'fixture'}],totehms:[{user_id:USER.id,habits:[{t:'Walk',is:['flow']}]}]};
  const {pg,log}=await page(browser,{dir:'com',origin,viewport:{width:1280,height:800},tables,
    rpc:{my_landing:{signed_in:true,pseudo:'fixture'},figher_access:{signed_in:true,member:false}}});
  await pg.emulateMedia({reducedMotion:'reduce'});
  await pg.goto(origin+'/totehm'); await pg.waitForSelector('body.member');
  await pg.locator('#lv-great').click(); await pret(pg,'intro');
  assert.equal(await pg.locator('#lvd').getAttribute('role'),'dialog');
  assert(await pg.locator('#lvd-x').isVisible());
  assert(await pg.locator('#ast-front #gate-logo').count());
  await pg.keyboard.press('ArrowDown'); await pret(pg,'totehm');
  await pg.keyboard.press('ArrowDown'); await pret(pg,'inspiration');
  assert(await pg.locator('#lvd-copy-inspiration').isVisible());
  await pg.keyboard.press('ArrowDown'); await pret(pg,'club');
  assert(await pg.locator('#lvd-copy-club').isVisible());
  await pg.locator('#lvd-x').click(); await pg.waitForSelector('#lvd',{state:'hidden'});
  await pg.emulateMedia({reducedMotion:'no-preference'});
  await pg.locator('#lv-great').click(); await pret(pg,'intro'); await calme(pg);
  await pg.keyboard.press('ArrowDown'); await pret(pg,'totehm');
  await transitions(pg);
  await pg.keyboard.press('ArrowDown'); await pret(pg,'inspiration'); await transitions(pg);
  await pg.locator('#lvd-tab-money').click(); await badge(pg,'money');
  await retourContinu(pg);
  await pg.emulateMedia({reducedMotion:'reduce'});
  await pg.locator('#lv-search-k').click();
  await pg.waitForFunction(()=>document.getElementById('lv-m-say').textContent.includes('Figher Club'));
  assert(!await pg.locator('#srch.is-open').count());
  await pg.locator('#gate-enter').focus(); await pg.keyboard.press('ArrowLeft');
  await pg.waitForSelector('#srch.is-open.is-pret');
  for(const id of ['#mw-gpt-go','#mw-telegram','#mw-get-higher','#lv-capture-k','#lv-tree-k','#vs-tab-money']){
    assert(await pg.locator(id).isVisible(),id);
  }
  assert(!log.errors.some(e=>e.startsWith('pageerror')),JSON.stringify(log.errors));
  console.log('PASS membre · Discover historique en couche, réduction des mouvements, droit Club et fonctions du verso');
  await pg.context().close();
  /* 20/12 · la porte des créateurs : /monetize (visiteur) → /?discover=money ouvre le MÊME récit, Money déjà choisi. */
  {
    const viewport={width:390,height:844};
    const {pg,log}=await page(browser,{dir:'com',origin,viewport,hasTouch:true,session:false});
    await pg.goto(origin+'/totehm?discover=money');
    await pg.waitForSelector('#lvd.is-open[data-etape="2"]');
    assert(!new URL(pg.url()).searchParams.has('discover'),'le lien se nettoie');
    await calme(pg);
    await pg.keyboard.press('ArrowUp'); await pret(pg,'totehm');
    await pg.waitForSelector('#lvd-sf.is-grind'); await transitions(pg);
    await pg.keyboard.press('ArrowUp'); await pret(pg,'inspiration');
    const e=await etat(pg);
    assert.equal(e.i,2); assert.equal(e.preview,'money');
    assert.equal(await pg.locator('#lvd').getAttribute('data-sticker'),'money');
    await info(pg,'money');
    await photo(pg,'creators-money-mobile');
    assert(!log.errors.some(x=>x.startsWith('pageerror')),JSON.stringify(log.errors));
    console.log('PASS créateurs · /?discover=money ouvre le Discover de l’accueil, Money déjà choisi');
    await pg.context().close();
  }
}finally{await browser.close();}
