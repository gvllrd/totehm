// higher.boutique — L'ATTERRISSAGE NEUTRE ET LE TOTEM PAPER (03/12/2026). Zéro réseau.
// §2 : l'accueil n'a PLUS de mode — ni Decode, ni losange, ni film. Le slogan Higher, les trois touches
// ▶ ▭ ⟲, le coin membre, les conditions, le sticker. §3 : les onze films de la méthode Stoner
// s’affichent au-dessus du badge Higher, sans jamais de noir entre deux films.
// Puis les tuiles du sélecteur de source et le contact de MY ACCOUNT.
// LANCER : node boutique_pochette.mjs /tmp
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '.';
const browser = await launch();

/* Un VRAI film (VP8/WebM, 2 s) : la méthode doit enchaîner ses films. */
import { WEBM } from './video_test.mjs';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const TOT = { stories:[{ id:'w1', text:'Slow is smooth', is:['focus'] }], visions:[{ id:'v1', text:'A studio by the sea', is:['express'] }],
  objectives:[{ id:'o1', text:'Marathon in May', is:['flow'] }], repulsions:[{ id:'r1', text:'Scrolling at night', is:['focus'] }],
  habits:[{ t:'Run the hill', i:'fight' }, { t:'Cold shower', is:['fight', 'focus'] }] };
const rpc = { my_totehm: TOT, my_boutique_board: () => ({ signed_in:true, pseudo:'Vallerand', cloths:[], luxury:[] }),
  my_media_shots: [{ id:'em1', kind:'w', ref:'w1', path:'u/m-1.jpg', txt:'sea' }, { id:'em2', kind:'h', ref:'Run the hill', path:'u/m-2.jpg', txt:'hill' }],
  spot_get: () => ({ ok:true, spot:{ exact:{ lat:38.7223, lng:-9.1393 } } }),
  my_spot_shots: [{ id:'sp1', habit:'Run the hill', path:'u/s-1.jpg', txt:'Lisbon' }],
  my_box_matter:{ text:'Slow is smooth', view:'stories', is:['focus'], matter:{} }, my_box_shots:[],
  totehm_complete:{ any:true } };
const tables = { totehm_cloth_support:[{ max_pieces:50, claimed:3 }], profiles:[{ pseudo:'Vallerand' }], subscribers:[] };
let CONTACT = null;
const functions = { contact: b => { CONTACT = b; return { ok:true }; }, 'sso-mint': () => ({ code:'test-code' }) };
const SIGNES = [];
let FILMS = [];
const network = (url, req) => {
  if(url.pathname.startsWith('/storage/v1/object/public/stoner-method/')){
    FILMS.push(url.pathname.split('/').pop());
    return { status:200, contentType:'video/webm', body:WEBM };
  }
  const m = /^\/storage\/v1\/object\/sign\/([\w-]+)$/.exec(url.pathname);
  if(m && req.method() === 'POST'){ const b = JSON.parse(req.postData() || '{}'); SIGNES.push(m[1]);
    return { status:200, contentType:'application/json', body: JSON.stringify((b.paths || []).map(p => ({ path:p, error:null, signedURL:'/object/sign/' + m[1] + '/' + p + '?token=t' }))) }; }
  if(url.pathname.startsWith('/storage/v1/object/sign/') && req.method() === 'GET') return { status:200, contentType:'image/png', body:PNG };
  if(url.host === 'www.totehm.space') return { status:200, contentType:'text/html', body:'<!doctype html><title>Totehm Space</title>' };
  if(url.host === 'www.totehm.com') return { status:200, contentType:'text/html', body:'<!doctype html><title>auth</title>' };
  return null;
};
const B = pg => pg.evaluate(() => window.__totehm_boutique());

// ══ 1 · TROIS GABARITS — L'ACCUEIL TIENT À L'ÉCRAN, SANS MODE ════════════════════════════════════
for(const viewport of [{ width:320, height:568 }, { width:390, height:664 }, { width:568, height:320 }]){
  const { pg, ctx } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', tables, network, session:false, hasTouch:true, viewport });
  await pg.goto('https://www.higher.boutique/');
  await pg.waitForFunction(() => window.__totehm_boutique && document.querySelector('#bq-start').classList.contains('eco-text-btn'));
  const cut = await pg.evaluate(() => {
    const bounds = s => document.querySelector(s).getBoundingClientRect();
    const dedans = (i, o) => i.left >= o.left && i.right <= o.right && i.top >= o.top && i.bottom <= o.bottom;
    const ecran = { left:0, top:0, right:innerWidth, bottom:innerHeight };
    return ['#conn-bar','#hi','#bq-start','#bq-select','#bq-flip','#bq-sticker','.mc-terms']
      .filter(s => !dedans(bounds(s), ecran));
  });
  ok(!cut.length, viewport.width + ' × ' + viewport.height + ' · l’accueil tient à l’écran (' + (cut.join(', ') || 'toutes les commandes visibles') + ')');
  const propre = await pg.evaluate(() => ({ mode:document.body.dataset.mode,
    vieux:['#bjoy','#bq-line','#bn-dn','.bq-l-sw','.bq-l-lx'].filter(s => document.querySelector(s)),
    defile:document.scrollingElement.scrollHeight > innerHeight + 1,
    retenu:Object.keys(localStorage).filter(k => /bq_mode/.test(k)) }));
  ok(propre.mode === 'neutre' && !propre.vieux.length && !propre.defile && !propre.retenu.length,
    '§2 · aucun mode à l’arrivée, plus rien de l’ancien accueil ' + JSON.stringify(propre));
  const higher=await pg.locator('#hi').boundingBox();
  await pg.locator('#hi').tap();
  await pg.waitForFunction(()=>window.__totehm_boutique().paper.step===0);
  const papier=await pg.locator('#paper').boundingBox();
  ok(papier.y>=0&&papier.y+papier.height<higher.y&&!(await pg.locator('#conn-bar').isVisible()),
    viewport.width+' × '+viewport.height+' · le film reste entier au-dessus de Higher');
  // L'exemple Streetwear tient sous les touches, sans déplacer Higher, et mène à sa TOTEHM Card.
  await pg.waitForTimeout(800);
  const ou=await pg.evaluate(()=>{const r=q=>document.querySelector(q).getBoundingClientRect(),p=r('#bq-piece'),k=r('#bq-keys'),s=r('#bq-sticker');
    return {sous:p.top>=k.bottom,entier:p.bottom<=innerHeight||innerHeight<=568,libre:p.right<=s.left||p.bottom<=s.top||innerHeight<=568,haut:Math.round(p.height)};});
  const encore=await pg.locator('#hi').boundingBox();
  ok(ou.sous&&ou.entier&&ou.libre&&Math.abs(encore.y-higher.y)<1,viewport.width+' × '+viewport.height+' · l’exemple 0.hope est sous les touches, Higher n’a pas bougé '+JSON.stringify(ou));
  await pg.locator('#bq-piece').click({position:{x:20,y:20}});
  await pg.locator('.tour.is-near').waitFor();
  await pg.locator('.tour-near').click({force:true});
  await pg.locator('.tour-name').click();
  await pg.locator('#cardName',{hasText:'0.hope'}).waitFor();
  await pg.waitForTimeout(1100);
  for(let i=0;i<4;i++) await pg.keyboard.press('ArrowRight');
  ok(/TOTEHM Paper€300 · Required/.test(await pg.locator('#page21').textContent()),viewport.width+' × '+viewport.height+' · la carte dit le Paper obligatoire pour le Streetwear');
  await pg.waitForTimeout(450);
  await pg.locator('#dismiss19').click();
  await pg.locator('.tour').waitFor({state:'detached'});
  ok(await pg.evaluate(()=>window.__totehm_boutique().piece==='shown'),viewport.width+' × '+viewport.height+' · zoom, nom projeté, TOTEHM Card, retour à l’exemple');
  await ctx.close();
}

// ══ 2 · §3 · LE TOTEM PAPER — ONZE FILMS, UNE VOIE, JAMAIS DE NOIR ═══════════════════════════════
{
  FILMS = [];
  const { pg, ctx, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network, functions, hasTouch:true });
  await pg.goto('https://www.higher.boutique/');
  await pg.waitForFunction(() => window.__totehm_boutique && document.querySelector('#bq-start'));
  await pg.waitForTimeout(500);
  const repos = await B(pg);
  ok(repos.paper.on === false && repos.paper.loaded === 0 && FILMS.length === 0,
    '§3 · AUCUN film avant le premier clic (' + FILMS.length + ' sur le réseau)');
  ok(repos.paper.films === 11, 'les onze films de la méthode');
  ok(await pg.locator('#hi').evaluate(badge=>getComputedStyle(badge).cursor==='pointer'),
    'le curseur indique que le badge Higher se clique');

  const anchor = await pg.locator('#hi').boundingBox();
  await pg.click('#bq-start');
  await pg.waitForFunction(() => window.__totehm_boutique().paper.step === 0);
  await pg.waitForTimeout(400);
  const un = await pg.evaluate(() => ({
    texte:document.getElementById('paper').textContent.trim(),
    bouton:document.getElementById('bq-start').textContent.trim(),
    voies:document.querySelectorAll('#paper video.on').length }));
  const film = await pg.locator('#paper').boundingBox();
  const prompt = await pg.locator('#paper-prompt').boundingBox();
  ok(un.texte === '' && un.bouton === 'Play dope branding' && un.voies === 1
    && await pg.locator('#paper-prompt').textContent() === 'Tap on the slogan to play the logo'
    && prompt && prompt.y >= anchor.y + anchor.height,
    'Play dope branding lance le premier film et affiche sa phrase sous Higher');
  ok(await pg.locator('#paper video.on').evaluate(video=>{
    const player=getComputedStyle(video.parentElement), frame=getComputedStyle(video);
    return player.transform==='none' && player.perspective==='none' && frame.objectFit==='contain' && frame.filter==='none';
  }), 'l’image originale s’affiche de face, cadrée en entier');
  ok(film.width > 200 && film.height > 180 && film.y > 0 && film.y + film.height < anchor.y,
    'le lecteur du Totem Paper grandit au-dessus de Higher');
  ok(JSON.stringify(await pg.locator('#hi').boundingBox()) === JSON.stringify(anchor),
    'la lecture garde la position et la taille de Higher');
  await pg.waitForTimeout(600);
  ok(FILMS.length <= 2 && FILMS[0] === 'step_0_know_yourself.mp4',
    '§3 · seule l’étape SUIVANTE est préchargée (' + FILMS.join(', ') + ')');
  await pg.screenshot({ path: OUT + '/paper_0.png' });

  /* Le slogan avance la méthode : on l'enchaîne jusqu'au bout, en guettant le NOIR entre deux films. */
  const noirs = [];
  const badge = pg.locator('#slogan .hi-front use');
  const badges = [await badge.getAttribute('href')];
  for(let i = 1; i < 11; i++){
    await pg.evaluate(() => { window.__noir = 0; const v = [...document.querySelectorAll('#paper video')];
      const t0 = performance.now();
      (function f(){ if(!v.some(x => x.classList.contains('on') && x.getAttribute('src'))) window.__noir++;
        if(performance.now() - t0 < 500) requestAnimationFrame(f); })(); });
    await pg.click('#hi');
    await pg.waitForFunction(p => window.__totehm_boutique().paper.step === p, i, { timeout:15000 });
    badges.push(await badge.getAttribute('href'));
    await pg.waitForTimeout(520);
    noirs.push(await pg.evaluate(() => window.__noir));
  }
  const fin = await pg.evaluate(() => ({ step:window.__totehm_boutique().paper.step,
    face:document.querySelector('#slogan .hi-front use').getAttribute('href'),
    voies:[...document.querySelectorAll('#paper video')].filter(v => v.classList.contains('on')).length }));
  ok(fin.step === 10 && fin.voies === 1, '§3 · les onze étapes s’enchaînent, toujours une seule voie ' + JSON.stringify(fin));
  ok(!noirs.some(n => n > 0), '§3 · JAMAIS de noir entre deux films (' + noirs.join(',') + ' image(s) sans voie)');
  ok(FILMS.join(',') === ['step_0_know_yourself','step_1_repulsion','step_2_breath','step_3_amplify_breath','step_4_fully_aware',
      'step_5_determination','step_6_make_it_Happen','step_7_step_by_step','step_8_love_the_process','step_9_express','step_10_Time']
      .map(n => n + '.mp4').join(','),
    '§3 · les films dans l’ORDRE EXACT de `STEPS` (' + FILMS.length + ')');
  const sequence = ['slogan','grind','love','grind','grind','grind','slogan','slogan','love','slogan','slogan'];
  ok(badges.every((art,i)=>art==='#higher-'+sequence[i]), 'les variantes Higher suivent les onze films de la méthode Stoner');
  await pg.screenshot({ path: OUT + '/paper_10.png' });

  /* Un clic sur le film mène à la galerie de New York, sur le même site. */
  await pg.click('#paper-tap');
  await pg.waitForURL(/higher\.boutique\/new-york/, { timeout:10000 });
  ok(!/sso=/.test(pg.url()), '§3 · un clic sur le film mène à la galerie de New York, sur la boutique');
  await pg.goBack();
  await pg.waitForFunction(() => window.__totehm_boutique && document.querySelector('#bq-start'));

  await pg.click('#hi');
  await pg.waitForFunction(() => window.__totehm_boutique().paper.step === 0);
  await pg.click('#hi');
  await pg.waitForFunction(() => window.__totehm_boutique().paper.step === 1);
  ok(await pg.locator('#paper-prompt').isHidden(), 'la phrase d’accroche ne vit que pendant le premier film');
  await pg.click('#bq-select');
  await pg.waitForFunction(() => document.body.dataset.mode === 'search');
  await pg.waitForTimeout(300);
  const apres = await B(pg);
  ok(!apres.paper.on && apres.paper.loaded === 0 && await pg.evaluate(() => !document.getElementById('bq-start').hidden),
    '§3 · le mode prend la main : plus un film sur le réseau, le bouton revient ' + JSON.stringify(apres.paper));
  ok(await badge.getAttribute('href')==='#higher-slogan','Decode ramène le badge Higher classique');
  await pg.waitForFunction(() => document.activeElement?.id === 'decode-q');
  await pg.click('#bq-select');
  await pg.waitForFunction(() => document.body.dataset.mode === 'neutre');
  const avantTotehmize = await pg.locator('#hi').boundingBox();
  await pg.mouse.move(42,560);
  await pg.mouse.wheel(0,120);
  await pg.waitForFunction(() => document.getElementById('hi').getBoundingClientRect().top < 26);
  const enHaut = await pg.locator('#hi').boundingBox();
  ok(enHaut.y < avantTotehmize.y - 100 && enHaut.width === avantTotehmize.width,
    'le premier scroll remonte Higher sans changer sa taille');
  await pg.waitForFunction(() => window.__totehm_boutique().tz.ici === 'up');
  ok((await B(pg)).mode === 'totehmize' && !(await pg.locator('#bq-keys').isVisible())
    && await pg.locator('#tz-kind').isVisible() && !(await pg.locator('#conn-bar').isVisible())
    && await pg.locator('#tzv-element h2').count() === 0,
    'le premier scroll ouvre les options de vêtement en haut');
  await pg.keyboard.press('Escape');
  ok(!log.errors.filter(e => !/404|Failed to load|net::/.test(e)).length,
    'Totem Paper : aucune erreur ' + log.errors.slice(0, 2).join(' | '));
  await ctx.close();
}

// ══ 3 · MY ACCOUNT — LE CONTACT PART PAR L'EDGE FUNCTION ═════════════════════════════════════════
{
  const { pg, ctx, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network, functions });
  await pg.goto('https://www.higher.boutique/');
  await pg.waitForFunction(() => window.__totehm_boutique);
  await pg.click('#bq-flip');
  await pg.waitForFunction(() => window.__totehm_boutique().higher.pret);
  await pg.click('#hb-tabs button[data-hb-tab="contact"]');
  await pg.waitForTimeout(250);
  await pg.waitForSelector('#hb-contact-p #hb-contact');
  const champ = await pg.inputValue('#hb-contact [name="email"]');
  await pg.fill('#hb-contact [name="message"]', 'Hello from the street');
  await pg.click('#hb-contact button[type="submit"]');
  await pg.waitForTimeout(500);
  ok(champ === 'wah@example.test' && CONTACT && CONTACT.email === 'wah@example.test'
    && CONTACT.message === 'Hello from the street' && CONTACT.website === '',
    '§7 · l’onglet Contact envoie par l’Edge Function, avec le pot de miel vide ' + JSON.stringify(CONTACT && { e:CONTACT.email, m:CONTACT.message }));
  ok(!log.errors.filter(e => !/404|Failed to load|net::/.test(e)).length,
    'contact : aucune erreur ' + log.errors.slice(0, 2).join(' | '));
  await ctx.close();
}
await browser.close();
