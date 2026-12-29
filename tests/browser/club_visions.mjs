// WHAT WE WANT — figher.club, la vue de droite : les Visions que leur auteur a ouvertes au Club.
// Tout est simulé (comptes, RPC, stockage) : aucune écriture en production. LANCER : node club_visions.mjs /tmp
import fs from 'node:fs'; import {launch,page,ok} from './harness.mjs';
const OUT=process.argv[2]||'/tmp', S=Number(process.env.SCALE)||1, CLUB='https://www.figher.club';
const T0=Date.parse('2026-12-20T10:00:00Z');
const TEXTES=['The studio by the sea','A quiet house with a long table','Paint every morning','Sail to Lisbon with my father','A library of my own','One good song'];
const photos=fs.readdirSync(new URL('../../boutique/assets/gallery/origins/',import.meta.url)).filter(f=>f.endsWith('.jpg')).slice(0,12)
  .map(f=>fs.readFileSync(new URL('../../boutique/assets/gallery/origins/'+f,import.meta.url)));
const V=Array.from({length:30},(_,i)=>({id:'m'+i,vision:'vis'+i,text:TEXTES[i%6],is:[['express','focus'],['love'],['flow'],[],['enrich'],['express']][i%6],
  pseudo:['nia','kai','sol','wahigher'][i%4],path:'u'+i+'/m-'+i+'.jpg',mime:i===1?'video/mp4':'image/jpeg',at:new Date(T0-i*36e5).toISOString(),mine:i%4===3}));
const clubRPC=(lus,rep)=>({spot_rules:{clip_seconds:33,clip_max_bytes:48000000,duration_min:5,duration_max:720,horizon_days:90},space_habits:{ok:true,habits:[]},sso_epoch:1,
  club_spots:b=>({ok:true,period:b.p_period,items:[],total:0,has_more:false,next_offset:0,as_of:new Date().toISOString()}),
  vision_club_set:b=>({ok:true,club:b.p_on}),club_vision_report:{ok:true},club_report_decide:{ok:true},
  club_visions:b=>{ lus.push(b); if(rep) return rep; const d=b.p_before_id?V.findIndex(x=>x.id===b.p_before_id)+1:0; return {ok:true,items:V.slice(d,d+b.p_limit),more:d+b.p_limit<V.length}; }});
const images=pg=>pg.route(u=>/\/storage\/v1\/object\/sign\/.*token=/.test(u.href),r=>{ const n=/m-(\d+)/.exec(r.request().url()); return r.fulfill({contentType:'image/jpeg',body:photos[(n?+n[1]:0)%photos.length]}); });
const err=log=>log.errors.filter(e=>e.startsWith('pageerror'));
const wants=pg=>pg.evaluate(()=>({...window.__totehm_club().wants,vue:window.__totehm_club().vue}));
const box=(pg,s)=>pg.$eval(s,e=>{const r=e.getBoundingClientRect();return{x:r.left,y:r.top,r:r.right,b:r.bottom};});
const croise=(a,b)=>a.x<b.r&&b.x<a.r&&a.y<b.b&&b.y<a.b;
async function club(browser,o,lus,rep){
  const x=await page(browser,{dir:'club',origin:CLUB,deviceScaleFactor:S,tables:{profiles:[{pseudo:'wahigher'}]},rpc:clubRPC(lus,rep),...o}); await images(x.pg);
  await x.pg.goto(CLUB+'/'+(o.q||'')); await x.pg.waitForFunction(()=>window.__totehm_club?.().club.lu,null,{timeout:15000}); await x.pg.waitForTimeout(600);
  if(await x.pg.locator('#cd').isVisible()){ await x.pg.keyboard.press('Escape'); await x.pg.locator('#cd').waitFor({state:'hidden'}); }
  return x;
}
const browser=await launch();
try{
  for(const [nom,viewport,tel] of [['téléphone',{width:390,height:844},true],['ordinateur',{width:1366,height:768},false],['paysage',{width:844,height:390},true]]){
    const lus=[], {pg,log}=await club(browser,{viewport,hasTouch:tel},lus);
    const j=await box(pg,'#clj-box'), s=await box(pg,'#rdr-select');
    ok(!lus.length&&!croise(j,s)&&Math.abs((j.x+j.r)/2-viewport.width/2)<1&&j.b<=viewport.height,nom+' · le joystick tient sous SELECT, au centre ; rien n’est lu avant d’aller à droite');
    await pg.screenshot({path:OUT+'/cv_'+nom+'_spots.png'});
    const cx=(j.x+j.r)/2, cy=(j.y+j.b)/2;
    await pg.mouse.move(cx,cy); await pg.mouse.down(); await pg.mouse.move(cx+22,cy,{steps:4});
    ok(await pg.locator('#cljoy.vers-d').count()===1,nom+' · le manche désigne la droite avant de lâcher'); await pg.mouse.up();
    await pg.waitForFunction(()=>window.__totehm_club().wants.n===24); await pg.waitForTimeout(900);
    const t=await pg.evaluate(()=>{ const e=document.querySelector('.vwt[data-want]'), h=e.querySelector('.h-body'), n=e.querySelector('.vwt-n');
      return {perfo:getComputedStyle(e.querySelector('.vwt-ph')).maskImage.startsWith('url'),bleu:getComputedStyle(h).backgroundColor,nom:n.textContent,img:!!e.querySelector('img').naturalWidth,
        q:getComputedStyle(h.querySelector('.v-name')).fontFamily,larg:document.documentElement.scrollWidth<=innerWidth,
        cache:['#rdr-mode','#rdr-flt'].every(x=>getComputedStyle(document.querySelector(x)).visibility==='hidden')}; });
    ok(t.perfo&&t.bleu==='rgb(54, 73, 140)'&&t.nom==='nia'&&t.img&&/Quantico/i.test(t.q),nom+' · photo perforée, box Vision native, son auteur → '+JSON.stringify(t));
    ok(t.larg&&t.cache&&(await wants(pg)).vue==='wants',nom+' · les commandes des spots s’effacent, rien ne déborde');
    ok(await pg.locator('.vwt').first().getAttribute('data-want-add')!==null,nom+' · la première tuile partage une Vision');
    await pg.screenshot({path:OUT+'/cv_'+nom+'_wants.png'});
    await pg.evaluate(()=>{ const v=document.getElementById('v-wants'); v.scrollTop=v.scrollHeight; });
    await pg.waitForFunction(()=>window.__totehm_club().wants.n===30);
    ok(lus.length===2&&lus[1].p_before_id==='m23',nom+' · la suite se lit une fois, au bout de la grille');
    await pg.evaluate(()=>document.getElementById('v-wants').scrollTo(0,0));
    await pg.locator('[data-want="m3"]').click(); await pg.waitForFunction(()=>document.querySelector('#vw [data-vw="m3"] img')?.naturalWidth);
    await pg.waitForTimeout(500);
    const o=await pg.evaluate(()=>{ const s=document.querySelector('[data-vw="m3"]'), b=e=>{const r=e.getBoundingClientRect();return[r.top,r.bottom,r.left,r.right];}; return {m:b(s.querySelector('img')),i:b(s.querySelector('.vw-i')),x:b(document.querySelector('[data-vw-x]'))}; });
    ok(o.i[1]<=viewport.height+1&&o.m[1]<=viewport.height&&(o.m[1]<=o.i[0]+1||o.m[3]<=o.i[2]+1),nom+' · l’image entière, sa box et son auteur tiennent à l’écran');
    await pg.screenshot({path:OUT+'/cv_'+nom+'_une.png'});
    if(nom==='ordinateur'){
      await pg.keyboard.press('ArrowDown'); await pg.waitForFunction(()=>window.__totehm_club().wants.actif==='m4');
      ok(true,nom+' · ↓ ouvre la Vision suivante');
      await pg.keyboard.press('ArrowUp'); await pg.waitForFunction(()=>window.__totehm_club().wants.actif==='m3');
      const off=pg.locator('[data-vw="m3"] [data-vw-off]'); await off.click();
      ok(!log.rpc.some(r=>r.name==='vision_club_set')&&/every member/.test(await off.textContent()),nom+' · retirer du Club demande d’abord');
      await off.click(); await pg.waitForFunction(()=>window.__totehm_club().wants.n===29);
      const e=log.rpc.find(r=>r.name==='vision_club_set'); ok(e.body.p_id==='vis3'&&e.body.p_on===false&&!(await pg.$('.vwt[data-want="m3"]')),nom+' · puis la Vision quitte la grille');
      await pg.keyboard.press('ArrowLeft'); ok((await wants(pg)).vue==='spots',nom+' · ← revient aux spots');
      await pg.keyboard.press('ArrowRight'); ok((await wants(pg)).vue==='wants'&&lus.length===2,nom+' · → y retourne sans relire');
    }else{
      await pg.goBack(); await pg.waitForTimeout(400); ok(!(await wants(pg)).ouvert&&(await wants(pg)).vue==='wants',nom+' · retour ferme la Vision et garde la grille');
      await pg.locator('#cln-lf').click(); await pg.waitForTimeout(500); ok(await pg.locator('#rdr-mode').isVisible()&&(await wants(pg)).vue==='spots',nom+' · le chevron ramène aux spots');
    }
    ok(!err(log).length,nom+' · aucune erreur → '+err(log).join('|')); await pg.context().close();
  }
  // ══ SIGNALER, PUIS TRANCHER ══
  {
    const lus=[], {pg,log}=await club(browser,{viewport:{width:390,height:844},hasTouch:true,q:'?view=wants'},lus,{ok:true,report:true,more:false,items:V.slice(0,4)});
    await pg.waitForFunction(()=>window.__totehm_club().wants.n===4);
    ok(!(await pg.$('[data-want-rep]')),'un membre ne voit aucune photo signalée');
    await pg.locator('[data-want="m3"]').click(); ok(await pg.locator('[data-vw="m3"] [data-vw-rep]').count()===0,'ma propre Vision ne se signale pas'); await pg.locator('[data-vw-x]').click(); await pg.waitForTimeout(500);
    await pg.locator('[data-want="m0"]').click(); await pg.locator('[data-vw="m0"] [data-vw-rep]').click(); await pg.waitForTimeout(500);
    const z=await pg.$eval('[data-vw="m0"] .vw-i',e=>({b:e.getBoundingClientRect().bottom,n:e.querySelectorAll('[data-vw-why]').length}));
    ok(z.n===5&&z.b<=845&&!log.rpc.some(r=>r.name==='club_vision_report'),'Report demande la raison, tout tient à l’écran'); await pg.screenshot({path:OUT+'/cv_signaler.png'});
    await pg.setViewportSize({width:844,height:390}); await pg.waitForTimeout(400);
    const c=await pg.$eval('[data-vw="m0"] .vw-i',e=>{ e.scrollTop=e.scrollHeight; const r=e.getBoundingClientRect(), k=e.querySelector('[data-vw-why=""]').getBoundingClientRect(); return r.top>=0&&r.bottom<=390&&k.bottom<=391; });
    ok(c,'téléphone couché · toutes les raisons s’atteignent'); await pg.screenshot({path:OUT+'/cv_signaler_couche.png'}); await pg.setViewportSize({width:390,height:844}); await pg.waitForTimeout(400);
    await pg.locator('[data-vw="m0"] [data-vw-why=""]').click(); ok(await pg.locator('[data-vw="m0"] [data-vw-rep]').isVisible(),'Cancel n’envoie rien');
    await pg.locator('[data-vw="m0"] [data-vw-rep]').click(); await pg.locator('[data-vw="m0"] [data-vw-why="consent"]').click();
    await pg.getByText('It is hidden for you').waitFor(); const e=log.rpc.filter(r=>r.name==='club_vision_report');
    ok(e.length===1&&e[0].body.p_media==='m0'&&e[0].body.p_reason==='consent'&&!(await pg.$('.vwt[data-want="m0"]'))&&(await wants(pg)).n===3,'le signalement part et la photo quitte ma grille');
    ok(!err(log).length,'signaler · aucune erreur'); await pg.context().close();
  }
  for(const geste of ['keep','remove']){
    const lus=[], R=[{...V[1],mine:false,n:2,reasons:['nudity','other']},{...V[2],mine:false,n:1,reasons:['violence']}];
    const {pg,log}=await club(browser,{viewport:{width:1366,height:768},q:'?view=wants'},lus,{ok:true,report:true,more:false,items:V.slice(0,4),reports:R});
    await pg.waitForFunction(()=>window.__totehm_club().wants.signalees===2); if(geste==='keep') await pg.screenshot({path:OUT+'/cv_admin_grille.png'});
    await pg.locator('[data-want-rep]').click(); await pg.waitForTimeout(700);
    ok(/2 members · Nudity · Something else/.test(await pg.locator('[data-vw="m1"] .vw-r').textContent())&&await pg.locator('.vw-s').count()===2,geste+' · l’administrateur ouvre les photos signalées, avec les raisons');
    if(geste==='keep') await pg.screenshot({path:OUT+'/cv_admin.png'});
    const b=pg.locator('[data-vw="m1"] [data-vw-dec="'+geste+'"]'); await b.click(); ok(!log.rpc.some(r=>r.name==='club_report_decide'),geste+' · le premier tap demande'); await b.click();
    await pg.waitForFunction(()=>window.__totehm_club().wants.signalees===1); const d=log.rpc.find(r=>r.name==='club_report_decide');
    ok(d.body.p_vision==='vis1'&&d.body.p_remove===(geste==='remove')&&(await wants(pg)).n===(geste==='remove'?3:4)&&!err(log).length,geste+' · la décision est écrite et la grille suit'); await pg.context().close();
  }
  for(const [nom,o,rep,mot] of [['déconnecté',{session:false},null,/Connect with my TOTEHM/],['hors du Club',{},{ok:false,why:'figher'},/Habit and an Objective/],['vide',{},{ok:true,items:[],more:false},/first Vision/],['serveur absent',{},null,/Unavailable/]]){
    const lus=[], {pg,log}=await club(browser,{...o,q:'?view=wants'},lus,nom==='serveur absent'?{}:rep);
    await pg.waitForFunction(()=>window.__totehm_club().wants.lu); const t=await pg.locator('#vw-say').textContent();
    ok(mot.test(t)&&(nom!=='déconnecté'||!lus.length)&&!err(log).length,nom+' · la vue le dit → '+t); await pg.screenshot({path:OUT+'/cv_etat_'+nom.replace(/\W/g,'_')+'.png'}); await pg.context().close();
  }
}finally{ await browser.close(); }
