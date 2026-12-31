// Recette comparée de la vue Spots. Passer un dossier pour les captures. TOTEHM_RECORD=1 produit les WebM.
import assert from 'node:assert/strict';
import {readFile,mkdir,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {launch,page,auRadar} from './harness.mjs';
import {fixtureSpots,PHOTO,POSITION} from './fixtures/com_club_spots.mjs';

const sortie=process.argv[2];
if(sortie) await mkdir(sortie,{recursive:true});
const browser=await launch();
const photo=await readFile(new URL('../../com/assets/discover/lisbon-1.webp',import.meta.url));
const cadres=[['ordinateur',1280,800,false],['mobile',390,844,true],['paysage',667,375,true],['compact',320,568,true]];
const site={com:'https://www.totehm.com',club:'https://www.figher.club'};
const cap='#cap-row > button:not([hidden])';
const fixe=p=>p.waitForFunction(()=>window.__totehm_lv().vue==='d'&&!window.__totehm_lv().bouge
  &&['left','top'].every(k=>Math.abs(document.getElementById('lv-d').getBoundingClientRect()[k])<.05));
const proche=(a,b)=>Math.abs(a-b)<1;
const styleDate=b=>b.evaluate(e=>{
  const s=getComputedStyle(e);
  return [s.backgroundColor,s.borderColor,s.borderStyle,s.borderRadius,s.fontSize,
    getComputedStyle(e,'::before').animationName];
});
const formeTouche=b=>b.evaluate(e=>{
  const s=getComputedStyle(e);
  return [s.backgroundColor,s.borderTopStyle,s.borderRadius,s.minHeight,s.fontSize,
    getComputedStyle(e,'::before').clipPath];
});
const etatTouche=b=>b.evaluate(e=>{
  const s=getComputedStyle(e);
  return [s.color,s.borderColor,s.boxShadow];
});
const finTransition=b=>b.evaluate(e=>Promise.all(e.getAnimations().map(a=>a.finished.catch(()=>{}))));
async function verifierLosange(pg,width,height){
  const c=await pg.locator(cap).evaluateAll(bs=>bs.map(b=>{
    const r=b.getBoundingClientRect(), k=b.firstElementChild.getBoundingClientRect();
    const kx=k.x+k.width/2, ky=k.y+k.height/2;
    return {x:r.x,y:r.y,w:r.width,h:r.height,kx,ky,d:k.width,kh:k.height,
      accessible:b.contains(document.elementFromPoint(kx,ky))};
  }));
  assert.equal(c.length,4);
  assert(c.every(k=>proche(k.w,c[0].w)&&proche(k.h,c[0].h)&&proche(k.d,k.kh)&&proche(k.d,c[0].d)));
  assert(c.every(k=>k.accessible&&k.x>=0&&k.y>=0&&k.x+k.w<=width&&k.y+k.h<=height));
  const [i,g,d,b]=c;
  assert(proche(i.kx,width/2)&&proche(i.kx,b.kx)&&proche(g.ky,d.ky)&&proche(i.ky+b.ky,2*g.ky));
  assert(proche(d.kx-g.kx,b.ky-i.ky));
  const barre=await pg.locator('#rdr-new [data-ns="skip"]').boundingBox();
  assert(barre.y+barre.height<=height&&barre.y>b.y+b.h);
  return c.map(({kx,ky,w,h,d})=>[kx,ky,w,h,d].map(Math.round));
}
try{
 for(const [nom,width,height,tactile] of cadres){
  const viewport={width,height}, complet=width===1280||width===390;
  const enregistrement=complet&&sortie&&process.env.TOTEHM_RECORD==='1';
  const host=enregistrement?{newContext:options=>browser.newContext({...options,recordVideo:{dir:sortie,size:viewport}})}:browser;
  const mesures={};
  for(const dir of ['com','club']){
   const com=dir==='com';
   const {pg,ctx,log}=await page(host,{dir,origin:site[dir],viewport,hasTouch:tactile,geo:POSITION,
      ...fixtureSpots({refusPublication:true}),network:(url,req)=>req.method()==='GET'&&url.pathname.endsWith(PHOTO)?{status:200,contentType:'image/webp',body:photo}:null});
   const video=pg.video();
   const visite=async n=>sortie&&await pg.screenshot({path:join(sortie,nom+'-'+dir+'-'+n+'.png')});
   const agir=b=>tactile?b.tap():b.click();
   await pg.goto(site[dir]+(com?'/totehm':'/'));
   if(com){
     await pg.waitForSelector('body.member'); await agir(pg.locator('#lvn-up')); await fixe(pg);
     await pg.waitForFunction(()=>window.__totehm_rdr().club.items===3);
   }else{
     await auRadar(pg);
     await pg.waitForFunction(()=>window.__totehm_club().signed_in&&window.__totehm_club().radar.points===3);
     assert.equal(await pg.locator('#club-search').count(),0);
     assert(await pg.locator('#member .mc-piece').count()||await pg.locator('#member.mc.is-in').isVisible());
   }
   const mode=pg.locator(com?'#rdr-m-sel':'#rdr-select');
   const refine=pg.locator('#rdr-flt [data-f="sf"]');
   const loc=pg.locator(com?'#rdr-locate':'#rdr-here');
   const plus=pg.getByRole('button',{name:'Add a spot',exact:true});
   const mesure=async n=>{
     const b=await n.boundingBox(); assert(b); return [b.x,b.y,b.width,b.height].map(Math.round);
   };
   const carte=await mesure(plus), select=await mesure(mode.locator('.k2k'));
   const filtre=await mesure(refine), position=await mesure(loc);
   const formesRefine=new Map();
   let grindActif, whenActif;
   assert.deepEqual(select.slice(2),[34,18]);
   assert.equal(filtre[0]+filtre[2]/2,Math.round(width/2));
   assert.equal(select[1],height-214);
   if(complet){
     await visite('arrivee');
     if(!com){
       const start=pg.getByRole('button',{name:'Start Discover'});
       await agir(start);
       await pg.locator('#cd.is-open').waitFor(); await visite('discover');
       await pg.keyboard.press('Escape'); await pg.locator('#cd').waitFor({state:'hidden'});
       assert(await start.evaluate(b=>b===document.activeElement));
       const point=await pg.waitForFunction(()=>{
         const pt=window.__totehm_club().radar.p0;
         return pt&&document.elementFromPoint(pt.x,pt.y)?.id==='radar-zone'&&pt;
       });
       const {x,y}=await point.jsonValue(), zone=pg.locator('#radar-zone'), cadre=await zone.boundingBox();
       const position={x:x-cadre.x,y:y-cadre.y};
       if(tactile) await zone.tap({position}); else await zone.click({position});
       await pg.locator('#detail.is-open').waitFor(); await pg.keyboard.press('Escape');
       await pg.waitForFunction(()=>!window.__totehm_club().detail);
     }
     await agir(loc);
     await pg.waitForFunction(com=>com?window.__totehm_rdr().carte.zoom>400:window.__totehm_club().radar.geo==='ready',com);
     await visite('localisation');
     await agir(refine);
     const panneau=pg.locator('#rdr-sf');
     await panneau.waitFor();
     const categorie=cle=>panneau.locator(`[data-sf="etape"][data-v="${cle}"]`);
     const grind=categorie(com?'box':'habit');
     assert.equal(await grind.textContent(),com?'Strategic Action':'Action');
     assert.equal(await grind.locator('.take-grind-context i').count(),2);
     assert.equal(await grind.getAttribute('aria-pressed'),'true');
     const box=panneau.locator('.sfb').filter({hasText:'Walk at sunrise'});
     await agir(box);
     assert.equal(await box.getAttribute('aria-pressed'),'true');
     assert.equal(await panneau.locator('.sfb').count(),1);
     await pg.waitForFunction(()=>{
       const e=document.querySelector('#rdr-sf .sfb[aria-pressed="true"]');
       if(!e) return false;
       const s=getComputedStyle(e);
       return s.filter==='none'&&s.textDecorationLine==='none';
     });
     await agir(box);
     assert.equal(await panneau.locator('.sfb').count(),2);
     grindActif=await etatTouche(grind);
     await visite('refine');
     formesRefine.set('habit',await formeTouche(grind));
     for(const cle of ['when','where',com?'access':'together']){
       formesRefine.set(cle,await formeTouche(categorie(cle)));
     }
     const media=categorie(com?'type':'media');
     const intentions=categorie('intentions');
     const palette=await intentions.locator('.refine-int-colors > i').evaluateAll(es=>es.map(e=>getComputedStyle(e).backgroundColor));
     assert.equal(palette.length,7);
     assert.equal(new Set(palette).size,7);
     const filet=b=>b.evaluate(e=>getComputedStyle(e,'::before').boxShadow);
     assert.equal(await filet(media),'none');
     assert.equal(await filet(intentions),'none');
     for(const [active,inactive,nom] of [[intentions,media,'intentions'],[media,intentions,'media']]){
       await agir(active);
       assert.equal(await active.getAttribute('aria-pressed'),'true');
       assert.equal(await filet(active),'rgb(255, 255, 255) 0px 0px 0px 1px inset');
       assert.equal(await filet(inactive),'none');
       await pg.waitForFunction(e=>getComputedStyle(e,'::before').clipPath.startsWith('path(evenodd,'),await active.elementHandle());
       if(nom==='intentions'){
         const liste=panneau.locator('.sf-int-list');
         assert.deepEqual(await liste.locator('.int-n').allTextContents(),['Fight','Flow','Enrich','Love','Express','Focus','Celebrate']);
         assert.equal(await liste.locator('.int-p').last().textContent(),'SOUL');
         const scroll=await liste.evaluate(e=>{e.scrollTop=e.scrollHeight; return e.scrollTop;});
         assert(scroll>0);
         const derniere=liste.getByRole('button',{name:'Celebrate SOUL'});
         await agir(derniere);
         await pg.waitForFunction(scroll=>{
           const liste=document.querySelector('#rdr-sf .sf-int-list');
           return liste?.scrollTop===scroll&&!!liste.querySelector('[data-v="celebrate"][aria-pressed="true"]');
         },scroll);
         await agir(derniere);
         await liste.evaluate(e=>{e.scrollTop=0;});
       }else{
         const photo=panneau.locator('[data-sf="type"][data-v="photo"]');
         await agir(photo);
         await pg.waitForFunction(()=>{
           const b=document.querySelector('#rdr-sf [data-sf="type"][data-v="photo"][aria-pressed="true"]');
           if(!b) return false;
           const face=getComputedStyle(b,'::before');
           return face.boxShadow==='rgb(255, 255, 255) 0px 0px 0px 1px inset'&&face.clipPath.startsWith('path(evenodd,');
         });
         await agir(photo);
       }
       await finTransition(pg.locator(com?'#rdr-sf .sf-stage':'#club-refine-page'));
       await visite('refine-'+nom);
     }
     await agir(categorie('when'));
     assert.equal(await categorie('when').getAttribute('aria-pressed'),'true');
     assert.equal(await filet(media),'none');
     whenActif=await etatTouche(categorie('when'));
     assert.deepEqual((await formeTouche(panneau.locator('[data-sf="per"][data-v="now"]'))).slice(0,3),
       (await formeTouche(categorie('when'))).slice(0,3));
     await finTransition(pg.locator(com?'#rdr-sf .sf-stage':'#club-refine-page'));
     await visite('refine-when');
     await agir(panneau.locator('[data-sf="all"]'));
     await pg.keyboard.press('Escape');
     await pg.locator('#rdr-sf').waitFor({state:'hidden'});
   }
   await agir(mode);
   await pg.waitForSelector('body.rdr-grid');
   await loc.waitFor({state:"hidden"});
   const grille=await mesure(plus);
   assert.equal(await mode.getAttribute('aria-pressed'),'true');
   if(complet){
     await visite('grille');
     for(const [id,temps,texte] of [['past','was','I was there'],['now','am','I am here'],['future','will','I will be here']]){
       const tuile=pg.locator('#rdr-g-f .tl[data-cle="'+(com?'sp:':'')+id+'"]');
       const design=await styleDate(tuile.locator('.tl-time'));
       await agir(tuile);
       if(!com&&id==='past') await agir(pg.locator('#detail [data-media-sel]'));   /* [Info] reste déplié ensuite */
       const carte=pg.locator(com?'#rdr-sh .lsh[data-lsh-k="sp:'+id+'"]':'#detail .dt-s[data-cle="'+id+'"]');
       const bloc=carte.locator('.spot-data'), badge=bloc.locator('.is-st[data-time="'+temps+'"]');
       await badge.waitFor();
       assert.equal(await badge.textContent(),texte);
       assert.deepEqual(await styleDate(badge),design);
       assert(await bloc.evaluate(e=>getComputedStyle(e).borderRadius==='16px'));
       if(id==='now'){
         assert.equal(design.at(-1),'spot-live-halo');
         await pg.emulateMedia({reducedMotion:'reduce'});
         assert.equal((await styleDate(badge)).at(-1),'none');
         await pg.emulateMedia({reducedMotion:'no-preference'});
       }
       await visite('spot-'+id);
       await agir(bloc.getByRole('button',{name:'Bigger'}));
       assert(await bloc.evaluate(e=>e.classList.contains('is-zoom')));
       await pg.keyboard.press('Escape');
       await pg.waitForFunction(com=>com?!window.__totehm_rdr().voit:!window.__totehm_club().detail,com);
       await pg.locator(com?'#rdr-sh':'#detail').waitFor({state:'hidden'});
       assert.equal(await mode.getAttribute('aria-pressed'),'true');
     }
   }
   await agir(plus);
   const ns=pg.locator('#rdr-new');
   await ns.waitFor();
   await ns.locator('.take-stage').evaluate(e=>Promise.all(e.getAnimations().map(a=>a.finished)));
   const losange=await verifierLosange(pg,width,height);
   const etape=k=>ns.locator('[data-ns="stage"][data-v="'+k+'"]');
   for(const [cle,forme] of formesRefine) assert.deepEqual(await formeTouche(etape(cle)),forme,nom+' · '+dir+' · '+cle);
   const i=ns.locator('[data-capaide]'), aide=ns.locator('#cap-aide');
   assert.equal(await etape('habit').textContent(),'Action');
   const finitions=await ns.locator('.take-rail button').evaluateAll(bs=>bs.map(b=>{
     const s=getComputedStyle(b), face=getComputedStyle(b,'::before');
     return [s.backgroundColor,s.borderTopStyle,s.borderRadius,face.clipPath];
   }));
   assert(finitions[0][3].startsWith('path(evenodd,')&&finitions[7][3].startsWith('path(evenodd,'));
   assert.deepEqual(finitions[1],['rgb(51, 51, 102)','none','0px','none']);
   assert(finitions.slice(2,7).every(s=>s.join()===['rgb(0, 0, 0)','dashed','16px','none'].join()));
   await visite('capture');
   if(!complet){
     await agir(i);
     const fiche=await aide.boundingBox();
     assert(fiche.x>=0&&fiche.y>=0&&fiche.x+fiche.width<=width&&fiche.y+fiche.height<=height);
     const rail=await ns.locator('.take-rail').boundingBox();
     assert(fiche.y>=rail.y+rail.height);
     assert.deepEqual(await verifierLosange(pg,width,height),losange);
     await visite('i');
   }
   if(complet){
     if(!tactile){
       await i.hover(); await aide.waitFor();
       await pg.mouse.move(2,2); await aide.waitFor({state:'hidden'});
     }
     await agir(i); await aide.waitFor();
     assert.deepEqual(await verifierLosange(pg,width,height),losange);
     assert.match(await aide.textContent(),/Totehm Spot.*time and place.*SUBSCRIBERS/s);
     assert(await i.locator('text').evaluate(e=>{
       const s=getComputedStyle(e); return e.textContent==='i'&&s.fontFamily.includes('Montserrat')&&s.fontStyle==='italic'&&s.fontWeight==='900';
     }));
     await visite('i');
     await agir(i); await aide.waitFor({state:'hidden'});
     await ns.locator('.take-stage').focus();
     for(let reponse=0;reponse<4&&!await i.evaluate(b=>b===document.activeElement);reponse++) await pg.keyboard.press('Tab');
     await aide.waitFor();
     assert(await i.evaluate(b=>b===document.activeElement));
     await pg.keyboard.press('Escape'); await aide.waitFor({state:'hidden'});
     assert(await ns.isVisible());
     const suite=ns.locator('[data-ns="continue"]');
     const compte=nom=>log.rpc.filter(x=>x.name===nom).length;
     await agir(ns.locator('[data-ns="skip"]'));
     assert.equal(await etape('habit').getAttribute('aria-current'),'step');
     assert.deepEqual(await etatTouche(etape('habit')),grindActif);
     await finTransition(ns.locator('.take-stage'));
     await visite('grinds');
     if(!com){
       const privee=ns.locator('.sfb.is-off');
       assert(await privee.getByText('Walk at sunrise').isVisible());
       assert.equal(await privee.getAttribute('role'),null);
       await agir(privee.locator('[data-ns="demanderbox"]'));
       assert.equal(compte('box_audience_set'),0);
       assert.match(await privee.locator('.ns-note-g').textContent(),/media and sub-boxes/);
       await agir(privee.locator('[data-ns="ouvrirbox"]'));
       await ns.locator('[data-ns="h"][data-v="Walk at sunrise"]').waitFor();
     }
     await agir(ns.locator('[data-ns="h"]').filter({hasText:'Walk at sunrise'}));
     assert.deepEqual(await etatTouche(etape('when')),whenActif);
     await finTransition(ns.locator('.take-stage'));
     await visite('when');
     if(sortie&&com&&!tactile){
       const trait=await pg.addStyleTag({content:'#rdr-new .take-space-time{border-style:solid}'});
       await visite('when-contour-plein'); await trait.evaluate(e=>e.remove());
     }
     await agir(ns.locator('[data-ns="quand"][data-v="now"]'));
     await ns.locator('[data-ns-point]').waitFor();
     await visite('where'); await agir(suite);
     if(com){
       await agir(ns.locator('[data-ns="aud"][data-v="figher"]'));
       assert(await suite.isDisabled());
       assert.equal(compte('box_audience_set'),0);
       await visite('confidentialite');
       await agir(ns.locator('[data-ns="ouvrirbox"]'));
       await pg.waitForFunction(()=>!document.querySelector('#rdr-new [data-ns="continue"]').disabled);
     }else{
       assert.equal(await ns.locator('[data-ns="aud"]').count(),0);
       assert.match(await ns.locator('.ns-c').textContent(),/every member/);
     }
     const ouverture=log.rpc.filter(x=>x.name==='box_audience_set');
     assert.equal(ouverture.length,1);
     assert.equal(ouverture[0].body.p_audience,'subscribers');
     await visite('access'); await agir(suite);
     await visite('together'); await agir(ns.locator('[data-ns="mode"][data-v="silent"]'));
     await visite('duration'); await agir(ns.locator('[data-ns="dur"][data-v="45"]'));
     const publie=ns.locator('[data-ns="go"]');
     await visite('publish');
     assert.equal(compte('spot_create_audience'),0);
     await agir(publie);
     await ns.getByRole('status').filter({hasText:'box is private'}).waitFor();
     assert.equal(compte('spot_box_set'),0);
     await agir(publie);
     await ns.waitFor({state:'hidden'});
     const corps=log.rpc.filter(x=>x.name==='spot_create_audience').at(-1).body;
     assert.equal(corps.p_audience,'figher');
     assert.equal(corps.p_habit,'Walk at sunrise');
     assert.equal(corps.p_mode,'silent');
     assert.equal(corps.p_duration_min,45);
     assert.equal(corps.p_location,'on');
     assert.equal(corps.p_video,null);
     assert.deepEqual([corps.p_lat,corps.p_lng],[POSITION.latitude,POSITION.longitude]);
     assert.equal(compte('spot_box_set'),1);
     assert(!log.upload.some(r=>r.method==='POST'&&r.path.startsWith('moments/')));
   }
   assert.deepEqual(log.errors.filter(e=>e.startsWith('pageerror:')),[]);
   mesures[dir]={carte,select,filtre,position,grille,losange};
   await ctx.close();
   if(enregistrement){
     await video.saveAs(join(sortie,nom+'-'+dir+'-gestes.webm'));
     await unlink(await video.path());
   }
  }
  const {com,club}=mesures;
  for(const cle of ['carte','select','filtre','grille','losange']){
    /* Mêmes commandes : le Club les descend de 66 px, sous son coin membre ; totehm.com de 51 px, sous le TOTEHM posé en haut. Au Radar, la touche
       qui ajoute reste petite : elle laisse le cadran respirer. La grille de totehm.com commence par la ligne des abonnés (42 px). */
    const valeurs=com[cle].flat(), court=height<=640&&height>width, y=cle==='filtre'&&court?-7:({carte:66,filtre:15,grille:-27})[cle]||0;   /* petit téléphone : REFINE quitte le cadran */
    if(cle==='carte'){ assert(club.carte[2]===club.carte[3]&&club.carte[2]<=com.carte[2]&&club.carte[2]>=(court?84:90),nom+' · la touche du Radar'); }
    assert(club[cle].flat().slice(0,cle==='carte'?2:undefined).every((v,i)=>Math.abs(v-valeurs[i]-(i===1?y:0))<=1),nom+' · '+cle+' '+JSON.stringify([com[cle],club[cle]]));
  }
  if(complet) assert.deepEqual(club.position,com.position,nom+' · localisation');
  console.log('PASS '+nom+' '+width+' × '+height+' · '+JSON.stringify(mesures));
 }
}finally{await browser.close();}
