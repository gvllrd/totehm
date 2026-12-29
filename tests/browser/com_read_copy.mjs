// 07/10/2026 — chercher un membre (20/10 sexies : MEMBERS, le papier agrandi sur son dos ; un nom → son écosystème) + Subscribe, le Totehm lu (joystick en bas, une Box s'ouvre en place, COPY, spaces, loupe), le menu
// membre plein écran au format de higher.boutique. Tout est simulé : aucune écriture réelle.
import {launch,page,ok} from './harness.mjs';
const OUT=process.argv[2]||'/tmp';const browser=await launch();const origin='https://www.totehm.com';
const erreurs=log=>log.errors.filter(e=>e.startsWith('pageerror'));
const source={ok:true,pseudo:'studio',habits:[{t:'Deep practice',is:['focus'],f:'every_morning'},{t:'Run the hill',is:['fight']}],objs:{'Deep practice':['o1']},objectives:[{id:'o1',text:'Build a practice',is:['focus']}],repulsions:[{id:71,text:'Put the phone away',is:['focus'],hs:['Deep practice']}],stories:[{id:'w1',text:'Attention is a choice',is:['focus']}],visions:[{id:'v1',text:'A focused life',is:['focus']}]};
/* 16/10 : il n'y a plus de spaces, seulement des SPOTS — une Habit lue montre donc ses spots. */
const hs={ok:true,mine:false,habits:[{habit:'Deep practice',total:1,total_spaces:0,total_spots:1,spaces:[],
  spots:[{id:'s1',format:'spot',state:'will',city:'Porto',starts_at:new Date(Date.now()+864e5).toISOString(),audience:'figher'}]}]};
const rpc={figher_access:{signed_in:true,member:true},   /* 18/11 : la recherche est au Figher Club */
  my_console:{signed_in:true,offer:{enabled:false}},my_landing:{signed_in:true,pseudo:'wah',visibility:'private',offer:{enabled:false},higher:{active:false,price_cents:700,currency:'eur'},thp:false,subscriptions:1,subscribers:0},totehm_read:source,habit_spaces:b=>b.p_pseudo?hs:{ok:true,mine:true,habits:[]},
  totehm_search:b=>b.p_q?[{pseudo:'studio',offer:true,price_cents:2400,currency:'eur',subscribed:true},{pseudo:'atelier',offer:true,price_cents:3600,currency:'eur',subscribed:false}]:[{pseudo:'studio',offer:true,price_cents:2400,currency:'eur',subscribed:true}],
  /* 01/12 — copier = la box et sa branche du DESSOUS (`totehm_copy_box`) ; un objectif qui naît demande la deadline de l'abonné. */
  totehm_copy_box:b=>b.p_kind==='h'?{ok:true,created:2,reused:0,total:2,kinds:{h:1,r:1}}
    :b.p_kind==='t'&&!(b.p_deadlines&&b.p_deadlines.o1)?{ok:false,why:'deadline',need:[{key:'o1',text:'Build a practice'}]}
    :{ok:true,created:0,reused:3,total:3,kinds:{t:1,h:1,r:1}}};
const lignes=(creer)=>Array.from({length:30},(_,i)=>creer(i+1));
const rpcListes={...rpc,totehm_read:{...source,
  habits:lignes(i=>({t:'Practice '+i,is:['focus']})),
  objectives:lignes(i=>({id:'o'+i,text:'Reach goal '+i,target_at:'2027-01-01',is:['focus']})),
  repulsions:lignes(i=>({id:i,text:'Avoid distraction '+i,is:['focus']}))}};
const vueRecto=pg=>pg.$eval('#joy',e=>(e.className.match(/v-(\w+)/)||[])[1]);
async function listeDefile(pg,geste,attendue){
  const liste=pg.locator('#fv-inner');
  await liste.evaluate(e=>{e.scrollTop=0;});
  await geste(1);
  const descend=await liste.evaluate(e=>e.scrollTop>0);
  const bords=[];
  for(const sens of [-1,1]){
    const position=await liste.evaluate((e,s)=>{e.scrollTop=s>0?e.scrollHeight:0;return e.scrollTop;},sens);
    await pg.waitForTimeout(500);
    await geste(sens);
    bords.push(position===await liste.evaluate(e=>e.scrollTop)&&await vueRecto(pg)===attendue);
  }
  ok(descend&&bords.every(Boolean),attendue+' · le défilement fonctionne et reste dans la liste à ses deux extrémités');
}
try{
 /* ── 1 · 14/11 : L'ÉCOSYSTÈME D'UN MEMBRE S'HABITE PAR SON ATTERRISSAGE ──
    Wah : « ce que l'on recherche ce n'est pas le TOTEHM mais l'ÉCOSYSTÈME, et l'écosystème est visible via
    la page d'atterrissage et le Tree » · « quand on est abonné, le verso redevient recto AVEC LE TREE et la
    page d'atterrissage du membre, avec ses vues respectives ». Donc `?ro=` arrive sur SON atterrissage —
    jamais dans son Totehm déployé —, et [Members] retourne le TOTEHM sur son verso, en mode recherche (18/11). */
 {const {pg,log}=await page(browser,{dir:'com',origin,rpc:Object.assign({},rpc,{member_media:{ok:true,items:[]},club_spots_of:{ok:true,items:[]}}),tables:{profiles:[{pseudo:'wah'}]}});
  await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(700);
  /* 11/12 (8a91645) : `#lv-keys` n'existe plus — Search et Greatness sous le Paper, Tree dessous. */
  ok(await pg.isVisible('#lv-search-k')&&await pg.isVisible('#lv-great')&&!await pg.isVisible('#lv-m-sel'),'au centre : Search et Greatness sous le Paper');
  await pg.evaluate(()=>{window.__ouvert=[];window.open=(u)=>{window.__ouvert.push(u);return null;};});
  /* 18/11 (Wah) : [Members] retourne le TOTEHM sur son verso, en mode recherche — un verso VIERGE, pas le mien */
  await pg.click('#lv-search-k');
  await pg.waitForFunction(()=>{const c=window.__totehm_cherche&&window.__totehm_cherche();return c&&c.ouvert;},null,{timeout:8000}).catch(()=>{});
  const q=await pg.evaluate(()=>({onglets:window.__ouvert.slice(),saisie:document.activeElement&&document.activeElement.id,dos:document.getElementById('ast-name').textContent,gx:!!document.getElementById('gx-q')}));
  ok(q.onglets.length===0&&q.saisie==='mb-q'&&q.dos===''&&!q.gx,
     '[Members] : le verso en mode recherche, la saisie prête, aucun onglet, ni mon nom au dos → '+JSON.stringify(q));
  await pg.keyboard.press('Escape');await pg.waitForFunction(()=>!document.getElementById('srch').classList.contains('is-on'),null,{timeout:8000}).catch(()=>{});
  await pg.goto(origin+'/totehm?ro=studio');await pg.waitForSelector('body.member');
  await pg.waitForFunction(()=>document.body.classList.contains('lv-membre'),null,{timeout:9000}).catch(()=>{});await pg.waitForTimeout(1200);
  const e=await pg.evaluate(()=>({who:document.getElementById('lv-m-who').textContent,ro:document.body.classList.contains('ro'),
    gate:document.body.classList.contains('gate'),actions:[...document.querySelectorAll('#lv-aux-keys .k2r, #lv-tree-home')].filter(b=>b.getClientRects().length).map(b=>b.getAttribute('aria-label')||b.textContent.trim())}));
  ok(e.who==='studio'&&e.ro&&e.gate&&e.actions.includes('Discover your greatness')&&await pg.isVisible('#lv-m-sel')&&/[?&]ro=studio/.test(pg.url()),
     '`?ro=studio` : son atterrissage en lecture, avec retour à Mine → '+JSON.stringify(e));
  ok(log.rpc.filter(x=>x.name==='totehm_read').length===1&&log.rpc.some(x=>x.name==='member_media'&&x.body.p_pseudo==='studio'),'une lecture de son Totehm, une de ses médias (`member_media`)');
  await pg.screenshot({path:OUT+'/members_search.png'});
  ok(!erreurs(log).length,'members : aucune erreur '+erreurs(log).join(' | '));await pg.context().close();
 }
 /* ── 3 · le Totehm d'un membre : joystick en bas, une Box s'ouvre en place, COPY, spaces, loupe ── */
 {const {pg,log}=await page(browser,{dir:'com',origin,rpc,tables:{profiles:[{pseudo:'wah'}]}});
  await pg.goto(origin+'/totehm?ro=studio#in');await pg.waitForSelector('body.ro:not(.gate)');await pg.waitForTimeout(600);
  const joy=await pg.$eval('#joy',e=>e.getBoundingClientRect().top),H=await pg.evaluate(()=>innerHeight);
  ok(joy>H*.7,'en lecture, le joystick est EN BAS ('+Math.round(joy)+' / '+H+' px)');
  ok(await pg.locator('#habits .copie').count()===2&&await pg.locator('#habits .loupe').count()===2,'chaque Box : COPY et la loupe');
  const dit=await pg.locator('#habits .copie').first().getAttribute('aria-label');
  ok(dit==='Copy to my TOTEHM with its 1 repulsion','01/12 · le « + » DIT ce qui part avec la box (sa branche du dessous) → '+dit);
  await pg.locator('#habits .copie').first().click();await pg.waitForFunction(()=>/Copied/.test(document.querySelector('#habits .copie').textContent));
  const c=log.rpc.find(x=>x.name==='totehm_copy_box');
  ok(c&&c.body.p_pseudo==='studio'&&c.body.p_kind==='h'&&c.body.p_key==='Deep practice'&&JSON.stringify(c.body.p_deadlines)==='{}',
     'COPY : une RÉFÉRENCE au serveur (le texte de l\'habitude), jamais un contenu → '+JSON.stringify(c&&c.body));
  ok(/· 2 boxes/.test(await pg.locator('#habits .copie').first().textContent()),'la Habit et sa répulsion sont copiées ensemble');
  ok(!(await pg.evaluate(()=>window.__totehm_zone?.boite_ouverte)),'copier n\'ouvre pas la Box');
  await pg.locator('#habits [data-open]').first().evaluate(e=>e.click());await pg.waitForTimeout(400);
  const open=await pg.evaluate(()=>({k:window.__totehm_zone?.boite_ouverte,spaces:document.querySelectorAll('#habits [data-space]').length,edit:document.querySelectorAll('#habits [contenteditable],#habits [data-kill],#habits [data-add],#habits [data-pk]').length,copied:document.querySelector('#habits .copie').classList.contains('is-done')}));
  /* 12/12 (8d10b9f) : Media et Spots vivent dans leurs vues dédiées — la box ouverte n'en porte plus. */
  ok(open.k==='h'&&open.spaces===0&&open.edit===0&&open.copied,'une Box s\'ouvre en place : ses liens, rien à modifier ; copiée, elle le reste (✓) → '+JSON.stringify(open));
  await pg.screenshot({path:OUT+'/ro_open_copy.png'});
  await pg.locator('#habits .w-x').first().evaluate(e=>e.click());await pg.waitForTimeout(200);
  /* 25/10 (Wah) : dans le Totehm déployé, la manette = celle de l'atterrissage. 13/11 : un gros point de la couleur de la vue
     et trois points verticaux dedans (objectifs · habitudes · répulsions), celui de la vue où l'on est fondu dedans. */
  const manette=()=>pg.evaluate(()=>{const b=document.querySelector('#joy-box'),c=b.querySelector('.k2j-c'),s=getComputedStyle(c),i=document.querySelectorAll('#joy-stack i');
    return {w:b.getBoundingClientRect().width,bg:s.backgroundImage.slice(0,15),
      rond:s.borderRadius==='50%',n:i.length,cap:getComputedStyle(b).getPropertyValue('--k2j-c').trim(),courant:[...i].map(e=>getComputedStyle(e).opacity).join('|'),
      morts:[...document.querySelectorAll('#joy .cur.mort')].every(e=>getComputedStyle(e).opacity==='0')};});
  const mh=await manette();
  await pg.keyboard.press('ArrowUp');await pg.waitForTimeout(400);
  /* 01/12 — un objectif qui naît chez moi demande MA deadline : la box s'ouvre sur sa date, puis [Copy]. */
  await pg.locator('#habits .copie').first().click();
  await pg.waitForSelector('#habits input[data-cpdate]',{timeout:6000}).catch(()=>{});
  const dl=await pg.evaluate(()=>({n:document.querySelectorAll('#habits input[data-cpdate]').length,
    mot:document.querySelector('#habits .copie')?.textContent||'', say:document.querySelector('#habits .cp-say')?.textContent||''}));
  ok(dl.n===1&&/with its 1 Action and 1 repulsion/.test(dl.mot)&&dl.say==='An objective needs its deadline.',
     '01/12 · copier un objectif : sa date DANS la box ouverte, le bouton dit sa branche → '+JSON.stringify(dl));
  const jour=new Date(Date.now()+30*864e5).toISOString().slice(0,10);
  await pg.fill('#habits input[data-cpdate]',jour);
  await pg.locator('#habits input[data-cpdate]').evaluate(e=>e.dispatchEvent(new Event('change',{bubbles:true})));
  await pg.locator('#habits button.dash[data-copy]').click();
  await pg.waitForFunction(()=>/Already/.test(document.querySelector('#habits .copie')?.textContent||''),null,{timeout:6000}).catch(()=>{});
  const cs=log.rpc.filter(x=>x.name==='totehm_copy_box');
  ok(cs[1]&&cs[1].body.p_kind==='t'&&cs[1].body.p_key==='o1'&&JSON.stringify(cs[1].body.p_deadlines)==='{}'
     &&cs[2]&&cs[2].body.p_deadlines&&cs[2].body.p_deadlines.o1===jour&&!await pg.locator('#habits input[data-cpdate]').count(),
     'un objectif se copie par son id, puis avec la deadline de l\'abonné ; déjà à moi → « Already in my TOTEHM »');
  await pg.locator('#habits .w-x').first().evaluate(e=>e.click());await pg.waitForTimeout(300);
  await pg.waitForTimeout(500);const mo=await manette();
  ok(mh.w===64&&mh.rond&&mh.n===3&&mh.morts,
     '26/11 · le manche du Totehm déployé = le DÔME de l\'atterrissage (64 px), trois points verticaux dedans '+JSON.stringify(mh));
  ok(mh.cap==='#333366'&&mo.cap==='#36498c','25/10 · le capuchon prend la couleur de la vue (habitudes '+mh.cap+' → objectifs '+mo.cap+')');
  ok(mh.courant==='1|0|1'&&mo.courant==='0|1|1','13/11 · le point de la vue où l\'on est se fond dans le gros point (habitudes '+mh.courant+' → objectifs '+mo.courant+')');
  /* 24/10 (Wah) : le trackpad qui change de vue POUSSE le manche, qui revient ensuite au centre. */
  await pg.mouse.move(200,Math.round(H*.45));await pg.mouse.wheel(90,0);await pg.waitForTimeout(70);
  const mx=await pg.$eval('#joy-box',e=>parseFloat(e.style.getPropertyValue('--mx'))||0);
  await pg.waitForTimeout(800);
  const mz=await pg.$eval('#joy-box',e=>parseFloat(e.style.getPropertyValue('--mx'))||0);
  ok(mx<0&&Math.abs(mz)<0.5,'24/10 · le trackpad pousse le manche vers sa vue, puis il revient au centre ('+mx+' → '+mz+')');
  ok(!erreurs(log).length&&!log.rpc.some(x=>/rename|_create|_set|_delete|totehm_save/.test(x.name)),'lecture : aucune écriture sur le Totehm lu, aucune erreur');await pg.context().close();
 }
 /* ── 3 ter · Au doigt : défilement dans la liste, navigation avec le manche ── */
 {const {pg,ctx}=await page(browser,{dir:'com',origin,rpc:rpcListes,tables:{profiles:[{pseudo:'wah'}]},viewport:{width:390,height:844},hasTouch:true});
  await pg.goto(origin+'/totehm?ro=studio#in');await pg.waitForSelector('body.ro:not(.gate)');await pg.waitForTimeout(900);
  const mobile=await pg.evaluate(()=>{const joy=document.querySelector('#joy'),r=joy.getBoundingClientRect(),liste=document.querySelector('#fv-inner').getBoundingClientRect();
    return {droite:innerWidth-r.right,bas:innerHeight-r.bottom,gap:parseFloat(getComputedStyle(joy).gap),marge:r.top-liste.bottom};});
  ok(mobile.droite===8&&mobile.bas===8&&mobile.gap===8&&mobile.marge===10,'téléphone : manette compacte dans le coin, liste dégagée → '+JSON.stringify(mobile));
  const cdp=await ctx.newCDPSession(pg);
  const glisse=async(sel,dy)=>{const p=await pg.$eval(sel,e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});const a=await vueRecto(pg);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]});
    for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x,y:p.y+dy*i/8}]});await pg.waitForTimeout(16);}
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await pg.waitForTimeout(900);return a+'>'+await vueRecto(pg);};
  const defiler=sens=>glisse('#fv-inner',-160*sens);
  await listeDefile(pg,defiler,'habits');
  const manche=[await glisse('#joy-box',-30)];
  await listeDefile(pg,defiler,'objectives');
  manche.push(await glisse('#joy-box',30),await glisse('#joy-box',30));
  await listeDefile(pg,defiler,'repulsions');
  manche.push(await glisse('#joy-box',-30));
  ok(manche.join(' | ')==='habits>objectives | objectives>habits | habits>repulsions | repulsions>habits','25/10 · au doigt, la manette reste un manche (tirée vers le haut → la vue du haut) → '+manche.join(' | '));
  await ctx.close();
 }
 /* ── 3 bis · 26/11 (Wah : « le joystick dans le TOTEHM en bas à DROITE ») : sur ordinateur, la manette vit DANS le carré, calée dans son coin bas droit, hors des perforations ── */
 {const {pg}=await page(browser,{dir:'com',origin,rpc:rpcListes,tables:{profiles:[{pseudo:'wah'}]},viewport:{width:1280,height:800}});
  await pg.goto(origin+'/totehm?ro=studio#in');await pg.waitForSelector('body.ro:not(.gate)');await pg.waitForTimeout(600);
  const m=await pg.evaluate(()=>{const s=document.querySelector('#stage').getBoundingClientRect(),j=document.querySelector('#joy').getBoundingClientRect();
    /* Les cases vides de la grille ne dessinent rien. On mesure le manche et les quatre touches. */
    const r=s.width*0.0619, tr=[];
    [.25,.5,.75].forEach(f=>{ tr.push([s.left+s.width*f,s.top],[s.left+s.width*f,s.bottom],
      [s.left,s.top+s.height*f],[s.right,s.top+s.height*f]); });
    const touches=[...document.querySelectorAll('#joy > *')].map(el=>el.getBoundingClientRect());
    const touche=touches.some(t=>tr.some(([x,y])=>Math.hypot(Math.max(t.left-x,x-t.right,0),Math.max(t.top-y,y-t.bottom,0))<r));
    return {dans:j.right<=s.right+1&&j.bottom<=s.bottom+1&&j.left>=s.left&&j.top>=s.top,
      dBas:Math.round(s.bottom-j.bottom),dDroite:Math.round(s.right-j.right),
      surUnTrou:touche, carre:Math.round(s.width),gap:parseFloat(getComputedStyle(document.querySelector('#joy')).gap)};});
  ok(m.dans&&m.dBas===10&&m.dDroite===10&&!m.surUnTrou&&m.carre===640&&m.gap===8,
     '26/11 · ordinateur 1280×800 : la manette DANS le carré, dans son coin bas droit, hors des perforations '+JSON.stringify(m));
  /* 25/10 (Wah : « le joystick ne marche pas bien pour l'axe vertical ») : un geste de trackpad ET son inertie (≈ 1 s)
     faisaient sauter deux vues. 8 événements « doigt » de 30 px, puis 40 d'inertie qui décroissent. */
  const geste=async(sur,signe)=>{const p=sur==='dehors'?[60,400]:await pg.$eval('#joy-box',e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];});
    await pg.mouse.move(p[0],p[1]);const vus=[await vueRecto(pg)];
    for(let i=0;i<48;i++){await pg.mouse.wheel(0,signe*(i<8?30:Math.max(1,Math.round(30*Math.pow(.93,i-8)))));await pg.waitForTimeout(16);
      const v=await vueRecto(pg);if(v!==vus[vus.length-1])vus.push(v);}
    await pg.waitForTimeout(700);return vus.join('>');};
  const parcours={};for(const sur of ['joy','dehors']){parcours[sur]=[];for(const s of [1,-1,-1,1])parcours[sur].push(await geste(sur,s));}
  const manche='habits>objectives | objectives>habits | habits>repulsions | repulsions>habits';
  ok(parcours.joy.join(' | ')===manche&&parcours.dehors.join(' | ')===manche,'25/10 · au trackpad, un geste (inertie comprise) = UNE vue ; sur la manette et hors de la liste, un manche (deux doigts vers le haut → la vue du haut) → '+parcours.joy.join(' | ')+' // '+parcours.dehors.join(' | '));
  const defiler=async sens=>{
    await pg.locator('#fv-inner').hover();
    await pg.mouse.wheel(0,300*sens);
    await pg.waitForTimeout(250);
  };
  await listeDefile(pg,defiler,'habits');
  await geste('joy',1);
  await listeDefile(pg,defiler,'objectives');
  await geste('joy',-1);
  await geste('joy',-1);
  await listeDefile(pg,defiler,'repulsions');
  await pg.context().close();
 }
 /* ── 4 · l'espace membre (07/10) : plein écran, c'est l'utilisateur ; les boutons de higher.boutique ── */
 {const {pg,log}=await page(browser,{dir:'com',origin,rpc,tables:{profiles:[{pseudo:'wah'}]}});
  await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(900);await pg.locator('#gate-enter').press('ArrowRight');await pg.mouse.move(4,4);await pg.waitForTimeout(2200);
  const m=await pg.evaluate(()=>{const w=document.getElementById('member-window').getBoundingClientRect(),a=[...document.querySelectorAll('#member-window #mw-menu .vs-act')].map(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return {t:e.textContent.trim(),c:r.left+r.width/2,h:r.height,fs:cs.fontSize,ws:cs.whiteSpace,bg:cs.backgroundImage};});
    const outs=[...document.querySelectorAll('#mw-in-state .vs-foot .vs-acc:not([hidden]),#mw-in-state .vs-foot .mw-terms')].map(e=>e.textContent.trim());return {w:w.width,h:w.height,W:innerWidth,H:innerHeight,dansVerso:!!document.querySelector('#srch #member-window'),statique:getComputedStyle(document.getElementById('member-window')).position==='static',a,outs,nom:!!document.querySelector('#member-window #name-btn'),verso:!!document.querySelector('#srch #name-btn')};});
  ok(m.w>0&&m.dansVerso&&m.statique,'l\'espace membre vit dans le verso du papier (15/10 bis) — plus une fenêtre plein écran');
  ok(m.a.length===2&&m.a.every(x=>x.h<48&&x.ws==='nowrap'&&x.bg.includes('radial-gradient')),'Higher et TotehmBot : une ligne chacun, UN geste, en touche noire : '+m.a.map(x=>x.t).join(' | '));
  ok(m.outs[m.outs.length-1]==='Simple terms of use'&&!m.nom&&m.verso,'Simple terms of use en dernier ; le nom du Totehm vit au verso (mes réglages, 15/10), plus dans le compte');
  await pg.screenshot({path:OUT+'/member_menu.png',fullPage:true});
  ok(!erreurs(log).length,'menu membre : aucune erreur');await pg.context().close();
  /* 14/11 : /search n'a PLUS de menu — son coin membre mène à son TOTEHM. */
  const p2=await page(browser,{dir:'com',origin,rpc,tables:{profiles:[{pseudo:'wah'}]}});
  await p2.pg.goto(origin+'/search');await p2.pg.waitForTimeout(800);
  ok(await p2.pg.locator('#menu,.cm-menu').count()===0,'/search : aucun menu');
  await p2.pg.context().close();
 }
 /* ── 5 · 01/12 : « from @créateur » — MA box copiée le dit, et montre ses médias tant que sa box m'est ouverte ── */
 {const UID='11111111-1111-4111-8111-111111111111';
  const {pg,log}=await page(browser,{dir:'com',origin,
    tables:{profiles:[{pseudo:'wah'}],totehms:[{user_id:UID,habits:[{t:'Deep practice',t0:'Deep practice',is:['focus'],f:null}],vis:'private'}]},
    rpc:Object.assign({},rpc,{my_totehm:{signed_in:true,objectives:[],objs:{},repulsions:[],stories:[],visions:[]},
      my_box_audiences:{ok:true,h:{},t:{},r:{},w:{},v:{}},element_media_list:{ok:true,items:[]},
      my_box_sources:[{kind:'h',key:'Deep practice',pseudo:'studio',open:true,medias:[{id:'m1',path:'22222222-2222-4222-8222-222222222222/m-33333333-3333-4333-8333-333333333333.jpg',mime:'image/jpeg'}]}]})});
  await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(700);
  await pg.click('#gate-enter');await pg.waitForFunction(()=>!document.body.classList.contains('gate'),null,{timeout:6000}).catch(()=>{});
  await pg.waitForTimeout(1200);
  await pg.locator('#habits [data-open^="h:"]').first().evaluate(e=>e.click());await pg.waitForTimeout(500);
  const f=await pg.evaluate(()=>{const g=[...document.querySelectorAll('#habits .habit.open .mg')].find(x=>x.querySelector('.mg-l')?.textContent==='from');
    return {nom:g?.querySelector('[data-from]')?.textContent||'', medias:g?g.querySelectorAll('[data-emc]').length:0, mot:g?.querySelector('[data-emc]')?.textContent||''};});
  /* 12/12 (8d10b9f) : le média de la source se voit dans ← Media (`MBM`), plus dans la box. */
  ok(log.rpc.some(x=>x.name==='my_box_sources')&&f.nom==='@studio'&&f.medias===0,
     '01/12 · ma Habit copiée dit « from @studio » ; son média (lu à son droit, jamais copié) vit dans ← Media → '+JSON.stringify(f));
  ok(!erreurs(log).length,'from @créateur : aucune erreur '+erreurs(log).join(' | '));await pg.context().close();
 }
 /* ── 6 · 01/12 : TAKE THIS PLACE — chez un créateur, son spot devient MA prise : sa Habit (copiée), ce point, à venir ── */
 {const UID='11111111-1111-4111-8111-111111111111', DEMAIN=new Date(Date.now()+864e5).toISOString();
  const spot={id:'sx1',habit:'Deep practice',intentions:['focus'],state:'will',starts_at:DEMAIN,duration_min:60,city:'Lisbon',location:'on',
    mode:'social',audience:'subscribers',exact:{lat:38.7286,lng:-9.1525,place:'Parque Eduardo VII'},mine:false,creator:'studio',
    habit_box:{name:'Deep practice',ints:['focus'],objectives:[],repulsions:[]}};
  const {pg,log}=await page(browser,{dir:'com',origin,
    tables:{profiles:[{pseudo:'wah'}],totehms:[{user_id:UID,habits:[{t:'Deep practice',t0:'Deep practice',is:['focus'],f:null}],vis:'private'}]},
    rpc:Object.assign({},rpc,{member_media:{ok:true,items:[]},my_box_audiences:{ok:true,h:{},t:{},r:{},w:{},v:{}},
      my_totehm:{signed_in:true,objectives:[],objs:{},repulsions:[],stories:[],visions:[]},my_box_sources:[],element_media_list:{ok:true,items:[]},
      club_spots_of:b=>b.p_pseudo==='studio'&&b.p_period==='future'?{ok:true,items:[spot],total:1}:{ok:true,items:[],total:0}})});
  await pg.goto(origin+'/totehm?ro=studio');await pg.waitForSelector('body.member');
  await pg.waitForFunction(()=>document.body.classList.contains('lv-membre'),null,{timeout:9000}).catch(()=>{});await pg.waitForTimeout(1200);
  await pg.click('#lvn-up');await pg.waitForFunction(()=>window.__totehm_lv&&window.__totehm_lv().vue==='d'&&!window.__totehm_lv().bouge,null,{timeout:8000}).catch(()=>{});
  await pg.waitForTimeout(1200);
  await pg.click('#rdr-m-sel');await pg.waitForTimeout(1200);
  await pg.locator('#rdr-g .tl[data-cle="sp:sx1"]').click();await pg.waitForTimeout(900);
  const k=await pg.evaluate(()=>{const c=document.querySelector('#rdr-sh .ssp-s.is-ici')||document.querySelector('#rdr-sh .ssp-s');
    return {take:!!(c&&c.querySelector('.ssp-acts [data-take]')), mot:c?.querySelector('.ssp-acts [data-take] .k2l')?.textContent||''};});
  ok(k.take&&k.mot==='take','01/12 · le spot d\'un créateur, point exact montré : la touche TAKE → '+JSON.stringify(k));
  await pg.locator('#rdr-sh .ssp-acts [data-take]').first().click();
  await pg.waitForFunction(()=>window.__totehm_nspot&&window.__totehm_nspot().ouvert,null,{timeout:12000}).catch(()=>{});
  await pg.waitForTimeout(1500);
  const t=await pg.evaluate(()=>({n:window.__totehm_nspot(), lv:window.__totehm_lv(), ro:document.body.classList.contains('ro'), q:location.search}));
  const cp=log.rpc.find(x=>x.name==='totehm_copy_box');
  ok(cp&&cp.body.p_pseudo==='studio'&&cp.body.p_kind==='h'&&cp.body.p_key==='Deep practice',
     'TAKE : la Habit du spot se copie chez moi (avec ses répulsions) → '+JSON.stringify(cp&&cp.body));
  ok(t.n.ouvert&&t.n.lieux===1&&t.n.quand==='later'&&t.n.pt&&t.n.ptSrc==='spot'&&t.n.habit&&t.lv.mode==='mine'&&!t.ro&&!/ro=/.test(t.q)&&t.lv.vue==='d',
     'TAKE : rentré chez moi par le centre, MA prise s\'ouvre sur ce point, à venir, sa Habit choisie → '+JSON.stringify({n:t.n,mode:t.lv.mode,vue:t.lv.vue,ro:t.ro}));
  await pg.screenshot({path:OUT+'/take_this_place.png'});
  ok(!erreurs(log).length,'take this place : aucune erreur '+erreurs(log).join(' | '));await pg.context().close();
 }
}finally{await browser.close();}
