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
  const home=()=>pg.waitForSelector('body.lv-c.member #lv-account:visible');
  const paper=()=>pg.locator('#gate-asteroid').boundingBox();
  await pg.goto(origin+'/totehm');
  await home();
  const box=await pg.locator('#lv-account').boundingBox(), before=await paper();
  ok(box.x>width/2&&box.x+box.width<=width&&box.y<50&&box.height>=44,width+' · My account en haut à droite');
  ok(await pg.getAttribute('#lvn-dn','aria-label')==='My account',width+' · raccourci annoncé');
  if(process.argv[2])await pg.screenshot({path:process.argv[2]+'/home-'+width+'.png'});
  for(const action of ['My account','joystick']){
    if(action==='My account')await press('#lv-account');
    else{
      const b=await pg.locator('#lvj-box').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
      if(mobile){
        const c=await ctx.newCDPSession(pg);
        for(const [type,dy] of [['touchStart',0],['touchMove',20],['touchEnd',null]])
          await c.send('Input.dispatchTouchEvent',{type,touchPoints:dy===null?[]:[{x,y:y+dy}]});
        await c.detach();
      }else{
        await pg.mouse.move(x,y);await pg.mouse.down();await pg.mouse.move(x,y+20,{steps:4});await pg.mouse.up();
      }
    }
    await pg.waitForSelector('#srch.is-open.is-pret:not(.is-cherche) #vs-tabs');
    ok(await pg.locator('#member-window.show').count()===1&&await pg.isHidden('#lv-account'),width+' · '+action+' ouvre le tableau de bord');
    await press('#srch-x');await home();
    const after=await paper();
    ok(Math.abs(after.x-before.x)<2&&Math.abs(after.y-before.y)<2&&await pg.isHidden('#srch'),width+' · retour centré après '+action);
  }
  await press('#lv-higher-home');
  await pg.waitForFunction(()=>window.__totehm_lv().vue==='b'&&!window.__totehm_lv().bouge);
  ok(await pg.isVisible('#lv-get-higher')&&await pg.isHidden('#lv-account'),width+' · Get Higher reste accessible');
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
 ok(await pg.isHidden('#lv-account')&&await pg.isHidden('#lv-higher-home')&&await pg.getAttribute('#lvn-dn','aria-label')==='Get Higher','visiteur · navigation inchangée');
}finally{await browser.close();}
