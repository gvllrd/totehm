// Real browser checks of the physical book reader. Only public artwork media
// and catalogue responses are fixtures; no account or production write occurs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {launch,page} from './harness.mjs';
const OUT=process.argv[2]||'/tmp/totehm-production/origins-codex-book',origin='https://www.higher.boutique',BUILD='origins-plays-itself';
fs.mkdirSync(OUT,{recursive:true});
const clipPath=OUT+'/portrait.mp4';if(!fs.existsSync(clipPath))execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','testsrc2=size=192x248:rate=10','-t','60','-c:v','libx264','-threads','1','-pix_fmt','yuv420p','-movflags','+faststart',clipPath]);
const clip=fs.readFileSync(clipPath);
let browser,checks=0;const results=[];
const check=(value,message)=>{assert(value,message);checks++;console.log('PASS '+message);};
const state=pg=>pg.evaluate(()=>window.__totehm_origins());
const settled=pg=>pg.waitForFunction(()=>window.__totehm_origins&&!__totehm_origins().turning);
const fatal=log=>log.errors.filter(e=>/pageerror:|WebGLProgram|shader error/i.test(e));
function save(){fs.writeFileSync(OUT+'/results.json',JSON.stringify({checks,results},null,2));}
async function fixture(viewport){const requests=[];const f=await page(browser,{dir:'boutique',origin,viewport,hasTouch:viewport.width<650,session:false,network:(url,request)=>{requests.push({path:url.pathname,query:url.search,method:request.method()});if(url.pathname.startsWith('/storage/v1/object/public/wah/'))return{status:200,contentType:'video/mp4',body:clip};return null;}});await f.pg.emulateMedia({reducedMotion:'reduce'});return{...f,requests};}
async function ready(pg,path='/origins'){await pg.goto(origin+path,{waitUntil:'domcontentloaded'});await pg.waitForFunction(()=>window.__totehm_origins);return state(pg);}
async function shot(pg,name){await pg.screenshot({path:OUT+'/'+name+'.png'});}
async function verifyVerso(pg,key,source,phase,expectedWork){
 await pg.keyboard.press(key);
 await pg.waitForFunction(()=>document.getElementById('turn-sheet').getAnimations().length===1);
 const state=await pg.evaluate(time=>{
  const sheet=document.getElementById('turn-sheet'),animation=sheet.getAnimations()[0],image=sheet.querySelector('img');
  animation.pause();animation.currentTime=time;
  const matrix=new DOMMatrix(getComputedStyle(sheet).transform),book=sheet.offsetParent.getBoundingClientRect();
  if(!image?.complete||!image.naturalWidth)return {loaded:false};
  const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
  const samples=[];
  for(let row=1;row<=9;row++)for(let col=1;col<=9;col++){
   const u=col/10,v=row/10,rgb=Array.from(ctx.getImageData(Math.round(u*canvas.width),Math.round(v*canvas.height),1,1).data).slice(0,3);
   const x=image.offsetLeft+u*image.offsetWidth,y=image.offsetTop+v*image.offsetHeight-sheet.offsetHeight/2;
   const pos=new DOMPoint(x,y,0,1).matrixTransform(matrix);
   samples.push({x:Math.round(book.x+sheet.offsetLeft+pos.x/pos.w),y:Math.round(book.y+sheet.offsetTop+sheet.offsetHeight/2+pos.y/pos.w),rgb});
  }
  return {loaded:true,source:new URL(image.src).pathname,posterCount:sheet.querySelectorAll('img').length,back:matrix.m41<0&&matrix.m11>0,dark:getComputedStyle(image.parentElement).backgroundColor==='rgb(3, 3, 3)',samples};
 },phase);
 check(state.loaded&&state.posterCount===1&&state.source===source,'the exact original artwork is decoded on the one turning leaf on '+key);
 check(state.back&&state.dark,'the verso turns upright on dark paper on '+key);
 const {width,height}=pg.viewportSize(),png=await pg.screenshot({path:OUT+'/verso-'+key+'.png',scale:'css'});
 const pixels=execFileSync('ffmpeg',['-v','error','-f','image2pipe','-i','pipe:0','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{input:png,maxBuffer:width*height*4});
 const inFrame=state.samples.filter(({x,y})=>x>=0&&x<width&&y>=0&&y<height);
 const matches=inFrame.filter(({x,y,rgb})=>rgb.reduce((error,c,i)=>error+Math.abs(c-pixels[(y*width+x)*3+i]),0)/3<=28);
 check(inFrame.length>=40&&matches.length/inFrame.length>=.9,'the verso actually paints the original artwork pixels on '+key);
 await pg.locator('#turn-sheet').evaluate(sheet=>sheet.getAnimations()[0]?.play());
 await settled(pg);
 await pg.waitForFunction(()=>__totehm_origins().playing===1);check(await pg.evaluate(n=>__totehm_origins().work===n&&__totehm_origins().playing===1,expectedWork),'the next work plays as soon as the page has turned on '+key);
 return {poster:state.source,pixels:matches.length,pixelsSampled:inFrame.length};
}
async function visibleBox(pg,selector){return pg.locator(selector).evaluate(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,inViewport:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1};});}
async function touchSwipe(pg,dx,dy){const box=await pg.locator('#book-stage').boundingBox(),x=box.x+box.width*.5,y=box.y+box.height*.45;const session=await pg.context().newCDPSession(pg);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*.5,y:y+dy*.5}]});await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y:y+dy}]});await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();}
const playing=(pg,n)=>pg.waitForFunction(n=>{const s=__totehm_origins();return !s.turning&&s.work===n&&s.playing===1;},n);
try{
 browser=await launch();
 const viewports=process.argv.includes('--desktop-only')?[{width:1440,height:1000}]:process.argv.includes('--mobile-only')?[{width:390,height:844}]:[{width:1440,height:1000},{width:390,height:844}];
 for(const viewport of viewports){const f=await fixture(viewport),{pg,ctx,log}=f,sample={viewport};results.push(sample);const suffix=' at '+viewport.width;
  try{
   sample.closed=await ready(pg);check(sample.closed.build===BUILD&&sample.closed.total===20&&!sample.closed.opened&&sample.closed.playing===0,'the book starts closed, nothing plays'+suffix);await shot(pg,'cover-'+viewport.width);
   const type=await pg.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.offsetParent&&!e.closest('.tw')).map(e=>getComputedStyle(e)).filter(c=>/Quantico|Space Mono/.test(c.fontFamily)||c.color==='rgb(251, 213, 202)').length);check(type===0,'the book is in Futura, without coral'+suffix);
   await pg.click('#open-book');check((await state(pg)).opened&&(await state(pg)).work===0,'the cover opens onto the artist'+suffix);await pg.waitForTimeout(900);await shot(pg,'intro-'+viewport.width);
   check((await pg.locator('#intro-right h2').textContent())==='wahigher'&&await pg.locator('#intro-right').getByText('Unknown artist').isVisible()&&await pg.locator('#intro-left h1:visible,#intro-right .intro-mobile:visible').count()===1,'the first page says who and what'+suffix);
   check(await pg.locator('a[href^="/market"],.gl-btn,.gl-p').count()===0,'no work is for sale in the book'+suffix);
   await pg.emulateMedia({reducedMotion:'no-preference'});
   await pg.click('#book-begin');await playing(pg,1);check(true,'the first work plays by itself once the page has turned'+suffix);await shot(pg,'page1-'+viewport.width);
   check((await visibleBox(pg,'#vid0')).inViewport&&(await visibleBox(pg,'.reader-controls')).inViewport,'work and keys fit the screen'+suffix);
   for(let i=0;i<28;i++){await pg.mouse.wheel(0,110);await pg.waitForTimeout(40);}await playing(pg,2);sample.afterWheel=await state(pg);
   check(sample.afterWheel.gestures.wheelTurns===1,'a long inertia burst turns one page and its work plays'+suffix);
   await pg.waitForTimeout(280);await pg.mouse.wheel(0,110);await playing(pg,3);await pg.waitForTimeout(280);await pg.mouse.wheel(0,-110);await playing(pg,2);check(await pg.locator('#vid2').evaluate(v=>v.paused&&v.currentTime<.05),'going back plays the previous work and rewinds the other'+suffix);
   if(viewport.width<650){await touchSwipe(pg,-140,0);await playing(pg,3);await touchSwipe(pg,0,150);await playing(pg,2);check(true,'a swipe turns one page and its work plays'+suffix);}
   else{await ready(pg,'/origins?work=05');await playing(pg,5);await pg.waitForTimeout(1000);const poster=await pg.locator('#vid4').getAttribute('poster');sample.versoForward=await verifyVerso(pg,'ArrowRight',poster,410,6);sample.versoBackward=await verifyVerso(pg,'ArrowLeft',poster,72,5);await ready(pg,'/origins?work=02');await playing(pg,2);}
   await pg.click('#work-2 .artwork-play');check((await state(pg)).playing===0,'a tap pauses the work'+suffix);await pg.click('#nav-down');await playing(pg,3);check(true,'the next page plays again after a pause'+suffix);
   await pg.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});check((await state(pg)).playing===0,'leaving the tab stops the work'+suffix);
   await pg.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));});await playing(pg,3);check(true,'coming back resumes it'+suffix);
   await pg.emulateMedia({reducedMotion:'reduce'});sample.order=[];while((await state(pg)).work<20){sample.order.push((await state(pg)).work);await pg.click('#nav-down');await settled(pg);}
   check((await state(pg)).playing===0,'with reduced motion a work waits for a tap'+suffix);check(sample.order.every((n,i,a)=>!i||n===a[i-1]+1),'the twenty works keep their order'+suffix);
   await pg.click('#nav-down');await settled(pg);check(await pg.locator('#end-right').isVisible()&&await pg.locator('#nav-down').isDisabled()&&await pg.locator('#end-right a[href="/get_higher"]').isVisible(),'the book ends on the logo and opens the branding'+suffix);await shot(pg,'logo-'+viewport.width);
   await pg.click('#nav-up');await settled(pg);check((await state(pg)).work===20,'one page back from the logo'+suffix);
   await pg.click('#book-close');check(!(await state(pg)).opened&&(await state(pg)).playing===0,'closing the book stops everything'+suffix);
   await pg.emulateMedia({reducedMotion:'no-preference'});sample.deep=await ready(pg,'/origins?work=07');await playing(pg,7);check(true,'a link to a work opens it and plays it'+suffix);
   check(await pg.locator('#open-book').evaluate(e=>getComputedStyle(e).backgroundImage.startsWith('url("data:image/png')),'the reader keeps the cover of the physical volume'+suffix);
   sample.open=await ready(pg,'/origins?open=1');check(sample.open.opened&&sample.open.work===0,'the gallery opens the book on its first page'+suffix);
   check(await pg.evaluate(()=>document.documentElement.scrollHeight===innerHeight&&document.documentElement.scrollWidth===innerWidth),'the page never scrolls'+suffix);
   check(fatal(log).length===0,'no error'+suffix);sample.errors=log.errors;sample.final=await state(pg);save();
  }catch(error){sample.failure={message:error.message,stack:error.stack,state:await state(pg).catch(()=>null),errors:log.errors};await shot(pg,'failure-'+viewport.width).catch(()=>{});save();throw error;}finally{await ctx.close();}
 }
 console.log('PASS '+checks+' Origins book checks; '+OUT+'/results.json');save();
}finally{await browser?.close();}
