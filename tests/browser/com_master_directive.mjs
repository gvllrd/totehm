import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launch, page, USER } from './harness.mjs';

const COM='https://www.totehm.com', SPACE='https://www.totehm.space', HIGHER='https://www.higher.boutique';
const token='00112233-4455-6677-8899-aabbccddeeff';
const habit={t:'Run before sunrise',t0:'Run before sunrise',is:['flow']};
const story={id:'11111111-2222-4333-8444-555555555555',text:'Learning to slow down',is:['focus']};
const totehm={signed_in:true,habits:[habit],objectives:[],objs:{},repulsions:[],stories:[story],visions:[]};
const shared={my_totehm:totehm,sso_epoch:1,
  totehmization_redeem:{kind:'habit',ref:habit.t},my_box_matter:{kind:'habit',text:habit.t,is:habit.is,matter:{}}};
const out=process.argv[2];
if(out) await mkdir(out,{recursive:true});
const take=async(pg,name)=>{
  if(!out) return;
  await pg.evaluate(()=>Promise.allSettled(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)));
  await pg.screenshot({path:out+'/'+name+'.png'});
};
const browser=await launch();
async function unfold(pg,view='habits'){
  await pg.locator('#tz-totem').click({timeout:8000});
  if(view==='habits') await pg.getByRole('button',{name:'My Grind',exact:true}).click({timeout:8000});
  await pg.locator('[data-bv-view="'+view+'"]').click();
  assert.equal(await pg.locator('[data-bv-view="'+view+'"] span').evaluate(e=>getComputedStyle(e).textDecorationLine),'none');
}
try{
  for(const [device,viewport,hasTouch] of [['desktop',{width:1280,height:840},false],['mobile',{width:390,height:844},true]]){
    const settings={viewport,hasTouch};
    for(const mode of ['artwork','streetwear']){
      const dest=mode==='artwork'?SPACE:HIGHER;
      const {pg,log,ctx}=await page(browser,{...settings,dir:'com',origin:COM,
        tables:{profiles:[{pseudo:'tester'}],totehms:[{user_id:USER.id,habits:[habit],vis:'private'}]},
        rpc:{...shared,figher_access:{signed_in:true,member:true},my_landing:{signed_in:true,pseudo:'tester'},totehmization_handoff:{token}},
        functions:{'sso-mint':{code:'a'.repeat(64)}},
        network:url=>url.origin===dest?{status:200,contentType:'text/html',body:'<!doctype html><title>Destination fixture</title>'}:null});
      await pg.goto(COM+'/totehm');
      await pg.waitForSelector('body.member:not(.ses-attente)');
      await pg.locator('#lvn-up').click();
      await pg.waitForFunction(()=>window.__totehm_lv?.().vue==='h'&&!window.__totehm_lv().bouge);
      assert.equal(await pg.locator('#tz-select').evaluate(e=>e.classList.contains('k2r')&&e.classList.contains('is-select')),true);
      assert.equal(await pg.locator('#tz-panel').getByRole('img',{name:/Champion/}).count(),0);
      if(mode==='streetwear') await pg.locator('#tz-select').click();
      await unfold(pg);
      await take(pg,'com-'+mode+'-'+device);
      const navigation=pg.waitForURL(url=>url.origin===dest);
      await pg.locator('#tz-list').getByRole('button',{name:new RegExp(habit.t)}).click();
      await navigation;
      const url=new URL(pg.url());
      assert.equal(url.pathname,mode==='artwork'?'/artwork':'/');
      assert.deepEqual([...url.searchParams],[['request',token]]);
      assert.equal(new URLSearchParams(url.hash.slice(1)).get('sso'),'a'.repeat(64));
      assert.deepEqual(log.rpc.find(x=>x.name==='totehmization_handoff').body,{p_box_kind:'habit',p_box_ref:habit.t});
      assert.equal(log.rpc.some(x=>x.name==='totehmization_submit'),false);
      await ctx.close();
      console.log('PASS COM → '+mode+' · '+device+' · native SELECT, element and opaque handoff');
    }

    for(const direct of [false,true]){
      const disconnected=!direct&&hasTouch;
      let owned=direct;
      const {pg,log,ctx}=await page(browser,{...settings,dir:'space',origin:SPACE,session:!disconnected,
        rpc:{...shared,totehmization_submit:()=>owned?{id:'artwork-fixture'}:{error:'paper_required'}},
        network:url=>disconnected&&url.origin===COM&&url.pathname==='/auth'
          ?{status:200,contentType:'text/html',body:'<!doctype html><title>Sign-in fixture</title>'}:null});
      if(disconnected) await ctx.addInitScript(user=>{
        if(!new URLSearchParams(location.search).has('fixture')) return;
        localStorage.setItem('sb-abujjbkbbiumxrokozph-auth-token',JSON.stringify({access_token:'test-at',refresh_token:'test-rt',
          token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user}));
      },USER);
      await pg.goto(SPACE+'/artwork'+(direct?'':'?request='+token));
      if(disconnected){
        await pg.locator('#art-login').click();
        await pg.waitForURL(url=>url.origin===COM&&url.pathname==='/auth');
        const path=new URL(pg.url()).searchParams.get('return');
        assert.equal(path,'/artwork?request='+token);
        await pg.goto(SPACE+path+'&fixture=1');
      }
      if(direct) await unfold(pg,'stories');
      else{
        await pg.locator('#art-picked').getByText(habit.t).waitFor();
        assert.equal(new URL(pg.url()).searchParams.has('request'),false);
        await pg.getByRole('button',{name:'Select another element'}).click();
        await pg.locator('[data-bv-view="stories"]').click();
      }
      await take(pg,'space-selector-'+(direct?'direct':'handoff')+'-'+device);
      await pg.locator('#art-elements').getByRole('button',{name:new RegExp(story.text)}).click();
      await pg.getByLabel('Artist',{exact:true}).fill('Artist selected by the member');
      await pg.getByLabel('Budget in euros',{exact:true}).fill('350000,50');
      await pg.getByRole('button',{name:'Review request'}).click();
      await pg.getByText('€350,000.50',{exact:true}).waitFor();
      await take(pg,'space-review-'+device);
      await pg.getByRole('button',{name:'Send private request'}).click();
      if(!owned){
        await pg.getByText('A confirmed TOTEHM Paper is required to send this request.',{exact:true}).waitFor();
        owned=true; await pg.getByRole('button',{name:'Send private request'}).click();
      }
      await pg.getByText('Your private request has been sent to TOTEHM.',{exact:true}).waitFor();
      assert.deepEqual(log.rpc.filter(x=>x.name==='totehmization_submit').at(-1).body,{
        p_kind:'artwork',p_box_kind:'story',p_box_ref:story.id,p_artist:'Artist selected by the member',p_budget_cents:35000050});
      assert.equal(log.functions.some(f=>f.name.includes('checkout')),false);
      assert.deepEqual(log.errors.filter(e=>e.startsWith('pageerror:')),[]);
      await ctx.close();
      console.log('PASS Artwork '+(direct?'direct':'handoff')+' · '+device+' · native selection, free budget, Paper and private request');
    }
    const {pg,ctx}=await page(browser,{...settings,dir:'boutique',origin:HIGHER,rpc:shared});
    await pg.goto(HIGHER+'/?mode=streetwear&view=box');
    await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.ici==='left');
    await unfold(pg,'stories');
    await take(pg,'higher-direct-'+device);
    await pg.locator('#tz-boxes [data-tz-kind="story"]').click();
    await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.element==='story');
    await ctx.close();
    console.log('PASS Higher direct · '+device+' · native selection');
  }
  let research=null;
  const {pg,log,ctx}=await page(browser,{dir:'boutique',origin:HIGHER,viewport:{width:1280,height:840},
    rpc:{outreach_board:{cities:[]},cloth_shelf:[],totehmization_verified_supports:[],
      totehmization_queue:()=>[{id:'artwork-fixture',kind:'artwork',status:'requested',artist:'Artist fixture',
        budget_cents:35000050,box:{kind:'story',text:story.text,is:story.is},research}],
      totehmization_save_research:body=>(research={status:body.p_status,representative:body.p_representative,note:body.p_note})}});
  await pg.goto(HIGHER+'/conquer');
  const request=pg.locator('[data-request-id="artwork-fixture"]');
  await request.getByText(story.text,{exact:true}).waitFor();
  await request.getByRole('button',{name:'Artist research'}).click();
  await pg.getByLabel('Gallery or representative').fill('Representative fixture');
  await pg.getByLabel('Research and contact status').selectOption('identified');
  await pg.getByLabel('Private research note').fill('Verify representation before requesting approval.');
  await pg.locator('#request-editor button[type="submit"]').click();
  await request.getByText(/Representative fixture/).waitFor();
  assert.equal(log.functions.some(f=>f.name==='atelier'),false);
  assert.deepEqual(log.errors.filter(e=>e.startsWith('pageerror:')),[]);
  await take(pg,'conquer-desktop');
  await ctx.close();
  console.log('PASS /conquer · request, internal research, no outbound action');
}finally{await browser.close();}
