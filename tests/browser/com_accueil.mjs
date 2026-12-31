// L'ACCUEIL (Wah, 31/12) : le TOTEHM se déplace d'une vue à l'autre, posé en haut et centré — rouge-violet à gauche, bleu clair à
// droite, navy en haut. Touché, il s'ouvre là où il est : Story, Vision, Actions. Au centre, un abonnement : mes boxes, mes places,
// mon prix, mes abonnés. Chaque vue dit ce que voient mes abonnés. Les grilles sont en papier perforé, les shorts jamais.
// Tout est simulé. LANCER : node com_accueil.mjs [captures]
import {launch,page,ok,USER} from './harness.mjs';
const origin='https://www.totehm.com', now=Date.now(), browser=await launch(), OUT=process.argv[2];
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const id=n=>String(n).repeat(8)+'-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const spot=(n,audience,habit,state,dt)=>({id:id(n),exact:{lat:38+n,lng:-9+n,place:'Miradouro'},city:'Lisbon',starts_at:new Date(now+dt).toISOString(),state,habit,audience,mine:true,intentions:['fight'],photo:USER.id+'/'+id(n)+'.jpg'});
const media=(n,kind,ref)=>({id:id(n),kind,ref,path:USER.id+'/m-'+id(n)+'.jpg',mime:'image/jpeg',name:n+'.jpg',created_at:new Date(now-1000*n).toISOString()});
const tables={profiles:[{pseudo:'wahigher'}],totehms:[{user_id:USER.id,habits:[{t:'Run',t0:'Run',is:['fight']},{t:'Read',t0:'Read',is:['focus']}],vis:'private'}]};
const rpc=()=>{ let seats=50; const spots={now:[spot(1,'subscribers','Run','am',0)],future:[spot(2,'figher','Run','will',9e7)],past:[spot(3,'private','Read','was',-9e7)]}; return {
  my_landing:{signed_in:true,pseudo:'wahigher',visibility:'subscribers',subscribers:12,offer:{enabled:true,open:true,price_cents:5500,currency:'eur',seats:50,seats_left:38},higher:{active:false},thp:false},
  my_totehm:{signed_in:true,objectives:[{id:'o1',text:'Run a marathon'}],repulsions:[{id:'r1',text:'Late nights'}],stories:[{id:'w1',text:'I left Paris'},{id:'w2',text:'My first studio'}],visions:[{id:'v1',text:'The studio'}]},
  my_box_audiences:{ok:true,h:{Run:'subscribers'},t:{o1:'subscribers'},r:{},w:{w1:'subscribers'},v:{v1:'subscribers'}},
  habit_spaces:{ok:true,mine:true,habits:[]}, my_grid_orders:{ok:true,orders:{}},
  club_spots_of:b=>({ok:true,items:spots[b.p_period]||[],total:1,has_more:false,next_offset:1}),
  element_media_list:{ok:true,items:[media(1,'w','w1'),media(2,'v','v1'),media(4,'w','w2')]},
  story_create:'w9', vision_create:'v9',
  element_media_add:b=>({ok:true,id:'9',kind:b.p_kind,ref:b.p_ref,path:b.p_path}),
  creator_dashboard:()=>({ok:true,subscribers:12,month_cents:0,pending_cents:0,currency:'eur',next_payout:'2027-01-05',part:80,price_cents:5500,enabled:true,open:true,seats,seats_left:seats===null?null:Math.max(0,seats-12)}),
  my_console:{signed_in:true,pseudo:'wahigher',offer:{enabled:true,open:true,price_cents:5500},subscriptions:[]},
  creator_seats_set:b=>{ seats=b.p_seats; return {ok:true,seats}; },
}; };
const network=(url,req)=>/\/storage\/v1\/object\/sign\//.test(url.pathname)&&url.searchParams.has('token')?{status:200,contentType:'image/png',body:PNG}
  :url.origin==='https://www.totehm.space'&&req.isNavigationRequest()?{status:200,contentType:'text/html',body:'<!doctype html><title>Space</title>'}:null;
const vue=(pg,v)=>pg.waitForFunction(x=>{const d=window.__totehm_lv();return d.vue===x&&!d.bouge;},v,{timeout:9000});
const propre=log=>!log.errors.some(e=>e.startsWith('pageerror'));
const entrer=async(width,height,session=true)=>{ const tel=width<700||height<500;
  const p=await page(browser,{dir:'com',origin,session,tables:session?tables:{},rpc:session?rpc():{my_landing:{signed_in:false}},functions:{'sso-mint':{code:'a'.repeat(64)}},network,viewport:{width,height},hasTouch:tel});
  await p.pg.goto(origin+'/totehm');await p.pg.waitForSelector(session?'body.member':'body.lv-c:not(.ses-attente)');await p.pg.waitForTimeout(1200);return p; };
/* Le centre : tout se lit, rien ne se touche, rien ne sort. */
const centre=pg=>pg.evaluate(()=>{
  const ids=['gate-asteroid','lvo-dit','lvo-boxes','lvo-billet','lv-aux-keys','lvj-box','lvn-up','lvn-dn','lvn-lf','lvn-rt','lv-account','lv-higher-home'];
  const r=[...ids.map(i=>[i,document.getElementById(i)]),['higher',document.querySelector('#lv-slogan svg')]].map(([i,e])=>[i,e?.getBoundingClientRect()]).filter(([,x])=>x&&x.width&&x.height), croise=[];
  r.forEach(([a,x],i)=>r.slice(i+1).forEach(([c,y])=>{ if(x.left<y.right-1&&x.right>y.left+1&&x.top<y.bottom-1&&x.bottom>y.top+1) croise.push(a+'/'+c); }));
  return {croise,dehors:r.filter(([,x])=>x.left<-1||x.top<-1||x.right>innerWidth+1||x.bottom>innerHeight+1).map(([a])=>a),
    billet:[...document.querySelectorAll('#lvo-billet button')].map(b=>b.innerText.replace(/\s+/g,' ').trim()).join('|'),
    boxes:[...document.querySelectorAll('#lvo-boxes button')].map(b=>b.textContent.trim()).join('|'),
    points:document.querySelectorAll('#lvj-box i,#lv-bulles').length};});
async function statique([width,height]){
  const nom=width+'×'+height;
  for(const session of [true,false]){
    const {pg,ctx,log}=await entrer(width,height,session), c=await centre(pg);
    ok(!c.croise.length&&!c.dehors.length&&!c.points,nom+(session?' · membre':' · visiteur')+' · rien ne se chevauche ni ne sort, le manche est nu → '+JSON.stringify([c.croise,c.dehors]));
    ok(session?c.billet==='38 of 50 places left|€55 a year|12 subscribers'&&/^Repulsions1\|Actions2\|Objectives1$/.test(c.boxes.replace(/\s/g,'')):c.billet==='Unlimited places|€24 a year|0 subscribers',
      nom+(session?' · mes places, mon prix, mes abonnés, mes boxes':' · le visiteur lit les places et le prix de départ, zéro abonné')+' → '+c.billet);
    if(OUT)await pg.screenshot({path:OUT+'/centre-'+width+(session?'-m':'-v')+'.png'});
    if(!session){ await pg.click('[data-lvo="price"]');await pg.waitForSelector('body.is-door');ok(propre(log),nom+' · toucher le prix demande l’inscription'); }
    await ctx.close();
  }
}
async function parcours([width,height]){
  const nom=width+'×'+height, {pg,ctx,log}=await entrer(width,height);
  for(const [touche,v,retour,couleur,classe,ligne,prives] of [['#lvn-lf','g','#lvn-rt','rgb(116, 49, 105)','v-stories','My subscribers see 1 of 2',1],['#lvn-rt','v','#lvn-lf','rgb(54, 73, 140)','v-visions','My subscribers see it',0],['#lvn-up','d','#lvn-dn',null,'v-habits','My subscribers see 2 of 3, 1 live now',1]]){
    await pg.click(touche);await vue(pg,v);await pg.waitForTimeout(700);
    const t=await pg.evaluate(()=>{const r=document.getElementById('gate-asteroid').getBoundingClientRect(),s=getComputedStyle(document.getElementById('gl-teinte'));
      return {x:Math.round(r.left+r.width/2-innerWidth/2),y:r.top,w:Math.round(r.width),teinte:+s.opacity,couleur:s.backgroundColor};});
    ok(Math.abs(t.x)<=2&&t.y<60&&t.w<70&&(couleur?t.teinte===1&&t.couleur===couleur:t.teinte===0),nom+' · '+v+' : le TOTEHM est posé en haut, centré, '+(couleur||'navy')+' → '+JSON.stringify(t));
    if(v==='d'){ ok(await pg.locator('#rdr-vus .tl-vus').innerText()===ligne,nom+' · sur la carte : '+ligne); await pg.click('#rdr-m-sel');await pg.waitForTimeout(300); }
    const grille=v==='d'?'#rdr-g-f':'#lv-sh-f', bouton=pg.locator(grille+' .tl-vus');
    ok(await bouton.innerText()===ligne&&await pg.locator(grille+' .tl.is-prive').count()===prives,nom+' · '+v+' : '+ligne+', le cadenas sur le reste');
    const n=await pg.locator(grille+' .tl:not(.tl-add)').count();
    await bouton.click();await pg.waitForFunction(([g,x])=>document.querySelectorAll(g+' .tl:not(.tl-add)').length===x,[grille,n-prives]);
    ok(await bouton.getAttribute('aria-pressed')==='true'&&await pg.locator(grille+' .tl.is-prive').count()===0,nom+' · '+v+' : touchée, la vue devient celle de mes abonnés');
    await pg.locator(grille+' .tl-vus').click();await pg.waitForFunction(([g,x])=>document.querySelectorAll(g+' .tl:not(.tl-add)').length===x,[grille,n]);
    const papier=await pg.locator(grille+' .tl').evaluateAll(l=>l.map(e=>{const s=e.classList.contains('tl-add')?e:e.querySelector('.tl-ph');return getComputedStyle(s).maskImage.includes('svg')&&getComputedStyle(e).borderRadius==='0px';}));
    ok(papier.length===n+(v==='g'?2:1)&&papier.every(Boolean),nom+' · '+v+' : chaque tuile et la touche qui ajoute sont en papier perforé');
    /* « Story of my object » : à gauche seulement, au premier rang, dans la couleur de Story. */
    const objet=await pg.evaluate(()=>{const e=document.querySelector('#lv-sh-f .tl-objet'),p=e?.previousElementSibling;if(!e)return null;const a=e.getBoundingClientRect(),b=p.getBoundingClientRect(),t=e.querySelector('.tl-add-title').getBoundingClientRect(),s=e.querySelector('svg').getBoundingClientRect();
      return [e.innerText.trim(),e.href,Math.abs(a.top-b.top)<1&&a.left>b.left,Math.abs(a.width-a.height)<1,getComputedStyle(e).backgroundColor,s.bottom<=t.top&&t.bottom<=a.bottom-10&&t.left>=a.left+6&&t.right<=a.right-6];});
    ok(v==='g'?JSON.stringify(objet)===JSON.stringify(['Story of my object','https://www.totehm.space/object',true,true,'rgb(116, 49, 105)',true]):!objet,nom+' · '+v+' : '+(v==='g'?'Story of my object, à côté du +':'pas de tuile d’objet')+' → '+JSON.stringify(objet));
    if(OUT)await pg.screenshot({path:OUT+'/grille-'+v+'-'+width+'.png'});
    await pg.locator(grille+' .tl:not(.tl-add)').first().click();
    const plein=pg.locator(v==='d'?'.ssp-m img':'.tlv-m img').first();await plein.waitFor({state:'attached'});await pg.waitForTimeout(300);
    ok(await plein.evaluate(e=>{for(let x=e;x&&x!==document.body;x=x.parentElement){const s=getComputedStyle(x);if(s.maskImage!=='none'||s.clipPath!=='none')return false;}return true;}),nom+' · '+v+' : ouvert, le média reste entier');
    await pg.click(v==='d'?'#rdr-x':'.tlv-x');await pg.waitForTimeout(400);
    await pg.click('#gate-enter');await pg.waitForFunction(()=>!document.body.classList.contains('gate'),null,{timeout:9000});await pg.waitForTimeout(300);
    ok(await pg.evaluate(([c])=>c==='v-habits'?!/\bv-(stories|visions|objectives|repulsions)\b/.test(document.body.className):document.body.classList.contains(c),[classe]),nom+' · '+v+' : touché, il s’ouvre sur place en '+classe);
    await pg.click('#fold-x');await pg.waitForFunction(()=>document.body.classList.contains('gate')&&!document.body.classList.contains('folding'));await pg.waitForTimeout(500);
    ok((await pg.evaluate(()=>window.__totehm_lv().vue))===v,nom+' · '+v+' : replié, il revient dans la même vue');
    await pg.click(retour);await vue(pg,'c');await pg.waitForTimeout(250);
  }
  /* Une box neuve s'écrit après la photo, à sa forme. */
  for(const [v,touche,rpcN,kind,ref,peau] of [['g','#lvn-lf','story_create','w','w9','blk-w'],['v','#lvn-rt','vision_create','v','v9','blk-v']]){
    await pg.click(touche);await vue(pg,v);await pg.locator('#lv-sh-f .tl-add').first().click();
    await pg.waitForSelector('#lv-sh-sf #cap-in');
    await pg.setInputFiles('#cap-f-file',{name:'shot.png',mimeType:'image/png',buffer:PNG});
    const champ=pg.locator('#lv-sh-sf .sf-neuve input');await champ.waitFor();
    ok(await pg.locator('#lv-sh-sf .sf-neuve .tb.'+peau).count()===1&&await pg.locator('#lv-sh-sf .sfcmd').count()===0,nom+' · après la photo : écrire une box neuve, à sa forme');
    await champ.press('Enter');
    ok(!log.rpc.some(r=>r.name===rpcN)&&await pg.locator('#lv-sh-sf').getByText('write it first').count()===1,nom+' · une box vide ne se crée pas');
    await champ.fill('A new page '+v);await champ.press('Enter');
    await pg.locator('#lv-sh-sf [data-sf="aj-save"]:enabled').click();
    await pg.locator('#lv-sh-sf').waitFor({state:'hidden'});
    const add=log.rpc.filter(r=>r.name==='element_media_add').at(-1)?.body;
    ok(log.rpc.filter(r=>r.name===rpcN).map(r=>r.body.p_text).join()==='A new page '+v&&add?.p_kind===kind&&add?.p_ref===ref,nom+' · la box est créée une fois, le média s’y range → '+JSON.stringify([add?.p_kind,add?.p_ref]));
    await pg.click(v==='g'?'#lvn-rt':'#lvn-lf');await vue(pg,'c');await pg.waitForTimeout(400);
  }
  /* Le billet règle mes places. */
  await pg.click('[data-lvo="seats"]');
  const places=pg.locator('#mwc-seats');await places.waitFor();
  ok(await places.inputValue()==='50',nom+' · le billet ouvre mon prix et mes places');
  await places.fill('12');await places.press('Enter');
  await pg.waitForFunction(()=>/sold out/.test(document.getElementById('mwc-seats-say').textContent));
  ok(log.rpc.filter(r=>r.name==='creator_seats_set').at(-1).body.p_seats===12,nom+' · le nombre de places s’enregistre');
  await places.fill('0');await places.press('Enter');await pg.waitForTimeout(200);
  ok(log.rpc.filter(r=>r.name==='creator_seats_set').length===1,nom+' · zéro place est refusé avant tout envoi');
  ok(propre(log),nom+' · aucune erreur');
  /* L'objet part sur totehm.space avec le même compte. */
  const ailleurs=await entrer(width,height);
  await ailleurs.pg.click('#lvn-lf');await vue(ailleurs.pg,'g');await ailleurs.pg.locator('#lv-sh-f .tl-objet').click();
  await ailleurs.pg.waitForURL(u=>u.origin==='https://www.totehm.space');
  ok(ailleurs.pg.url()==='https://www.totehm.space/object#sso='+'a'.repeat(64),nom+' · Story of my object ouvre totehm.space/object, connecté');
  await ailleurs.ctx.close();
  await ctx.close();
}
try{
  await Promise.all([statique([320,568]),statique([844,390]),parcours([390,844])]);
  await Promise.all([statique([360,640]),statique([768,1024]),statique([1366,768]),parcours([1280,800])]);
}finally{await browser.close();}
