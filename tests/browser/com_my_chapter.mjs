// 23/11/2026 — MY CHAPTER (Wah) : « tout ce qui a été fait dans le TOTEHM — spots compris, vraiment tout — serait analysé
// par ChatGPT ». En haut du verso, My Chapter ouvre le récit dans Higher GPT (get_my_activity) ; le site n'appelle aucun
// modèle. Le Grind reste dessous. Tout est simulé. LANCER : node com_my_chapter.mjs /tmp
import {launch,page,ok} from './harness.mjs';
const origin='https://www.totehm.com', UID='11111111-1111-4111-8111-111111111111';
let connected=true;
const rpc={chatgpt_my_status:()=>({ok:true,connected,share_tracking:false}),
  chatgpt_my_disconnect:()=>{connected=false;return {ok:true};},my_landing:{signed_in:true,pseudo:'wahigher',visibility:'private',offer:{enabled:false},telegram:true},
  my_totehm:{signed_in:true,objectives:[],repulsions:[],stories:[],visions:[]},
  my_board:{ok:true,today:'2026-11-23',tz:'UTC',telegram:true,habits:[],days:[],week:{},totals:{},heat:[],objectives:[],feed:[]},
  tracking_summary_for_me:{ok:true,days_count:7,counts:{on_it:2,no_energy:1,unanswered:0},habits:[],days:[]}};
const browser=await launch();
try{
 for(const [nom,vp] of [['téléphone',{width:390,height:844}],['ordinateur',{width:1280,height:800}]]){
  const {pg,log}=await page(browser,{dir:'com',origin,viewport:vp,rpc,tables:{profiles:[{pseudo:'wahigher'}],totehms:[{user_id:UID,habits:[],vis:'private'}]}});
  await pg.addInitScript(()=>{ window.__ouvert=[]; window.__copie=[]; window.open=(u)=>{ window.__ouvert.push(u); return null; };
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.__copie.push(t)}}); });
  await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(1200);
  await pg.locator('#gate-enter').press('ArrowRight');await pg.waitForFunction(()=>document.getElementById('srch').classList.contains('is-open'),null,{timeout:9000});
  await pg.waitForSelector('#mw-gpt [data-ch]',{timeout:8000});
  await pg.waitForFunction(()=>window.__totehm_gpt?.().lu);
  const a=await pg.evaluate(()=>{const g=document.getElementById('mw-gpt');
    return {b:[...g.querySelectorAll('[data-ch]')].map(x=>x.textContent),k:[...g.querySelectorAll('.vs-k')].map(x=>x.textContent).join('|'),dash:!!document.getElementById('vs-dash')};});
  ok(a.b.join('|')==='Last 7 days|Last 28 days'&&a.k==='My Chapter|Find a spot|ChatGPT access|Telegram answers'&&!a.dash,nom+' · My Chapter en tête de la section Higher GPT ; plus de dashboard → '+JSON.stringify(a));
  await pg.click('#mw-gpt [data-ch="28"]');await pg.waitForTimeout(300);
  const o=await pg.evaluate(()=>({u:window.__ouvert.at(-1)||'',c:window.__copie.at(-1)||'',dit:document.getElementById('mw-gpt-note').textContent}));
  ok(/^https:\/\/chatgpt\.com\/\?q=/.test(o.u)&&/last 28 days/.test(decodeURIComponent(o.u))&&o.c===decodeURIComponent(o.u.split('?q=')[1])&&/Opened in ChatGPT/.test(o.dit),
     nom+' · « Last 28 days » : ChatGPT s\'ouvre avec la demande (28 jours), copiée aussi → '+JSON.stringify(o.dit));
  await pg.click('#mw-gpt-spot');
  const spot=await pg.evaluate(()=>decodeURIComponent(window.__ouvert.at(-1)||''));
  ok(spot.includes('city or neighborhood')&&spot.includes('when I want to go')&&spot.includes('Figher Club spots I can access'),
     nom+' · Find a spot asks for place and time and uses authorized Club spots');
  await pg.click('#mw-gpt-go');
  ok(await pg.evaluate(()=>window.__ouvert.at(-1))==='https://chatgpt.com/',nom+' · Open goes straight to ChatGPT');
  await pg.click('#mw-gpt-disconnect');
  ok(!log.rpc.some(r=>r.name==='chatgpt_my_disconnect'),nom+' · Disconnect requests confirmation');
  await pg.click('#mw-gpt-disconnect');
  await pg.waitForFunction(()=>window.__totehm_gpt?.().lu&&!window.__totehm_gpt?.().connecte);
  ok(!await pg.isVisible('#mw-gpt-disconnect'),nom+' · disconnect removes access and offers connection again');
  connected=true;
  ok(!log.functions.some(f=>/chapter/.test(f.name))&&!log.rpc.some(r=>/chapter|my_board|tracking_summary/.test(r.name)),nom+' · le site n\'appelle aucun modèle ni aucune fonction de chapitre');
  ok(!log.errors.filter(e=>e.startsWith('pageerror')).length,nom+' · aucune erreur '+log.errors.join(' | '));
  await pg.context().close();
 }
 connected=false;
 const {pg}=await page(browser,{dir:'com',origin,rpc,tables:{profiles:[{pseudo:'wahigher'}],totehms:[{user_id:UID,habits:[]}]}});
 await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(1200);
 await pg.locator('#gate-enter').press('ArrowRight');
 await pg.waitForFunction(()=>window.__totehm_gpt?.().lu&&!window.__totehm_gpt?.().connecte);
 const setup=pg.waitForURL('**/chatgpt');
 await pg.locator('#mw-gpt [data-ch="7"]').click();await setup;
 ok(pg.url().endsWith('/chatgpt'),'My Chapter leads to connection before opening a conversation');
 await pg.context().close();
}finally{await browser.close();}
