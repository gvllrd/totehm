// « EVERY MEMBER » — totehm.com : l'auteur ouvre une Vision au Club, dans sa box ou en relisant sa prise ; sans la migration, rien n'apparaît.
// Tout est simulé (comptes, RPC, stockage) : aucune écriture en production. LANCER : node com_club_visions.mjs /tmp
import fs from 'node:fs'; import {launch,page,ok} from './harness.mjs';
const OUT=process.argv[2]||'/tmp', S=Number(process.env.SCALE)||1, COM='https://www.totehm.com', UID='11111111-1111-4111-8111-111111111111';
const photos=[fs.readFileSync(new URL('../../boutique/assets/gallery/origins/01.jpg',import.meta.url))];
const err=log=>log.errors.filter(e=>e.startsWith('pageerror'));
const browser=await launch();
try{
  // ══ totehm.com · LE CHOIX, DANS LA BOX ET DANS LA PRISE ══
  const A={signed_in:true,objectives:[],repulsions:[],stories:[],visions:[{id:'v1',text:'The studio by the sea',is:['express']},{id:'v2',text:'A quiet house',is:[]}]};
  for(const [nom,cle] of [['avec le serveur',true],['sans la migration',false]]){
    const {pg,log}=await page(browser,{dir:'com',origin:COM,deviceScaleFactor:S,tables:{profiles:[{pseudo:'wahigher'}],totehms:[{user_id:UID,habits:[],vis:'private'}]},rpc:{
      my_landing:{signed_in:true,pseudo:'wahigher',visibility:'private',offer:{enabled:false},higher:{active:false},thp:false,subscriptions:0,subscribers:0},
      my_totehm:A,element_media_list:{ok:true,items:[]},element_media_add:b=>({ok:true,id:'mn',kind:b.p_kind,ref:b.p_ref,path:b.p_path}),my_visions:{ok:true,visions:[]},
      my_box_audiences:{ok:true,h:{},t:{},r:{},w:{},v:{v1:'private',v2:'private'},...(cle?{club:[]}:{})},vision_club_set:b=>({ok:true,club:b.p_on}),box_audience_set:b=>({ok:true,audience:b.p_audience}),
      club_spots_of:b=>({ok:true,period:b.p_period,items:[],total:0,has_more:false,next_offset:0})}});
    pg.setDefaultTimeout(12000); await pg.goto(COM+'/totehm?add=vision'); await pg.waitForSelector('body.member');
    await pg.locator('#lv-sh-sf .sf-cap').waitFor(); await pg.waitForTimeout(700);
    ok(!/add=/.test(pg.url()),nom+' · « Share a Vision » arrive sur la prise, à droite');
    await pg.setInputFiles('#cap-f-file',{name:'shot.jpg',mimeType:'image/jpeg',buffer:photos[0]});
    await pg.locator('#lv-sh-sf [data-v="v|v1"]').click(); await pg.locator('[data-sf="aj-save"]').waitFor();
    const coche=pg.locator('[data-aj-club]'); ok(await coche.count()===(cle?1:0)&&(!cle||!(await coche.isChecked())),nom+' · la relecture propose le Club, jamais coché d’avance');
    if(cle){ await coche.check(); await pg.waitForTimeout(400); await pg.screenshot({path:OUT+'/cv_com_review.png'}); }
    await pg.locator('[data-sf="aj-save"]').click(); await pg.waitForFunction(()=>document.getElementById('lv-sh-sf').hidden);
    const w=log.rpc.filter(r=>r.name==='vision_club_set'); ok(cle?w.length===1&&w[0].body.p_id==='v1'&&w[0].body.p_on===true:!w.length,nom+' · le média enregistré, la Vision s’ouvre au Club si je l’ai coché');
    await pg.goto(COM+'/totehm?r=1#in:visions'); await pg.waitForFunction(()=>document.querySelector('[data-open="v:v2"]')); await pg.waitForTimeout(900);
    await pg.locator('[data-open="v:v2"]').first().click(); await pg.locator('[data-baud="v:v2"]').first().waitFor();
    const o=await pg.locator('[data-baud="v:v2"]').allTextContents(); ok(o.join()===(cle?'private,subscribers,every member':'private,subscribers'),nom+' · la box Vision → '+o.join(' · '));
    if(cle){
      const n=()=>log.rpc.filter(r=>r.name==='vision_club_set').length, avant=n(), c=pg.locator('[data-baud="v:v2"][data-v="club"]');
      await c.click(); ok(n()===avant&&/figher\.club.*tap again/.test(await pg.locator('[data-baud-n="v:v2"]').textContent()),'le premier tap demande'); await pg.screenshot({path:OUT+'/cv_com_box.png'});
      await c.click(); await pg.waitForFunction(()=>document.querySelector('[data-baud="v:v2"][data-v="club"]').getAttribute('aria-checked')==='true'); ok(n()===avant+1,'le second écrit');
      const p=pg.locator('[data-baud="v:v2"][data-v="private"]'); await p.click(); await p.click(); await pg.waitForFunction(()=>document.querySelector('[data-baud="v:v2"][data-v="private"]').getAttribute('aria-checked')==='true');
      ok(log.rpc.some(r=>r.name==='box_audience_set'&&r.body.p_audience==='private'),'private referme tout, Club compris');
    }
    ok(!err(log).length,nom+' · aucune erreur → '+err(log).join('|')); await pg.context().close();
  }
}finally{ await browser.close(); }
