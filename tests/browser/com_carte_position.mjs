// 02/12/2026 — LA VUE DE DROITE (Wah) : « La localisation ne fonctionne pas sur totehm.com » · « il faut s'assurer que
// ça marche sur n'importe quel navigateur et hardware comme au moment de la prise ».
// Un ORDINATEUR trouve sa position par le Wi-Fi : une position neuve y coûte plusieurs secondes. La prise d'un spot
// la demande en haute précision avec 8 s de délai ; la carte coupait à 5 s puis repartait de zéro (12 s mesurées
// pour un relevé de 6,5 s). La carte demande maintenant sa position EXACTEMENT comme la prise.
// Tout est simulé. LANCER : node com_carte_position.mjs /tmp
import {launch,page,ok} from './harness.mjs';
import {readFileSync} from 'node:fs';
const UID='11111111-1111-4111-8111-111111111111', now=Date.now(), AS_OF=new Date(now).toISOString();
const STEPS=[{t:'Run the hill',t0:'Run the hill',is:['fight']}];
const sp={id:'n1',habit:'Run the hill',intentions:['fight'],mine:true,creator:'wahigher',city:'Lisbon',audience:'figher',mode:'social',location:'on',
  starts_at:new Date(now-1000).toISOString(),ends_at:new Date(now+36e5).toISOString(),
  exact:{lat:38.72,lng:-9.14,place:'the hill'},habit_box:{name:'Run the hill',ints:['fight'],objectives:[],repulsions:[]}};
const RPC={my_landing:{signed_in:true,pseudo:'wahigher',visibility:'private',offer:{enabled:false},higher:{active:false},thp:false,subscriptions:0,subscribers:0},
  my_totehm:{signed_in:true,objectives:[],repulsions:[],stories:[],visions:[]},element_media_list:{ok:true,items:[]},
  habit_spaces:{ok:true,mine:true,habits:[]},element_cloths:{ok:true,mine:true,elements:[]},my_visions:{ok:true,visions:[]},my_feed_badges:{ok:true,pos:{}},
  club_spots_of:b=>({ok:true,period:b.p_period,items:b.p_period==='now'?[sp]:[],total:b.p_period==='now'?1:0,has_more:false,next_offset:1,as_of:AS_OF})};
const RELEVE=6500;   /* une position NEUVE sur ordinateur ; une position en cache (maximumAge) répond tout de suite */
const gps=`(()=>{
  const G=navigator.geolocation; window.__geo={calls:[],cache:null};
  const pos=()=>({coords:{latitude:41.15,longitude:-8.61,accuracy:40},timestamp:Date.now()});
  G.getCurrentPosition=(ok,ko,o={})=>{
    window.__geo.calls.push({hi:!!o.enableHighAccuracy,timeout:o.timeout,maxAge:o.maximumAge||0});
    const c=window.__geo.cache;
    if(c&&performance.now()-c<=(o.maximumAge||0)) return setTimeout(()=>ok(pos()),5);
    let fini=false;
    if(o.timeout!=null&&o.timeout<${RELEVE}) setTimeout(()=>{ if(!fini){ fini=true; ko({code:3,message:'Timeout expired'}); } },o.timeout);
    setTimeout(()=>{ window.__geo.cache=performance.now(); if(!fini){ fini=true; ok(pos()); } },${RELEVE});
  };
})()`;
const browser=await launch();
try{
 for(const viewport of [{width:390,height:844},{width:1366,height:768}]){
  console.log('── '+viewport.width+'×'+viewport.height);
  const {pg,ctx}=await page(browser,{dir:'com',origin:'https://www.totehm.com',viewport,rpc:RPC,
    tables:{profiles:[{pseudo:'wahigher'}],totehms:[{user_id:UID,habits:STEPS,vis:'private'}]}});
  await pg.goto('https://www.totehm.com/totehm'); await pg.waitForSelector('body.member'); await pg.waitForTimeout(900);
  await pg.evaluate(gps);
  const essais=new Map();
  if(viewport.width===390){
    const carre=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
    await pg.route('https://tile.openstreetmap.org/**',r=>{
      const url=r.request().url(), tentative=(essais.get(url)||0)+1;
      essais.set(url,tentative);
      return tentative===1?r.fulfill({status:503,body:''}):r.fulfill({status:200,contentType:'image/png',body:carre});
    });
  }
  await pg.click('#lvn-rt');
  /* ── l'arrivée dans la vue (le joystick) ne touche PAS à la carte (Wah, 02/12) : aucune position, aucun zoom ── */
  await pg.waitForTimeout(RELEVE+1500);
  const ouverture=await pg.evaluate(()=>({appels:window.__geo.calls.length,zoom:window.__totehm_rdr().carte.zoom}));
  ok(ouverture.appels===0&&ouverture.zoom===1,'à l’arrivée par le joystick, la carte ne demande pas la position et ne zoome pas → '+JSON.stringify(ouverture));
  /* ── la touche LOCALISATION : un relevé NEUF (comme la prise : haute précision, 8 s), puis le zoom ── */
  const localisation=pg.getByRole('button',{name:'Center on my location'});
  const logo=localisation.locator('img');
  const dessin=await pg.evaluate(async()=>{
    const image=document.querySelector('#rdr-locate img');
    await image.decode();
    const ctx=document.getElementById('rdr-map').getContext('2d'), dessiner=ctx.drawImage;
    ctx.drawImage=function(source,...args){
      if(source===image) window.__logoPosition=true;
      return dessiner.call(this,source,...args);
    };
    return fetch(image.src).then(r=>r.text());
  });
  ok(await logo.isVisible()&&dessin===readFileSync(new URL('../../club/favicon.svg',import.meta.url),'utf8'),
    'la touche de localisation affiche le favicon du Club');
  await localisation.click();
  const t1=Date.now();
  await pg.evaluate(()=>{
    const canvas=document.getElementById('rdr-map'), r=canvas.getBoundingClientRect();
    const p={pointerId:91,pointerType:'touch',clientX:r.left+r.width/2+55,clientY:r.top+r.height/2-50,bubbles:true};
    canvas.dispatchEvent(new PointerEvent('pointerdown',p));
    canvas.dispatchEvent(new PointerEvent('pointerup',p));
  });
  await pg.waitForFunction(()=>window.__totehm_rdr().carte.zoom>5||document.getElementById('rdr-loc-note').textContent,null,{timeout:20000});
  const clic=(Date.now()-t1)/1000, appels=await pg.evaluate(()=>window.__geo.calls);
  ok(await pg.evaluate(()=>window.__totehm_rdr().carte.zoom>5)&&clic<RELEVE/1000+1.5&&appels.length===1&&appels[0].hi===true&&appels[0].timeout===8000,
    'au clic, la touche de position centre la carte dès le premier relevé → '+clic.toFixed(1)+' s · '+JSON.stringify(appels));
  await pg.waitForFunction(()=>window.__logoPosition);
  ok(true,'un tap sur le fond ne coupe pas la localisation, le logo apparaît à la position obtenue');
  if(viewport.width===390){
    await pg.waitForFunction(()=>document.getElementById('rdr-map-note').textContent==='Map tiles unavailable');
    await pg.waitForFunction(()=>!document.getElementById('rdr-map-credit').hidden,undefined,{timeout:23000});
    ok(essais.size>0&&[...essais.values()].every(n=>n===2)&&!(await pg.locator('#rdr-map-note').textContent()),
      'les tuiles en erreur se rétablissent une fois sans autre geste et l’attribution revient');
    await pg.unroute('https://tile.openstreetmap.org/**');
  }
  /* ── le navigateur ne donne RIEN (Wah, 02/12 : « LOCATION UNAVAILABLE - TRY AGAIN ») : site bloqué (1) ou
     ordinateur sans position (2). Au clic, la carte va sur la VILLE de la connexion et dit pourquoi. ── */
  await pg.route('**/api/ici',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({lat:38.7223,lng:-9.1393,city:'Lisbon'})}));
  for(const [code,dit] of [[2,'no exact location on this device · around Lisbon'],[1,'location blocked for this site · around Lisbon']]){
    await pg.keyboard.press('Escape');
    await pg.waitForFunction(()=>window.__totehm_rdr().carte.zoom===1);
    await pg.evaluate(c=>{ navigator.geolocation.getCurrentPosition=(ok,ko)=>setTimeout(()=>ko({code:c,message:'x'}),20); },code);
    await pg.locator('#rdr-locate').click();
    await pg.waitForFunction(()=>document.getElementById('rdr-loc-note').textContent,null,{timeout:20000});
    await pg.waitForTimeout(1300);
    const r=await pg.evaluate(()=>({zoom:Math.round(window.__totehm_rdr().carte.zoom),note:document.getElementById('rdr-loc-note').textContent}));
    ok(r.zoom>5&&r.note===dit,'navigateur sans position (code '+code+') : la carte va sur la ville de la connexion et dit pourquoi → '+JSON.stringify(r));
  }
  /* ── sans ville non plus : la ligne dit quoi faire, la carte reste sur les spots ── */
  await pg.unroute('**/api/ici');
  await pg.route('**/api/ici',r=>r.fulfill({status:204,body:''}));
  await pg.keyboard.press('Escape');
  await pg.waitForFunction(()=>window.__totehm_rdr().carte.zoom===1);
  await pg.locator('#rdr-locate').click();
  await pg.waitForFunction(()=>document.getElementById('rdr-loc-note').textContent,null,{timeout:20000});
  const seul=await pg.evaluate(()=>document.getElementById('rdr-loc-note').textContent);
  ok(seul==='location blocked for this site · allow it in the browser','site bloqué et aucune ville : la ligne dit quoi faire → '+seul);
  await ctx.close();
 }
}finally{ await browser.close(); }
