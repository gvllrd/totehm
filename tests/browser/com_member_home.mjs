// Navigation du membre sur l'accueil. Compte et réseau simulés dans le harnais.
import {launch,page,ok,USER} from './harness.mjs';
const browser=await launch(), origin='https://www.totehm.com';
const tables={profiles:[{pseudo:'Test'}],totehms:[{user_id:USER.id,habits:[],vis:'private'}]};
const rpc={my_landing:{signed_in:true,pseudo:'Test',visibility:'private',offer:{enabled:false,open:false},higher:{active:false},thp:false}};
try{
 for(const [width,height] of [[360,640],[390,844],[1366,768]]){
  const mobile=width<700,club=width!==360;
  const {pg,ctx,log}=await page(browser,{dir:'com',origin,tables,rpc:{...rpc,figher_access:{member:club}},viewport:{width,height},hasTouch:mobile});
  pg.setDefaultTimeout(7500);
  const press=sel=>mobile?pg.tap(sel):pg.click(sel);
  const home=()=>pg.waitForSelector('body.lv-c.member #lv-turn:visible');
  const paper=()=>pg.locator('#gate-asteroid').boundingBox();
  await pg.goto(origin+'/totehm');
  await home();
  const box=await pg.locator('#lv-turn').boundingBox(), before=await paper();
  ok(Math.abs(box.x+box.width/2-width/2)<2&&box.y>before.y+before.height&&box.height>=44,width+' · la touche qui retourne le TOTEHM, sous lui');
  ok(await pg.getAttribute('#lvn-dn','aria-label')==='What the Paper opens'&&await pg.getAttribute('#lvn-up','aria-label')==='My Spots',width+' · le bas et le haut annoncés');
  if(process.argv[2])await pg.screenshot({path:process.argv[2]+'/home-'+width+'.png'});
  for(const action of ['Turn it over']){
    await press('#lv-turn');
    await pg.waitForSelector('#srch.is-open.is-pret:not(.is-cherche) #vs-tabs');
    ok(await pg.locator('#member-window.show').count()===1&&await pg.locator('#lv-turn').evaluate(b=>{const r=b.getBoundingClientRect();return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),width+' · '+action+' ouvre le tableau de bord');
    await press('#srch-x');await pg.locator('#srch').waitFor({state:'hidden'});await home();
    const after=await paper();
    ok(Math.abs(after.x-before.x)<2&&Math.abs(after.y-before.y)<2&&await pg.isHidden('#srch'),width+' · retour centré après '+action);
  }
  await press('#lvn-dn');
  await pg.waitForFunction(()=>window.__totehm_lv().vue==='h'&&!window.__totehm_lv().bouge);
  ok(await pg.isVisible('#lv-get-higher')&&await pg.isHidden('#lv-turn'),width+' · Get Higher reste accessible');
  await press('#lvn-up');await home();
  await pg.waitForFunction(()=>!window.__totehm_lv().bouge);
  await press('#lv-search-k');
  if(club)await pg.waitForSelector('#srch.is-cherche.is-pret');
  else{
    await pg.waitForSelector('#lv-m-say:not(:empty)');
    ok(await pg.isHidden('#srch'),width+' · recherche réservée aux membres du Club');
  }
  ok(!log.errors.some(e=>e.startsWith('pageerror')),width+' · Search reste indépendant, aucune exception');
  await ctx.close();
 }
 const {pg}=await page(browser,{dir:'com',origin,session:false,rpc:{my_landing:{signed_in:false}}});
 await pg.goto(origin+'/totehm');
 await pg.waitForSelector('body.lv-c:not(.ses-attente)');
 ok(await pg.getAttribute('#lvn-dn','aria-label')==='What the Paper opens','visiteur · navigation inchangée');
}finally{await browser.close();}
