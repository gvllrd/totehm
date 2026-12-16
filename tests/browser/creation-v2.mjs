import {launch,page,USER} from './harness.mjs';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
const out=process.argv[2]||'/tmp/creation-v2';
mkdirSync(out,{recursive:true});
const browser=await launch();
const com='https://www.totehm.com',higher='https://www.higher.boutique',space='https://www.totehm.space';
const assets=process.env.CREATION_ASSETS||join(homedir(),'totehm-previews','v2','fixture');
const reference=['nebuleuse.webp','nebuleuse.jpg'].map(f=>join(assets,f)).find(existsSync);
const patch=['patch-timekiller.png'].map(f=>join(assets,f)).find(existsSync);
const trunk=join(assets,'Malle indigo au sablier cosmique.png');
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
 app=await page(browser,{...settings,dir,origin,session:true,rpc:{sso_epoch:1,...extra},functions:{'sso-mint':{code:'a'.repeat(64)}},network,
 tables:{profiles:[{pseudo:'tester'}],totehms:[{user_id:USER.id,habits:[],vis:'private'}]}});
 app.pg.setDefaultTimeout(5000);
 return app.pg;
}
async function done(test){
 assert.deepEqual(app.log.errors,[]);
 console.log('PASS',device,test);
 await app.ctx.close();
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
   for(const kind of ['luxury','artwork','streetwear','legacy'])await gallery(kind);
 }
} catch(e){
 console.error(app?.log.errors,app?.pg.url(),(await app?.pg.locator('body').innerText())?.slice(0,350));
 await snap('failed');throw e;
}finally{await browser.close();}
