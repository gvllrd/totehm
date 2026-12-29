/* STONER sur higher.boutique : une scène, un geste. On touche et le film suivant s'ouvre ; la musique est derrière la note, le pourquoi
   derrière le « i ». Le serveur seul ouvre les films, et les textes de l'auteur restent au caractère près.
   LANCER : PLAYWRIGHT_MODULE=… node tests/browser/stoner.mjs */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {launch,page} from './harness.mjs';
import {STEPS,NEURO,NEURO_CLOSE} from '../../boutique/stoner-method.mjs';

const origin='https://www.higher.boutique';
const film=fs.readFileSync(new URL('../../space/assets/slides/init.mp4',import.meta.url));
const urls=Object.fromEntries(STEPS.map((_,step)=>[step,origin+'/qa-stoner/'+step+'.mp4']));
const OWNED={owned:true,stoner:true,art_experiences:true,totehmize:true};
const plain=html=>html.replace(/\{H\}/g,'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const browser=await launch();
async function open({viewport={width:390,height:844},gate={access:true,urls,expires_in:900},ai={text:'For you.\n\nAnd again.'},rpc={},path='/stoner',session=true,saved=null}={}){
 const asked=[];
 const f=await page(browser,{dir:'boutique',origin,session,viewport,rpc:{paper_status:gate.access?OWNED:{...OWNED,owned:false,stoner:false},intention_sounds:{},...rpc},
  functions:{'stoner-gate':gate},network:(url,request)=>{
   if(url.pathname.startsWith('/qa-stoner/'))return{contentType:'video/mp4',body:film};
   if(url.pathname.endsWith('/functions/v1/stoner-personalize')&&request.method()==='POST'){asked.push(request.postDataJSON());return{contentType:'application/json',body:JSON.stringify(ai)};}
   if(/spotify|youtube/.test(url.host))return{contentType:'text/html',body:'<!doctype html><title>Player</title>'};
   if(url.pathname==='/paper')return{contentType:'text/html',body:'<!doctype html><title>The Paper</title>'};
   return null;
  }});
 if(saved)await f.ctx.addInitScript(value=>localStorage.setItem('totehm_music',JSON.stringify(value)),saved);
 await f.pg.goto(origin+path,{waitUntil:'domcontentloaded'});
 return {...f,asked,state:()=>f.pg.evaluate(()=>__totehm_stoner()),
  at:step=>f.pg.waitForFunction(step=>__totehm_stoner().at===step&&!__totehm_stoner().busy,step),
  view:name=>f.pg.waitForFunction(name=>globalThis.__totehm_stoner?.().view===name,name)};
}
const said=pg=>pg.locator('#say').textContent().then(text=>text.trim());
const canon=step=>((step.greenText||'')+step.text.replace('{H}','')).trim();
const parts=[];
try{
 // 0 · Les textes de l'auteur sont ceux que le modèle reçoit.
 const reference=fs.readFileSync(new URL('../../backend/supabase/functions/stoner-personalize/canonical.ts',import.meta.url),'utf8');
 for(const [step,html] of Object.entries(NEURO))assert.ok(reference.includes(JSON.stringify(html)),'step '+step+' equals the canonical text');
 assert.ok(reference.includes(JSON.stringify(NEURO_CLOSE)));assert.equal(STEPS.length,11);

 parts.push((async()=>{
 // 1 · Le parcours entier, au doigt, sans rien écrire : aucun appel au modèle, dix films dans l'ordre.
 const a=await open(),{pg}=a;
 await a.view('pick');
 assert.equal(await said(pg),'Where are you right now?');
 assert.match(await pg.locator('#say').evaluate(e=>getComputedStyle(e).fontFamily),/^Futura/);
 assert.ok(!/Quantico|Space Mono/.test(await pg.content()),'Futura only');
 // Le logo lui-même répond : le + pour High, le − pour Low ; ailleurs, rien.
 const square=await pg.locator('#films').boundingBox(),mark=y=>pg.mouse.click(square.x+square.width/2,square.y+square.height/2+(y-.5)*Math.min(square.width,square.height));
 await mark(.92);assert.equal((await a.state()).view,'pick');
 await mark(.28);assert.equal(await said(pg),'What do you want to achieve?');
 await pg.keyboard.press('Escape');await a.view('pick');
 await mark(.5);
 assert.equal(await said(pg),"What's the problem?");
 await pg.getByRole('button',{name:'Begin'}).click();
 for(let step=1;step<=10;step++){
  await a.at(step);
  assert.equal(await said(pg),canon(STEPS[step]));
  assert.equal(await pg.locator('#say .higher use').getAttribute('href').catch(()=>null),STEPS[step].text.includes('{H}')?'#'+{slogan:'higher-slogan',grind:'higher-grind',love:'higher-love'}[STEPS[step].slogan]:null);
  const films=(await a.state()).films.filter(film=>film.on);assert.deepEqual(films.map(film=>film.step),[String(step)]);
  assert.equal(await pg.getByText('Touch anywhere to go on.').count(),step===1?1:0,'the hint leaves with the first touch');
  if(step===4){
   await pg.getByRole('button',{name:'Why it works'}).click();
   assert.equal(plain(await pg.locator('#why').innerHTML()),plain(NEURO[4]));
   await pg.mouse.click(190,150);
   assert.ok(await pg.locator('#why').isHidden());assert.equal((await a.state()).at,4,'closing the why does not skip a film');
  }
  await pg.mouse.click(60+step*24,200);
 }
 await a.view('end');
 assert.equal(await said(pg),'Make it Happen.  Performance.');
 await pg.getByRole('button',{name:'Why it works'}).click();
 assert.equal(plain(await pg.locator('#why').innerHTML()),plain(NEURO_CLOSE));
 await pg.keyboard.press('Escape');
 assert.deepEqual(a.asked,[],'nothing written, nothing sent');
 await pg.getByRole('button',{name:'Get Higher again'}).click();await a.view('pick');assert.equal((await a.state()).ended,false);
 assert.ok(a.log.rpc.filter(call=>call.name==='paper_status').length>=11,'the right is checked before every film');
 assert.ok(!a.log.errors.some(message=>message.startsWith('pageerror:')),a.log.errors.join('\n'));
 await a.ctx.close();

 })());
 parts.push((async()=>{
 // 2 · Ce qu'on écrit : la répulsion est celle du membre, le pourquoi ne s'écrit qu'une fois ouvert, les idées à la fin.
 const b=await open({viewport:{width:1280,height:800},ai:{text:'For you.\n\nAnd again.',vision:'Calm mornings',objective:null,habit:'Phone in the kitchen',repulsion:'Scrolling at night',wisdom:null}});
 await b.view('pick');
 await b.pg.getByRole('button',{name:'Low',exact:true}).click();
 await b.pg.getByRole('textbox',{name:"What's the problem?"}).fill('Scrolling at night');await b.pg.keyboard.press('Enter');
 await b.at(1);await b.pg.waitForFunction(()=>true);
 await b.pg.getByRole('button',{name:'Why it works'}).click();
 await b.pg.locator('#why').getByText('And again.').waitFor();
 const [films,why]=await Promise.all([b.pg.locator('#say').boundingBox(),b.pg.locator('#why').boundingBox()]);
 await b.pg.waitForFunction(()=>document.querySelector('#say').getBoundingClientRect().right<=document.querySelector('#why').getBoundingClientRect().left);
 assert.ok(films&&why.width<=431,'on a computer the words stay beside the why');
 await b.pg.keyboard.press('Escape');
 for(let step=1;step<10;step++){await b.pg.locator('#next').press('Enter');await b.at(step+1);}
 assert.equal(b.asked.length,1,'one text prepared, not ten');
 assert.deepEqual(b.asked[0],{path:'low',problem:'Scrolling at night',goal:'',repulsion:'Scrolling at night',action:'why',step:1});
 await b.pg.locator('#next').press('Space');await b.view('end');
 await b.pg.getByRole('button',{name:'What to write in my TOTEHM'}).click();
 await b.pg.locator('#why dl').waitFor();
 assert.deepEqual(await b.pg.locator('#why dt').allTextContents(),['Vision','Action','Repulsion']);
 assert.equal(b.asked.length,2);assert.equal(b.asked[1].action,'strata');
 await b.ctx.close();

 })());
 parts.push((async()=>{
 // 3 · High commence au souffle. Un mot lourd ouvre une aide, jamais un silence.
 const c=await open({ai:{safety:'needs_support'}});
 await c.view('pick');await c.pg.getByRole('button',{name:'High',exact:true}).click();
 await c.pg.getByRole('textbox',{name:'What do you want to achieve?'}).fill('…');await c.pg.keyboard.press('Enter');
 await c.at(2);await c.pg.getByRole('link',{name:'helpline near you'}).waitFor();
 await c.pg.locator('#next').press('Enter');await c.at(3);assert.equal(await c.pg.getByRole('link',{name:'helpline near you'}).count(),1);
 await c.ctx.close();

 })());
 parts.push((async()=>{
 // 4 · Ta musique : celle du TOTEHM part avec le premier film ; un autre lien se pose, s'arrête, et reste sur l'appareil.
 const d=await open({rpc:{intention_sounds:{flow:{url:'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',kind:'house'}}}});
 await d.view('pick');await d.pg.getByRole('button',{name:'Your Flow music'}).waitFor();
 await d.pg.getByRole('button',{name:'High',exact:true}).click();await d.pg.getByRole('button',{name:'Begin'}).click();await d.at(2);
 assert.match(await d.pg.locator('#player iframe').getAttribute('src'),/^https:\/\/open\.spotify\.com\/embed\/track\//);
 await d.pg.getByRole('button',{name:'Your music',exact:true}).click();
 const link=d.pg.getByRole('textbox',{name:'Link to your music'});
 await link.fill('https://evil.example/x');await link.press('Enter');
 assert.equal(await link.getAttribute('aria-invalid'),'true');assert.equal(await d.pg.locator('#player iframe').count(),1);
 await link.fill('https://youtu.be/dQw4w9WgXcQ');await link.press('Enter');
 assert.match(await d.pg.locator('#player iframe').getAttribute('src'),/youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
 assert.equal(await said(d.pg),canon(STEPS[2]),'the scene is where it was');
 const box=await d.pg.locator('#player iframe').boundingBox();assert.ok(box.width>=200&&box.height>=112,'the player stays visible');
 await d.pg.getByRole('button',{name:'Your music',exact:true}).click();await d.pg.getByRole('button',{name:'Stop the music'}).click();
 assert.equal(await d.pg.locator('#player iframe').count(),0);
 assert.equal(JSON.parse(await d.pg.evaluate(()=>localStorage.getItem('totehm_music'))).stoner,'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
 assert.ok(!d.log.rpc.some(call=>call.name==='intention_sound_set'),'nothing is written in the TOTEHM unasked');
 await d.ctx.close();

 })());
 parts.push((async()=>{
 // 5 · Sans Paper, ou sans compte, on arrive au Paper ; un paiement pas encore inscrit attend, sans film.
 for(const options of [{gate:{access:false,reason:'locked'}},{gate:{access:false,reason:'no_session'},session:false}]){
  const e=await open(options);await e.pg.waitForURL(origin+'/paper');await e.ctx.close();
 }
 const box=await open();await box.view('pick');assert.ok(await box.pg.locator('#back').isVisible());
 await box.pg.evaluate(()=>{const f=document.createElement('iframe');f.src='/stoner';f.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:99';document.body.append(f);});
 await box.pg.waitForFunction(()=>document.querySelector('iframe')?.contentWindow.__totehm_stoner?.().view==='pick');
 assert.ok(await box.pg.frameLocator('iframe').locator('#back').isHidden(),'inside the case, the case keeps the only way back');await box.ctx.close();
 const p=await open({gate:{access:false,reason:'locked'},path:'/stoner?checked=1'});
 await p.pg.getByText('Your payment is still being confirmed.').waitFor({timeout:15000});
 assert.ok(await p.pg.getByRole('button',{name:'Check again'}).isEnabled());assert.equal(new URL(p.pg.url()).pathname,'/stoner');
 await p.ctx.close();

 })());
 // 6 · Rien ne déborde, sur chaque écran, au texte le plus long et à la fin.
 for(const [width,height] of [[320,568],[844,390],[1440,900]])parts.push((async()=>{
  const f=await open({viewport:{width,height},saved:{stoner:'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC'}});
  await f.view('pick');await f.pg.getByRole('button',{name:'High',exact:true}).click();await f.pg.getByRole('button',{name:'Begin'}).click();await f.at(2);
  for(let step=3;step<=5;step++){await f.pg.locator('#next').press('Enter');await f.at(step);}
  const inside=()=>f.pg.evaluate(()=>[...document.querySelectorAll('#say,#more>*,.bar button,#player iframe')].filter(e=>e.offsetParent!==null).every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;}));
  const apart=()=>f.pg.evaluate(()=>{const a=document.querySelector('#player iframe').getBoundingClientRect(),b=document.querySelector('#say').getBoundingClientRect();return a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom;});
  assert.ok(await inside()&&await apart(),width+'×'+height+' at the longest words');
  for(let step=6;step<=10;step++){await f.pg.locator('#next').press('Enter');await f.at(step);}
  await f.pg.locator('#next').press('Enter');await f.view('end');assert.ok(await inside(),width+'×'+height+' at the end');
  await f.ctx.close();
 })());
 await Promise.all(parts);
}finally{await browser.close();}
console.log('PASS Stoner: one gesture through ten films, the music and the why behind one key each, canonical words, the server alone opens');
