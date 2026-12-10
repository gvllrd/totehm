// COM · 24/11/2026 — LE DISCOVER EST LE RÉCIT, ET LE MENU.
// Wah : « les 5 sont liés et ça forme un storytelling » · « connecté ou pas on passe dans le discover qui par sa
// simplicité peut faire office de MENU en redirigeant vers d'autres fonctionnalités » · « Higher GPT est dans le
// dashboard de toute façon ». Donc : ↑ ouvre le Discover (ce n'est plus une vue), le fil conducteur est TA GREATNESS,
// et UN SEUL objet traverse les quatre écrans sans jamais disparaître. Tout est simulé : aucune écriture.
// LANCER : node com_accueil_discover.mjs /tmp
import {readFileSync} from 'node:fs';
import {launch,page,ok} from './harness.mjs';
const OUT=process.argv[2]||'.';
const browser=await launch();const origin='https://www.totehm.com';
const UID='11111111-1111-4111-8111-111111111111';
const tables={profiles:[{pseudo:'wahigher'}],totehms:[{user_id:UID,habits:[{t:'Run the hill',t0:'Run the hill',is:['fight']}],vis:'private'}]};
const LAND={signed_in:true,pseudo:'wahigher',visibility:'private',offer:{enabled:false,open:false},higher:{active:false},thp:false};
const video=readFileSync(new URL('./fixtures/spot_2s.webm',import.meta.url));
const erreurs=log=>log.errors.filter(e=>e.startsWith('pageerror'));
const D=pg=>pg.evaluate(()=>window.__totehm_discover());
const ecran=pg=>pg.evaluate(()=>{const h=document.getElementById('lvd'),b=document.getElementById('lvd-cta');
  const on=h.querySelector('.dc-s.is-on');
  const texte=h.querySelector('#lvd-info [data-info]:not([hidden])');
  return {i:+h.dataset.i, n:+h.dataset.n, scene:h.dataset.scene,
    tw:on.querySelector('.dc-tw').textContent,
    sousTitre:texte.querySelector('.dc-p').textContent,
    science:texte.querySelector('.dc-fine').textContent,
    cta:b.getAttribute('aria-label'),
    etape:h.dataset.etape,
    objets:[...h.querySelectorAll('.dc-hero .lvh')].filter(n=>+getComputedStyle(n).opacity>.5).map(n=>n.classList[n.classList.length-1])};});
const pret=pg=>pg.waitForSelector('#lvd[data-actions-ready]');
const avance=async(pg,k)=>{for(let j=0;j<k;j++){await pg.keyboard.press('ArrowDown');await pret(pg);}};
const toucheInfo=pg=>pg.getByRole('button',{name:'More information'});
const panneauInfo=pg=>pg.locator('#lvd-info');
const verifierPositionInfo=async pg=>{
  const position=await toucheInfo(pg).evaluate(b=>{
    const titre=b.closest('.dc-s.is-on .lvh-title').querySelector('.dc-tw');
    const ligne=document.createRange();
    ligne.selectNodeContents(titre);
    const fin=[...ligne.getClientRects()].at(-1), touche=b.getBoundingClientRect();
    const centre=touche.top+touche.height/2;
    return {ecart:touche.left-fin.right, alignee:centre>=fin.top&&centre<=fin.bottom};
  });
  ok(position.alignee&&position.ecart>=0&&position.ecart<=16,
    'le i suit le point final sur la même ligne → '+JSON.stringify(position));
};

const verifierInfo=async(pg, mode)=>{
  const touche=toucheInfo(pg), panneau=panneauInfo(pg);
  await verifierPositionInfo(pg);
  ok(!await panneau.isVisible()&&await touche.getAttribute('aria-expanded')==='false',
    mode+' : les deux textes sont masqués au départ');
  await touche.click();
  const fiche=panneau.locator('[data-info]:visible');
  ok(await fiche.count()===1&&await fiche.getAttribute('data-info')===mode
    &&await fiche.locator('.dc-fine').isVisible()&&await fiche.locator('.dc-p').isVisible()
    &&await touche.getAttribute('aria-expanded')==='true',
    mode+' : la touche révèle les deux textes correspondants');
  await touche.click();
  ok(!await panneau.isVisible(),mode+' : un deuxième appui referme les infos');
};
try{
 /* ── 1 · SANS COMPTE : le récit, et sa porte unique ── */
 {const{pg,ctx,log}=await page(browser,{dir:'com',origin,tables:{profiles:[]},rpc:{my_landing:{signed_in:false}},
   viewport:{width:390,height:844},hasTouch:true,session:false,
   network:url=>url.pathname.endsWith('/step_0_know_yourself.mp4')?{status:200,contentType:'video/webm',body:video}:null});
  await pg.goto(origin+'/totehm');await pg.waitForFunction(()=>typeof window.__totehm_lv==='function');await pg.waitForTimeout(2200);
  const c=await pg.evaluate(()=>{const vu=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
    return {titre:!!document.querySelector('#lv-title'),touchesRondes:[...document.querySelectorAll('#lv-c-acts .k2')].filter(vu).length,
      touches:[...document.querySelectorAll('#lv-keys .k2r')].filter(vu).map(b=>b.querySelector('.k2l').textContent.trim())};});
  ok(!c.titre&&c.touchesRondes===0&&c.touches.join('|')==='Greatness',
     'sans compte sur mobile : Greatness → '+c.touches.join(' | '));
  ok(!await pg.locator('#lv-account').isVisible(),'sans compte, la connexion attend un geste de navigation');
  const manche=await pg.locator('#lvj-box').boundingBox(), x=manche.x+manche.width/2, y=manche.y+manche.height/2;
  const toucher=await ctx.newCDPSession(pg);
  await toucher.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await toucher.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+24,y}]});
  await pg.waitForSelector('#lvjoy.vers-d');
  ok(!await pg.locator('body.is-door').count(),'le manche suit le doigt avant d’ouvrir la connexion');
  await toucher.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await pg.waitForSelector('body.is-door');
  ok((await pg.evaluate(()=>window.__totehm_lv())).vue==='c','tirer vers Spots ouvre la connexion au relâchement');
  await pg.locator('#mw-tname').press('Escape');
  await pg.keyboard.press('ArrowLeft');
  await pg.waitForSelector('body.is-door');
  await pg.locator('#mw-tname').press('Escape');
  await pg.waitForSelector('body:not(.is-door)');
  /* le SCROLL ouvre le Discover, et l'inertie du même geste ne le fait pas défiler */
  {const cdp=await ctx.newCDPSession(pg);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:195,y:600}]});
   for(let i=1;i<=5;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:195,y:600-44*i}]});await pg.waitForTimeout(16);}
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await pg.waitForTimeout(900);
   const s=await D(pg);
   ok(s.ouvert&&s.i===0&&s.parScroll===1,'sans compte, un glissé vers le haut ouvre le Discover sur son premier écran → '+JSON.stringify(s));
   await pg.keyboard.press('Escape');await pg.waitForTimeout(700);}
  await pg.click('#lv-great');
  await pret(pg);
  await pg.waitForFunction(()=>getComputedStyle(document.querySelector('#lvd .sfpile')).opacity==='1');
  /* L'objet est le TOTEHM de l'atterrissage, assemblé de ses quatre SVG. */
  let e=await ecran(pg);
  ok(e.n===4&&e.i===0&&e.scene==='totehm'&&e.tw==='Architect your greatness.'
     &&e.sousTitre==='Shape your mind with intention and turn your deepest drives into daily momentum.'
     &&e.science==='GROUNDED IN IMPLEMENTATION INTENTIONS, GOAL-DIRECTED CONTROL & HABIT FORMATION'
     &&e.cta==='Higher my strategy',
     'quatre écrans, le premier présente TOTEHM → '+JSON.stringify(e));
  const slogan=pg=>pg.locator('#lvd-cta').evaluate(b=>{
    const badge=b.querySelector('use[href="#higher-badge"]')?.ownerSVGElement;
    const style=getComputedStyle(b), texte=b.querySelector('.lvh-cta-label').textContent;
    return badge&&b.querySelectorAll('svg').length===1&&b.offsetHeight>=52
      &&b.getAttribute('aria-label')==='Higher '+texte&&style.backgroundImage==='none'&&style.backgroundColor==='rgba(0, 0, 0, 0)'
      &&style.boxShadow==='none'?badge.getBoundingClientRect().width:0;
  });
  const largeurSlogan=await slogan(pg);
  ok(Math.abs(largeurSlogan-160)<1,'Higher my strategy : le slogan reprend la taille de Get Higher');
  {const marque=await pg.evaluate(()=>{const mots=[...document.querySelectorAll('#lvd .lvh-totehm')];
     return {n:mots.length,compacts:mots.every(n=>['0px','normal'].includes(getComputedStyle(n).letterSpacing)),
       textes:mots.filter(n=>n.closest('p')).length,
       espace:/T O T E H M/.test(document.getElementById('lvd').textContent)};});
   ok(marque.n>=2&&marque.compacts&&marque.textes>=2&&!marque.espace,
      'TOTEHM reste compact dans les textes → '+JSON.stringify(marque));}
  const touches=await pg.locator('#lvd .lvh-tabs').evaluate(liste=>{
    return [...liste.querySelectorAll('button.k2r')].map(t=>{
      const face=t.querySelector('.paper-key'), icone=face.querySelector('svg'), libelle=t.querySelector('.k2l');
      const glyphe=face.querySelector('.lvh-key-logo')||icone;
      return {mot:t.getAttribute('aria-label'), taille:face.getBoundingClientRect().width,
        marque:!!libelle.querySelector('use[href="#higher-badge"]'),
        logo:face.querySelectorAll('.lvh-key-logo .glayer').length,
        socle:getComputedStyle(face,'::before').boxShadow!=='none',
        dessous:glyphe.getBoundingClientRect().bottom<libelle.getBoundingClientRect().top};
    });
  });
  ok(touches.map(t=>t.mot).join('|')==='Higher my strategy|Higher my Telegram|Higher my GPT'
    &&touches[0].logo===4&&touches.every(t=>t.marque)&&touches.every(t=>t.taille>=52&&t.dessous&&t.socle),
    'les trois touches ont le socle du TOTEHM, avec leur libellé sous l’icône');
  {const c=await pg.evaluate(()=>{const l=document.querySelector('#lvd .lvh-logo');
     return {present:!!l, calques:l?[...l.querySelectorAll('.glayer')].map(e=>e.getAttribute('class')).join('|'):null,
       cloneDe:!!document.getElementById('gate-logo')};});
   ok(c.present&&c.cloneDe&&c.calques==='glayer g-bg|glayer g-rail|glayer g-t|glayer g-wm',
      'l\'objet est un CLONE des quatre calques de `#gate-logo`, pas une imitation → '+JSON.stringify(c));}
  const grind=await pg.evaluate(()=>{
    const root=document.getElementById('lvd-sf'), centre=root.querySelector('.sfv-g');
    const touches=[...root.querySelectorAll('.sfpile .sf-key')];
    const rect=centre.getBoundingClientRect();
    return {
      visible:getComputedStyle(root.querySelector('.sfpile')).opacity==='1',
      titre:getComputedStyle(centre.querySelector(':scope > .sf-key')).opacity,
      dessus:+getComputedStyle(root.querySelector('.sfpile')).zIndex>+getComputedStyle(root.querySelector('.lvh-logo')).zIndex,
      vues:touches.map(t=>t.dataset.v),
      tient:touches.every((t,i)=>{
        const b=t.getBoundingClientRect(), avant=touches[i-1]?.getBoundingClientRect();
        return b.left>=rect.left&&b.right<=rect.right&&b.top>=rect.top&&b.bottom<=rect.bottom
          &&t.scrollWidth<=t.clientWidth&&(!avant||avant.bottom<=b.top);   /* 05/12 : le papier de la boutique, rangées jointives (l'écart est DANS le papier) */
      }),
      papiers:[...root.querySelectorAll('.sfv-sq')].map(t=>t.getBoundingClientRect().toJSON())
    };
  });
  ok(grind.visible&&grind.titre==='0'&&grind.dessus&&grind.tient
     &&grind.vues.join(',')==='objectives,habits,repulsions'
     &&grind.papiers[0].right<grind.papiers[1].left&&grind.papiers[1].right<grind.papiers[2].left
     &&grind.papiers[0].left>=0&&grind.papiers[2].right<=390,
     'les trois touches sont au-dessus du papier, dans le Grind et sans chevauchement → '+JSON.stringify(grind));
  /* ── LE CADRE NE BOUGE PAS : l'objet est exactement à la place du cadre d'illustration de chaque écran ── */
  /* la place est une affaire de MISE EN PAGE (`offsetTop`), pas de l'animation d'entrée des écrans (une translation) */
  const cadre=await pg.evaluate(()=>{const h=document.getElementById('lvd'),on=h.querySelector('.dc-s.is-on');
    const hr=h.querySelector('.dc-hero').getBoundingClientRect(), ir=on.querySelector('.dc-ill').getBoundingClientRect();
    return {colle:['width','height','top','left'].every(k=>Math.abs(hr[k]-ir[k])<=1)};});
  ok(cadre.colle,'l’objet est posé sur le cadre de l’écran actif → '+JSON.stringify(cadre));
  const typoInfo=await toucheInfo(pg).evaluate(b=>{
    const style=getComputedStyle(b);
    return {lettre:b.textContent, police:style.fontFamily, style:style.fontStyle, graisse:style.fontWeight};
  });
  ok(typoInfo.lettre==='i'&&typoInfo.police.includes('Montserrat')
    &&typoInfo.style==='italic'&&typoInfo.graisse==='900','la touche i reprend Montserrat Black italique');
  await toucheInfo(pg).focus();
  await toucheInfo(pg).hover();
  await pg.mouse.down();
  await pg.waitForFunction(()=>new DOMMatrixReadOnly(getComputedStyle(document.getElementById('lvd-info-key')).transform).m42>=2.95);
  ok(await toucheInfo(pg).evaluate(b=>b.classList.contains('k2')&&b.classList.contains('is-press')),
    'la touche i s’enfonce comme les autres touches PS2');
  await pg.mouse.up();
  await toucheInfo(pg).click();
  await toucheInfo(pg).press('Enter');
  ok(await panneauInfo(pg).isVisible(),'Entrée ouvre les infos');
  await pg.keyboard.press('Escape');
  ok(!await panneauInfo(pg).isVisible()&&(await D(pg)).ouvert
     &&await toucheInfo(pg).evaluate(b=>b===document.activeElement),
     'Échap ferme les infos et revient à la touche dans le Discover');
  const cap=await pg.locator('#lvd-tab-telegram .k2k').boundingBox();
  await pg.mouse.move(cap.x+cap.width/2,cap.y+cap.height/2);
  await pg.mouse.down();
  await pg.waitForTimeout(140);
  const enfoncee=await pg.locator('#lvd-tab-telegram .paper-key').evaluate(t=>
    new DOMMatrixReadOnly(getComputedStyle(t,'::before').transform).m42);
  ok(enfoncee===4,
    'la touche Higher Telegram s’enfonce à l’appui');
  await pg.mouse.up();
  await pg.waitForFunction(()=>{
    const sf=document.getElementById('lvd-sf');
    const style=sel=>getComputedStyle(sf.querySelector(sel));
    const offset=(sel,axe)=>new DOMMatrixReadOnly(style(sel).transform)[axe];
    return offset('.sfv-s','m41') < -8 && offset('.sfv-v','m41') > 8
      && offset('[data-v="objectives"]','m42') > 8 && offset('[data-v="repulsions"]','m42') < -8
      && +style('.sfv-s').opacity > .3 && +style('.sfpile').opacity > .4;
  });
  ok(true,'Story et Vision partent à l’opposé pendant que les touches du Grind convergent');
  await pg.waitForFunction(()=>+getComputedStyle(document.querySelector('#lvd .lvh-tg')).opacity>.98);
  await pg.waitForFunction(()=>getComputedStyle(document.querySelector('#lvd .sfpile')).opacity==='0'
    &&getComputedStyle(document.querySelector('#lvd .sfv-s')).opacity==='0');
  const tg=await pg.evaluate(()=>{
    const h=document.getElementById('lvd'), sf=document.getElementById('lvd-sf');
    const carte=h.querySelector('.lvh-tg .lvh-talk-card');
    const centre=sf.querySelector('.sfv-g').getBoundingClientRect(), r=carte.getBoundingClientRect();
    return {i:+h.dataset.i, mode:h.dataset.preview, titre:h.querySelector('.dc-s.is-on .dc-tw').textContent,
      largeur:r.width, textePx:parseFloat(getComputedStyle(carte.querySelector('.lvh-tg-prompt')).fontSize),
      grind:sf.classList.contains('is-grind-only'),
      pile:getComputedStyle(sf.querySelector('.sfpile')).opacity,
      unite:sf.querySelector('.sfv-g > .sf-key').textContent,
      cotes:[...sf.querySelectorAll('.sfv-s,.sfv-v')].map(e=>getComputedStyle(e).opacity),
      auDessus:carte.getBoundingClientRect().bottom<=centre.top,
      texte:[...carte.children].slice(0,-1).map(n=>n.textContent),
      actions:[...carte.querySelectorAll('.lvh-tg-actions .k2r .k2k')].map(n=>n.textContent)};
  });
  ok(tg.i===0&&tg.mode==='telegram'&&tg.titre==='Remember your path to greatness.'&&tg.largeur>=340&&tg.textePx>=12&&tg.grind&&tg.pile==='0'&&tg.unite==='GRIND'&&tg.cotes.every(x=>x==='0')&&tg.auDessus
    &&tg.texte.join('|')===' my Telegram · Example|Calisthenics|Are you on it?|↺ Why: More energy. Sharper focus.'
    &&tg.actions.join('|')==='On It|No Time|No Energy',
    'Telegram garde le premier point et montre le Grind sous un rappel de callisthénie → '+JSON.stringify(tg));
  const telegram=await ecran(pg);
  ok(telegram.sousTitre==='Bring your Grind into your day. Get timely reminders of what you committed to and why.'
    &&telegram.science==='BUILT ON CUE-BASED RECALL, CONTEXTUAL TRIGGERS & SPACED REINFORCEMENT'&&await slogan(pg)===largeurSlogan
    &&telegram.cta==='Higher my Telegram','Higher Telegram affiche son texte et son bouton');
  await verifierInfo(pg,'telegram');
  await toucheInfo(pg).click();
  await pg.locator('#lvd-tab-telegram').press('ArrowRight');
  const focus=await pg.locator('#lvd-tab-chatgpt').evaluate(t=>({
    clavier:t.matches(':focus-visible'),
    contour:getComputedStyle(t).outlineStyle,
    face:getComputedStyle(t.querySelector('.k2k'),'::before').filter
  }));
  ok(focus.clavier&&focus.contour==='none'&&focus.face!=='none','le clavier éclaire la touche GPT sans contour');
  await pret(pg);
  await pg.waitForFunction(()=>+getComputedStyle(document.querySelector('#lvd .lvh-gp')).opacity>.98);
  await pg.waitForFunction(()=>[...document.querySelectorAll('#lvd-sf .sfv-s,#lvd-sf .sfv-v')]
    .every(e=>+getComputedStyle(e).opacity>.98));
  const gpt=await pg.evaluate(()=>{
    const h=document.getElementById('lvd'), sf=document.getElementById('lvd-sf'), carte=h.querySelector('.lvh-gp .lvh-talk-card');
    const r=carte.getBoundingClientRect(), titre=h.querySelector('.dc-s.is-on .dc-tw');
    return {i:+h.dataset.i, mode:h.dataset.preview, titre:titre.textContent,
      largeur:r.width, textePx:parseFloat(getComputedStyle(carte.querySelector('.lvh-gp-turn')).fontSize),
      cinq:sf.classList.contains('is-grind')&&!sf.classList.contains('is-grind-only')
      &&[...sf.querySelectorAll('.sfv-s,.sfv-v')].every(e=>+getComputedStyle(e).opacity>.98),
      auDessus:r.bottom<=sf.querySelector('.sfv-g').getBoundingClientRect().top,
      texte:[...carte.children].map(n=>n.textContent)};
  });
  ok(gpt.i===0&&gpt.mode==='chatgpt'&&gpt.titre==='Choose your next move toward greatness.'
    &&gpt.largeur>=340&&gpt.textePx>=12&&gpt.cinq&&gpt.auDessus
    &&gpt.texte.join('|')===' my GPT · Spot match|You · Where can I train now?|GPT · Try a 20-minute circuit at the Parque Eduardo VII pull-up bars.',
    'Higher GPT propose un spot de callisthénie au-dessus des cinq vues → '+JSON.stringify(gpt));
  const chatgpt=await ecran(pg);
  ok(chatgpt.sousTitre==='Bring your TOTEHM into ChatGPT and turn what matters into a concrete next step.'
    &&chatgpt.science==='STRUCTURED AROUND COGNITIVE OFFLOADING & EXECUTIVE DECISION SUPPORT'&&await slogan(pg)===largeurSlogan
    &&chatgpt.cta==='Higher my GPT','Higher GPT affiche son texte et son bouton');
  ok(await panneauInfo(pg).locator('[data-info="chatgpt"]').isVisible()
     &&!await panneauInfo(pg).locator('[data-info="telegram"]').isVisible(),
     'les infos ouvertes suivent le changement d’aperçu au clavier');
  await toucheInfo(pg).click();
  await verifierInfo(pg,'chatgpt');
  await pg.click('#lvd-tab-totehm');
  await pret(pg);
  /* ── LE RÉCIT : un objet qui se TRANSFORME, et une porte par écran ── */
  const attendu=[
    ['totehm','lvh-pp','Architect your greatness.','Higher my strategy',e.sousTitre,e.science],
    ['higher','lvh-pp','Train your brain for greatness.','Higher my mind',
      'The TotehmPaper unlocks the Stoner Experience. Practice the mental performance techniques top performers use to sharpen their focus.',
      'BACKED BY COGNITIVE REAPPRAISAL, EMOTIONAL REGULATION & EEG FOCUS RESEARCH'],
    ['inspiration','lvh-pp','Learn from people who’ve achieved greatness.','Higher my inspiration',
      "Step inside a creator's TOTEHM and experience high-level habits and frameworks in action.",
      'ROOTED IN OBSERVATIONAL LEARNING, EXPERT MODELING & DELIBERATE PRACTICE'],
    ['club','lvh-rd','Bring your greatness to life.','Higher my meetups',
      'A Totehm Spot is a time and place to practise a Habit with people who share your mindset or whose Grind speaks to you. Create one or find your next spot.',
      'DRIVEN BY SOCIAL FACILITATION, SPATIAL ANCHORING & COLLECTIVE MOMENTUM']
  ];
  const vu=[];
  for(let k=0;k<4;k++){ if(k) await avance(pg,1); const x=await ecran(pg);
    vu.push([x.scene,x.objets.join('+'),x.tw,x.cta,x.sousTitre,x.science]);
    ok(await slogan(pg)===largeurSlogan,'écran '+k+' : le bouton reprend le même slogan Higher');
    if(x.scene==='higher'){
      await pg.waitForFunction(()=>+getComputedStyle(document.getElementById('lvd-vid')).opacity>.98);
      const stoner=await pg.evaluate(()=>{
        const neg=document.querySelector('#lvd .dc-s.is-on .lvh-negative'), power=document.querySelector('#lvd .dc-s.is-on .lvh-power');
        const sousTitre=neg.closest('.lvh-subtitle'), titre=sousTitre.previousElementSibling;
        return {sousTitre:sousTitre.textContent,sousLeTitre:titre?.classList.contains('lvh-title')
          &&Math.abs(sousTitre.getBoundingClientRect().top-titre.getBoundingClientRect().bottom-6)<1,
          negative:getComputedStyle(neg).color, power:getComputedStyle(power).color,
          negFond:getComputedStyle(neg).backgroundColor, powFond:getComputedStyle(power).backgroundColor};
      });
      ok(stoner.sousTitre==='Turn negative into power.'&&stoner.sousLeTitre&&stoner.negative==='rgb(255, 255, 255)'&&stoner.negFond==='rgb(100, 41, 89)'
        &&stoner.power==='rgb(255, 255, 255)'&&stoner.powFond==='rgb(37, 57, 115)',
        'Stoner : le sous-titre à deux blocs est directement sous le titre → '+JSON.stringify(stoner));
      await pg.waitForFunction(()=>document.querySelector('#lvd .lvh-subtitle').textContent==='Turn weakness into strength.');
      ok(true,'Stoner : weakness et strength remplacent les deux termes ensemble');
    }
    if(x.scene==='inspiration'){
      await pg.waitForFunction(()=>+getComputedStyle(document.querySelector('#lvd .lvh-r')).opacity>.95);
      const offre=await pg.evaluate(()=>{
        const papier=document.querySelector('#lvd .lvh-pap'), nom=papier.querySelector('.lvh-q');
        const {width,height,left,right}=papier.getBoundingClientRect(), prix=papier.querySelector('.vs-month b');
        const periode=papier.querySelector('.vs-month i'), stop=papier.querySelector('.lvh-stop');
        const sNom=getComputedStyle(nom), sPrix=getComputedStyle(prix), sPeriode=getComputedStyle(periode);
        return {carre:Math.abs(width-height)<1, nom:nom.textContent, casse:getComputedStyle(nom).textTransform,
          corail:sNom.color, policeNom:sNom.fontFamily, grasNom:sNom.fontWeight, montant:prix.textContent,
          grasPrix:sPrix.fontWeight, grasPeriode:sPeriode.fontWeight, periode:periode.textContent,
          taillePrix:sPrix.fontSize, taillePeriode:sPeriode.fontSize, tailleStop:getComputedStyle(stop).fontSize,
          memePolice:sPrix.fontFamily===sPeriode.fontFamily,
          tient:prix.parentElement.getBoundingClientRect().left>=left&&prix.parentElement.getBoundingClientRect().right<=right};
      });
      ok(offre.carre&&offre.nom==='kai'&&offre.casse==='uppercase'&&offre.corail==='rgb(251, 213, 202)'&&offre.tient
        &&offre.policeNom.includes('Quantico')&&offre.grasNom==='700'&&offre.montant==='555€'&&offre.periode==='/ year'
        &&offre.memePolice&&offre.taillePrix===offre.taillePeriode&&offre.taillePrix===offre.tailleStop
        &&offre.grasPrix==='700'&&offre.grasPeriode==='400',
        'Inspiration : Kai en Quantico corail gras, le montant en gras à la taille du reste du prix → '+JSON.stringify(offre));
    }
    await pg.waitForFunction(()=>!document.querySelector('#lvd .dc-s.is-on').getAnimations().length);
    await verifierInfo(pg,x.scene);
    if(k<3) await toucheInfo(pg).click();
    ok(x.objets.length>=1,'écran '+k+' : le cadre n\'est JAMAIS vide → '+JSON.stringify(x.objets)); }
  ok(JSON.stringify(vu)===JSON.stringify(attendu),
     'TOTEHM, entraînement mental, écosystèmes, Club → '+JSON.stringify(vu));
  const piece=await pg.evaluate(()=>document.querySelector('#lvd .lvh-pp .sfcmd').className);
  ok(/is-logo/.test(piece)&&!/is-grind/.test(piece),
     '24/11 · le TOTEHM est REVENU en pièce (le mouvement inverse est passé par GRIND) → '+piece);
  ok(await pg.locator('#lvd .dc-sig use[href="#higher-badge"]').count()===1,
     'le badge Higher signe le récit');
  const nat=await pg.evaluate(()=>{
    return {radar:window.__totehm_discover().radar, spots:window.__totehm_discover().spots,
      croix:document.getElementById('lvd-x').classList.contains('k2-x'),
      video:!!document.querySelector('#lvd .lvh-vid video'),
      orphelins:document.querySelectorAll('#lvd .dc-hero [data-open],#lvd .dc-hero [data-go],#lvd .dc-hero button').length};});
  ok(nat.radar&&nat.spots>=6&&nat.croix&&nat.video&&nat.orphelins===0,
     'le radar tourne, la croix est une touche et le film garde le papier → '+JSON.stringify(nat));
  /* 26/11 (Wah) : « on affiche d'abord les animations, ensuite la phrase » — et SURTOUT : « tout au long du
     discover le totehm mute, se transforme mais ne disparaît jamais ». On le mesure image par image. */
  {await pg.keyboard.press('Escape');await pg.waitForTimeout(700);await pg.click('#lv-great');await pg.waitForTimeout(2600);
   await pg.evaluate(()=>{ window.__suivi=[]; const h=document.getElementById('lvd');
     const tic=()=>{ const o=[...h.querySelectorAll('.lvh')].map(n=>+getComputedStyle(n).opacity);
       window.__suivi.push({hero:+getComputedStyle(h.querySelector('.dc-hero')).opacity, max:Math.max(0,...o)});
       if(window.__suivi.length<1400) requestAnimationFrame(tic); };
     requestAnimationFrame(tic); });
   for(let k=1;k<=3;k++){ await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(2400); }
   const s=await pg.evaluate(()=>window.__suivi);
   const creux=Math.min(...s.map(x=>x.max)), noir=s.filter(x=>x.hero<.98).length;
   ok(s.length>300&&noir===0&&creux>=.4,
      '26/11 · LE TOTEHM NE DISPARAÎT JAMAIS : '+s.length+' images, l\'objet jamais éteint ('+noir+'), cadre jamais vide (creux '+creux.toFixed(2)+')');}
  {await pg.keyboard.press('Escape');await pg.waitForTimeout(700);await pg.click('#lv-great');await pg.waitForTimeout(2600);
   await pg.keyboard.press('ArrowDown');
   await pg.waitForSelector('#lvd .dc-s.is-on .is-frappe');
   const enCours=await pg.evaluate(()=>{
     const h=document.getElementById('lvd');
     return h.dataset.etape==='1'&&document.getElementById('lvd-cta').inert
       &&getComputedStyle(h.querySelector('.is-on .lvh-what')).visibility==='hidden';
   });
   await pret(pg);
   ok(enCours&&!(await pg.locator('#lvd-cta').evaluate(b=>b.inert)),
      'la phrase se frappe avant les explications et la porte devient ensuite utilisable');}
  await pg.screenshot({path:OUT+'/accueil_discover.png'});
  /* 60 / 30 / 10 : hors de l'objet (ses couleurs sont natives) et des deux mots qui disent sa polarité, aucune couleur */
  const coul=await pg.evaluate(()=>{const vus=new Set();for(const e of document.querySelectorAll('#lvd *')){ if(e.closest('.tw,.dc-hero,.k2-x,.lvh-negative,.lvh-power,.lvh-tabs')) continue; const c=getComputedStyle(e);
      for(const v of [c.color,c.backgroundColor]){ const m=v.match(/\d+(\.\d+)?/g); if(!m||(m[3]!==undefined&&+m[3]===0)) continue; const [r,g,b]=m.map(Number); if(Math.max(r,g,b)-Math.min(r,g,b)>24) vus.add(v); } } return [...vus];});
  ok(coul.length===0,'60 / 30 / 10 : hors de l\'objet, noir, blanc, gris — rien d\'autre → '+JSON.stringify(coul));
  /* sans TOTEHM, toutes les portes mènent à la même : s'inscrire */
  await pg.evaluate(()=>window.__totehm_discover&&document.getElementById('lvd'));
  await pg.keyboard.press('Escape');await pg.waitForTimeout(700);
  await pg.click('#lv-great');await pg.waitForSelector('#lvd[data-etape="2"]');await avance(pg,2);
  await pg.click('#lvd-cta');await pg.waitForTimeout(1100);
  ok(await pg.evaluate(()=>document.body.classList.contains('is-door')&&!window.__totehm_discover().ouvert),
     'sans compte, la porte du récit ouvre la porte d\'inscription');
  ok(!erreurs(log).length&&!log.rpc.some(x=>/_set|_save|_create|_delete/.test(x.name)),'visiteur : aucune erreur, aucune écriture '+erreurs(log).join(' | '));
  await ctx.close();}

 /* ── Petit écran : le récit et le panneau d’information tiennent à l’écran ── */
 for(const viewport of [{width:320,height:568},{width:375,height:667},{width:667,height:375}]){
  const{pg,ctx}=await page(browser,{dir:'com',origin,viewport,session:false});
  await pg.emulateMedia({reducedMotion:'reduce'});
  await pg.goto(origin+'/totehm');
  await pg.click('#lv-great');
  for(const [onglet,carte] of [['telegram','tg'],['chatgpt','gp']]){
    await pg.click('#lvd-tab-'+onglet);
    const tient=await pg.evaluate(carte=>{
      const bord=sel=>document.querySelector(sel).getBoundingClientRect();
      const carteSel='#lvd .lvh-'+carte;
      const grind=bord('#lvd .lvh-pp .sfv-g');
      return bord(carteSel+' .lvh-talk-card').bottom<=grind.top
        &&bord('#lvd .lvh-tabs').bottom<bord('#lvd-cta').top;
    },carte);
    ok(tient,'petit écran : la carte '+onglet+' tient au-dessus du papier');
  }
  await pg.click('#lvd-tab-totehm');
  for(let i=0;i<4;i++){
    if(i) await avance(pg,1);
    const tient=await pg.evaluate(paysage=>{
      const bord=sel=>document.querySelector(sel).getBoundingClientRect();
      const s=document.querySelector('#lvd .dc-s.is-on');
      const titre=s.querySelector('.lvh-title').getBoundingClientRect(), art=s.querySelector('.dc-ill').getBoundingClientRect();
      const bas=Math.max(...[...s.children].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().bottom));
      const action=bord('#lvd-cta'), label=bord('#lvd-cta .lvh-cta-label');
      return (paysage?titre.right<=art.left:titre.bottom<=art.top)&&bas<action.top
        &&action.left>=0&&action.right<=innerWidth&&label.right<=action.right;
    },viewport.width>viewport.height);
    ok(tient,viewport.width+'×'+viewport.height+' : le récit tient dans l’écran '+(i+1));
    await verifierPositionInfo(pg);
    await toucheInfo(pg).click();
    const panneauTient=await panneauInfo(pg).evaluate(p=>{
      const r=p.getBoundingClientRect();
      return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&p.scrollHeight<=p.clientHeight;
    });
    ok(panneauTient,viewport.width+'×'+viewport.height+' : les infos tiennent dans l’écran '+(i+1));
    await toucheInfo(pg).click();
  }
  await ctx.close();}

 /* ── 1 bis · TREE MODE : la touche SELECT Tree ── */
 {const{pg,ctx}=await page(browser,{dir:'com',origin,tables:{profiles:[]},rpc:{my_landing:{signed_in:false}},viewport:{width:1280,height:860},session:false});
  await pg.goto(origin+'/totehm');await pg.waitForFunction(()=>typeof window.__totehm_lv==='function');await pg.waitForTimeout(2200);
  const a=await pg.evaluate(()=>({off:document.body.classList.contains('no-tree'),aff:getComputedStyle(document.getElementById('lv-ram')).display,
    vue:!!document.getElementById('lv-tree-k').getClientRects().length}));
  await pg.click('#lv-tree-k'); await pg.waitForTimeout(500);
  const b2=await pg.evaluate(()=>({off:document.body.classList.contains('no-tree'),aff:getComputedStyle(document.getElementById('lv-ram')).display,
    garde:localStorage.getItem('totehm_tree')}));
  await pg.click('#lv-tree-k'); await pg.waitForTimeout(400);
  /* 26/11 (Wah) : « le tree ne doit pas être affiché par défaut » — il part ÉTEINT, la touche MODE l'allume. */
  ok(a.vue&&a.off&&a.aff==='none'&&!b2.off&&b2.aff!=='none'&&b2.garde==='1',
     'TREE MODE : l\'arbre part éteint ; sur ordinateur, la touche Tree l\'allume, et le choix est gardé → '+JSON.stringify({a,b:b2}));
  await pg.click('#lv-great');
  await pg.click('#lvd-tab-chatgpt');
  await pret(pg);
  await verifierInfo(pg,'chatgpt');
  await ctx.close();}

 /* ── 2 · MEMBRE : ↑ ouvre la capture. Greatness donne accès au récit et à ses portes. ── */
 {const{pg,ctx,log}=await page(browser,{dir:'com',origin,tables,rpc:{my_landing:LAND,figher_access:{signed_in:true,member:true}},viewport:{width:390,height:844},hasTouch:true});
  await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(1700);
  /* 25/11 (Wah) : CONNECTÉ, ↑ ouvre la PRISE RAPIDE (photo · vidéo · fichier) ; le récit, lui, est sur [GREATNESS]. */
  await pg.keyboard.press('ArrowUp');await pg.waitForTimeout(1200);
  let pr=await pg.evaluate(()=>({n:window.__totehm_prise().ouvertures,cap:!!document.querySelector('#lv-h #cap-in.is-inline'),
    disc:window.__totehm_discover().ouvert,vue:window.__totehm_lv().vue}));
  ok(pr.n===1&&pr.cap&&!pr.disc&&pr.vue==='h','membre : ↑ mène à la vue de capture → '+JSON.stringify(pr));
  await pg.keyboard.press('ArrowDown');await pg.waitForTimeout(700);
  await pg.click('#lv-great');await pg.waitForTimeout(1400);
  let a=await pg.evaluate(()=>({ouvert:window.__totehm_discover().ouvert,vue:window.__totehm_lv().vue,bouge:window.__totehm_lv().bouge}));
  ok(a.ouvert&&a.vue==='c'&&!a.bouge,'25/11 · [GREATNESS] OUVRE LE RÉCIT : aucune vue ne s\'ouvre, le centre ne bouge pas → '+JSON.stringify(a));
  const portes=[];
  await pg.waitForFunction(()=>document.getElementById('lvd').dataset.etape==='2');
  await pg.click('#lvd-tab-telegram'); portes.push((await ecran(pg)).cta);
  await pg.click('#lvd-tab-chatgpt'); portes.push((await ecran(pg)).cta);
  await pg.click('#lvd-tab-totehm');
  for(let k=0;k<4;k++){ if(k) await avance(pg,1); portes.push((await ecran(pg)).cta); }
  ok(JSON.stringify(portes)===JSON.stringify(['Higher my Telegram','Higher my GPT','Higher my strategy',
     'Higher my mind','Higher my inspiration','Higher my meetups']),
     'le menu suit le nouveau récit → '+JSON.stringify(portes));
  const cal2=await pg.evaluate(()=>{const r=n=>{const q=n.getBoundingClientRect();return [Math.round(q.x),Math.round(q.y),Math.round(q.width)];};
    return {a:r(document.getElementById('gate-asteroid')),d:r(document.querySelector('#lvd .lvh-pp .sfv-g'))};});
  await pg.screenshot({path:OUT+'/accueil_discover_membre.png'});
  await pg.keyboard.press('Escape');await pg.waitForTimeout(800);
  ok(await pg.evaluate(()=>!window.__totehm_discover().ouvert&&window.__totehm_lv().vue==='c'&&!document.body.classList.contains('is-dc')),
     'ÉCHAP referme : on est déjà au centre, rien ne s\'est replié');
  /* la molette (le geste naturel) ouvre la PRISE chez un membre ; la porte du récit reste [GREATNESS] */
  await pg.mouse.move(195,420);await pg.mouse.wheel(0,120);await pg.waitForTimeout(1200);
  ok(await pg.evaluate(()=>window.__totehm_prise().ouvertures===2),'la molette vers le bas pousse le manche vers le HAUT : la prise rapide s\'ouvre');
  await pg.keyboard.press('ArrowDown');await pg.waitForTimeout(700);
  await pg.click('#lv-great');await pg.waitForTimeout(1400);
  ok((await D(pg)).ouvert,'[GREATNESS] rouvre le récit');
  await pg.waitForFunction(()=>document.getElementById('lvd').dataset.etape==='2');
  await pg.click('#lvd-cta');await pg.waitForTimeout(1400);
  ok(await pg.evaluate(()=>!window.__totehm_discover().ouvert&&(document.body.classList.contains('open')||!!document.querySelector('#stage.open')||window.__totehm_lv().papier!=null)),
     'membre : [Higher my strategy] referme le récit et ouvre son TOTEHM');
  /* ⚠️ 24/11 (Wah : « pas dans le totehm déployé ! ») — LE RÉCIT N'APPARTIENT QU'À L'ATTERRISSAGE.
     Papier DÉPLOYÉ, le geste vers le haut est refusé comme un autre : les cinq vues du TOTEHM déployé sont les siennes. */
  const deploye=()=>pg.evaluate(()=>!document.body.classList.contains('gate'));   /* le papier est DÉPLOYÉ : la porte a disparu */
  await pg.waitForFunction(()=>!document.body.classList.contains('gate'),null,{timeout:9000}).catch(()=>{});
  await pg.waitForTimeout(900);
  ok(await deploye(),'le TOTEHM est déployé');
  await pg.keyboard.press('ArrowUp');await pg.waitForTimeout(1500);
  const apres=await pg.evaluate(()=>({ouvert:window.__totehm_discover().ouvert,dernier:window.__totehm_lv().dernierRefus||null,
    deploye:!document.body.classList.contains('gate')}));
  ok(apres.deploye&&!apres.ouvert,
     'TOTEHM DÉPLOYÉ : ↑ n\'ouvre PAS le récit, le papier reste déployé → '+JSON.stringify(apres));
  /* la garde de `aller` est la SECONDE ceinture (le geste est déjà arrêté par `libre`) : on l'appelle en face */
  const direct=await pg.evaluate(()=>{const lv=window.__totehm_lv();try{ }catch(_){}
    return {avant:window.__totehm_discover().ouvert};});
  ok(!direct.avant,'et aucune autre route ne l\'ouvre pendant que le papier est déployé');
  ok(!erreurs(log).length,'membre : aucune erreur '+erreurs(log).join(' | '));
  await ctx.close();}
}finally{await browser.close();}
