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
const photo=async(pg,nom)=>{
  await pg.waitForTimeout(540);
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
async function info(pg,attendu){
  const bouton=pg.locator('#lvd-info-key');
  await bouton.click();
  const fiche=pg.locator('#lvd-info [data-info="'+attendu+'"]');
  assert(await fiche.isVisible(),attendu+' : fiche visible');
  assert.equal(await bouton.getAttribute('aria-expanded'),'true');
  await pg.keyboard.press('Escape');
  assert(!(await fiche.isVisible()));
  assert((await etat(pg)).ouvert);
}
async function verifierComposition(pg){
  const r=await pg.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const art=rect('#lvd .is-on .lvh-art'), illustration=rect('#lvd .is-on .lvh-frame'), bouton=rect('#lvd-info-key');
    const onglets=document.querySelector('#lvd .is-on .lvh-tabs');
    return {i:bouton.width,rapport:illustration.width/art.width,
      infoGauche:bouton.right<=illustration.left+1,
      taille:onglets?.querySelector('.paper-key')?.getBoundingClientRect().width??bouton.width,
      b:onglets?.getBoundingClientRect().bottom??illustration.bottom, h:innerHeight};
  });
  assert(r.infoGauche&&Math.abs(r.rapport-.6)<.02&&r.i>=44&&Math.abs(r.i-r.taille)<1&&r.b<=r.h,JSON.stringify(r));
}

try{
  for(const [nom,viewport,mobile] of [['desktop',{width:1280,height:800},false],['mobile',{width:390,height:844},true]]){
    const {pg,log}=await page(host(viewport),{dir:'com',origin,viewport,hasTouch:mobile,session:false});
    const video=pg.video();
    await pg.goto(origin+'/totehm'); await pg.waitForSelector('body.lv-c:not(.ses-attente)');
    await pg.evaluate(()=>{window.__papierV31=document.getElementById('gate-logo');});
    assert.equal(await pg.locator('#lv-keys, #lvd-cta, #lvd .dc-sig').count(),0);
    assert(await pg.getByText('Build your strategy',{exact:true}).isVisible());
    assert(await pg.locator('#lv-great.is-start .k2k').isVisible());
    await photo(pg,'atterrissage-'+nom);
    if(mobile) await gestes(pg,true);
    else await pg.locator('#lv-great').click();
    await pret(pg,'totehm'); await calme(pg);
    assert(await pg.evaluate(()=>window.__papierV31===document.querySelector('#lvd .sfv-g #gate-logo')));
    assert.equal(await pg.locator('#lv #lvd').getAttribute('role'),'region');
    assert(!(await pg.locator('#lvd-x').isVisible()));
    await verifierComposition(pg);
    await photo(pg,'slide-1-strategy-'+nom);
    await info(pg,'totehm');
    for(const [mode,preuve] of [['telegram','Are you on it?'],['chatgpt','20-minute circuit']]){
      await pg.locator('#lvd-tab-'+mode).click(); await pret(pg,'totehm');
      assert.match(await pg.locator('#lvd [data-talk="'+mode+'"]').textContent(),new RegExp(preuve));
      assert(await pg.locator('#lvd [data-talk="'+mode+'"]').isVisible());
      await info(pg,mode);
      await photo(pg,'mode-'+mode+'-'+nom);
    }
    await pg.locator('#lvd-tab-totehm').click(); await pret(pg,'totehm');
    await pg.getByRole('button',{name:'Next',exact:true}).click();
    await pret(pg,'inspiration');
    assert.equal((await etat(pg)).i,1);
    assert(await pg.locator('#lvd-tree path').count()>30);
    assert.equal(await pg.locator('#lvd .lvh-nom').getAttribute('data-nom'),'KAI');
    assert.match(await pg.locator('#lvd [data-creator-copy=inspiration]').innerText(),/555 € \/ year/);
    await verifierComposition(pg);
    await info(pg,'inspiration');
    await photo(pg,'slide-2-inspiration-'+nom);
    await pg.locator('#lvd-tab-inspiration').press('ArrowRight'); await pret(pg,'inspiration');
    assert.equal((await etat(pg)).preview,'money');
    assert.match(await pg.locator('#lvd .is-on .dc-tw').innerText(),/Get paid for sharing your strategy/);
    assert(await pg.evaluate(()=>window.__papierV31===document.getElementById('gate-logo')));
    assert.equal(new URL(pg.url()).pathname,'/totehm');
    await info(pg,'money');
    await photo(pg,'mode-money-'+nom);
    await pg.getByRole('button',{name:'Next',exact:true}).click(); await pret(pg,'higher');
    assert.equal((await etat(pg)).i,2);
    assert.equal(await pg.locator('.lvh-polarity').count(),0);
    await pg.waitForFunction(()=>document.querySelector('.lvh-negative span').textContent==='negative'&&document.querySelector('.lvh-power span').textContent==='power');
    await photo(pg,'slide-3-stoner-'+nom);
    if(record&&!mobile){
      for(const [repulsion,oppose] of [['fear','courage'],['weakness','strength'],['doubt','confidence']]){
        await pg.waitForFunction(mot=>{
          const a=document.querySelector('.lvh-negative span').textContent,b=document.querySelector('.lvh-power span').textContent;
          return a===mot&&!b;
        },repulsion);
        await pg.waitForFunction(mot=>document.querySelector('.lvh-power span').textContent===mot,oppose);
      }
    }
    await info(pg,'higher');
    await pg.getByRole('button',{name:'Next',exact:true}).click(); await pret(pg,'club');
    assert.equal((await etat(pg)).i,3);
    assert((await etat(pg)).radar);
    await photo(pg,'slide-4-figher-'+nom);
    await info(pg,'club');
    await pg.locator('#lvn-dn').click(); await pg.waitForSelector('body.lv-c:not(.is-dc)');
    assert(await pg.evaluate(()=>window.__papierV31===document.querySelector('#ast-front #gate-logo')));
    assert(!(await pg.locator('body.is-door').count()));
    if(!mobile){
      await pg.mouse.move(400,370); await pg.mouse.wheel(0,-110);
      await pret(pg,'totehm'); await calme(pg);
      assert((await etat(pg)).parScroll===1);
      await pg.waitForTimeout(550);
      await pg.mouse.wheel(0,100);
      await pg.waitForSelector('body.lv-c:not(.is-dc)');
    }else{
      await pg.locator('#lv-great').click(); await pret(pg,'totehm'); await calme(pg);
      await gestes(pg,false); await pg.waitForSelector('body.lv-c:not(.is-dc)');
    }
    if(!mobile){
      await pg.locator('#lv-great').click(); await pret(pg,'totehm'); await calme(pg);
      await pg.locator('#lvd #gate-enter').click();
    }else await pg.locator('#gate-enter').click();
    await pg.waitForSelector('body.is-door');
    assert(await pg.evaluate(()=>window.__papierV31===document.getElementById('gate-logo')));
    assert(!log.errors.some(e=>e.startsWith('pageerror')),JSON.stringify(log.errors));
    assert(!log.rpc.some(e=>['creator_page','totehm_read','creator_universe'].includes(e.name)));
    await pg.context().close();
    if(video){const fichier=await video.path();await video.saveAs(join(out,'transitions-'+nom+'.webm'));if(fichier.endsWith('.webm')&&!fichier.endsWith('transitions-'+nom+'.webm')) await video.delete();}
    console.log('PASS '+nom+' · quatre scènes, cinq modes, géométrie, retour et connexion depuis le Paper');
  }

  const tables={profiles:[{pseudo:'fixture'}],totehms:[{user_id:USER.id,habits:[{t:'Walk',is:['flow']}]}]};
  const {pg,log}=await page(browser,{dir:'com',origin,viewport:{width:1280,height:800},tables,
    rpc:{my_landing:{signed_in:true,pseudo:'fixture'},figher_access:{signed_in:true,member:false}}});
  await pg.emulateMedia({reducedMotion:'reduce'});
  await pg.goto(origin+'/totehm'); await pg.waitForSelector('body.member');
  await pg.locator('#lv-great').click(); await pret(pg,'totehm');
  assert.equal(await pg.locator('#lvd').getAttribute('role'),'dialog');
  assert(await pg.locator('#lvd-x').isVisible());
  assert(await pg.locator('#ast-front #gate-logo').count());
  await pg.keyboard.press('ArrowDown'); await pret(pg,'inspiration');
  await pg.keyboard.press('ArrowDown'); await pret(pg,'higher');
  assert.equal(await pg.locator('.lvh-negative span').innerText(),'negative');
  assert.equal(await pg.locator('.lvh-power span').innerText(),'power');
  await pg.locator('#lvd-x').click(); await pg.waitForSelector('#lvd',{state:'hidden'});
  await pg.locator('#lv-search-k').click();
  await pg.waitForFunction(()=>document.getElementById('lv-m-say').textContent.includes('Figher Club'));
  assert(!await pg.locator('#srch.is-open').count());
  await pg.locator('#lvn-dn').click(); await pg.waitForSelector('#srch.is-open.is-pret');
  for(const id of ['#mw-gpt-go','#mw-telegram','#mw-get-higher','#lv-capture-k','#lv-tree-k','#vs-tab-money']){
    assert(await pg.locator(id).isVisible(),id);
  }
  assert(!log.errors.some(e=>e.startsWith('pageerror')),JSON.stringify(log.errors));
  console.log('PASS membre · Discover historique en couche, réduction des mouvements, droit Club et fonctions du verso');
  await pg.context().close();
}finally{await browser.close();}
