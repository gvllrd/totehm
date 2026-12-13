import { launch, page, ok, USER } from './harness.mjs';
import { mkdir } from 'node:fs/promises';

const OUT=process.argv[2];
if(OUT) await mkdir(OUT,{recursive:true});
const origin='https://www.higher.boutique';
const token='00112233-4455-6677-8899-aabbccddeeff';
const support='10000000-0000-4000-8000-000000000001';
const text='I practice guitar before sunrise.';
const garment={id:support,title:'Garment fixture',image_url:origin+'/assets/discover/cloth-front.webp',
  max_pieces:3,claimed:1,printful_variant_map:{M:{sync_variant_id:5556763047,availability:'active'}}};
const browser=await launch();
try{
  for(const mobile of [false,true]){
    const app=await page(browser,{dir:'boutique',origin,hasTouch:mobile,session:!mobile,
      network:url=>{
        if(!mobile||url.origin!=='https://www.totehm.com'||url.pathname!=='/auth') return null;
        return { status:200, contentType:'text/html', body:'<!doctype html><title>Sign-in fixture</title>' };
      },
      viewport:mobile?{width:390,height:844}:{width:1280,height:840},
      tables:{totehm_cloth_support:[garment]},
      rpc:{sso_epoch:1,totehmization_redeem:{kind:'habit',ref:text},
        my_totehm:{habits:[{t:text,is:['focus']}]},my_box_matter:{kind:'habit',text,is:['focus'],matter:{}},
        name_available:true,totehmization_submit:mobile?{error:'paper_required'}:{id:'fixture',status:'requested'}}});
    const {pg,log}=app;
    if(mobile) await app.ctx.addInitScript(user=>{
      if(!new URLSearchParams(location.search).has('signed-fixture')) return;
      localStorage.setItem('sb-abujjbkbbiumxrokozph-auth-token',JSON.stringify({access_token:'test-at',
        refresh_token:'test-rt',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user}));
    },USER);
    await pg.goto(origin+'/?request='+token+'#garment='+support+'&size='+(mobile?'XL':'M'));
    if(mobile){
      await pg.waitForURL(url=>url.origin==='https://www.totehm.com'&&url.pathname==='/auth');
      const path=new URL(pg.url()).searchParams.get('return');
      ok(path==='/?request='+token,'sign-in returns with the opaque token and keeps the catalogue preference in the tab');
      const callback=new URL(path,origin);
      callback.searchParams.set('signed-fixture','1');
      await pg.goto(callback.href);
    }
    await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.element==='habit');
    ok(!pg.url().includes(token)&&log.rpc.filter(r=>r.name==='totehmization_redeem').length===1,
      'one-time opaque handoff is removed from the URL');
    ok((await pg.locator('#tz-chantier').innerText()).includes(text),'native element renderer');
    await pg.locator('#tz-chantier [data-bp="continue"]').click();
    if(mobile){
      await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.ici==='up');
      await pg.getByText('This size is unavailable. Choose another.',{exact:true}).waitFor();
      ok(await pg.evaluate(()=>!sessionStorage.getItem('totehm_handoff_garment')),
        'an unavailable size is detected after sign-in and the saved preference is consumed');
      await pg.getByRole('radio',{name:'M',exact:true}).click();
      await pg.locator('#tz-cl-next').click();
    }else{
      await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.ici==='right');
      ok(await pg.locator('#tz-cl-sizes [data-sz="M"]').getAttribute('aria-checked')==='true',
        'the size selected on TOTEHM is restored before the artist step');
    }
    await pg.getByLabel('Artist',{exact:true}).fill('Artist fixture');
    await pg.getByLabel('Budget in euros',{exact:true}).fill('10000000,37');
    if(OUT) await pg.screenshot({path:OUT+'/boutique-artist-'+(mobile?'mobile':'desktop')+'.png',animations:'disabled'});
    await pg.getByRole('button',{name:'Continue to the name',exact:true}).click();
    await pg.waitForFunction(()=>document.activeElement?.id==='nm-q'&&!window.__totehm_boutique().higher.tourne);
    await pg.locator('#nm-q').fill('sunrise');
    await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.named);
    await pg.getByRole('button',{name:'Review my piece',exact:true}).click();
    await pg.getByRole('button',{name:'Send request',exact:true}).click();
    await pg.getByText(mobile?'A current TOTEHM Paper is required.':'Request sent. Follow it in My Totehmizations.',{exact:true}).waitFor();
    const call=log.rpc.find(r=>r.name==='totehmization_submit');
    ok(call?.body.p_box_ref===text&&call.body.p_budget_cents===1000000037&&call.body.p_artist==='Artist fixture'
      &&call.body.p_variant_id===5556763047&&call.body.p_creation_name==='sunrise','server receives references, artist and the requested budget');
    ok(!log.functions.some(f=>['create-checkout','luxury-checkout','style-preview'].includes(f.name)),
      'request opens no legacy checkout or artwork generation');
    ok(log.errors.filter(e=>e.startsWith('pageerror:')).length===0,'no JavaScript errors '+log.errors.join(' | '));
    await app.ctx.close();
  }
}finally{ await browser.close(); }
