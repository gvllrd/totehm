// CLUB — le front de figher.club : Strategic and Intentional Action · Time · Place · People en grand et le voyage, puis un mot par écran, une seule Terre (moteur `tools/discover.*`
// copié). Il accueille chaque visite sans compte, puis START l'ouvre. Base simulée. LANCER : node club_discover.mjs
import {launch,page,ok} from './harness.mjs';
const browser=await launch();const origin='https://www.figher.club';
const RPC={club_spots:{ok:true,items:[],spots:[],total:0,period:'now'},space_habits:{ok:true,habits:[]},sso_epoch:0,spot_rules:{ok:true},
  club_vitrine:{ok:true,items:[{city:'Lisbon',intentions:['flow'],when:'now'},{city:'Lisbon',intentions:['love'],when:'past'}]}};
const E=pg=>pg.evaluate(()=>window.__totehm_club_discover());
try{
 for(const [nom,vp,touch,session] of [['téléphone · visiteur',{width:390,height:844},true,false],['ordinateur · membre',{width:1280,height:800},false,true]]){
  const{pg,ctx,log}=await page(browser,{dir:'club',origin,session,tables:{profiles:[{pseudo:'wahigher'}]},rpc:RPC,viewport:vp,hasTouch:touch});
  await pg.goto(origin+'/');await pg.waitForFunction(()=>window.__totehm_club?.().club.lu||window.__totehm_club_discover?.().ouvert);await pg.waitForTimeout(900);
  if(!session){
    ok((await E(pg)).ouvert&&(await E(pg)).i===0,nom+' · le Discover accueille la première visite');
    ok((await E(pg)).porte==='Connect with my TOTEHM',nom+' · sa porte est le TOTEHM');
    await pg.keyboard.press('Escape');await pg.locator('#cd').waitFor({state:'hidden'});
    await pg.reload();await pg.waitForFunction(()=>window.__totehm_club?.().radar.p0);await pg.waitForTimeout(500);
    ok(!(await E(pg)).ouvert&&await pg.locator('#club-disc').isVisible(),nom+' · la visite suivante arrive sur le Radar, START le rouvre');
    const r0=await pg.evaluate(()=>window.__totehm_club());
    ok(r0.radar.points===2&&r0.located&&!log.rpc.some(x=>x.name==='club_spots'),
       nom+' · le Radar demande la position aussi aux visiteurs, le serveur ne rend que la vitrine');
    const radar=await pg.locator('#canvas').boundingBox();
    await pg.mouse.click(radar.x+r0.radar.p0.x,radar.y+r0.radar.p0.y);await pg.waitForTimeout(700);
    ok((await E(pg)).ouvert,nom+' · le tap sur un point ouvre le Discover');
    await pg.keyboard.press('Escape');await pg.locator('#cd').waitFor({state:'hidden'});
  } else ok(!(await E(pg)).ouvert&&!log.rpc.some(x=>x.name==='club_vitrine'),nom+' · un membre n’a ni Discover imposé ni vitrine');
  await pg.click('#club-disc');await pg.waitForTimeout(700);
  await pg.waitForFunction(()=>document.querySelector('#cd .dc-h').textContent.endsWith('in your place.'));   /* le titre s'écrit lettre à lettre */
  let d=await E(pg);
  const v=await pg.evaluate(()=>{const h=document.getElementById('cd'),r=h.getBoundingClientRect();return {plein:r.width===innerWidth&&r.height===innerHeight,fond:getComputedStyle(h).backgroundColor,
    titres:[...h.querySelectorAll('.dc-s')].map(s=>[s.querySelector('.dc-h').textContent.trim(),s.querySelector('.dc-p').textContent.trim()].join(' '))};});
  ok(d.ouvert&&d.n===5&&v.plein&&v.fond==='rgb(0, 0, 0)',nom+' · cinq écrans noirs, plein écran');
  ok(v.titres.map(t=>t.slice(0,18)).join('|')==='Don’t stay in your|Strategic and Inte|Time. Now, or when|Place. Every place|People. In a good ',nom+' · ne pas rester en place, puis les quatre mots → '+v.titres.join(' / '));
  const quatre=()=>pg.locator('.cd-quatre button').evaluateAll(l=>l.map(b=>[b.textContent,b.className,+getComputedStyle(b).opacity,b.getBoundingClientRect().left>=0&&b.getBoundingClientRect().right<=innerWidth]));
  const corps=()=>pg.locator('.cd-quatre').evaluate(n=>({px:parseFloat(getComputedStyle(n).fontSize),titre:parseFloat(getComputedStyle(document.querySelector('#cd .dc-s.is-on .dc-h')).fontSize)}));
  const c0=await corps();
  ok(JSON.stringify(await quatre())===JSON.stringify(['Strategic and Intentional Action','Time','Place','People'].map(m=>[m,'',1,true]))&&c0.px>c0.titre,nom+' · les quatre mots sont le titre de l’arrivée, tous allumés, plus grands que la phrase → '+JSON.stringify(c0));
  ok(d.porte===(session?'Find my Spot':'Connect with my TOTEHM'),nom+' · la porte sous chaque écran : « '+d.porte+' »');
  await pg.waitForFunction(()=>getComputedStyle(document.getElementById('cd-cta'),'::before').clipPath.startsWith('path(evenodd,'));
  ok(await pg.locator('#cd-cta').evaluate(b=>{
    const face=getComputedStyle(b,'::before');
    return face.backgroundImage.includes('radial-gradient')&&face.boxShadow==='none'&&getComputedStyle(b).filter.includes('drop-shadow');
  }),nom+' · le bouton Discover est un papier noir perforé, sa couleur dans l’ombre');
  /* LA TERRE : une seule, du premier écran à la ronde. Elle est peinte, et elle bouge d'un écran à l'autre. */
  const peau=()=>pg.evaluate(()=>{const c=document.getElementById('cd-ciel'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,s=0;for(let i=0;i<d.length;i+=4*37)if(d[i+2]>120){n++;s=(s*31+i)|0;}return {n,s};});
  const p0=await peau();
  await pg.keyboard.press('ArrowDown');await pg.waitForTimeout(1500);
  ok(await pg.locator('#cd-box .habit .v-name').isVisible()&&await pg.locator('#cd-box .v-name').textContent()==='Run at sunrise'
    &&(await quatre()).filter(m=>m[1]==='is-on').map(m=>m[0]).join()==='Strategic and Intentional Action'&&(await quatre()).every(m=>m[3])&&(await corps()).px<c0.px,nom+' · ↓ : les mots se rangent en haut, l’Action est une box native, son mot reste allumé');
  await pg.locator('.cd-quatre button',{hasText:'Time'}).click();await pg.waitForTimeout(2300);
  const p1=await peau(), ici=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Lisbon',hour:'2-digit',minute:'2-digit'}), h=await pg.locator('.dc-o[data-o="2"] .cd-coord').textContent();
  ok((await E(pg)).i===2&&p0.n>40&&p1.n>20&&p0.s!==p1.s&&[0,6e4].some(d=>h==='Lisbon   '+ici.format(new Date(Date.now()-d))),nom+' · Time : le mot mène à la Terre d’en ce moment et à l’heure de la ville → '+h);
  await pg.keyboard.press('ArrowDown');await pg.waitForTimeout(2300);
  ok(/^\d+\.\d+° [NS] +\d+\.\d+° [EW]Afro house$/.test(await pg.locator('.dc-o[data-o="3"] .cd-coord').textContent()),nom+' · Place : un point, et ce qui y passe');
  await pg.keyboard.press('ArrowDown');await pg.waitForTimeout(1800);
  const fin=await pg.evaluate(()=>{const s=document.querySelector('#cd .dc-s.is-on'),p=s.querySelector('.dc-p').getBoundingClientRect(),c=document.getElementById('cd-cta').getBoundingClientRect();return {libre:p.bottom<c.top,tw:s.querySelectorAll('.tw').length};});
  ok((await E(pg)).i===4&&fin.libre&&fin.tw===1,nom+' · People : gratuit, avec un TOTEHM ; le mot est la pièce '+JSON.stringify(fin));
  await pg.keyboard.press('Escape');await pg.waitForTimeout(600);
  ok(await pg.evaluate(()=>!window.__totehm_club_discover().ouvert&&document.getElementById('cd').hidden),nom+' · Échap referme');
  ok(!log.errors.some(e=>e.startsWith('pageerror')),nom+' · aucune erreur');
  await ctx.close();
 }
 {
   const {pg,ctx}=await page(browser,{dir:'club',origin,session:false,rpc:RPC});
   await ctx.addInitScript(()=>{
     const geo=navigator.geolocation, lire=geo.getCurrentPosition.bind(geo);
     window.gps=0;
     geo.getCurrentPosition=(resolve,reject,options)=>{
       if(++window.gps===1) return setTimeout(()=>reject({code:1}),0);
       lire(resolve,reject,options);
     };
   });
   let reprendre;
   const moduleBloque=new Promise(resolve=>{ reprendre=resolve; });
   await pg.route('https://esm.sh/**',async route=>{
     await moduleBloque;
     await route.fallback();
   });
   await pg.goto(origin+'/',{waitUntil:'commit'});
   try {
     await pg.waitForFunction(()=>window.gps===1);
     ok(await pg.evaluate(()=>!window.__totehm_club),
       'la position est demandée avant le chargement du module du Club');
   } finally { reprendre(); }
   await pg.waitForFunction(()=>window.__totehm_club_discover?.()?.ouvert);
   await pg.keyboard.press('Escape');await pg.locator('#cd').waitFor({state:'hidden'});
   await pg.waitForFunction(()=>window.__totehm_club?.().radar.geo==='failed'&&window.__totehm_club().radar.points===2);
   const repere=pg.getByRole('img',{name:'My location'});
   ok(await pg.evaluate(()=>window.gps===1&&!window.__totehm_club().located)&&!await repere.isVisible(),
     'un refus du navigateur garde le Radar accessible avec la vitrine');
   await pg.locator('#rdr-here').click();
   await pg.waitForFunction(()=>window.__totehm_club().located);
   ok(await pg.evaluate(()=>window.gps===2),'la touche de position permet de réessayer');
   await repere.waitFor();
   ok(await repere.getAttribute('src')===await pg.locator('link[rel="icon"]').getAttribute('href'),
     'le repère de position utilise le même SVG que le favicon');
   const taille=await repere.boundingBox();
   ok(taille?.width===20&&taille.height===20&&!await pg.getByRole('heading',{name:'Figher Club',exact:true}).isVisible(),
     'le Radar affiche le repère personnel de 20 px et libère la place du titre');
   await ctx.close();
 }
}finally{await browser.close();}
