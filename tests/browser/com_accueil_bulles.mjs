// L'ACCUEIL ET SES BULLES : un aperçu de chaque vue (My Spots, Autobiography, Vision, My Monetisation), la croix des
// vues, une box neuve écrite après la photo, et le nombre de places. Tout est simulé.
import {launch,page,ok,USER} from './harness.mjs';
const origin='https://www.totehm.com', now=Date.now(), browser=await launch(), OUT=process.argv[2];
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const spot=(id,lat,lng)=>({id,exact:{lat,lng,place:'x'},city:'x',starts_at:new Date(now).toISOString(),state:'was'});
const media=(id,kind,ref)=>({id,kind,ref,path:USER.id+'/m-'+id.repeat(8)+'-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg',mime:'image/jpeg',name:id+'.jpg',created_at:new Date(now-1000*id).toISOString()});
const tables={profiles:[{pseudo:'wahigher'}],totehms:[{user_id:USER.id,habits:[{t:'Run',t0:'Run',is:['fight']}],vis:'private'}]};
const rpc=()=>{ let seats=50; return {
  my_landing:{signed_in:true,pseudo:'wahigher',visibility:'subscribers',offer:{enabled:true,open:true,price_cents:5500,currency:'eur',seats:50,seats_left:38},higher:{active:false},thp:false},
  my_totehm:{signed_in:true,objectives:[],repulsions:[],stories:[{id:'w1',text:'I left Paris'}],visions:[{id:'v1',text:'The studio'}]},
  habit_spaces:{ok:true,mine:true,habits:[{habit:'Run',total:2,spaces:[],spots:[spot('s1',38.7,-9.1),spot('s2',48.8,2.3)]}]},
  element_media_list:{ok:true,items:[media('1','w','w1'),media('2','v','v1'),media('3','h','Run')]},
  story_create:'w2', vision_create:'v2',
  element_media_add:b=>({ok:true,id:'9',kind:b.p_kind,ref:b.p_ref,path:b.p_path}),
  creator_dashboard:()=>({ok:true,subscribers:12,month_cents:0,pending_cents:0,currency:'eur',next_payout:'2027-01-05',part:80,price_cents:5500,enabled:true,open:true,seats,seats_left:seats===null?null:Math.max(0,seats-12)}),
  my_console:{signed_in:true,pseudo:'wahigher',offer:{enabled:true,open:true,price_cents:5500},subscriptions:[]},
  creator_seats_set:b=>{ seats=b.p_seats; return {ok:true,seats}; },
}; };
const vue=(pg,v)=>pg.waitForFunction(x=>{const d=window.__totehm_lv();return d.vue===x&&!d.bouge;},v,{timeout:9000});
const bulles=pg=>pg.evaluate(()=>window.__totehm_lv().bulles);
try{
 for(const [width,height] of [[320,568],[360,640],[390,844],[844,390],[1366,768]]){
  const nom=width+'×'+height, tel=width<700||height<500;
  const {pg,ctx,log}=await page(browser,{dir:'com',origin,tables,rpc:rpc(),viewport:{width,height},hasTouch:tel});
  await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');
  await pg.waitForFunction(()=>{const b=window.__totehm_lv().bulles;return b.points===2&&b.terre&&b.argent;},null,{timeout:9000}).catch(()=>{});
  await pg.waitForTimeout(700);
  const b=await bulles(pg);
  ok(b.points===2&&b.terre,nom+' · My Spots : la carte et mes deux points qui clignotent');
  ok(/€55 a year/.test(b.argent)&&/38 of 50 places left/.test(b.argent),nom+' · My Monetisation : mon prix et mes places → '+b.argent.replace(/\s+/g,' '));
  const g=await pg.evaluate(()=>{
    const ids=['gate-asteroid','lvb-d','lvb-g','lvb-v','lvb-m','lv-search-k','lv-great','lvj-box','lv-account','lv-higher-home'];
    const r=ids.map(id=>[id,document.getElementById(id).getBoundingClientRect()]).filter(([,x])=>x.width);
    const croise=[]; r.forEach(([a,x],i)=>r.slice(i+1).forEach(([c,y])=>{ if(x.left<y.right-1&&x.right>y.left+1&&x.top<y.bottom-1&&x.bottom>y.top+1) croise.push(a+'/'+c); }));
    return {n:r.length,croise,dehors:r.filter(([,x])=>x.left<-1||x.top<-1||x.right>innerWidth+1||x.bottom>innerHeight+1).map(([a])=>a)};});
  ok(g.n===10&&!g.croise.length&&!g.dehors.length,nom+' · rien ne se chevauche, rien ne sort de l’écran → '+JSON.stringify(g));
  if(OUT)await pg.screenshot({path:OUT+'/bulles-'+width+'.png'});
  await pg.click('#lvb-d');await vue(pg,'d');await pg.click('#lvn-dn');await vue(pg,'c');
  await pg.click('#lvb-g .lvb-k');await vue(pg,'g');
  ok(await pg.locator('#lv-sh-f .tl[data-pol]').count()===1,nom+' · à gauche : ma seule story');
  await pg.click('#lvn-rt');await vue(pg,'c');
  await pg.click('#lvb-v .lvb-k');await vue(pg,'v');
  ok(await pg.locator('#lv-sh-f .tl[data-pol]').count()===1,nom+' · à droite : ma seule vision');
  await pg.click('#lvn-lf');await vue(pg,'c');await pg.waitForTimeout(500);
  if(width===390||width===1366){
    for(const [cote,v,rpcN,kind,ref,peau] of [['g','g','story_create','w','w2','blk-w'],['v','v','vision_create','v','v2','blk-v']]){
      await pg.click('#lvb-'+cote+' .lvb-plus');await vue(pg,v);
      await pg.waitForSelector('#lv-sh-sf #cap-in');
      await pg.setInputFiles('#cap-f-file',{name:'shot.png',mimeType:'image/png',buffer:PNG});
      const champ=pg.locator('#lv-sh-sf .sf-neuve input');await champ.waitFor();
      ok(await pg.locator('#lv-sh-sf .sf-neuve .tb.'+peau).count()===1&&await pg.locator('#lv-sh-sf .sfcmd').count()===0,nom+' · après la photo : écrire une box neuve, à sa forme');
      if(OUT)await pg.screenshot({path:OUT+'/neuve-'+cote+'-'+width+'.png'});
      await champ.press('Enter');
      ok(!log.rpc.some(r=>r.name===rpcN)&&await pg.locator('#lv-sh-sf').getByText('write it first').count()===1,nom+' · une box vide ne se crée pas');
      await champ.fill('A new page '+cote);await champ.press('Enter');
      await pg.locator('#lv-sh-sf [data-sf="aj-save"]:enabled').click();
      await pg.locator('#lv-sh-sf').waitFor({state:'hidden'});
      const add=log.rpc.filter(r=>r.name==='element_media_add').at(-1)?.body;
      ok(log.rpc.filter(r=>r.name===rpcN).map(r=>r.body.p_text).join()==='A new page '+cote&&add?.p_kind===kind&&add?.p_ref===ref,nom+' · la box est créée une fois, le média s’y range → '+JSON.stringify([add?.p_kind,add?.p_ref]));
      await pg.click(v==='g'?'#lvn-rt':'#lvn-lf');await vue(pg,'c');await pg.waitForTimeout(400);
    }
    await pg.click('#lvb-m');
    const places=pg.locator('#mwc-seats');await places.waitFor();
    ok(await places.inputValue()==='50',nom+' · la bulle ouvre mon prix et mes places');
    await places.fill('12');await places.press('Enter');
    await pg.waitForFunction(()=>/sold out/.test(document.getElementById('mwc-seats-say').textContent));
    ok(log.rpc.filter(r=>r.name==='creator_seats_set').at(-1).body.p_seats===12,nom+' · le nombre de places s’enregistre');
    await places.fill('0');await places.press('Enter');await pg.waitForTimeout(200);
    ok(log.rpc.filter(r=>r.name==='creator_seats_set').length===1,nom+' · zéro place est refusé avant tout envoi');
    ok(/Sold out · 12 places/.test((await bulles(pg)).argent),nom+' · la bulle suit : complet');
  }
  ok(!log.errors.some(e=>e.startsWith('pageerror')),nom+' · aucune erreur');
  await ctx.close();
 }
 /* Le visiteur : le monde sans point inventé, aucune touche d'ajout, et la porte au premier geste. */
 const {pg,log}=await page(browser,{dir:'com',origin,session:false,viewport:{width:390,height:844},hasTouch:true,rpc:{my_landing:{signed_in:false}}});
 await pg.goto(origin+'/totehm');await pg.waitForSelector('body.lv-c:not(.ses-attente)');await pg.waitForTimeout(900);
 const b=await bulles(pg);
 ok(b.points===0&&!b.argent&&await pg.locator('.lvb-im .lvb-h:visible').count()===2&&await pg.locator('.lvb-plus:visible').count()===0,'visiteur · aucun point, aucun prix, aucun ajout');
 await pg.tap('#lvb-g .lvb-k');await pg.waitForSelector('body.is-door');
 await pg.waitForTimeout(700);
 ok(await pg.isHidden('#lvb-d')&&!log.errors.some(e=>e.startsWith('pageerror')),'visiteur · une bulle demande la connexion, les bulles s’effacent');
}finally{await browser.close();}
