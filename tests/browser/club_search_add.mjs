// FIGHER CLUB · Search / Add navigation and PS2 controls.
// LANCER : node club_search_add.mjs /tmp
import {launch,page,ok} from './harness.mjs';
const browser=await launch(), origin='https://www.figher.club';
const RPC={club_spots:{ok:true,items:[],spots:[],total:0,period:'now'},space_habits:{ok:true,habits:[]},sso_epoch:1,
  spot_rules:{clip_seconds:33,clip_max_bytes:48000000,duration_min:5,duration_max:720,horizon_days:90},
  club_vitrine:{ok:true,items:[]}};
try{
 const {pg,ctx,log}=await page(browser,{dir:'club',origin,session:true,tables:{profiles:[{pseudo:'wahigher'}]},rpc:RPC});
 await pg.goto(origin+'/');
 await pg.waitForFunction(()=>window.__totehm_club?.().signed_in);
 await pg.waitForTimeout(500);
 ok(await pg.locator('#club-actions').isVisible(),'navigation is visible');
 ok(await pg.locator('#club-search').getAttribute('aria-pressed')==='true','SEARCH is the default active action');
 ok(await pg.locator('#rdr-plus').isVisible()&&await pg.locator('#rdr-plus .add-spot-label').textContent()==='ADD A TOTEHM SPOT',
   'the perforated Add a TOTEHM Spot action is present');
 ok(await pg.locator('#club-disc .k2l').textContent()==='START','Discover uses the PS2 START key');
 ok(await pg.locator('#rdr-list').evaluate(e=>e.hidden),'the legacy list below Radar is not rendered as a visible view');
 ok(await pg.locator('#cmp').evaluate(e=>getComputedStyle(e).display==='none')
   &&await pg.locator('#rdr-down').evaluate(e=>getComputedStyle(e).display==='none'),
   'compass readout and scroll-to-list control are removed');
 await pg.click('#rdr-select');
 ok(await pg.evaluate(()=>document.body.classList.contains('rdr-grid')),'Radar / Grid selector still switches to Grid');
 ok(await pg.locator('#rdr-plus').isVisible(),'Add is still available in Grid');
 await pg.click('#club-search');
 ok(await pg.evaluate(()=>document.body.classList.contains('rdr-radar'))
   &&await pg.locator('#club-search').getAttribute('aria-pressed')==='true',
   'SEARCH returns to Radar');
 await pg.click('#rdr-plus');
 await pg.locator('#rdr-new').waitFor({state:'visible'});
 ok(await pg.locator('#rdr-new [data-ns="stage"][data-v="media"]').isVisible(),
   'Add opens the native spot-creation flow at Media');
 await pg.keyboard.press('Escape');
 await pg.click('#club-disc');
 await pg.waitForFunction(()=>window.__totehm_club_discover()?.ouvert);
 ok(await pg.locator('#cd').isVisible(),'START opens the existing Discover sequence');
 await pg.keyboard.press('Escape');
 ok(!log.errors.some(e=>e.startsWith('pageerror')),'no browser errors');
 await ctx.close();
}finally{await browser.close();}
