// 02/12/2026 — LA VUE DE DROITE (Wah) : « La localisation ne fonctionne pas sur totehm.com » · « il faut s'assurer que
// ça marche sur n'importe quel navigateur et hardware comme au moment de la prise ».
// Un ORDINATEUR trouve sa position par le Wi-Fi : une position neuve y coûte plusieurs secondes. La prise d'un spot
// la demande en haute précision avec 8 s de délai ; la carte coupait à 5 s puis repartait de zéro (12 s mesurées
// pour un relevé de 6,5 s). La carte demande maintenant sa position EXACTEMENT comme la prise.
// Tout est simulé. LANCER : node com_carte_position.mjs /tmp
import {launch,page,ok} from './harness.mjs';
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
  const {pg}=await page(browser,{dir:'com',origin:'https://www.totehm.com',viewport:{width:1366,height:768},rpc:RPC,
    tables:{profiles:[{pseudo:'wahigher'}],totehms:[{user_id:UID,habits:STEPS,vis:'private'}]}});
  await pg.goto('https://www.totehm.com/totehm'); await pg.waitForSelector('body.member'); await pg.waitForTimeout(900);
  await pg.evaluate(gps);
  await pg.click('#lvn-rt');
  /* ── à l'ouverture : la demande de la prise (haute précision, 8 s, une position de moins de 2 min acceptée) ── */
  await pg.waitForFunction(()=>window.__geo.calls.length>0);
  const ouverture=await pg.evaluate(()=>window.__geo.calls[0]);
  ok(ouverture.hi===true&&ouverture.timeout===8000&&ouverture.maxAge===120000,
    'à l’ouverture, la carte demande sa position comme la prise d’un spot → '+JSON.stringify(ouverture));
  const t0=Date.now();
  await pg.waitForFunction(()=>window.__totehm_rdr().carte.zoom>400,null,{timeout:16000});
  const ouvre=(Date.now()-t0)/1000;
  ok(ouvre<RELEVE/1000+1.5,'à l’ouverture, la carte se centre dès que l’ordinateur a sa position → '+ouvre.toFixed(1)+' s');
  /* ── au clic : un relevé NEUF, avec la même patience que la prise ── */
  await pg.keyboard.press('Escape');
  await pg.waitForFunction(()=>window.__totehm_rdr().carte.zoom===1);
  await pg.evaluate(()=>{ window.__geo.calls=[]; window.__geo.cache=null; });
  await pg.locator('#rdr-locate').click();
  const t1=Date.now();
  await pg.waitForFunction(()=>window.__totehm_rdr().carte.zoom>5||document.getElementById('rdr-loc-note').textContent,null,{timeout:20000});
  const clic=(Date.now()-t1)/1000, appels=await pg.evaluate(()=>window.__geo.calls);
  ok(await pg.evaluate(()=>window.__totehm_rdr().carte.zoom>5)&&clic<RELEVE/1000+1.5&&appels.length===1&&appels[0].hi===true&&appels[0].timeout===8000,
    'au clic, la touche de position centre la carte dès le premier relevé → '+clic.toFixed(1)+' s · '+JSON.stringify(appels));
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
}finally{ await browser.close(); }
