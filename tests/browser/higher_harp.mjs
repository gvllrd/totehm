// higher.boutique/ : sept cordes, une par intention ; sa musique ; le Paper signé à 500 € ; les trois mondes.
// LANCER : node tests/browser/higher_harp.mjs /tmp
import { launch, page, ok } from './harness.mjs';
import fs from 'node:fs';
import { PAPER_PRICE } from '../../boutique/paper-offer.mjs';
import { readMusic } from '../../boutique/music.mjs';
const origin='https://www.higher.boutique',track='https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC';
const migration=fs.readFileSync(new URL('../../backend/supabase/migrations/20261230090000_paper_500.sql',import.meta.url),'utf8');
ok(PAPER_PRICE==='€500'&&/price_cents = 50000, currency = 'eur', edition_total = 777/.test(migration),'le prix annoncé est celui de la migration');
const good={[track+'?si=x']:'Spotify','https://open.spotify.com/intl-fr/playlist/37i9dQZF1DXcBWIGoYBM5M':'Spotify','https://youtu.be/dQw4w9WgXcQ':'YouTube','https://music.youtube.com/watch?v=dQw4w9WgXcQ&feature=share':'YouTube','https://soundcloud.com/artist/a-track':'SoundCloud'};
ok(Object.entries(good).every(([url,name])=>readMusic(url)?.platform===name),'Spotify, YouTube et SoundCloud se lisent');
ok(['','spotify','javascript:alert(1)','http://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC','https://open.spotify.com.evil.test/track/4uLU6hMCjMI75M1A2tKUQC','https://evil.test/?v=dQw4w9WgXcQ','https://user:pw@youtu.be/dQw4w9WgXcQ','https://soundcloud.com/artist'].every(url=>readMusic(url)===null),'rien d’autre n’entre dans un cadre');

const browser=await launch();
const state=pg=>pg.evaluate(()=>window.__totehm_higher());
const frames=pg=>pg.evaluate(()=>[...document.querySelectorAll('#player iframe')].map(f=>f.src));
for(const [width,height] of [[390,844],[320,568],[1440,900]]){
  const {pg,log}=await page(browser,{dir:'boutique',origin,viewport:{width,height},deviceScaleFactor:width<700?3:1,hasTouch:width<700,session:false});
  await pg.goto(origin+'/');await pg.waitForFunction(()=>window.__totehm_higher?.().strings===7);
  const size=width+' × '+height;
  const view=await pg.evaluate(()=>{const seen=e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth;};
    return {say:document.getElementById('say').textContent,price:seen(document.querySelector('.price'))&&document.querySelector('.price').textContent,get:seen(document.getElementById('get'))&&document.getElementById('get').getAttribute('href'),
      names:[...document.querySelectorAll('#names button')].map(b=>b.textContent),wide:document.documentElement.scrollWidth<=innerWidth,overlap:[...document.querySelectorAll('#names button')].every(b=>b.scrollWidth<=b.clientWidth+22)};});
  ok(view.say==='Choose your intention.'&&view.names.join()==='Fight,Flow,Enrich,Love,Express,Focus,Celebrate',size+' · les sept intentions, chacune sur sa corde');
  ok(view.price==='The signed Paper, €500'&&view.get==='/paper',size+' · le prix et Get Higher se lisent dès l’arrivée '+JSON.stringify(view));
  ok(view.wide,size+' · rien ne déborde');
  ok(!log.network.length&&!(await frames(pg)).length&&!await pg.evaluate(()=>!!document.querySelector('#origins-film').src),size+' · aucun lecteur ni film avant un geste');
  await pg.getByRole('button',{name:'Focus',exact:true}).click();
  ok((await state(pg)).chosen==='focus'&&await pg.locator('#say').textContent()==='Put your music.'&&await pg.locator('#link').isVisible(),size+' · choisir une corde ouvre sa musique');
  await pg.waitForTimeout(500);await pg.locator('#link').fill('https://evil.test/a');await pg.locator('#play').click();
  ok(/Spotify, YouTube or SoundCloud/.test(await pg.locator('#music-note').textContent())&&!(await frames(pg)).length,size+' · un autre lien est refusé, avec ce qu’il faut coller');
  await pg.locator('#link').fill(track+'?si=x');await pg.locator('#play').click();
  ok((await frames(pg)).join()==='https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC?theme=0'&&await pg.locator('#get').textContent()==='Get Higher with your music',size+' · la musique joue, et l’on monte avec elle');
  await pg.getByRole('button',{name:'Love',exact:true}).click();
  ok(!(await frames(pg)).length&&await pg.locator('#link').inputValue()===''&&await pg.locator('#get').textContent()==='Get Higher',size+' · une autre intention a sa propre musique');
  await pg.reload();await pg.waitForFunction(()=>window.__totehm_higher?.().strings===7);await pg.getByRole('button',{name:'Focus',exact:true}).click();
  ok(await pg.locator('#link').inputValue()===track,size+' · sans compte, la musique reste sur l’appareil');
  if(process.argv[2])await pg.screenshot({path:process.argv[2]+'/harp_'+width+'.png'});
  const doors=await pg.evaluate(()=>[...document.querySelectorAll('.world,footer nav a')].map(a=>a.getAttribute('href')));
  ok(doors.join()==='/origins,/play_lisbon_street,/new-york,/streetwear,/cloths?decode,/market?tab=mine,https://www.totehm.com/totehm',size+' · les trois mondes, puis les portes de la maison');
  ok(await pg.locator('.world small').allTextContents().then(t=>t.join())==='On a computer,On a computer',size+' · les mondes en trois dimensions disent qu’il faut un ordinateur');
  await pg.locator('#case').scrollIntoViewIfNeeded();await pg.waitForFunction(()=>window.__totehm_higher().paper,null,{timeout:20000}).catch(()=>{});
  ok((await state(pg)).paper&&/wahigher, unknown artist/.test(await pg.locator('#paper').innerText())&&/777/.test(await pg.locator('#paper').innerText()),size+' · le Paper signé est dans son coffret');
  // Sur un écran dense, la toile garde la taille du coffret : elle ne couvre ni le titre ni le bord.
  const drawn=await pg.evaluate(()=>{const c=document.querySelector('#case canvas')?.getBoundingClientRect(),b=document.getElementById('case').getBoundingClientRect();return c?+(c.width/b.width).toFixed(2):0;});
  ok(drawn===1.3,size+' · le coffret garde sa taille sur un écran dense '+drawn);
  log.errors=log.errors.filter(e=>!/net::|Failed to load/.test(e));ok(!log.errors.length,size+' · aucune erreur '+log.errors.slice(0,2));
  await pg.context().close();
}
{ // Connecté : la musique vient du TOTEHM et y retourne, son type intact.
  const saves=[];
  const {pg}=await page(browser,{dir:'boutique',origin,rpc:{intention_sounds:{focus:{kind:'deep house',url:track,platform:'spotify'}},intention_sound_set:body=>{saves.push(body);return null;}},tables:{profiles:[{pseudo:'kai'}]}});
  await pg.goto(origin+'/');await pg.waitForFunction(()=>window.__totehm_higher?.().member);await pg.locator('#conn-bar.is-in').waitFor();
  await pg.getByRole('button',{name:'Focus',exact:true}).click();
  ok(await pg.locator('#link').inputValue()===track,'membre · la musique de son intention est déjà là');
  await pg.waitForTimeout(500);await pg.locator('#link').fill('https://youtu.be/dQw4w9WgXcQ');await pg.locator('#play').click();await pg.waitForTimeout(300);
  ok(saves.length===1&&saves[0].p_intention==='focus'&&saves[0].p_kind==='deep house'&&saves[0].p_url==='https://www.youtube.com/watch?v=dQw4w9WgXcQ','membre · la nouvelle se range dans son TOTEHM '+JSON.stringify(saves));
}
for(const [from,to] of [['/?mode=totehmize','/streetwear'],['/?wear=vision%3Av1','/streetwear'],['/?decode=0.sea','/cloths']]){
  const {pg}=await page(browser,{dir:'boutique',origin,session:false});await pg.goto(origin+from).catch(()=>{});await pg.waitForURL(url=>url.pathname===to,{timeout:8000}).catch(()=>{});
  ok(new URL(pg.url()).pathname===to,'l’ancienne adresse '+from+' mène à '+to);await pg.context().close();
}
await browser.close();
