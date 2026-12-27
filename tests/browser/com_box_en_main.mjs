// 27/12/2026 — LA BOX EN MAIN (Wah : « un genre d'agrandissement de la box qui sort momentanément du TOTEHM pour être
// configurée … elle se décolle du TOTEHM pour aller se mettre bien dans la vue de l'écran, ordinateur ou téléphone »).
// Ouvrir une box la découpe du papier (elle laisse son trou), la fermer l'y remet. Elle tient dans ce que l'œil voit,
// clavier compris ; une réponse du serveur ne coupe jamais la phrase ; une couche qui passe devant la fait attendre.
// La place d'une vue vide, une box refermée vide, « Remind me on Telegram ». Tout est simulé : aucune écriture réelle.
import {launch,page,ok,USER} from './harness.mjs';
const OUT=process.argv[2]||'/tmp', origin='https://www.totehm.com', browser=await launch();
const erreurs=log=>log.errors.filter(e=>e.startsWith('pageerror'));
const HABITS=[{t:'Run the hill',is:['fight'],f:'every_morning',o:'o1'},{t:'Read at dawn',is:['focus','love'],f:'weekly'},{t:'Cold shower',is:[]},{t:'Call mum',is:['love'],f:'every_sunday'}];
const ARBRE={signed_in:true,objectives:[{id:'o1',text:'Ship it',target_at:'2027-04-04T00:00:00Z',days_left:98,habits:['Run the hill'],visions:[]}],
  repulsions:[{id:7,text:'The phone',hs:['Run the hill'],stories:[]}],stories:[],visions:[],objs:{'Run the hill':['o1']}};
const TEL={width:390,height:844}, ORDI={width:1280,height:800};
async function monter({vp=TEL,habits=HABITS,arbre=ARBRE,rpc={},telegram=true,avant,reduit=false}={}){
  let stock=structuredClone(habits);
  const p=await page(browser,{dir:'com',origin,viewport:vp,hasTouch:vp===TEL,
    tables:{profiles:[{pseudo:'wah'}],totehms:()=>[{user_id:USER.id,habits:stock,vis:'private'}]},
    rpc:{my_landing:{signed_in:true,pseudo:'wah',telegram},my_totehm:arbre,habit_spaces:{ok:true,mine:true,habits:[]},...rpc},
    network:(u,q)=>{ if(u.pathname==='/rest/v1/totehms'&&q.method()==='POST'){ stock=JSON.parse(q.postData()).habits; return {status:200,contentType:'application/json',body:'[]'}; } return null; }});
  p.pg.setDefaultTimeout(9000);
  if(reduit) await p.pg.emulateMedia({reducedMotion:'reduce'});
  if(avant) await p.pg.addInitScript(avant);
  await p.pg.goto(origin+'/totehm'); await p.pg.waitForSelector('body.member'); await p.pg.waitForTimeout(700);
  await p.pg.click('#gate-enter'); await p.pg.waitForFunction(()=>!document.body.classList.contains('gate')); await p.pg.waitForTimeout(1100);
  return {...p,stock:()=>stock};
}
const attend=(pg,ms)=>pg.waitForTimeout(ms);
const ouvrir=async(pg,i)=>{ await pg.evaluate(i=>document.querySelectorAll('#habits [data-open]')[i].click(),i); await attend(pg,800); };
const etat=pg=>pg.evaluate(()=>{ const b=document.querySelector('#habits .habit.open'), t=document.querySelector('#habits .trou'), v=document.getElementById('main-voile'), r=b&&b.getBoundingClientRect();
  return {...__totehm_main(), ouverte:!!b, dessus:!!b&&!!b.matches(':popover-open'), trou:t?Math.round(t.getBoundingClientRect().height):0, voile:getComputedStyle(v).visibility,
    x:r?r.left:0,y:r?r.top:0,l:r?r.width:0,h:r?r.height:0,droite:r?r.right:0,bas:r?r.bottom:0, doubles:document.getElementById('main-hors').children.length,
    porte:document.body.classList.contains('gate'), large:document.documentElement.scrollWidth, foyer:document.activeElement?.className||'', mots:b?.querySelector('.v-name').textContent||''}; });
const tg=pg=>pg.evaluate(()=>{ const b=document.querySelector('#habits .habit.open'), s=b.querySelector('[role=switch]');
  return {on:s?.getAttribute('aria-checked')||null, dit:[...b.querySelectorAll('.pk-say')].map(e=>e.textContent), choix:!!b.querySelector('[data-fqin]')}; });

/* ── 1 · L'aller et le retour, sur les deux écrans ── */
async function voyage(nom,vp){
  const {pg,log}=await monter({vp});
  const rangee=await pg.evaluate(()=>{const c=document.querySelectorAll('#habits [data-open]')[1].closest('.habit'),r=c.querySelector('.h-body').getBoundingClientRect(); return {h:c.offsetHeight,l:r.width,x:r.left,y:r.top,peau:getComputedStyle(c.querySelector('.h-body')).backgroundColor};});
  /* juste après le geste : elle part EXACTEMENT de sa rangée */
  const part=await pg.evaluate(()=>{ document.querySelectorAll('#habits [data-open]')[1].click(); const b=document.querySelector('#habits .habit.open'); document.getAnimations().forEach(a=>{ if(b.contains(a.effect.target)){ a.pause(); a.currentTime=0; } });
    const r=b.querySelector('.h-body').getBoundingClientRect(), d={x:r.left,y:r.top,l:r.width,h:r.height}; document.getAnimations().forEach(a=>{ if(b.contains(a.effect.target)) a.play(); }); return d; });
  ok(Math.abs(part.x-rangee.x)<1.5&&Math.abs(part.y-rangee.y)<1.5&&Math.abs(part.l-rangee.l)<1.5,nom+' · la box part de sa rangée, au pixel → '+JSON.stringify(part));
  await attend(pg,800); let s=await etat(pg);
  ok(s.en_main&&s.dessus&&s.voile==='visible'&&s.l>rangee.l*1.02&&s.trou===rangee.h,nom+' · elle vient devant, plus grande, et laisse son trou dans la liste ('+Math.round(rangee.l)+' → '+Math.round(s.l)+' px, trou '+s.trou+')');
  ok(s.x>=0&&s.y>=0&&s.droite<=vp.width&&s.bas<=vp.height&&s.large<=vp.width,nom+' · entière dans l\'écran, la page ne s\'élargit pas');
  const peau=await pg.evaluate(()=>{const b=document.querySelector('#habits .habit.open .h-body'),c=getComputedStyle(b);return {fond:c.backgroundColor||c.backgroundImage,rayon:c.borderRadius,skin:getComputedStyle(b.closest('.habit')).getPropertyValue('--skin').trim()};});
  ok(peau.rayon==='0px'&&peau.fond===rangee.peau,nom+' · la même box : rectangle franc, sa couleur → '+JSON.stringify(peau));
  /* un choix s'ouvre : elle grandit sur place et reste dans l'écran */
  await pg.evaluate(()=>document.querySelector('#habits .habit.open [data-pk^="int:"]').click()); await attend(pg,450); s=await etat(pg);
  ok(s.en_main&&s.envols===1&&s.y>=0&&s.bas<=vp.height,nom+' · ouvrir les intentions ne la fait pas repartir, elle tient dans l\'écran');
  const vie=s.vie; await pg.evaluate(()=>document.querySelector('#habits .habit.open [data-int*="express"]').click()); await attend(pg,300);
  ok(await pg.evaluate(()=>document.querySelectorAll('#main-halo i').length)===3&&(await etat(pg)).vie>=vie,nom+' · sa lumière prend la couleur de chaque intention choisie');
  /* Échap la remet, le TOTEHM reste ouvert ; le geste suivant le replie */
  await pg.keyboard.press('Escape'); await attend(pg,650); s=await etat(pg);
  ok(!s.ouverte&&!s.en_main&&!s.porte&&s.doubles===0&&s.trou===0&&s.voile==='hidden'&&s.retours===1,nom+' · Échap la remet dans son trou, rien ne traîne derrière → '+JSON.stringify({retours:s.retours,doubles:s.doubles,voile:s.voile}));
  ok(await pg.evaluate(()=>document.activeElement?.closest('.habit')?.querySelector('.v-name')?.textContent)==='Read at dawn',nom+' · au clavier, on retrouve sa rangée');
  /* un tap à côté la referme aussi */
  await ouvrir(pg,0); await pg.mouse.click(4,vp.height-6); await attend(pg,650); s=await etat(pg);
  ok(!s.ouverte&&!s.porte,nom+' · un tap à côté la referme, sans replier le TOTEHM');
  await pg.keyboard.press('Escape'); await pg.waitForFunction(()=>document.body.classList.contains('gate')).catch(()=>{});
  ok((await etat(pg)).porte,nom+' · le geste suivant replie le TOTEHM');
  ok(!erreurs(log).length,nom+' · aucune erreur '+erreurs(log).join(' | ')); await pg.screenshot({path:OUT+'/box-'+vp.width+'.png'}); await pg.context().close();
}
/* ── 2 · Écrire : le serveur répond pendant la phrase, le clavier monte ── */
async function ecrire(){
  const {pg,log}=await monter({rpc:{repulsion_create:()=>new Promise(r=>setTimeout(()=>r(41),700))}});
  await pg.keyboard.press('ArrowDown'); await attend(pg,700); await pg.click('#box-add'); await attend(pg,250);
  await pg.keyboard.type('Scrolling at night'); await pg.keyboard.press('Home'); await attend(pg,900); await pg.keyboard.type('No '); await attend(pg,200);
  const s=await etat(pg);
  ok(s.en_main&&s.mots==='No Scrolling at night'&&/v-name/.test(s.foyer)&&s.envols===1,'l\'identifiant du serveur arrive en pleine phrase : ni le curseur ni les mots ne bougent → « '+s.mots+' »');
  await pg.evaluate(()=>{ Object.defineProperty(visualViewport,'height',{configurable:true,get:()=>430}); visualViewport.dispatchEvent(new Event('resize')); }); await attend(pg,450);
  const c=await etat(pg); ok(c.y>=0&&c.bas<=430,'clavier ouvert (430 px visibles) : la box tient entière au-dessus → '+Math.round(c.y)+'–'+Math.round(c.bas));
  await pg.evaluate(()=>{ delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize')); });
  ok(!erreurs(log).length,'écrire : aucune erreur '+erreurs(log).join(' | ')); await pg.context().close();
}
/* ── 3 · Une vue vide : la place de la première box, et une box refermée vide n'a pas existé ── */
async function place(){
  const vide={signed_in:true,objectives:[],repulsions:[],stories:[],visions:[],objs:{}};
  const {pg,log,stock}=await monter({habits:[],arbre:vide,rpc:{repulsion_create:41,repulsion_retire:{ok:true}}});
  const voit=()=>pg.evaluate(()=>({place:document.querySelector('#habits .place')?.textContent||'',boxes:document.querySelectorAll('#habits .habit').length}));
  let v=await voit(); ok(v.place==='What I do · how often'&&!v.boxes,'une vue vide montre la place de la première box et sa question → '+JSON.stringify(v));
  await pg.click('#habits .place'); await attend(pg,800); let s=await etat(pg);
  ok(s.en_main&&/v-name/.test(s.foyer)&&s.trou>60,'on la touche : la box en sort, le curseur y est déjà');
  await pg.keyboard.press('Escape'); await attend(pg,1500); v=await voit();
  ok(v.place&&!v.boxes&&stock().length===0,'refermée sans un mot, elle n\'a pas existé, ni ici ni sur le serveur');
  await pg.click('#habits .place'); await attend(pg,700); await pg.keyboard.type('Write three pages'); await pg.keyboard.press('Enter'); await attend(pg,500);
  ok(await pg.evaluate(()=>!!document.querySelector('#habits .habit.open .ints')),'Entrée : les mots posés, la box tend les sept intentions');
  await pg.keyboard.press('Escape'); await attend(pg,1500); v=await voit();
  ok(v.boxes===1&&!v.place&&stock()[0]?.t==='Write three pages','avec un mot, elle reste → '+JSON.stringify(stock().map(x=>x.t)));
  await pg.keyboard.press('ArrowDown'); await attend(pg,700); await pg.click('#habits .place'); await attend(pg,800); await pg.keyboard.press('Escape'); await attend(pg,600);
  ok((await voit()).place==='What I do instead'&&log.rpc.some(r=>r.name==='repulsion_retire'&&r.body.p_id===41),'une répulsion refermée vide est retirée de la base aussi');
  ok(!erreurs(log).length,'vue vide : aucune erreur '+erreurs(log).join(' | ')); await pg.context().close();
}
/* ── 4 · Une couche passe devant ; mouvement réduit ; navigateur sans `popover` ── */
async function couches(){
  const {pg,log}=await monter(); await ouvrir(pg,0);
  await pg.evaluate(()=>document.body.classList.add('is-xo')); await attend(pg,500); let s=await etat(pg);
  ok(s.ouverte&&s.cachee&&!s.dessus&&s.voile==='hidden','une visionneuse passe devant : la box attend dessous, ouverte');
  await pg.evaluate(()=>document.body.classList.remove('is-xo')); await attend(pg,350); s=await etat(pg);
  ok(s.en_main&&s.dessus&&s.voile==='visible'&&s.envols===1,'elle s\'en va : la box est là, sans reprendre son envol');
  await pg.evaluate(()=>{ window.__a=0; const f=e=>{ if(e.target.closest('#habits .habit.open')) window.__a++; }; document.addEventListener('focusin',f); }); for(let i=0;i<30;i++) await pg.keyboard.press('Tab');
  ok(await pg.evaluate(()=>window.__a>=30&&!!document.activeElement.closest('#habits .habit.open')),'Tab tourne dans la box');
  /* le TOTEHM se replie avec une box en main (un geste venu d'ailleurs) : elle attend, et on la retrouve en le rouvrant */
  await pg.evaluate(()=>document.getElementById('fold-x').click()); await pg.waitForFunction(()=>document.body.classList.contains('gate')); await attend(pg,900); s=await etat(pg);
  ok(s.porte&&!s.dessus&&s.voile==='hidden','le TOTEHM se replie : la box attend dedans, rien ne reste devant l\'accueil');
  await pg.click('#gate-enter'); await pg.waitForFunction(()=>!document.body.classList.contains('gate')); await attend(pg,1500); s=await etat(pg);
  ok(s.en_main&&s.dessus&&s.mots==='Run the hill'&&s.trou>0,'on le rouvre : la box qu\'on configurait revient en main');
  /* « précédent » : la box d'abord, le TOTEHM ensuite, jamais le site */
  const recule=async()=>{ await pg.goBack({timeout:4000}).catch(()=>{}); await attend(pg,1300); return etat(pg); };
  s=await recule(); ok(!s.ouverte&&!s.porte&&new URL(pg.url()).pathname==='/totehm','« précédent » remet la box, le TOTEHM reste déployé');
  s=await recule(); ok(s.porte&&new URL(pg.url()).pathname==='/totehm','« précédent » encore : le TOTEHM se replie, on reste sur le site');
  ok(!erreurs(log).length,'couches : aucune erreur '+erreurs(log).join(' | ')); await pg.context().close();
  const r=await monter({reduit:true}); await ouvrir(r.pg,1); s=await etat(r.pg); await r.pg.keyboard.press('Escape'); await attend(r.pg,60); const f=await etat(r.pg);
  ok(s.en_main&&!f.ouverte&&f.doubles===0,'mouvement réduit : elle est là, elle s\'en va, sans vol'); await r.pg.context().close();
  const o=await monter({avant:()=>{ delete HTMLElement.prototype.showPopover; }}); await ouvrir(o.pg,1); s=await etat(o.pg);
  const liste=await o.pg.evaluate(()=>getComputedStyle(document.querySelector('#habits .habit.open')).position!=='fixed'&&!!document.querySelector('#habits .habit.open .v-name[contenteditable]'));
  ok(!s.api&&s.ouverte&&!s.en_main&&s.trou===0&&liste&&!erreurs(o.log).length,'sans l\'API popover : la box s\'ouvre à sa place, dans la liste, et s\'écrit'); await o.pg.context().close();
}
/* ── 5 · « Remind me on Telegram » ── */
async function rappel(){
  const {pg,log,stock}=await monter(); await ouvrir(pg,0); let t=await tg(pg);
  ok(t.on==='true'&&t.dit.join()==='TotehmBot asks: every morning','lié, un Time Frequency, un objectif daté : le rappel est allumé → '+JSON.stringify(t.dit));
  await pg.click('#habits .habit.open [role=switch]'); await attend(pg,1100); t=await tg(pg);
  ok(t.on==='false'&&t.dit.join()==='TotehmBot stays quiet'&&stock()[0].tg===false&&stock()[0].t==='Run the hill'&&stock().slice(1).every(x=>!('tg' in x)),'un tap l\'éteint : `tg:false` part dans SA box, dans aucune autre');
  await pg.reload(); await pg.waitForSelector('body.member'); await attend(pg,700); await pg.click('#gate-enter'); await pg.waitForFunction(()=>!document.body.classList.contains('gate')); await attend(pg,1100);
  await ouvrir(pg,0); ok((await tg(pg)).on==='false','le réglage revient du serveur');
  await pg.click('#habits .habit.open [role=switch]'); await attend(pg,1100); ok((await tg(pg)).on==='true'&&!('tg' in stock()[0]),'rallumé, la box ne porte plus rien');
  await pg.keyboard.press('Escape'); await attend(pg,600); await ouvrir(pg,3); t=await tg(pg);
  ok(t.on==='true'&&t.dit[1]==='Give it a dated objective to start','sans objectif daté, la box dit ce qui manque → '+t.dit.join(' · '));
  await pg.keyboard.press('Escape'); await attend(pg,600); await ouvrir(pg,2); t=await tg(pg);
  ok(t.on==='false'&&!t.dit.length,'sans Time Frequency : éteint, et rien n\'est promis');
  await pg.click('#habits .habit.open [role=switch]'); await attend(pg,500); ok((await tg(pg)).choix,'le toucher ouvre « how often »');
  ok(!log.rpc.some(r=>/new_bot_link_code|tracking_settings_set/.test(r.name))&&!erreurs(log).length,'rien d\'autre n\'est écrit '+erreurs(log).join(' | ')); await pg.context().close();
  const x=await monter({telegram:false,rpc:{new_bot_link_code:'CODE1234',tracking_setup_timezone:{ok:true}}}); await ouvrir(x.pg,0); t=await tg(x.pg);
  ok(t.on==='false'&&t.dit[1]==='Connect Telegram to start','Telegram pas lié : éteint, et la box le dit');
  await x.pg.click('#habits .habit.open [role=switch]'); await x.pg.waitForFunction(()=>/Press Start/.test(document.getElementById('dit').textContent)).catch(()=>{});
  ok(x.log.rpc.some(r=>r.name==='new_bot_link_code')&&await x.pg.evaluate(()=>{const d=document.getElementById('dit'),r=d.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return d.matches(':popover-open')&&(e===d||d.contains(e)||getComputedStyle(d).pointerEvents==='none');}),'le toucher ouvre la liaison, et la consigne se lit au-dessus de la box'); await x.pg.context().close();
}
try{ await Promise.all([voyage('téléphone',TEL).then(couches),voyage('ordinateur',ORDI).then(ecrire),place().then(rappel)]); }
finally{ await browser.close(); }
