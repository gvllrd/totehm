import assert from 'node:assert/strict';
import fs from 'node:fs';
import {launch,page} from './harness.mjs';
import {OPPOSITES} from '../../space/gallery-opposites.mjs';

const origin='https://www.totehm.space';
const out=process.argv[2]||'/tmp/opposites-canonical-front';
fs.mkdirSync(out,{recursive:true});
const b=await launch(),results=[];
let checks=0;
const check=(value,message)=>{assert(value,message);checks++;console.log('PASS '+message);};
try{
 for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
  const f=await page(b,{dir:'space',origin,session:false,viewport}),{pg}=f;
  try{
   await pg.emulateMedia({reducedMotion:'reduce'});
   await pg.goto(origin+'/think_same_but_opposite');
   await pg.waitForFunction(()=>window.__totehm_experience_front?.().ready);
   check(await pg.locator('.front-hit').count()===6&&await pg.locator('#experience-front-canvas').isVisible(),'All six original works occupy the canonical first page at '+viewport.width);
   const front=await pg.evaluate(()=>__totehm_experience_front());
   check(front.ids.join(',')===OPPOSITES.map(w=>w.id).join(',')&&front.black&&front.canonical,'The projected front keeps the exact original order and black ground at '+viewport.width);
   await pg.screenshot({path:out+'/front-'+viewport.width+'.png'});

   for(const work of OPPOSITES){
    await pg.getByRole('button',{name:work.title,exact:true}).click();
    await pg.waitForFunction(()=>__totehm_opposites().phase==='artwork'&&__totehm_experience_front().ready);
    check(await pg.locator('#artwork-hero-image').getAttribute('src')===work.image,'The selected work opens on its own original: '+work.id);
    check(await pg.getByRole('link',{name:work.action,exact:true}).getAttribute('href')===work.href,'The original artwork opens its direct offer: '+work.id);
    await pg.keyboard.press('Escape');
    await pg.waitForFunction(()=>__totehm_opposites().phase==='front');
   }
   check(!f.log.errors.some(e=>e.startsWith('pageerror:')),'The canonical front and all six artworks run without script errors at '+viewport.width);
   results.push({viewport,front});
  }finally{await f.ctx.close();}
 }

 const f=await page(b,{dir:'space',origin,session:false,viewport:{width:1100,height:760}});
 try{
  const html=`<!doctype html>
  <script type="module">
   import {createOppositesFront} from '/opposites-front.mjs';
   window.canonicalSource=createOppositesFront();canonicalSource.setTime(17.25);
   await canonicalSource.ready;window.canonicalSourceReady=true;
  </script>
  <iframe style="position:fixed;inset:0;border:0;width:100%;height:100%" src="/think_same_but_opposite?embedded=1&sceneTime=17.25"></iframe>`;
  await f.ctx.route(origin+'/qa-front',route=>route.fulfill({contentType:'text/html',body:html}));
  await f.pg.goto(origin+'/qa-front');
  const reader=f.pg.frames().find(fr=>fr.url().includes('embedded=1'));
  await reader.waitForFunction(()=>window.__totehm_experience_front?.().ready);
  await f.pg.waitForFunction(()=>window.canonicalSourceReady);
  const sourcePNG=await f.pg.evaluate(()=>canonicalSource.canvas.toDataURL());
  const embeddedPNG=await reader.locator('#experience-front-canvas').evaluate(canvas=>canvas.toDataURL());
  check(sourcePNG===embeddedPNG,'The embedded first page is pixel-identical to its source projection at the supplied scene time');
  check(await reader.evaluate(()=>__totehm_experience_front().time===17.25&&__totehm_experience_front().frozen),'The six-work front holds its scene time until handoff');
  await reader.evaluate(()=>dispatchEvent(new Event('totehm:experience-enter')));
  await reader.getByRole('button',{name:'GET HIGHER vs Just Do It',exact:true}).click();
  await reader.waitForFunction(()=>__totehm_opposites().phase==='artwork'&&__totehm_experience_front().ready);
  check(await reader.getByRole('link',{name:'Get Higher',exact:true}).getAttribute('href')==='/get_higher','The embedded artwork links directly to Get Higher');
  check(!f.log.errors.some(e=>e.startsWith('pageerror:')),'The embedded handoff has no script exception');
 }finally{await f.ctx.close();}
}finally{await b.close();}
fs.writeFileSync(out+'/results.json',JSON.stringify({checks,results},null,2));
console.log('PASS '+checks+' canonical New York front checks');
