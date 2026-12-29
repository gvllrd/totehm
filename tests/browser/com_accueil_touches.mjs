// L'ACCUEIL : le TOTEHM, son manche, trois touches, aucun mot. Il DEVIENT la touche de chaque vue — rouge-violet à gauche, bleu
// clair à droite, ronde navy en haut ; en bas, la liste de ce que le Paper ouvre. Une box neuve s'écrit après la photo, et
// les places se règlent au dos. Tout est simulé. LANCER : node com_accueil_touches.mjs [captures]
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
try{
 for(const [width,height] of [[320,568],[360,640],[390,844],[844,390],[1366,768]]){
  const nom=width+'×'+height, tel=width<700||height<500;
  const {pg,ctx,log}=await page(browser,{dir:'com',origin,tables,rpc:rpc(),viewport:{width,height},hasTouch:tel});
  await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');
  await pg.waitForTimeout(900);
  const g=await pg.evaluate(()=>{
    const ids=['gate-asteroid','lv-search-k','lv-turn','lv-great','lvj-box'];
    const r=ids.map(id=>[id,document.getElementById(id).getBoundingClientRect()]).filter(([,x])=>x.width);
    const croise=[]; r.forEach(([a,x],i)=>r.slice(i+1).forEach(([c,y])=>{ if(x.left<y.right-1&&x.right>y.left+1&&x.top<y.bottom-1&&x.bottom>y.top+1) croise.push(a+'/'+c); }));
    /* les mots VUS au centre, hors du Paper lui-même */
    const mots=[], w=document.createTreeWalker(document.getElementById('gate'),NodeFilter.SHOW_TEXT);
    while(w.nextNode()){ const t=w.currentNode, p=t.parentElement; if(!t.textContent.trim()||p.closest('#gate-asteroid,script,style,[aria-hidden="true"]')||!p.checkVisibility({opacityProperty:true,visibilityProperty:true})) continue;
      const q=document.createRange(); q.selectNodeContents(t); const x=q.getBoundingClientRect(); if(x.width>1&&x.height>1&&x.left<innerWidth&&x.right>0&&x.top<innerHeight&&x.bottom>0) mots.push(t.textContent.trim()); }
    return {n:r.length,croise,mots,dehors:r.filter(([,x])=>x.left<-1||x.top<-1||x.right>innerWidth+1||x.bottom>innerHeight+1).map(([a])=>a),
      noms:ids.slice(1,4).map(id=>document.getElementById(id).getAttribute('aria-label')),
      paper:document.getElementById('gate-logo').offsetWidth,points:new Set([...document.querySelectorAll('#lvj-spots i')].map(e=>getComputedStyle(e).backgroundColor)).size};});
  ok(g.n===5&&!g.croise.length&&!g.dehors.length&&g.paper>=80,nom+' · rien ne se chevauche, rien ne sort de l’écran → '+JSON.stringify(g));
  ok(!g.mots.length&&g.noms.join('|')==='Search a TOTEHM|Turn it over · my dashboard|Discover your greatness',nom+' · aucun mot : le TOTEHM, son manche et trois touches nommées pour qui n’y voit pas');
  ok(g.points>=3,nom+' · les spots du manche changent de couleur, chacun à son heure');
  if(OUT)await pg.screenshot({path:OUT+'/accueil-'+width+'.png'});
  if(width===844){ await pg.tap('#gate-enter'); await pg.locator('#lv-m-say:not(:empty)').waitFor(); ok(await pg.locator('#lv-m-say').textContent()==='Turn your phone upright'&&await pg.locator('body.gate').count()===1,nom+' · couché, le TOTEHM ne s’ouvre pas et dit pourquoi, au toucher seulement'); }
  for(const [touche,v,retour,sel,couleur,titre] of [['#lvn-lf','g','#lvn-rt','#lv-sh-f .tl-add','rgb(116, 49, 105)','Add a media'],['#lvn-rt','v','#lvn-lf','#lv-sh-f .tl-add','rgb(54, 73, 140)','Add a media'],['#lvn-up','d','#lvn-dn','#rdr-plus .tl-add','rgb(51, 51, 102)','Add a spot to grind']]){
    await pg.click(touche); await vue(pg,v); await pg.waitForTimeout(150);
    const b=await pg.locator(sel).first().evaluate(e=>{const q=e.getBoundingClientRect(),s=getComputedStyle(e);return {t:e.textContent.replace(/\s+/g,' ').trim(),r:q.width,rond:parseFloat(s.borderRadius)>=q.width/2-1||s.borderRadius==='50%',
      vu:q.left>=0&&q.right<=innerWidth&&q.top>=0&&q.bottom<=innerHeight,teintes:[s.backgroundColor,s.backgroundImage,getComputedStyle(e,'::before').backgroundImage].join(' ')};});
    const paper=await pg.locator('#gate-asteroid').evaluate(e=>e.firstElementChild.closest('#gate-asteroid').checkVisibility({opacityProperty:true,visibilityProperty:true})&&document.getElementById('gate-logo').checkVisibility({opacityProperty:true,visibilityProperty:true}));
    ok(b.t.replace('spotto','spot to').includes(titre)&&b.vu&&!paper&&b.rond===(v==='d')&&b.teintes.includes(couleur),nom+' · '+v+' : le TOTEHM est devenu « '+titre+' », il n’y en a qu’un → '+JSON.stringify({t:b.t,r:Math.round(b.r),rond:b.rond,paper,c:b.teintes.includes(couleur)}));
    if(v!=='d')ok(await pg.locator('#lv-sh-f .tl[data-pol]').count()===1,nom+' · '+v+' : mon seul média');
    await pg.click(retour); await vue(pg,'c'); await pg.waitForTimeout(150);
    ok(await pg.locator('#gate-asteroid').evaluate(e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true})),nom+' · '+v+' : et il redevient le TOTEHM');
  }
  await pg.click('#lvn-dn'); await vue(pg,'h'); await pg.waitForTimeout(1000);
  const acces=await pg.locator('#lv-acces :is(a,button)').evaluateAll(l=>l.map(e=>{const r=e.getBoundingClientRect();return {t:e.getAttribute('aria-label')||e.textContent.trim(),h:e.getAttribute('href'),vu:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};}));
  ok(acces.map(a=>a.t).join('|')==='Get Higher|Higher boutique|TOTEHM Luxury|TOTEHM Artworks|The Digital Gallery|Resell it'&&acces.every(a=>a.vu),nom+' · en bas : les six accès, tous sous le doigt → '+acces.filter(a=>!a.vu).map(a=>a.t).join());
  await pg.click('#lv-resell'); ok(await pg.locator('#lv-resell-say').textContent()==='Private resale is not open yet.',nom+' · la revente dit la vérité');
  await pg.click('#lvn-up'); await vue(pg,'c'); await pg.waitForTimeout(400);
  if(width===390||width===1366){
    for(const [v,touche,rpcN,kind,ref,peau] of [['g','#lvn-lf','story_create','w','w2','blk-w'],['v','#lvn-rt','vision_create','v','v2','blk-v']]){
      await pg.click(touche);await vue(pg,v);await pg.locator('#lv-sh-f .tl-add').first().click();
      await pg.waitForSelector('#lv-sh-sf #cap-in');
      await pg.setInputFiles('#cap-f-file',{name:'shot.png',mimeType:'image/png',buffer:PNG});
      const champ=pg.locator('#lv-sh-sf .sf-neuve input');await champ.waitFor();
      ok(await pg.locator('#lv-sh-sf .sf-neuve .tb.'+peau).count()===1&&await pg.locator('#lv-sh-sf .sfcmd').count()===0,nom+' · après la photo : écrire une box neuve, à sa forme');
      if(OUT)await pg.screenshot({path:OUT+'/neuve-'+v+'-'+width+'.png'});
      await champ.press('Enter');
      ok(!log.rpc.some(r=>r.name===rpcN)&&await pg.locator('#lv-sh-sf').getByText('write it first').count()===1,nom+' · une box vide ne se crée pas');
      await champ.fill('A new page '+v);await champ.press('Enter');
      await pg.locator('#lv-sh-sf [data-sf="aj-save"]:enabled').click();
      await pg.locator('#lv-sh-sf').waitFor({state:'hidden'});
      const add=log.rpc.filter(r=>r.name==='element_media_add').at(-1)?.body;
      ok(log.rpc.filter(r=>r.name===rpcN).map(r=>r.body.p_text).join()==='A new page '+v&&add?.p_kind===kind&&add?.p_ref===ref,nom+' · la box est créée une fois, le média s’y range → '+JSON.stringify([add?.p_kind,add?.p_ref]));
      await pg.click(v==='g'?'#lvn-rt':'#lvn-lf');await vue(pg,'c');await pg.waitForTimeout(400);
    }
    await pg.click('#lv-turn');await pg.waitForSelector('#srch.is-open.is-pret');await pg.click('#vs-tab-money');
    const places=pg.locator('#mwc-seats');await places.waitFor();
    ok(await places.inputValue()==='50',nom+' · retourné, il montre mon prix et mes places');
    await places.fill('12');await places.press('Enter');
    await pg.waitForFunction(()=>/sold out/.test(document.getElementById('mwc-seats-say').textContent));
    ok(log.rpc.filter(r=>r.name==='creator_seats_set').at(-1).body.p_seats===12,nom+' · le nombre de places s’enregistre');
    await places.fill('0');await places.press('Enter');await pg.waitForTimeout(200);
    ok(log.rpc.filter(r=>r.name==='creator_seats_set').length===1,nom+' · zéro place est refusé avant tout envoi');
  }
  ok(!log.errors.some(e=>e.startsWith('pageerror')),nom+' · aucune erreur');
  await ctx.close();
 }
 /* Mouvement réduit : la touche arrive, sans vol. Le visiteur : la même page, et la porte au premier geste. */
 {const {pg,ctx,log}=await page(browser,{dir:'com',origin,tables,rpc:rpc(),viewport:{width:390,height:844},hasTouch:true});
  await pg.emulateMedia({reducedMotion:'reduce'});await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(600);
  await pg.click('#lvn-lf');await vue(pg,'g');ok(await pg.locator('#lv-sh-f .tl-add').first().isVisible()&&!log.errors.some(e=>e.startsWith('pageerror')),'mouvement réduit · la touche est là sans vol');await ctx.close();}
 const {pg,log}=await page(browser,{dir:'com',origin,session:false,viewport:{width:390,height:844},hasTouch:true,rpc:{my_landing:{signed_in:false}}});
 await pg.goto(origin+'/totehm');await pg.waitForSelector('body.lv-c:not(.ses-attente)');await pg.waitForTimeout(900);
 if(OUT)await pg.screenshot({path:OUT+'/accueil-visiteur.png'});
 ok(!await pg.locator('#gate').getByText(/€|places left/).count(),'visiteur · aucun prix, aucun point inventé');
 await pg.tap('#lvn-lf');await pg.waitForSelector('body.is-door');
 ok(!log.errors.some(e=>e.startsWith('pageerror')),'visiteur · le premier geste demande la connexion');
}finally{await browser.close();}
