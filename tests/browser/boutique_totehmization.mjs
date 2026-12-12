import { launch, page, ok } from './harness.mjs';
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
const app=await page(browser,{dir:'boutique',origin,viewport:{width:1280,height:840},
  rpc:{sso_epoch:1,paper_status:{totehmize:true},totehmization_redeem:{kind:'habit',ref:text},
    my_totehm:{habits:[{t:text,is:['focus']}]},my_box_matter:{kind:'habit',text,is:['focus'],matter:{}},
    totehmization_supports:[garment],name_available:true,totehmization_submit:{id:'fixture',status:'requested'}}});
const {pg,log}=app;
await pg.goto(origin+'/?request='+token);
await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.element==='habit');
ok(!pg.url().includes(token)&&await pg.evaluate(()=>!sessionStorage.getItem('totehmization_handoff')),
  'handoff redeemed once through the RPC and removed from the location and browser storage');
ok(await pg.locator('#tz-chantier').innerText().then(s=>s.includes(text)), 'the selected element opens in the existing renderer');
if(OUT) await pg.screenshot({path:OUT+'/boutique-desktop-totehm.png',animations:'disabled'});
await pg.keyboard.press('ArrowLeft');
await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.ici==='left');
await pg.getByRole('radio',{name:'M',exact:true}).click();
await pg.locator('#tz-cl-next').click();
await pg.locator('#tz-artist').fill('Artist fixture');
await pg.getByRole('button',{name:'Continue to Name'}).click();
await pg.locator('#nm-q').fill('sunrise');
await pg.waitForFunction(()=>window.__totehm_boutique?.().tz.named);
await pg.getByRole('button',{name:'Continue to Budget'}).click();
await pg.locator('#tz-request-budget').fill('420');
await pg.getByRole('button',{name:'Send request',exact:true}).waitFor();
await pg.waitForFunction(()=>!window.__totehm_boutique()?.higher.tourne);
if(OUT) await pg.screenshot({path:OUT+'/boutique-desktop-review.png',animations:'disabled'});
await pg.locator('#tz-request-budget').fill('10000000,37');
await pg.getByRole('button',{name:'Send request',exact:true}).click();
await pg.getByText('Request sent. Follow it in My Totehmizations.').waitFor();
const call=log.rpc.find(r=>r.name==='totehmization_submit');
ok(call?.body.p_box_ref===text&&call.body.p_budget_cents===1000000037&&call.body.p_artist==='Artist fixture'
  &&call.body.p_variant_id===5556763047&&call.body.p_creation_name==='sunrise','server receives validated references and unrestricted request budget');
ok(!log.functions.some(f=>['create-checkout','luxury-checkout','style-preview'].includes(f.name)),
  'request submission opens no checkout or automated artwork');
ok(log.errors.filter(e=>e.startsWith('pageerror:')).length===0,'desktop has no JavaScript errors '+log.errors.join(' | '));
await app.ctx.close();

const mobile=await page(browser,{dir:'boutique',origin,hasTouch:true,viewport:{width:390,height:844},
  rpc:{sso_epoch:1,paper_status:{totehmize:false},totehmization_supports:[]}});
await mobile.pg.goto(origin);
await mobile.pg.getByRole('button',{name:'Streetwear · From €300',exact:true}).tap();
await mobile.pg.getByRole('button',{name:'Budget',exact:true}).tap();
await mobile.pg.getByRole('button',{name:'Discover the TOTEHM Paper'}).waitFor();
ok(!await mobile.pg.getByRole('button',{name:'Send request',exact:true}).isVisible(),'mobile non-owner sees the acquisition CTA');
if(OUT) await mobile.pg.screenshot({path:OUT+'/boutique-mobile-paper-required.png',animations:'disabled'});
await mobile.pg.getByRole('button',{name:'Cloth',exact:true}).tap();
await mobile.pg.getByText('No verified garments are available').waitFor();
ok(!await mobile.pg.getByText(/Hand Painting|curated styles/i).isVisible(),'legacy products and styles are absent from discovery');
ok(mobile.log.errors.filter(e=>e.startsWith('pageerror:')).length===0,'mobile has no JavaScript errors '+mobile.log.errors.join(' | '));
await browser.close();
