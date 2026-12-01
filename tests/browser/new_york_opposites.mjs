// Real gallery pointer and standalone artwork checks; only the distant sea is neutralized.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {OPPOSITES} from '../../space/gallery-opposites.mjs';
import {launch,page} from './harness.mjs';

const origin='https://www.totehm.space',out=process.argv[2]||'/tmp/new-york-opposites';
fs.mkdirSync(out,{recursive:true});
const neutralLandscape=`import * as T from '/vendor/three-0.180.0.mjs';export function createTempleLandscape(scene){scene.background=new T.Color(0x0c1420);scene.add(new T.HemisphereLight(0xd7e4ef,0x756148,2));const light=new T.DirectionalLight(0xffe5c7,2.2);light.position.set(12,25,35);scene.add(light);return{update:()=>false,diagnostics:()=>({qaNeutralLight:true})};}`;
let checks=0;const check=(condition,message)=>{assert(condition,message);console.log('PASS '+message);checks++;};
const browser=await launch();
try{
 const venue=await page(browser,{dir:'space',origin,session:false,viewport:{width:1440,height:1000},network:url=>url.pathname==='/gallery-temple-landscape.mjs'?{contentType:'text/javascript',body:neutralLandscape}:null});
 try{
  const {pg,log}=venue;
  await pg.emulateMedia({reducedMotion:'no-preference'});
  await pg.goto(origin+'/new-york',{waitUntil:'domcontentloaded'});
  await pg.waitForFunction(()=>{const d=window.__totehm_gallery?.();return d?.webgl&&d.projection?.ready&&d.frames>0;},null,{timeout:60000});
  const before=await pg.evaluate(()=>__totehm_gallery());
  assert.deepEqual(before.projection.ids,OPPOSITES.map(work=>work.id));
  check(before.projection.independentWorks&&!before.projection.blackPanel,'The six original works hang separately in New York');
  await pg.screenshot({path:out+'/suspended-artworks.png'});
  for(const work of OPPOSITES){
   const pose=(await pg.evaluate(()=>__totehm_gallery())).projection.poses.find(({id})=>id===work.id);
   check(pose&&pose.x>0&&pose.x<1440&&pose.y>0&&pose.y<1000,work.title+' is in the arrival view');
   await pg.mouse.click(pose.x,pose.y);
   await pg.waitForFunction(()=>window.__totehm_projection_expansion?.().stage==='experience',null,{timeout:25000});
   const reader=pg.frames().find(frame=>frame.parentFrame()&&new URL(frame.url()).pathname==='/think_same_but_opposite');
   assert(reader);
   assert.equal(new URL(reader.url()).searchParams.get('work'),work.id);
   await reader.waitForFunction(id=>{const state=window.__totehm_opposites?.();return state?.phase==='artwork'&&state.work===id;},work.id);
   check(await reader.locator('#artwork-hero-image').isVisible()&&await reader.locator('#artwork-hero-image').getAttribute('src')===work.image,work.title+' first lifts into its original fullscreen artwork');
   check(await pg.evaluate(()=>__totehm_projection_expansion().type==='artwork'&&__totehm_projection_expansion().documentReloads===0),work.title+' stays in the gallery handoff');
   const heroFrame=reader.locator('#artwork-hero-frame');
   const large=await heroFrame.boundingBox();
   check(large&&await heroFrame.evaluate(frame=>frame.getBoundingClientRect().width>frame.firstElementChild.getBoundingClientRect().width),work.title+' retains its physical frame');
   const action=reader.getByRole('link',{name:work.action,exact:true});
   check(await action.isVisible()&&await action.getAttribute('href')===work.href,work.title+' shows its direct destination as soon as it opens');
   await pg.evaluate(()=>{
    window.sawReturnLift=false;
    const observer=new MutationObserver(records=>{
     if(records.some(record=>Array.from(record.addedNodes).some(node=>node.nodeName==='CANVAS'))){
      window.sawReturnLift=true;
      observer.disconnect();
     }
    });
    observer.observe(document.getElementById('experience-projection-dialog'),{childList:true});
   });
   await reader.locator('header a[data-experience-close]').click();
   await pg.waitForFunction(()=>__totehm_projection_expansion().stage==='closed');
   assert(await pg.evaluate(()=>window.sawReturnLift),work.title+' returns with a framed lift');
   const restored=await pg.evaluate(()=>__totehm_gallery());
   assert.deepEqual(restored.camera.position,before.camera.position);
   check(!restored.projection.handoff&&restored.projection.beamVisible,'Gallery Back restores the same six artworks');
  }
  check(await pg.evaluate(()=>{const d=__totehm_gallery().liberty;return d&&!d.crashingWaveFoam&&d.seaSprayParticles===0;}),'Liberty has no local foam or spray effects');
  const ehm=(await pg.evaluate(()=>__totehm_gallery())).projection.poses.find(({id})=>id==='ehm');
  await venue.ctx.route('https://www.higher.boutique/?decode',route=>route.fulfill({contentType:'text/html',body:'Cloth search'}));
  await pg.mouse.click(ehm.x,ehm.y);
  await pg.waitForFunction(()=>__totehm_projection_expansion().stage==='experience');
  const reader=pg.frames().find(frame=>frame.parentFrame()&&new URL(frame.url()).searchParams.get('work')==='ehm');
  await reader.getByRole('link',{name:'Decode a Totehm Cloth',exact:true}).click();
  await pg.waitForURL('https://www.higher.boutique/?decode');
  check(await pg.locator('iframe').count()===0,'EHM opens the cloth search in the top-level tab');
  check(log.errors.filter(e=>e.startsWith('pageerror:')).length===0,'The gallery runs without JavaScript errors');
 }finally{await venue.ctx.close();}
 for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
  const p=await page(browser,{dir:'space',origin,session:false,viewport,hasTouch:false});
  try{
   const {pg,log}=p;
   await pg.emulateMedia({reducedMotion:'reduce'});
   for(const work of OPPOSITES){
    await pg.goto(origin+'/think_same_but_opposite?work='+work.id,{waitUntil:'domcontentloaded'});
    await pg.waitForFunction(()=>window.__totehm_experience_front?.().ready);
    check(await pg.locator('#artwork-hero-image').evaluate(img=>img.complete&&img.naturalWidth===200),work.title+' original loads at '+viewport.width);
    const links=pg.locator('#artwork-hero a');
    check(await links.count()===1&&await links.isVisible()&&await links.innerText()===work.action&&await links.getAttribute('href')===work.href,work.title+' shows one product link at '+viewport.width);
    const link=await links.boundingBox();
    check(link&&link.y+link.height<=viewport.height,work.title+' keeps the link in view at '+viewport.width);
    await pg.mouse.wheel(0,600);
    assert.equal(await pg.evaluate(()=>__totehm_opposites().phase),'artwork');
    if(work.id==='higher')await pg.screenshot({path:out+'/artwork-'+viewport.width+'.png'});
   }
   check(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'The artwork fits the '+viewport.width+' viewport');
   check(log.errors.filter(e=>e.startsWith('pageerror:')).length===0,'The artwork has no JavaScript errors at '+viewport.width);
  }finally{await p.ctx.close();}
 }
 console.log('PASS '+checks+' New York opposites browser checks');
}finally{await browser.close();}
