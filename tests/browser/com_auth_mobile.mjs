// Porte mobile COM et /auth : aucune écriture de production. Le redimensionnement simule un viewport réduit
// par le clavier ; un essai Safari/Android avec le clavier réel complète cette recette.
// LANCER : node tests/browser/com_auth_mobile.mjs [dossier-captures]
import {launch,page,ok} from './harness.mjs';
import fs from 'node:fs';
const origin='https://www.totehm.com', SB='https://abujjbkbbiumxrokozph.supabase.co';
const json=b=>({status:200,contentType:'application/json',body:JSON.stringify(b)});
const OUT=process.argv[2];if(OUT)fs.mkdirSync(OUT,{recursive:true});
const browser=await launch();
const measure=pg=>pg.evaluate(()=>{
  const g=id=>document.getElementById(id), r=id=>g(id).getBoundingClientRect();
  const p=r('gate-asteroid'), d=r('gate-door'), f=document.activeElement, fr=f?.getBoundingClientRect();
  return {x:p.x+p.width/2,y:p.y+p.height/2,size:p.width,doorTop:d.top,doorBottom:d.bottom,
    left:d.left,right:d.right,scroll:g('gate').scrollTop+g('gate-hero').scrollTop,
    joy:getComputedStyle(g('lvjoy')).visibility,
    focus:f?.id,focusVisible:fr&&fr.top>=d.top-1&&fr.bottom<=d.bottom+1,
    compact:document.body.classList.contains('door-compact'),vw:innerWidth,vh:innerHeight,
    mobile:document.body.classList.contains('door-mobile')};
});
const same=(a,b)=>Math.abs(a.x-b.x)<=1&&Math.abs(a.y-b.y)<=1&&Math.abs(a.size-b.size)<=1;
try{
  for(const viewport of [{width:390,height:844},{width:375,height:667},{width:320,height:568}]){
    const {pg,log,ctx}=await page(browser,{dir:'com',origin,viewport,hasTouch:true,session:false,
      rpc:{my_landing:{signed_in:false}},
      network:async u=>u.origin===SB&&u.pathname.endsWith('/settings')?json({external:{anonymous_users:false,email:true}}):null});
    await pg.goto(origin+'/totehm');
    await pg.waitForFunction(()=>window.__totehm_lv?.().vue==='c'&&!document.body.classList.contains('ses-attente'));
    /* Au repos, le Paper est grand ; la porte ouverte, il monte et rétrécit, et cette place-là ne bouge plus. */
    const base=await measure(pg); let porte=null;
    for(let i=0;i<4;i++){
      await pg.click('#gate-enter');await pg.waitForFunction(()=>document.body.classList.contains('is-door')&&document.activeElement?.id==='mw-tname');
      await pg.waitForTimeout(500);
      const full=await measure(pg); porte??=full;
      ok(same(porte,full)&&full.y<base.y&&full.size<=base.size&&!full.scroll&&full.doorTop>=full.y+full.size/2&&full.doorBottom<=viewport.height&&full.left>=0&&full.right<=viewport.width,
        viewport.width+'×'+viewport.height+' cycle '+i+' : ancre immobile, porte sous le Paper et à l’écran '+JSON.stringify(full));
      // Chrome/iOS peuvent réduire le viewport visible ; conserver l'ancre tant qu'une saisie reste possible.
      const shortH=viewport.height===844?430:Math.max(350,Math.round(viewport.height*.65));
      await pg.setViewportSize({width:viewport.width,height:shortH});await pg.waitForTimeout(150);
      const short=await measure(pg);
      ok(Math.abs(short.x-porte.x)<=1&&Math.abs(short.size-porte.size)<=1&&!short.scroll&&short.doorBottom<=shortH&&short.focusVisible,
        'clavier : champ accessible, Paper centré et taille intacte '+JSON.stringify(short));
      if(viewport.height===844)ok(same(porte,short),'clavier 430 px : mêmes coordonnées exactes du Paper');
      await pg.setViewportSize(viewport);await pg.waitForTimeout(150);
      const after=await measure(pg);
      ok(same(porte,after)&&after.joy==='visible'&&!after.compact&&!after.scroll,'clavier retiré : Paper et manche au repos');
      if(OUT&&i===0)await pg.screenshot({path:OUT+'/porte-'+viewport.width+'.png'});
      await pg.keyboard.press('Escape');await pg.waitForFunction(()=>!document.body.classList.contains('is-door'));
      await pg.waitForTimeout(500);
      const closed=await measure(pg);
      ok(same(base,closed)&&!closed.mobile&&!closed.compact&&!closed.scroll,'fermeture : retour exact, sans scroll ni état résiduel');
    }
    ok(!log.errors.some(x=>x.startsWith('pageerror')),'aucune erreur JS '+viewport.width);
    await ctx.close();
  }
  // Inscription et nom : session simulée sans profil. La validation par Entrée est inchangée.
  {
    let submits=0;
    const {pg,log}=await page(browser,{dir:'com',origin,viewport:{width:390,height:844},hasTouch:true,
      rpc:{my_landing:{signed_in:true},pseudo_available:true},
      tables:{profiles:(u,req)=>{if(req.method()==='POST'){submits++;return [];}return submits?[{pseudo:'AnchorTest'}]:[];}}});
    await pg.goto(origin+'/totehm#in');
    await pg.waitForFunction(()=>document.body.classList.contains('is-door')&&!document.getElementById('mw-claim-state').classList.contains('hide'));
    await pg.waitForFunction(()=>!document.body.classList.contains('folding'));
    ok(await pg.evaluate(()=>document.getElementById('gl-bg').getBoundingClientRect().bottom <
      document.getElementById('door-q').getBoundingClientRect().top),'nom : le titre apparaît sous le Paper');
    await pg.fill('#mw-pseudo','AnchorTest');
    await pg.waitForFunction(()=>/available/.test(document.getElementById('mw-claim-note').textContent));
    ok(await pg.isVisible('#mw-pseudo'),'nom : champ visible');
    if(OUT)await pg.screenshot({path:OUT+'/porte-nom.png'});
    await pg.press('#mw-pseudo','Enter');await pg.waitForFunction(()=>!document.body.classList.contains('is-door'),null,{timeout:10000});
    ok(submits===1,'nom : une seule écriture puis ouverture');
    ok(!log.errors.some(x=>x.startsWith('pageerror')),'inscription : aucune erreur JS');
    await pg.context().close();
  }
  // La porte SSO commune garde le logo à la même place et défile naturellement en hauteur réduite.
  {
    const {pg,log}=await page(browser,{dir:'com',origin,viewport:{width:390,height:844},hasTouch:true,session:false});
    await pg.goto(origin+'/auth?client=boutique&challenge='+'a'.repeat(43)+'&state='+'b'.repeat(24)+'&return=%2F');
    await pg.waitForFunction(()=>window.__totehm_auth?.().step==='email');
    const logo=await pg.locator('.logo').boundingBox();
    await pg.setViewportSize({width:390,height:430});await pg.waitForTimeout(120);
    const short=await pg.locator('.logo').boundingBox();
    ok(Math.abs(logo.x-short.x)<=1&&Math.abs(logo.y-short.y)<=1,'SSO : même logo au clavier');
    ok(await pg.locator('#tname').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=16),'SSO : champ 16 px minimum');
    if(OUT)await pg.screenshot({path:OUT+'/sso-mobile.png'});
    ok(!log.errors.some(x=>x.startsWith('pageerror')),'SSO : aucune erreur JS');
    await pg.context().close();
  }
}finally{await browser.close();}
