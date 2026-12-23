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
const fixture={...example,public:true,level:'public',stage:'shipped',public_id:'fixture',published_at:'2026-12-20T10:00:00Z',
  exhibits:{...(patch?{patch:'fixture/patch'}:{}),...(reference?{reference:'fixture/nebula'}:{}),...(existsSync(trunk)?{final:'fixture/trunk'}:{})},dopes:3};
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
 const record=demo?fixture:{...fixture,reference_artist:'Test artist',artist:'Test artist',title:'Format study',garment:'',technique:'',name:'0.fixture',line:kind,exhibits:kind==='artwork'?{original:'fixture/portrait'}:{reference:'fixture/square',front:'fixture/wide',back:'fixture/pano'}};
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
 await pg.waitForFunction(()=>document.querySelector('#lookup')?.open&&!document.querySelector('#lookup.animating26'));
 const card=pg.locator('#lookup'),files=Object.keys(legacy?{}:record.exhibits),tabs=card.locator('.dots20 button');
 assert((await card.innerText()).includes(legacy?'An early piece':fixture.text));
 await snap('decode-'+kind);
 for(let i=1,vues=0;i<await tabs.count();i++){
   await tabs.nth(i).click();await pg.waitForTimeout(420);
   if(await pg.locator('#shot .workPhoto27').count()){
     await pg.locator('#shot img').waitFor();
     assert(await pg.locator('#shot img').evaluate(async img=>{await img.decode();return getComputedStyle(img).objectFit==='contain'&&img.naturalWidth>0;}));
     if(!vues++){await pg.locator('#shot').click();await pg.locator('#dc-full-img').click();await pg.locator('#dc-full.magnified[open]').waitFor();await pg.keyboard.press('Escape');assert(await card.evaluate(el=>el.open));}
   }
   if(i===await tabs.count()-1)assert(vues>=Math.min(files.length,1));
 }
 await card.locator('.dope27').click();await card.locator('.dope27[aria-pressed=true]').waitFor();
 await card.getByText('4 dopes').waitFor();
 if(!legacy){
   await tabs.first().click();
   assert.equal(await card.locator('.by27').getAttribute('href'),com+'/@'+fixture.owner);
   await card.locator('.by27').click();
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
