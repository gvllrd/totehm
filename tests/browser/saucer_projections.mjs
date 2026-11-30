import assert from 'node:assert/strict';
import fs from 'node:fs';
import {launch,page} from './harness.mjs';
import {LISBON_FRONT_NAMES,LISBON_FRONT_COPY} from '../../space/lisbon-first-page.mjs';
import {OPPOSITES} from '../../space/gallery-opposites.mjs';
const out=process.argv[2]||'/tmp/saucer-projections';fs.mkdirSync(out,{recursive:true});
const origin='https://www.totehm.space',results=[];let checks=0;const check=(v,m)=>{assert(v,m);checks++;console.log('PASS '+m);};
const landscape="import * as T from '/vendor/three-0.180.0.mjs';export function createTempleLandscape(scene){scene.background=new T.Color(0x080c16);scene.add(new T.HemisphereLight(0xdbe6f0,0x252a33,1));return{update:()=>false,diagnostics:()=>({qa:true})};}";
const sky="import * as T from '/vendor/three-0.180.0.mjs';export function createDrownedSky(scene){scene.background=new T.Color(0x080c16);const texture=new T.DataTexture(new Uint8Array(128*64*4).fill(80),128,64);texture.needsUpdate=true;return{environmentTexture:texture,update:()=>false,dispose:()=>texture.dispose()};}";
const state=pg=>pg.evaluate(()=>window.__totehm_gallery?.());
const ready=pg=>pg.waitForFunction(()=>window.__totehm_gallery?.().frames>0&&__totehm_gallery().projection?.ready,null,{timeout:90000});
const fatal=log=>log.errors.filter(e=>/pageerror:|WebGLProgram|VALIDATE_STATUS|shader error|WebGL: INVALID/i.test(e));
const save=()=>fs.writeFileSync(out+'/results.json',JSON.stringify({checks,results},null,2));
async function focusProjection(pg){await pg.locator('.tour [data-room="2"]').click({timeout:60000});await pg.waitForFunction(()=>__totehm_gallery().focused===2,null,{timeout:30000});await pg.waitForFunction(()=>!document.getElementById('enter-experience').disabled);}
async function clickWork(pg,id){
 const pose=await pg.evaluate(id=>__totehm_gallery().projection.poses.find(work=>work.id===id),id);
 check(pose?.width>5&&pose?.height>5,'The selected original is individually clickable on the 3D canvas');
 await pg.mouse.click(pose.x,pose.y);
}
async function clickSign(pg){
 const sign=await pg.evaluate(()=>{
  const host=document.getElementById('space');
  return __totehm_gallery().projection.poses.find(({x,y,width,height})=>{
   const hit=document.elementFromPoint(x,y);
   return width>5&&height>5&&x>15&&x<innerWidth-15&&y>50&&y<innerHeight-30&&host.contains(hit);
  });
 });
 check(!!sign,'An individual floating sign can be reached on the 3D canvas');
 await pg.mouse.click(sign.x,sign.y);
 return sign.id;
}
async function advanceToPlay(frame){
 const slides=await frame.evaluate(()=>__totehm_lisbon().discoverSlides);
 for(let step=1;step<slides;step++){
  await frame.locator('#sdisc-trig').click();
  await frame.waitForFunction(index=>__totehm_lisbon().step===index,step);
 }
 return frame.getByRole('button',{name:'Play the Lisbon Streets',exact:true});
}
async function monitorAssembly(frame){
 await frame.evaluate(()=>{
  window.assemblySamples=[];
  const deadline=performance.now()+25000;
  function sample(){
   const {assembly,board}=__totehm_lisbon();
   if(assembly)window.assemblySamples.push(assembly);
   if(!board&&performance.now()<deadline)requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
 });
}
const browser=await launch();
try{for(const viewport of [{width:800,height:600},{width:1100,height:760}])for(const city of ['lisbon','new-york']){
 const lisbon=city==='lisbon',owned=lisbon&&viewport.width===800;
 const requests=[],f=await page(browser,{dir:'space',origin,session:owned||!lisbon,totehmPaper:!lisbon,viewport,hasTouch:false,functions:{'stoner-gate':{access:owned}},network:u=>{requests.push(u.pathname);return u.pathname==='/gallery-temple-landscape.mjs'?{contentType:'text/javascript',body:landscape}:u.pathname==='/gallery-drowned-sky.mjs'?{contentType:'text/javascript',body:sky}:null;}}),{pg,log}=f,sample={viewport,city,warnings:[]};results.push(sample);pg.on('console',message=>{if(message.type()==='warning')sample.warnings.push(message.text());});
 try{
  if(owned)await f.ctx.addInitScript(()=>{
   const context=CanvasRenderingContext2D.prototype,begin=context.beginPath,move=context.moveTo,line=context.lineTo,clip=context.clip;
   let points=[];
   context.beginPath=function(){if(this.canvas.id==='discover-sign-flight')points=[];return begin.call(this);};
   context.moveTo=function(x,y){if(this.canvas.id==='discover-sign-flight')points.push({x,y});return move.call(this,x,y);};
   context.lineTo=function(x,y){if(this.canvas.id==='discover-sign-flight')points.push({x,y});return line.call(this,x,y);};
   context.clip=function(...args){
    if(this.canvas.id==='discover-sign-flight'){
     const first=window.discoverFirstTriangles??=[];
     if(first.length<44)first.push(points.slice());
    }
    return clip.apply(this,args);
   };
  });
  await pg.emulateMedia({reducedMotion:'reduce'});await pg.goto(origin+(city==='lisbon'?'/lisbon-space':'/new-york'));await ready(pg);sample.initial=await state(pg);
  check(!sample.initial.fallback&&await pg.locator('#space canvas').count()===1,city+' has an actual rendered 3D gallery at '+viewport.width);
  const {fireplace,fireAudio}=sample.initial;
  if(city==='lisbon')check(fireplace.present&&fireplace.outdoor&&fireplace.volumetricFlames&&fireplace.charredLogs>0&&fireAudio.present&&fireAudio.woodCrackle,'Lisbon has an outdoor wood fire with volumetric flame, charred logs and crackle at '+viewport.width);
  else check(!fireplace.present&&fireplace.flames===0&&!fireAudio.present&&fireAudio.sources===0,'New York has no hearth or fire audio source at '+viewport.width);
  const projection=sample.initial.projection;
  check(sample.initial.originsJourney.vessel.saucer&&!sample.initial.originsJourney.vessel.bookInIsland&&projection.videoDecoders===0,city+' keeps the original book in Origin and decodes no gallery video at '+viewport.width);
  if(lisbon){
   check(projection.kind==='lisbon-suspended-street-objects'&&projection.physicalObjects&&projection.signs===22&&projection.loaded===22&&projection.clickTargets>22,'Lisbon suspends 22 interactive street objects at '+viewport.width);
   check(!projection.blackPanel&&projection.opticalBeam&&projection.beamVisible&&projection.rayCount===22,'Lisbon sends an individual ray to each object in the open air');
   assert.deepEqual(projection.rays.map(({id})=>id),LISBON_FRONT_NAMES);
   const [sx,sy,sz]=sample.initial.originsJourney.vessel.saucerPosition;
   check(new Set(projection.rays.map(({from})=>from.join(','))).size===22&&projection.rays.every(({from,to})=>
    Math.abs(Math.hypot(from[0]-sx,from[2]-sz)-1.32)<.001&&from[1]<sy&&from[1]-to[1]>3
   ),'Each beam starts on a separate underside port and reaches a street object');
   const face=Object.fromEntries(projection.poses.map(pose=>[pose.id,pose]));
   check(face.pharma.width>face.stop.width*1.4,'The pharmacy cross appears substantially wider than Stop at the arrival viewpoint');
   check(projection.poses.every(({corners})=>corners.every(({x,y})=>x>0&&x<viewport.width&&y>0&&y<viewport.height)),'All 22 enlarged objects fit at arrival');
   const corners=projection.poses.flatMap(pose=>pose.corners);
   const span=axis=>[Math.min(...corners.map(point=>point[axis])),Math.max(...corners.map(point=>point[axis]))];
   const [left,right]=span('x'),[top,bottom]=span('y');
   check((right-left)/viewport.width>.48&&(bottom-top)/viewport.height>.38&&Math.abs((left+right)/2/viewport.width-.5)<.08,'The complete Lisbon exhibition fills the center of the arrival view');
   assert.deepEqual(projection.mounts.map(({id})=>id),LISBON_FRONT_NAMES);
   check(projection.mounts.every(({width,height,kind})=>width>0&&height>0&&typeof kind==='string'),'Every street object has a physical size and mounting type');
   const mounts=Object.fromEntries(projection.mounts.map(mount=>[mount.id,mount]));
   check(mounts.destination.width>mounts.destination.height&&mounts.destination.width>mounts.stop.width,'The motorway destination board has a wider format than the roadside Stop sign');
   check(new Set(['stop','crosswalk','Hotel','aed','pharma'].map(id=>mounts[id].kind)).size>=4,'The road sign, road marking, plaques and pharmacy fixture retain their distinct physical roles');
   assert.deepEqual(projection.poses.map(({id})=>id),LISBON_FRONT_NAMES);
   check(projection.mounts.every(mount=>mount.scale>1.2)&&mounts.pharma.width>1.9*mounts.stop.width,'Every object is enlarged with a wider architectural pharmacy cross');
   check(projection.headline===LISBON_FRONT_COPY.headline&&projection.subtitle===LISBON_FRONT_COPY.subtitle,'Lisbon keeps the canonical title and smaller caption amid the signs');
  }else{
   check(projection.beamSource.every((axis,i)=>Math.abs(axis-[0,18.9,-4.2][i])<1e-6),city+' projects from the saucer emitter at '+viewport.width);
   check(projection.kind==='new-york-suspended-opposites'&&projection.canonicalFirstPage&&!projection.blackPanel&&projection.independentWorks&&projection.beamVisible&&projection.rayCount===6,'Six distinct fields support the original New York artworks at '+viewport.width);
   check(projection.works===6&&projection.loaded===6&&projection.failed===0&&sample.initial.temple.projectionOnly&&sample.initial.temple.legacyArtworkPickables===0&&sample.initial.temple.thpCounter.packagedPapers===0&&!sample.initial.temple.origins.lectern,'New York keeps the six-work installation and saucer at '+viewport.width);
   assert.deepEqual(projection.poses.map(({id})=>id),OPPOSITES.map(({id})=>id));
   assert.deepEqual(projection.assets,OPPOSITES.map(({image})=>image));
   check(projection.poses.every(({corners})=>corners.every(({x,y})=>x>0&&x<viewport.width&&y>0&&y<viewport.height)),'All six suspended originals fit in the entrance view at '+viewport.width);
   check(await pg.locator('.tour [data-room]').count()===2,'New York navigation offers only its projection and Origin at '+viewport.width);
  }
  const vessel=sample.initial.originsJourney.vessel;
  await pg.waitForTimeout(200);
  check((await state(pg)).originsJourney.vessel.rotation===vessel.rotation,city+' keeps the saucer still with reduced motion at '+viewport.width);
  await pg.emulateMedia({reducedMotion:'no-preference'});
  await pg.waitForFunction(angle=>Math.abs(__totehm_gallery().originsJourney.vessel.rotation-angle)>.01,vessel.rotation);
  check(vessel.rotationDegreesPerSecond>=3&&vessel.rotationDegreesPerSecond<=5,city+' turns the saucer slowly on its own axis at '+viewport.width);
  await pg.emulateMedia({reducedMotion:'reduce'});
  await pg.screenshot({path:out+'/'+city+'-'+viewport.width+'-world.png'});await focusProjection(pg);sample.camera=await pg.evaluate(()=>__totehm_gallery().camera.position);await pg.evaluate(()=>window.projectionSceneToken='same scene');
  if(owned)await pg.emulateMedia({reducedMotion:'no-preference'});
  if(lisbon)sample.clickedSign=await clickSign(pg);
  else await clickWork(pg,'get-higher');
  await pg.waitForFunction(()=>window.__totehm_projection_expansion?.().stage==='experience',null,{timeout:40000});
  const frame=pg.frames().find(fr=>new URL(fr.url()).searchParams.get('embedded')==='1');
  check(!!frame,city+' opens a single full-screen experience at '+viewport.width);
  if(lisbon){
   const url=new URL(frame.url());
   check(url.pathname==='/play_lisbon_street'&&url.searchParams.get('discover')==='1'&&!url.searchParams.has('board'),'A floating sign opens Discover in the fullscreen frame');
   await frame.locator('#sdisc-stage .is-first.show').waitFor();
   if(owned){
    const first=await frame.evaluate(()=>window.discoverFirstTriangles);
    const frozen=(await state(pg)).projection.poses,order=[0,1,3,1,2,3];
    check(first?.length===44&&first.flat().every(({x,y},i)=>{
     const point=frozen[Math.floor(i/6)].corners[order[i%6]];
     return Math.hypot(x-point.x,y-point.y)<.5;
    }),'The first Discover flight frame matches all 22 frozen world signs within half a CSS pixel');
    check(await pg.evaluate(()=>__totehm_projection_expansion().handoff?.signs===22)&&
     await frame.locator('#discover-sign-flight').count()===0,'All 22 signs land before Discover reveals the first slide');
   }
   sample.front=await frame.evaluate(()=>__totehm_lisbon());
   check(sample.front.step===0&&!sample.front.board&&!sample.front.directBoard&&sample.front.activeSign===null,'Discover opens on its first slide for both guests and owners');
   check(await frame.getByRole('button',{name:'Play the Lisbon Streets',exact:true}).count()===0,'Play is hidden until the final Discover slide');
   await pg.emulateMedia({reducedMotion:'reduce'});
   const play=await advanceToPlay(frame);
   check(await play.isVisible()&&await frame.locator('.street-rock[role=button]').count()===0,'Reading to the end reveals the Play button while the controller stays closed');
   if(owned){
    await pg.emulateMedia({reducedMotion:'no-preference'});
    await monitorAssembly(frame);
    await play.click();
    await frame.waitForFunction(()=>__totehm_lisbon().board);
    const keys=await frame.locator('.street-rock[role=button] img').evaluateAll(images=>images.map(image=>new URL(image.src).pathname.split('/').at(-1).slice(0,-4)));
    assert.deepEqual(keys,LISBON_FRONT_NAMES);
    sample.animation=await frame.evaluate(()=>window.assemblySamples);
    const moving=sample.animation.filter(sample=>sample.source==='discover'&&sample.progress>0&&sample.progress<1);
    check(moving.length>=2&&moving.at(-1).progress>moving[0].progress&&moving.every(sample=>sample.signs===22),'The final Play button assembles the 22 signs into the controller');
    await frame.locator('#sdisc-board-close').click();
    await frame.waitForFunction(()=>!__totehm_lisbon().board&&__totehm_lisbon().step===__totehm_lisbon().discoverSlides-1);
    check(await play.isVisible(),'Controller Back restores the end of Discover in the same frame');
   }
   check(!log.functions.some(call=>call.name==='lisbon-street-media'),'Discover and the controller request no private media before playing a key');
  }else{
   check(await frame.evaluate(()=>__totehm_experience_front().ready),'New York opens its ready original first page at '+viewport.width);
   sample.front=await frame.evaluate(()=>__totehm_experience_front());
   assert.deepEqual(sample.front.ids,projection.ids);
   await frame.waitForFunction(()=>__totehm_opposites().phase==='discover');
   check(new URL(frame.url()).searchParams.get('work')==='get-higher'&&await frame.evaluate(()=>__totehm_opposites().work==='get-higher'&&__totehm_opposites().step===0),'The selected work opens its own first Discover slide');
   check(!requests.some(path=>path.startsWith('/assets/fire/')),'New York never requests a fire recording at '+viewport.width);
  }
  check(await pg.evaluate(()=>window.projectionSceneToken==='same scene'&&__totehm_projection_expansion().physicalPanelVisible===false&&__totehm_projection_expansion().overlays===0&&__totehm_projection_expansion().frames===1),city+' has one live experience with the physical projection hidden at '+viewport.width);
  await pg.screenshot({path:out+'/'+city+'-'+viewport.width+'-experience.png'});
  const close=lisbon?'#sdisc-back':'[data-experience-close]';
  await frame.locator(close).first().click({timeout:30000});
  await pg.waitForFunction(()=>__totehm_projection_expansion().stage==='closed'&&__totehm_projection_expansion().physicalPanelVisible);
  if(lisbon)check(await pg.evaluate(()=>__totehm_gallery().projection.handoff===false),'Returning to Lisbon restores the suspended objects');
  check(await pg.locator('iframe').count()===0&&await pg.evaluate(p=>window.projectionSceneToken==='same scene'&&JSON.stringify(__totehm_gallery().camera.position)===JSON.stringify(p),sample.camera),city+' closes back to the same physical projection and camera at '+viewport.width);
  await pg.emulateMedia({reducedMotion:'reduce'});await focusProjection(pg);await pg.locator('#enter-experience').click({timeout:60000});await pg.waitForFunction(()=>__totehm_projection_expansion().stage==='experience');
  if(lisbon){
   const reducedFrame=pg.frames().find(fr=>new URL(fr.url()).searchParams.get('discover')==='1');
   check(!!reducedFrame,'The gallery Enter control also opens Discover');
   await reducedFrame.locator('#sdisc-stage .is-first.show').waitFor();
   check(await reducedFrame.evaluate(()=>__totehm_lisbon().reduced_motion&&!__totehm_lisbon().board&&__totehm_lisbon().step===0),'Reduced-motion entry begins on the first Discover slide');
  }else{
   const catalogue=pg.frames().find(fr=>new URL(fr.url()).pathname==='/think_same_but_opposite');
   check(catalogue&&await catalogue.locator('.front-hit').count()===6&&await catalogue.evaluate(()=>__totehm_opposites().phase==='front'),'The gallery Enter control still opens the whole New York catalogue');
  }
  await pg.goBack();await pg.waitForFunction(()=>__totehm_projection_expansion().stage==='closed');
  check(await pg.locator('#experience-projection-dialog').count()===0&&await pg.evaluate(()=>__totehm_projection_expansion().physicalPanelVisible),city+' browser Back closes only the full-screen experience at '+viewport.width);
  if(lisbon&&!owned){
   await focusProjection(pg);await pg.locator('#enter-experience').click({timeout:60000});
   await pg.waitForFunction(()=>window.__totehm_projection_expansion?.().stage==='experience');
   const guestFrame=pg.frames().find(fr=>new URL(fr.url()).searchParams.get('discover')==='1');
   const play=await advanceToPlay(guestFrame);
   await play.click();
   await pg.waitForURL(url=>url.pathname==='/get_higher'&&url.searchParams.get('paper')==='1');
   check(!log.functions.some(call=>call.name==='lisbon-street-media'),'The guest Play button opens the Totehmpaper case without signed media');
  }
  if(city==='new-york'){
   await pg.locator('.tour [data-room="1"]').click({timeout:60000});await pg.getByRole('button',{name:'Origins · TotehmPaper'}).click();await pg.waitForURL(u=>u.pathname==='/origin'&&u.searchParams.get('arrival')==='1'&&u.searchParams.get('from')==='new-york',{timeout:60000});await pg.waitForFunction(()=>window.__totehm_origin?.().frames>0,null,{timeout:90000});sample.origin=await pg.evaluate(()=>__totehm_origin());check(sample.origin.originCity==='new-york'&&sample.origin.returnJourney.destination==='/new-york?arrival=origin'&&sample.origin.vessel.parked,'The New York saucer reaches Origin and remembers its home city at '+viewport.width);
   await pg.locator('#origin-return').click({timeout:60000});await pg.waitForURL(u=>u.pathname==='/new-york',{timeout:60000});await ready(pg);await pg.waitForFunction(()=>__totehm_gallery().originsJourney.state==='island');check(await pg.evaluate(()=>__totehm_gallery().place==='new-york'&&!__totehm_gallery().originsJourney.vessel.flying&&__totehm_gallery().projection.ready),'The same saucer returns from Origin to the New York island at '+viewport.width);
  }
  check(fatal(log).length===0,city+' projection and journey have no application or GPU exception at '+viewport.width);sample.errors=log.errors;save();
 }catch(error){sample.failure={message:error.message,url:pg.url(),state:await state(pg).catch(()=>null),projection:await pg.evaluate(()=>window.__totehm_projection_expansion?.()).catch(()=>null),requests,errors:log.errors};await pg.screenshot({path:out+'/'+city+'-'+viewport.width+'-failure.png'}).catch(()=>{});save();throw error;}finally{await f.ctx.close();}
}}finally{await browser.close();}console.log('PASS '+checks+' saucer projection and continuous first-page checks');save();
