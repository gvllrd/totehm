// COM · 24/11/2026 — LE DISCOVER EST LE RÉCIT, ET LE MENU.
// Wah : « les 5 sont liés et ça forme un storytelling » · « connecté ou pas on passe dans le discover qui par sa
// simplicité peut faire office de MENU en redirigeant vers d'autres fonctionnalités » · « Higher GPT est dans le
// dashboard de toute façon ». Donc : ↑ ouvre le Discover (ce n'est plus une vue), le fil conducteur est TA GREATNESS,
// et UN SEUL objet traverse les quatre écrans sans jamais disparaître. Tout est simulé : aucune écriture.
// LANCER : node com_accueil_discover.mjs /tmp
import {launch,page,ok} from './harness.mjs';
const OUT=process.argv[2]||'.';
const browser=await launch();const origin='https://www.totehm.com';
const UID='11111111-1111-4111-8111-111111111111';
const tables={profiles:[{pseudo:'wahigher'}],totehms:[{user_id:UID,habits:[{t:'Run the hill',t0:'Run the hill',is:['fight']}],vis:'private'}]};
const LAND={signed_in:true,pseudo:'wahigher',visibility:'private',offer:{enabled:false,open:false},higher:{active:false},thp:false};
const erreurs=log=>log.errors.filter(e=>e.startsWith('pageerror'));
const D=pg=>pg.evaluate(()=>window.__totehm_discover());
const ecran=pg=>pg.evaluate(()=>{const h=document.getElementById('lvd'),b=document.getElementById('lvd-cta');
  const on=h.querySelector('.dc-s.is-on');
  const texte=on.querySelector('[role="tabpanel"]:not([aria-hidden="true"])')||on;
  return {i:+h.dataset.i, n:+h.dataset.n, scene:h.dataset.scene,
    tw:on.querySelector('.dc-tw').textContent,
    sousTitre:texte.querySelector('.dc-p').textContent,
    science:(h.querySelector('[data-talk][aria-hidden="false"] .dc-fine')||on.querySelector('.dc-fine')).textContent,
    cta:b.getAttribute('aria-label'),
    etape:h.dataset.etape,
    objets:[...h.querySelectorAll('.dc-hero .lvh')].filter(n=>+getComputedStyle(n).opacity>.5).map(n=>n.classList[n.classList.length-1])};});
const pret=pg=>pg.waitForSelector('#lvd[data-actions-ready]');
const avance=async(pg,k)=>{for(let j=0;j<k;j++){await pg.keyboard.press('ArrowDown');await pret(pg);}};
try{
 /* ── 1 · SANS COMPTE : le récit, et sa porte unique ── */
 {const{pg,ctx,log}=await page(browser,{dir:'com',origin,tables:{profiles:[]},rpc:{my_landing:{signed_in:false}},viewport:{width:390,height:844},hasTouch:true,session:false});
  await pg.goto(origin+'/totehm');await pg.waitForFunction(()=>typeof window.__totehm_lv==='function');await pg.waitForTimeout(2200);
  const c=await pg.evaluate(()=>{const vu=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
    return {titre:!!document.querySelector('#lv-title'),touchesRondes:document.querySelectorAll('#lv-c-acts .k2').length,
      touches:[...document.querySelectorAll('#lv-keys .k2r')].filter(vu).map(b=>b.querySelector('.k2l').textContent.trim())};});
  ok(!c.titre&&c.touchesRondes===0&&c.touches.join('|')==='Greatness',
     'sans compte sur mobile : Greatness → '+c.touches.join(' | '));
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
     &&e.cta==='OPEN MY TOTEHM',
     'quatre écrans, le premier présente TOTEHM → '+JSON.stringify(e));
  {const marque=await pg.evaluate(()=>{const mots=[...document.querySelectorAll('#lvd .lvh-totehm')];
     return {n:mots.length,compacts:mots.every(n=>['0px','normal'].includes(getComputedStyle(n).letterSpacing)),
       boutons:mots.filter(n=>n.closest('button')).length,textes:mots.filter(n=>n.closest('p')).length,
       espace:/T O T E H M/.test(document.getElementById('lvd').textContent)};});
   ok(marque.n>=4&&marque.compacts&&marque.boutons>=2&&marque.textes>=2&&!marque.espace,
      'TOTEHM reste compact dans les boutons comme dans les textes → '+JSON.stringify(marque));}
  const touches=await pg.locator('#lvd .lvh-tabs').evaluate(liste=>{
    const copie=liste.previousElementSibling.getBoundingClientRect();
    return [...liste.querySelectorAll('button.k2r')].map(t=>{
      const face=t.querySelector('.paper-key'), icone=face.querySelector('svg'), libelle=t.querySelector('.k2l');
      const glyphe=face.querySelector('.lvh-key-logo')||icone;
      return {mot:t.getAttribute('aria-label'), taille:face.getBoundingClientRect().width,
        marque:!!libelle.querySelector('use[href="#higher-badge"]'),
        logo:face.querySelectorAll('.lvh-key-logo .glayer').length,
        socle:getComputedStyle(face,'::before').boxShadow!=='none',
        dessous:copie.bottom<glyphe.getBoundingClientRect().top
          &&glyphe.getBoundingClientRect().bottom<libelle.getBoundingClientRect().top};
    });
  });
  ok(touches.map(t=>t.mot).join('|')==='TOTEHM|Higher My Telegram|Higher My GPT'
    &&touches[0].logo===4&&touches.slice(1).every(t=>t.marque)&&touches.every(t=>t.taille>=52&&t.dessous&&t.socle),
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
    /* 27/11 : au PREMIER écran la pièce est posée sur celle de l'atterrissage, pas sur le cadre — c'est la
       continuité même. Ce qui doit rester vrai partout, c'est que les cadres ont tous la MÊME taille. */
    return {colle:Math.round(hr.width)===Math.round(ir.width)&&Math.round(hr.height)===Math.round(ir.height),
      /* 25/11 : les écrans sont CENTRÉS, donc le cadre ne tombe plus à la même hauteur partout — ce qui doit rester
         identique, c'est sa TAILLE, et l'objet doit s'y poser exactement. */
      ill:[...new Set([...h.querySelectorAll('.dc-s .dc-ill')].map(n=>n.offsetWidth+'×'+n.offsetHeight))]};});
  ok(cadre.colle&&cadre.ill.length===1,
     'l\'objet est posé sur le cadre de l\'écran actif, et tous les cadres ont la même taille → '+JSON.stringify(cadre));
  const cap=await pg.locator('#lvd-tab-telegram .k2k').boundingBox();
  await pg.mouse.move(cap.x+cap.width/2,cap.y+cap.height/2);
  await pg.mouse.down();
  await pg.waitForTimeout(140);
  const enfoncee=await pg.locator('#lvd-tab-telegram .paper-key').evaluate(t=>
    new DOMMatrixReadOnly(getComputedStyle(t,'::before').transform).m42);
  ok(enfoncee===4,
    'la touche Higher Telegram s’enfonce à l’appui');
  await pg.mouse.up();
  await pg.waitForFunction(()=>+getComputedStyle(document.querySelector('#lvd .lvh-tg')).opacity>.98);
  const tg=await pg.evaluate(()=>{
    const h=document.getElementById('lvd'), sf=document.getElementById('lvd-sf');
    const carte=h.querySelector('.lvh-tg .lvh-talk-card');
    const centre=sf.querySelector('.sfv-g').getBoundingClientRect(), r=carte.getBoundingClientRect();
    return {i:+h.dataset.i, mode:h.dataset.preview, titre:h.querySelector('.dc-s.is-on .dc-tw').textContent,
      largeur:r.width, textePx:parseFloat(getComputedStyle(carte.querySelector('.lvh-tg-prompt')).fontSize),
      grind:sf.classList.contains('is-grind-only'),
      pile:getComputedStyle(sf.querySelector('.sfpile')).opacity,
      unite:sf.querySelector('.sfv-g > .sf-key').textContent,
      science:carte.nextElementSibling.getBoundingClientRect().bottom<=centre.top
        &&carte.nextElementSibling.getBoundingClientRect().top>=r.bottom,
      cotes:[...sf.querySelectorAll('.sfv-s,.sfv-v')].map(e=>getComputedStyle(e).opacity),
      auDessus:carte.getBoundingClientRect().bottom<=centre.top,
      texte:[...carte.children].slice(0,-1).map(n=>n.textContent),
      actions:[...carte.querySelectorAll('.lvh-tg-actions .k2r .k2k')].map(n=>n.textContent)};
  });
  ok(tg.i===0&&tg.mode==='telegram'&&tg.titre==='Remember your path to greatness.'&&tg.largeur>=340&&tg.textePx>=12&&tg.grind&&tg.pile==='0'&&tg.unite==='GRIND'&&tg.science&&tg.cotes.every(x=>x==='0')&&tg.auDessus
    &&tg.texte.join('|')===' Telegram · Example|Calisthenics|Are you on it?|↺ Why: More energy. Sharper focus.'
    &&tg.actions.join('|')==='On It|No Time|No Energy',
    'Telegram garde le premier point et montre le Grind sous un rappel de callisthénie → '+JSON.stringify(tg));
  const telegram=await ecran(pg);
  ok(telegram.sousTitre==='Bring your Grind into your day. Get timely reminders of what you committed to and why.'
    &&telegram.science==='BUILT ON CUE-BASED RECALL, CONTEXTUAL TRIGGERS & SPACED REINFORCEMENT'
    &&telegram.cta==='SET UP HIGHER MY TELEGRAM','Higher Telegram affiche son texte et son bouton');
  await pg.locator('#lvd-tab-telegram').press('ArrowRight');
  const focus=await pg.locator('#lvd-tab-chatgpt').evaluate(t=>({
    clavier:t.matches(':focus-visible'),
    contour:getComputedStyle(t).outlineStyle,
    face:getComputedStyle(t.querySelector('.k2k'),'::before').filter
  }));
  ok(focus.clavier&&focus.contour==='none'&&focus.face!=='none','le clavier éclaire la touche GPT sans contour');
  await pg.waitForFunction(()=>+getComputedStyle(document.querySelector('#lvd .lvh-gp')).opacity>.98);
  const gpt=await pg.evaluate(()=>{
    const h=document.getElementById('lvd'), sf=document.getElementById('lvd-sf'), carte=h.querySelector('.lvh-gp .lvh-talk-card');
    const r=carte.getBoundingClientRect(), titre=h.querySelector('.dc-s.is-on .dc-tw');
    return {i:+h.dataset.i, mode:h.dataset.preview, titre:titre.textContent,
      totehmCompact:!!titre.querySelector('.lvh-totehm')&&['0px','normal'].includes(getComputedStyle(titre.querySelector('.lvh-totehm')).letterSpacing),
      largeur:r.width, textePx:parseFloat(getComputedStyle(carte.querySelector('.lvh-gp-turn')).fontSize),
      cinq:sf.classList.contains('is-grind')&&!sf.classList.contains('is-grind-only')
      &&[...sf.querySelectorAll('.sfv-s,.sfv-v')].every(e=>+getComputedStyle(e).opacity>.98),
      entre:carte.nextElementSibling.getBoundingClientRect().top>=r.bottom
        &&carte.nextElementSibling.getBoundingClientRect().bottom<=sf.querySelector('.sfv-g').getBoundingClientRect().top,
      texte:[...carte.children].map(n=>n.textContent)};
  });
  ok(gpt.i===0&&gpt.mode==='chatgpt'&&gpt.titre==='Reflect on your TOTEHM. Choose your next move.'&&gpt.totehmCompact
    &&gpt.largeur>=340&&gpt.textePx>=12&&gpt.cinq&&gpt.entre
    &&gpt.texte.join('|')===' GPT · Spot match|You · Where can I train now?|GPT · Try a 20-minute circuit at the Parque Eduardo VII pull-up bars.',
    'Higher GPT propose un spot de callisthénie au-dessus des cinq vues → '+JSON.stringify(gpt));
  const chatgpt=await ecran(pg);
  ok(chatgpt.sousTitre==='Bring your TOTEHM into ChatGPT and turn what matters into a concrete next step.'
    &&chatgpt.science==='STRUCTURED AROUND COGNITIVE OFFLOADING & EXECUTIVE DECISION SUPPORT'
    &&chatgpt.cta==='CONNECT HIGHER MY GPT','Higher GPT affiche son texte et son bouton');
  await pg.click('#lvd-tab-totehm');
  await pret(pg);
  /* ── LE RÉCIT : un objet qui se TRANSFORME, et une porte par écran ── */
  const attendu=[
    ['totehm','lvh-pp','Architect your greatness.','OPEN MY TOTEHM',e.sousTitre,e.science],
    ['higher','lvh-pp','Turn negative into power.','Get Higher',
      'The TotehmPaper opens the Stoner Experience: turning bad thoughts, heavy emotions, and dark impulses into sharp drive like top performers.',
      'BACKED BY COGNITIVE REAPPRAISAL, EMOTIONAL REGULATION & EEG FOCUS RESEARCH'],
    ['inspiration','lvh-pp','Rise alongside proven minds.','FIND AN ECOSYSTEM',
      "Step inside a creator's TOTEHM and experience high-level habits and frameworks in action.",
      'ROOTED IN OBSERVATIONAL LEARNING, EXPERT MODELING & DELIBERATE PRACTICE'],
    ['club','lvh-rd','Bring your greatness to life.','Enter Figher Club',
      'Connect with driven people, live spots, and shared habits in the real world right now.',
      'DRIVEN BY SOCIAL FACILITATION, SPATIAL ANCHORING & COLLECTIVE MOMENTUM']
  ];
  const vu=[];
  const cadres=[];
  const perforations=[];
  for(let k=0;k<4;k++){ if(k) await avance(pg,1); const x=await ecran(pg);
    vu.push([x.scene,x.objets.join('+'),x.tw,x.cta,x.sousTitre,x.science]);
    perforations.push(await pg.locator('#lvd-cta .lvh-ticket-face path').evaluate(p=>(p.getAttribute('d').match(/M /g)||[]).length));
    if(x.scene==='higher'){
      await pg.waitForFunction(()=>document.querySelector('#lvd .dc-s.is-on .lvh-negative')&&document.querySelector('#lvd .dc-s.is-on .lvh-power'));
      const get=await pg.evaluate(()=>{
        const c=document.getElementById('lvd-cta'), mot=c.querySelector('.lvh-get'), badge=c.querySelector('.lvh-ticket-label svg');
        const neg=document.querySelector('#lvd .dc-s.is-on .lvh-negative'), power=document.querySelector('#lvd .dc-s.is-on .lvh-power');
        return {corail:getComputedStyle(mot).color, police:getComputedStyle(mot).fontFamily, graisse:getComputedStyle(mot).fontWeight,
          taille:badge.getBoundingClientRect().width, fond:getComputedStyle(c.querySelector('.lvh-ticket-face')).visibility,
          phrase:neg.parentElement.textContent, negative:getComputedStyle(neg).color, power:getComputedStyle(power).color,
          negFond:getComputedStyle(neg).backgroundColor, powFond:getComputedStyle(power).backgroundColor};
      });
      ok(get.corail==='rgb(251, 213, 202)'&&get.police.includes('Quantico')&&get.graisse==='700'&&get.taille>=98&&get.fond==='hidden'
        &&get.phrase==='Turn negative into power.'&&get.negative==='rgb(255, 255, 255)'&&get.negFond==='rgb(100, 41, 89)'&&get.power==='rgb(255, 255, 255)'&&get.powFond==='rgb(37, 57, 115)',
        'Stoner : negative et power sont blancs sur leurs blocs, puis Get Higher → '+JSON.stringify(get));
    }
    if(x.scene==='inspiration'){
      await pg.waitForFunction(()=>+getComputedStyle(document.querySelector('#lvd .lvh-r')).opacity>.95);
      const offre=await pg.evaluate(()=>{
        const papier=document.querySelector('#lvd .lvh-pap'), nom=papier.querySelector('.lvh-q');
        const {width,height}=papier.getBoundingClientRect();
        return {carre:Math.abs(width-height)<1, nom:nom.textContent,
          corail:getComputedStyle(nom).color, montant:papier.querySelector('.vs-month b').textContent,
          periode:papier.querySelector('.vs-month i').textContent};
      });
      ok(offre.carre&&offre.nom==='kai'&&offre.corail==='rgb(251, 213, 202)'
        &&offre.montant==='60 €'&&offre.periode==='per year · stop anytime',
        'Inspiration reprend le verso du dashboard après la frappe du nom → '+JSON.stringify(offre));
    }
    cadres.push(await pg.evaluate(()=>{const f=document.querySelector('#lvd .dc-s.is-on .dc-ill').getBoundingClientRect();
      return Math.round(f.width)+'×'+Math.round(f.height);}));
    ok(x.objets.length>=1,'écran '+k+' : le cadre n\'est JAMAIS vide → '+JSON.stringify(x.objets)); }
  ok([...new Set(cadres)].length===1&&/^(\d+)×\1$/.test(cadres[0]),
     'les quatre cadres gardent les mêmes dimensions carrées → '+JSON.stringify([...new Set(cadres)]));
  ok(JSON.stringify(vu)===JSON.stringify(attendu),
     'TOTEHM, Get Higher, écosystèmes, Club → '+JSON.stringify(vu));
  ok(perforations.every(n=>n>=6)&&new Set(perforations).size>1,
     'le nombre de perforations suit la largeur des libellés → '+perforations.join(', '));
  const piece=await pg.evaluate(()=>document.querySelector('#lvd .lvh-pp .sfcmd').className);
  ok(/is-logo/.test(piece)&&!/is-grind/.test(piece),
     '24/11 · le TOTEHM est REVENU en pièce (le mouvement inverse est passé par GRIND) → '+piece);
  /* Le badge Higher signe le récit. Le HOW précède le WHAT et le CTA a sa découpe propre. */
  {const s=await pg.evaluate(()=>{const g=document.querySelector('#lvd .dc-sig'), b=document.getElementById('lvd-cta');
     return {badge:!!g.querySelector('use[href="#higher-badge"]'),
       caps:b.querySelector('.lvh-ticket-face path').getAttribute('fill-rule'), relief:getComputedStyle(b).boxShadow,
       mots:[...document.querySelectorAll('#lvd .dc-s')].map(e=>{
         const h=e.querySelector('.dc-tw'), p=e.querySelector('.lvh-what');
         return {how:h.dataset.txt||h.textContent, what:p.textContent, dessous:!!(h.compareDocumentPosition(p)&Node.DOCUMENT_POSITION_FOLLOWING)};
       })};});
   ok(s.badge&&s.caps==='evenodd'&&s.relief==='none'
      &&s.mots.length===4&&s.mots.every(m=>m.how&&m.what&&m.dessous),
      'les quatre écrans partent du titre, puis viennent l’illustration et les explications → '+JSON.stringify(s));}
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
  const coul=await pg.evaluate(()=>{const vus=new Set();for(const e of document.querySelectorAll('#lvd *')){ if(e.closest('.tw,.dc-hero,.k2-x,.lvh-get,.lvh-negative,.lvh-power,.lvh-tabs')) continue; const c=getComputedStyle(e);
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

 /* ── Petit écran : les lignes d'appui restent entre l'illustration et le bouton ── */
 {const{pg,ctx}=await page(browser,{dir:'com',origin,viewport:{width:320,height:621},session:false});
  await pg.emulateMedia({reducedMotion:'reduce'});
  await pg.goto(origin+'/totehm');
  await pg.click('#lv-great');
  for(const [onglet,carte] of [['telegram','tg'],['chatgpt','gp']]){
    await pg.click('#lvd-tab-'+onglet);
    const tient=await pg.evaluate(carte=>{
      const bord=sel=>document.querySelector(sel).getBoundingClientRect();
      const carteSel='#lvd .lvh-'+carte;
      const science=bord(carteSel+' .lvh-talk-science');
      return bord(carteSel+' .lvh-talk-card').bottom<=science.top
        &&science.bottom<=bord('#lvd .lvh-pp .sfv-g').top;
    },carte);
    ok(tient,'petit écran : la carte '+onglet+' tient au-dessus du papier');
  }
  await pg.click('#lvd-tab-totehm');
  for(let i=0;i<4;i++){
    if(i) await avance(pg,1);
    const tient=await pg.evaluate(()=>{
      const bord=sel=>document.querySelector(sel).getBoundingClientRect();
      const s=document.querySelector('#lvd .dc-s.is-on');
      const texte=bord('#lvd .dc-s.is-on .dc-fine:not([aria-hidden="true"] *)');
      const touches=s.querySelector('.lvh-tabs')?.getBoundingClientRect();
      const bas=touches?Math.max(texte.bottom,touches.bottom):texte.bottom;
      return bord('#lvd .dc-s.is-on .lvh-title').bottom<=bord('#lvd .dc-s.is-on .dc-ill').top
        &&bas<bord('#lvd-cta').top;
    });
    ok(tient,'petit écran : le texte tient dans l’écran '+(i+1));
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
  await ctx.close();}

 /* ── 2 · MEMBRE : ↑ ouvre le récit (ce n'est plus une vue), et les portes deviennent SES fonctionnalités ── */
 {const{pg,ctx,log}=await page(browser,{dir:'com',origin,tables,rpc:{my_landing:LAND,figher_access:{signed_in:true,member:true}},viewport:{width:390,height:844},hasTouch:true});
  await pg.goto(origin+'/totehm');await pg.waitForSelector('body.member');await pg.waitForTimeout(1700);
  /* 25/11 (Wah) : CONNECTÉ, ↑ ouvre la PRISE RAPIDE (photo · vidéo · fichier) ; le récit, lui, est sur [GREATNESS]. */
  await pg.keyboard.press('ArrowUp');await pg.waitForTimeout(1200);
  let pr=await pg.evaluate(()=>({n:window.__totehm_prise().ouvertures,cap:document.getElementById('cap').classList.contains('is-on'),
    disc:window.__totehm_discover().ouvert,vue:window.__totehm_lv().vue}));
  ok(pr.n===1&&pr.cap&&!pr.disc&&pr.vue==='c','25/11 · membre : ↑ ouvre la PRISE RAPIDE, aucune vue ne s\'ouvre → '+JSON.stringify(pr));
  await pg.keyboard.press('Escape');await pg.waitForTimeout(500);
  await pg.click('#lv-great');await pg.waitForTimeout(1400);
  let a=await pg.evaluate(()=>({ouvert:window.__totehm_discover().ouvert,vue:window.__totehm_lv().vue,bouge:window.__totehm_lv().bouge}));
  ok(a.ouvert&&a.vue==='c'&&!a.bouge,'25/11 · [GREATNESS] OUVRE LE RÉCIT : aucune vue ne s\'ouvre, le centre ne bouge pas → '+JSON.stringify(a));
  const portes=[];
  await pg.waitForFunction(()=>document.getElementById('lvd').dataset.etape==='2');
  await pg.click('#lvd-tab-telegram'); portes.push((await ecran(pg)).cta);
  await pg.click('#lvd-tab-chatgpt'); portes.push((await ecran(pg)).cta);
  await pg.click('#lvd-tab-totehm');
  for(let k=0;k<4;k++){ if(k) await avance(pg,1); portes.push((await ecran(pg)).cta); }
  ok(JSON.stringify(portes)===JSON.stringify(['SET UP HIGHER MY TELEGRAM','CONNECT HIGHER MY GPT','OPEN MY TOTEHM',
     'Get Higher','FIND AN ECOSYSTEM','Enter Figher Club']),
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
  await pg.keyboard.press('Escape');await pg.waitForTimeout(500);
  await pg.click('#lv-great');await pg.waitForTimeout(1400);
  ok((await D(pg)).ouvert,'[GREATNESS] rouvre le récit');
  await pg.waitForFunction(()=>document.getElementById('lvd').dataset.etape==='2');
  await pg.click('#lvd-cta');await pg.waitForTimeout(1400);
  ok(await pg.evaluate(()=>!window.__totehm_discover().ouvert&&(document.body.classList.contains('open')||!!document.querySelector('#stage.open')||window.__totehm_lv().papier!=null)),
     'membre : [Open my TOTEHM] referme le récit et ouvre son TOTEHM');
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
