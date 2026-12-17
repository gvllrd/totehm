import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launch, page, USER } from './harness.mjs';

const COM='https://www.totehm.com', SPACE='https://www.totehm.space', HIGHER='https://www.higher.boutique';
const token='00112233-4455-6677-8899-aabbccddeeff';
const habit={t:'Run before sunrise',t0:'Run before sunrise',is:['flow']};
const story={id:'11111111-2222-4333-8444-555555555555',text:'Learning to slow down',is:['focus']};
const totehm={signed_in:true,habits:[habit],objectives:[],objs:{},repulsions:[],stories:[story],visions:[]};
const shared={name_available:true,my_totehm:totehm,sso_epoch:1,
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
    for(const mode of ['artwork','streetwear','luxury']){
      const dest=mode==='streetwear'?HIGHER:SPACE;
      const {pg,log,ctx}=await page(browser,{...settings,dir:'com',origin:COM,session:mode==='artwork',
        tables:{profiles:[{pseudo:'tester'}],totehms:[{user_id:USER.id,habits:[habit],vis:'private'}]},
        rpc:{...shared,my_landing:{signed_in:mode==='artwork',pseudo:'tester'}},
        functions:{'sso-mint':{code:'a'.repeat(64)}},
        network:(url,req)=>url.origin===dest&&req.isNavigationRequest()
          ?{status:200,contentType:'text/html',body:'<!doctype html><title>Destination fixture</title>'}:null});
      await pg.goto(COM+'/totehm');
      await pg.waitForSelector('body.lv-c:not(.ses-attente)');
      const paper=await pg.locator('#gate-asteroid').elementHandle();
      const higher=await pg.locator('#lv-slogan').elementHandle();
      const badge=await higher.boundingBox();
      await pg.locator('#lvn-dn').click();
      await pg.waitForFunction(()=>window.__totehm_lv?.().vue==='b'&&!window.__totehm_lv().bouge);
      const getHigher=pg.getByRole('link',{name:'Get Higher with my TOTEHM'});
      assert.equal(await getHigher.getAttribute('href'),SPACE+'/stoner');
      assert.equal(await getHigher.locator('#lv-with-my').textContent(),'with my');
      assert(await paper.evaluate(el=>el===document.getElementById('gate-asteroid')));
      assert(await higher.evaluate(el=>el===document.getElementById('lv-slogan')));
      const aligned=await pg.evaluate(()=>{
        const rect=id=>document.getElementById(id).getBoundingClientRect();
        const matches=(a,b)=>['x','y','width','height'].every(key=>Math.abs(a[key]-b[key])<1.5);
        return matches(rect('gate-asteroid'),rect('lv-paper-slot'))&&matches(rect('lv-slogan'),rect('lv-higher-slot'))
          &&rect('lv-with-my').bottom<rect('gate-asteroid').top&&rect('gate-asteroid').bottom<rect('lvjoy').top;
      });
      assert(aligned);
      assert((await higher.boundingBox()).width>badge.width);
      assert.equal(log.rpc.some(x=>x.name==='paper_status'),false);
      await take(pg,'com-get-higher-'+device);
      await pg.keyboard.press('Escape');
      await pg.waitForFunction(()=>window.__totehm_lv?.().vue==='c'&&!window.__totehm_lv().bouge);
      await pg.locator('#lvn-up').click();
      await pg.waitForFunction(()=>window.__totehm_lv?.().vue==='h'&&!window.__totehm_lv().bouge);
      assert.equal(await pg.locator('#lv-totehmize .tz-card a:visible').count(),3);
      assert.equal(await pg.locator('#lv-h :is(form,input)').count(),0);
      assert.match(await pg.locator('#lv-tz-artwork').innerText(),/From €900/);
      assert.match(await pg.locator('#lv-tz-streetwear').innerText(),/From €300/);
      assert.match(await pg.locator('#lv-tz-hand').innerText(),/From €700/);
      const diamond=await pg.evaluate(()=>{
        const centre=el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];};
        const [art,street,hand]=['artwork','streetwear','hand'].map(id=>centre(document.getElementById('lv-tz-'+id)));
        const el=document.getElementById('gate-asteroid'), [x,y]=centre(el);
        const near=(a,b)=>Math.abs(a-b)<1.5;
        return {
          sides:street[0]<x&&x<hand[0]&&near(street[1],hand[1])&&near(street[0]+hand[0],2*x),
          vertical:art[1]<y&&y<hand[1]&&near(art[0],x),
          visible:getComputedStyle(el).opacity==='1'
        };
      });
      assert(Object.values(diamond).every(Boolean),JSON.stringify(diamond));
      assert(await paper.evaluate(el=>el===document.getElementById('gate-asteroid')));
      const info=pg.getByRole('button',{name:'What is Totehmization?'});
      await info.click();
      assert.equal(await info.getAttribute('aria-expanded'),'true');
      assert(await pg.getByRole('dialog',{name:'What is Totehmization?'}).isVisible());
      await pg.keyboard.press('Escape');
      await pg.waitForFunction(()=>document.getElementById('lv-tz-info-key').getAttribute('aria-expanded')==='false');
      assert.equal(await pg.evaluate(()=>window.__totehm_lv().vue),'h');
      await take(pg,'com-totehmize-'+device);
      await pg.locator('#lvn-dn').click();
      await pg.waitForTimeout(80);
      await pg.keyboard.press('ArrowDown');
      await pg.waitForFunction(()=>!window.__totehm_lv()?.bouge);
      assert.equal(await pg.evaluate(()=>window.__totehm_lv().vue),'c');
      await pg.locator('#lvn-up').click();
      await pg.waitForFunction(()=>window.__totehm_lv?.().vue==='h'&&!window.__totehm_lv().bouge);
      const navigation=pg.waitForURL(url=>url.origin===dest);
      await pg.locator(mode==='luxury'?'#lv-tz-hand':'#lv-tz-'+mode).click();
      await navigation;
      const url=new URL(pg.url());
      assert.equal(url.pathname,'/'+mode);
      assert.deepEqual([...url.searchParams],[]);
      assert.equal(new URLSearchParams(url.hash.slice(1)).get('sso'),mode==='artwork'?'a'.repeat(64):null);
      assert.equal(log.rpc.some(x=>x.name==='totehmization_handoff'||x.name==='totehmization_submit'),false);
      assert.deepEqual(log.errors.filter(e=>e.startsWith('pageerror:')),[]);
      await ctx.close();
      console.log('PASS COM → '+mode+' · '+device+' · losange, Paper posé, fiche i et destination');
    }

    for(const direct of [false,true]){
      const disconnected=!direct&&hasTouch;
      let owned=direct;
      const {pg,log,ctx}=await page(browser,{...settings,dir:'space',origin:SPACE,session:!disconnected,
        rpc:{...shared,paper_status:()=>({totehmize:owned}),totehmization_submit_v2:()=>owned?{id:'artwork-fixture'}:{error:'paper_required'}},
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
      if(!direct){
        await pg.locator('#art-picked .bp-text').filter({hasText:habit.t}).waitFor();
        assert.equal(new URL(pg.url()).searchParams.has('request'),false);
        await pg.getByRole('button',{name:'Change Element'}).click();
        await pg.locator('[data-bv-view="stories"]').click();
      }else{
        await pg.locator('[data-value="Small painting"]').click();
        await pg.locator('#tz-cl-next').click();
        await unfold(pg,'stories');
      }
      await take(pg,'space-selector-'+(direct?'direct':'handoff')+'-'+device);
      await pg.locator('#art-elements').getByRole('button',{name:new RegExp(story.text)}).click();
      await pg.locator('#art-picked [data-bp=continue]').click();
      if(!direct){
        await pg.locator('[data-value="Small painting"]').click();
        await pg.locator('#tz-cl-next').click();
      }
      const artist=pg.locator('#art-artist [data-order=artwork]');
      await artist.locator('[data-value=known]').click();
      await artist.locator('[name=artist]').fill('Artist selected by the member');
      assert(await artist.locator('[name=city]').isHidden());
      await artist.locator('[data-set-budget]').click();
      await artist.locator('[name=budget]').fill('350000,50');
      await pg.locator('#art-artist [data-next=name]').click();
      await pg.locator('[name=signature]:visible').fill('sunrise');
      await pg.locator('#art-signatures .tz-note.ok:visible').waitFor();
      await pg.locator('#art-name [data-next=down]').click();
      await pg.locator('.atelier-report:visible').getByText(/€350000,50/).waitFor();
      await take(pg,'space-review-'+device);
      await pg.getByRole('button',{name:'Submit your request'}).click();
      if(!owned){
        await pg.getByText('A confirmed TOTEHM Paper is required to submit.',{exact:true}).waitFor();
        owned=true; await pg.getByRole('button',{name:'Submit your request'}).click();
      }
      await pg.getByText('Your private request has been sent to TOTEHM.',{exact:true}).waitFor();
      assert.deepEqual(log.rpc.filter(x=>x.name==='totehmization_submit_v2').at(-1).body,{
        p_kind:'artwork',p_box_kind:'story',p_box_ref:story.id,p_artist:'Artist selected by the member',p_budget_cents:35000050,
        p_creation_name:'sunrise',p_pick:[],p_brief:{format:'Small painting',artist_choice:'known',shots:[]},p_support_id:null,p_variant_id:null});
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
  {
    const quote={artistic_cents:80000,total_cents:80000,terms:'Fixture quote'};
    let status='quoted';
    const {pg,log,ctx}=await page(browser,{dir:'space',origin:SPACE,rpc:{...shared,
      totehmization_mine:()=>[
        {id:'artwork-fixture',kind:'artwork',status,artist:'Artwork fixture',budget_cents:80000,quote},
        {id:'streetwear-fixture',kind:'streetwear',status:'requested',artist:'Streetwear fixture',budget_cents:30000}
      ],
      totehmization_action:()=>{status='customer_accepted';return {ok:true};}
    },functions:{'totehmization-checkout':{enabled:true}}});
    await pg.goto(SPACE+'/artwork?requests=1&request_payment=cancelled');
    await pg.getByText('Payment cancelled.',{exact:true}).waitFor();
    await pg.getByText('Fixture quote',{exact:true}).waitFor();
    assert.equal(await pg.getByText('Streetwear fixture').count(),0);
    assert.equal(await pg.locator('#art-form').isVisible(),false);
    await pg.getByRole('button',{name:'Accept this quote'}).click();
    await pg.getByRole('button',{name:'Pay accepted quote'}).waitFor();
    assert.deepEqual(log.rpc.find(x=>x.name==='totehmization_action').body,{
      p_id:'artwork-fixture',p_action:'accept_quote',p_details:{quote}
    });
    assert.deepEqual(log.functions.filter(x=>x.name==='totehmization-checkout').map(x=>x.body),[{action:'status'}]);
    assert.deepEqual(log.errors.filter(e=>e.startsWith('pageerror:')),[]);
    await ctx.close();
    console.log('PASS Space · suivi Artwork, retour paiement et devis actuel');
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
