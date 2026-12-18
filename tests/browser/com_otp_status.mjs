// Exécuter avec le harnais local. Aucun compte, OTP ou envoi réel.
import {launch,page,ok} from './harness.mjs';
const origin='https://www.totehm.com';
const browser=await launch();
const json=(body,status=200)=>({status,contentType:'application/json',body:JSON.stringify(body)});
try{
  await Promise.all([false,true].flatMap(sso=>[false,true].map(async byName=>{
    const route=sso?'/auth?client=boutique&challenge='+'a'.repeat(43)+'&state='+'b'.repeat(24)+'&return=%2F':'/totehm#in';
    const label=(sso?'SSO':'COM')+' '+(byName?'TOTEHM':'email');
    let calls=0, finish;
    const pending=new Promise(resolve=>{finish=resolve;});
    const {pg,log,ctx}=await page(browser,{origin,dir:'com',session:false,hasTouch:true,viewport:{width:375,height:667},
      rpc:{my_landing:{signed_in:false}},
      network:async u=>{
        if(u.pathname==='/auth/v1/settings')return json({external:{anonymous_users:false,email:true}});
        if(!['/functions/v1/sso-name','/auth/v1/otp'].includes(u.pathname))return null;
        calls++;
        if(calls===1)return pending;
        return json(byName?{ok:true}:{});
      }});
    const note=sso?'#note':'#mw-note', send=sso?'#send':'#mw-send-code', code=sso?'#code':'#mw-code';
    const input=(sso?'#':'#mw-')+(byName?'tname':'email');
    await pg.goto(origin+route);
    await pg.waitForSelector(sso?'#tname':'#mw-tname');
    if(!byName)await pg.click(sso?'#w-email':'#mw-ways [data-way=email]');
    await pg.fill(input,byName?'TestAnchor':'fixture@example.test');
    await pg.click(send);
    const waitMsg=(msg,timeout)=>pg.waitForFunction(([selector,msg])=>document.querySelector(selector).textContent.includes(msg),[note,msg],{timeout});
    await waitMsg('Sending code',2500);
    await waitMsg('Waiting for the server',9000);
    const visible=await pg.locator(note).evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth});
    ok(visible&&calls===1&&await pg.isDisabled(send)&&await pg.isHidden(code),label+' : attente visible, un seul envoi, aucune fausse confirmation');
    if(process.argv[2])await pg.screenshot({path:process.argv[2]+'/status-'+sso+'-'+byName+'.png'});
    if(byName){
      await waitMsg('Still no confirmation',17000);
      finish(json({error:'unavailable'},503));
    }else finish(json({}));
    if(byName){
      await waitMsg('unavailable',4500);
      ok(calls===1&&await pg.isEnabled(send)&&await pg.isHidden(code),label+' : erreur tardive, nouvelle tentative manuelle possible');
      await pg.click(send);
    }
    await pg.waitForSelector(code,{timeout:5000});
    await pg.waitForTimeout(6300);
    ok(calls===(byName?2:1)&&!(/Sending code|Waiting for|Still no/.test(await pg.textContent(note)))&&!log.errors.some(e=>e.startsWith('pageerror')),label+' : succès conservé, pas de relance automatique');
    await ctx.close();
  })));
}finally{await browser.close();}
