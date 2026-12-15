import {launch,page,USER} from './harness.mjs';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
const out=process.argv[2]||'/tmp/creation-v2';
mkdirSync(out,{recursive:true});
const browser=await launch();
const com='https://www.totehm.com',higher='https://www.higher.boutique',space='https://www.totehm.space';
const token='00112233-4455-6677-8899-aabbccddeeff';
const assets=process.env.CREATION_ASSETS||join(homedir(),'totehm-previews','v2','fixture');
const reference=['nebuleuse.webp','nebuleuse.jpg'].map(f=>join(assets,f)).find(existsSync);
const patch=['patch-timekiller.png'].map(f=>join(assets,f)).find(existsSync);
const trunk=join(assets,'Malle indigo au sablier cosmique.png');
const habit={t:'Run before sunrise',t0:'Run before sunrise',is:['flow']};
const story={id:token,text:'Learning to slow down',is:['focus']};
const data={signed_in:true,habits:[habit],objectives:[],objs:{},repulsions:[],stories:[story],visions:[]};
const garment={id:token,title:'TOTEHM × Champion',image_url:higher+'/assets/discover/cloth-front.webp',max_pieces:5,claimed:1,printful_variant_map:{M:{sync_variant_id:1234,availability:'active'}}};
const shared={name_available:true,sso_epoch:1,my_totehm:data,my_landing:{signed_in:true,pseudo:'tester'},totehmization_handoff:{token},
  totehmization_redeem:{kind:'habit',ref:habit.t},my_box_matter:{kind:'habit',text:habit.t,is:habit.is,matter:{stories:[story]}},my_box_shots:[],
  totehmization_supports:[garment],totehmization_submit_v2:{id:token,status:'requested'}};
// The member's words and artwork remain outside this public repository.
const profile=join(assets,'timekiller.json');
const example=existsSync(profile)?JSON.parse(readFileSync(profile,'utf8')):{
  manual:true,found:true,name:'0.fixture',owner:'TestMember',line:'luxury',view:'stories',
  text:'A long personal story. '.repeat(12).trim(),matter:{stories:[{text:'A lesson.'}]},
  title:'Test title',garment:'Test object',technique:'Artistic simulation'};
const fixture={...example,
  exhibits:{...(patch?{patch:'patch'}:{}),...(reference?{reference:'nebula'}:{}),...(existsSync(trunk)?{final:'trunk'}:{})},dopes:3};
let app,device,settings;
const snap=async name=>{
  await app.pg.screenshot({path:join(out,name+'-'+device+'.png'),animations:'disabled'});
};
async function run(dir,extra={},network=null){
 const origin={com,boutique:higher,space}[dir];
 app=await page(browser,{...settings,dir,origin,session:true,rpc:{...shared,...extra},functions:{'sso-mint':{code:'a'.repeat(64)}},network,
 tables:{profiles:[{pseudo:'tester'}],totehms:[{user_id:USER.id,habits:[habit],vis:'private'}]}});
 app.pg.setDefaultTimeout(5000);
 return app.pg;
}
async function done(test){
 assert.deepEqual(app.log.errors,[]);
 console.log('PASS',device,test);
 await app.ctx.close();
}
async function unfold(pg){
 await pg.locator('#tz-totem').click();
 await pg.locator('#bv-grind-toggle').click();
 assert.equal(await pg.locator('[data-bv-view]').count(),5);
 await pg.locator('[data-bv-view=habits]').click();
}
async function launchFromCom(kind){
 const dest=kind==='artwork'?space:higher;
 const pg=await run('com',{},(url,req)=>url.origin===dest&&req.isNavigationRequest()?{status:200,contentType:'text/html',body:'<title>Destination</title>'}:null);
 await pg.goto(com+'/totehm');
 await pg.waitForSelector('body.lv-c:not(.ses-attente)');
 await pg.locator('#lvn-up').click();
 await pg.waitForFunction(()=>window.__totehm_lv?.().vue==='h'&&!window.__totehm_lv().bouge);
 await snap('totehmize');
 assert.equal(await pg.locator('#lv-totehmize a').count(),4);
 await pg.locator('#tz-choose').click();await unfold(pg);
 await pg.locator('#tz-source-list button').first().waitFor();
 await snap('selector');
 await pg.locator('#tz-source-list button').first().click();
 await pg.locator('#lv-tz-'+(kind==='luxury'?'hand':kind)).click();
 await pg.waitForURL(u=>u.origin===dest);
 const url=new URL(pg.url());
 assert.equal(url.searchParams.get('request'),token);assert(!pg.url().includes('sunrise'));
 assert.equal(app.log.rpc.find(r=>r.name==='totehmization_handoff').body.p_box_ref,habit.t);
 await done('COM to '+kind);
 url.hash='';return url.href;
}
async function order(kind,url){
 let paper=false;
 const art=kind==='artwork',street=kind==='streetwear',min=street?300:700;
 const pg=await run(art?'space':'boutique',{paper_status:()=>({totehmize:paper})});
 await pg.goto(url);
 if(!art){
   await pg.locator('#tz-chantier [data-bp=continue]').click();
 }
 const form=pg.locator('.creation'),fill=(key,val)=>form.locator('[name="'+key+'"]').fill(val),next=()=>form.locator('.cv-primary').click();
 await form.waitFor();assert((await form.innerText()).includes(habit.t));
 assert.equal(app.log.rpc.filter(r=>r.name==='totehmization_redeem').length,1);
 assert(!pg.url().includes(token));
 if(art){
   await form.locator('.cv-choices button').first().click();
   assert.equal(await form.locator('[data-box] .dc-mi').innerText(),story.text);
 }
 await fill('artist','Artist fixture');await next();
 const upload=async(role,file)=>{
   const slot=form.locator('[data-slot='+role+']');
   await slot.locator('input').first().setInputFiles(file);
   await slot.locator('img').waitFor();
 };
 const front='boutique/assets/discover/cloth-front.webp',back='boutique/assets/discover/cloth-back.webp';
 if(!art){
   await fill('title','Test title');await next();assert.match(await form.innerText(),/Choose an image/);
   await upload('reference',front);await form.locator('[data-remove]:visible').click();
   await upload('reference',reference||back);await snap(kind+'-reference');await next();
   if(street)await form.locator('[name=size]').selectOption('M');
   else {if(device==='desktop')await fill('brand','Test brand');await upload('support','boutique/assets/discover/hand-painting.webp');}
 }else await fill('brief','Explore time in blue.');
 await snap(kind+'-support');await next();
 await fill('signature','sunrise');assert.match(await form.locator('.cv-sign').innerText(),/\.sunrise/);await next();
 await fill('budget',String(min-.01));await next();
 assert.match(await form.innerText(),new RegExp('at least €'+min));
 await fill('budget',String(min));await next();
 await next();await form.getByText(/confirmed TOTEHM Paper is required/).waitFor();
 assert.equal(app.log.upload.length,0);
 paper=true; await form.locator('[data-back]').click();await next();
 await form.getByText('TOTEHM Paper · €300 · Confirmed').waitFor();
 await snap(kind+'-review');await next();await form.waitFor({state:'detached'});
 assert(app.log.rpc.some(r=>r.name==='name_available'&&r.body.candidate.endsWith('.sunrise')));
 const req=app.log.rpc.find(x=>x.name==='totehmization_submit_v2').body;
 assert.equal(req.p_kind,kind);assert.equal(req.p_budget_cents,min*100);assert.equal(req.p_box_ref,habit.t);
 if(art)assert.deepEqual(req.p_pick,[{kind:'stories',text:story.text}]);
 if(!art)assert.match(req.p_brief.reference.path,/\/reference\//);
 if(kind==='luxury')assert.match(req.p_brief.support.path,/\/support\//);
 assert.equal(app.log.upload.length,art?0:street?1:2);
 await done(kind+' request');
}
async function gallery(kind){
 const legacy=kind==='legacy',demo=kind==='luxury';
 const record=demo?fixture:{...fixture,reference_artist:'Test artist',artist:'Test artist',title:'Format study',garment:'',technique:'',name:'0.fixture',line:kind,exhibits:kind==='artwork'?{original:'portrait'}:{reference:'square',front:'wide',back:'pano'}};
 const pg=await run('boutique',{cloth_page:legacy?{found:true,legacy:true,message:'An early piece',name:'0.legacy',art:false}:{found:false},
   totehmization_decode:record,cloth_dopers:{dopers:[]},creation_dope:{ok:true,count:4,doped:true},cloth_dope:{ok:true,count:4,doped:true}},(url,req)=>{
   if(url.origin===com&&req.isNavigationRequest())return {status:200,contentType:'text/html',body:'<title>Member</title>'};
   if(req.method()!=='GET'||!url.pathname.includes('/creation-gallery/'))return null;
   const file=url.pathname.split('/').pop();
   if(file==='patch')return {status:200,body:readFileSync(patch),contentType:'image/png'};
   if(file==='nebula'||file==='trunk')return {status:200,body:readFileSync(file==='nebula'?reference:trunk),contentType:file==='trunk'?'image/png':reference.endsWith('jpg')?'image/jpeg':'image/webp'};
   const [w,h]={portrait:[480,900],square:[600,600],wide:[800,400],pano:[1600,200]}[file];
   return {status:200,contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#333366"/><circle cx="50%" cy="50%" r="80" fill="#743169"/></svg>`};
 });
 await pg.goto(higher+'/?decode='+encodeURIComponent(legacy?'0.legacy':record.name));
 await pg.locator('#decode-fs.show').waitFor();
 const pics=pg.locator('.dc-print img'),fs=pg.locator('#decode-fs');
 if(!legacy&&Object.keys(record.exhibits).length){
   await pics.nth(Object.keys(record.exhibits).length-1).waitFor();
   assert.equal(await pics.count(),Object.keys(record.exhibits).length);
   for(const pic of await pics.all())assert(await pic.evaluate(async img=>{await img.decode();return Math.abs(img.getBoundingClientRect().width/img.getBoundingClientRect().height-img.naturalWidth/img.naturalHeight)<.03;}));
   await snap('decode-'+kind);
   if(demo){
     // Expand the viewport for a second, uninterrupted proof of the complete scroll.
     const previous=pg.viewportSize();
     const proof=await pg.addStyleTag({content:'#decode-fs{padding-block:50px} #decode-msg{gap:34px} #decode-back{visibility:hidden}'});
     await pg.setViewportSize({...previous,height:await fs.evaluate(e=>e.scrollHeight+12)});
     await pg.screenshot({path:join(out,'timekiller-full-'+device+'.png'),animations:'disabled'});
     await pg.setViewportSize(previous);await proof.evaluate(el=>el.remove());
   }
   await pics.first().click();await pg.locator('#dc-full-img').click();await pg.locator('#dc-full.magnified').waitFor();
   await pg.keyboard.press('Escape');
 }else await snap('decode-'+kind);
 await fs.evaluate(el=>el.scrollTop=el.scrollHeight);
 if(demo){
   assert((await fs.innerText()).includes(fixture.text));await snap('timekiller-story');
 }
 await pg.locator('#dc-tile').click();await pg.locator('#dc-tile[aria-pressed=true]').waitFor();
 assert.equal(await pg.locator('#dc-dope-n').innerText(),'4');
 if(!legacy){
   assert.equal(await pg.locator('.dc-sig a').getAttribute('href'),com+'/@'+fixture.owner);
   await pg.locator('.dc-sig a').click();
   await pg.waitForURL(u=>u.origin===com&&u.pathname==='/@'+fixture.owner);
 }
 await done('Decode '+kind);
}
try{
 for(device of ['desktop','mobile']){
   settings={viewport:device==='desktop'?{width:1280,height:840}:{width:390,height:844},hasTouch:device==='mobile'};
   for(const kind of ['streetwear','luxury','artwork']){
     const url=await launchFromCom(kind);await order(kind,url);
   }
   for(const kind of ['luxury','artwork','streetwear','legacy'])await gallery(kind);
 }
} catch(e){
 console.error(app?.log.errors,app?.pg.url(),(await app?.pg.locator('body').innerText())?.slice(0,350));
 await snap('failed');throw e;
}finally{await browser.close();}
