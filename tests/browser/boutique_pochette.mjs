// higher.boutique — LA POCHETTE (28/11/2026). Zéro réseau.
// Wah : « moderniser la boutique sur la base de totehm.com, la gamifier, la rendre plus minimaliste ». On MESURE : les
// trois touches (▶ GREATNESS · ▭ SELECT · ⟲), la ligne du mode, le manche et ses gestes (chevrons, manche tiré,
// molette, doigt, clavier), les trois vues (↑ ma box · ← mon média · → mon spot) et ce qu'elles ouvrent, le Discover
// en couche, la méthode Stoner d'un tap sur le Higher, et MY ACCOUNT (dope news, contact).
// LANCER : node boutique_pochette.mjs /tmp
import { launch, page, ok } from './harness.mjs';
import fs from 'node:fs';
const OUT = process.argv[2] || '.';
const browser = await launch();

/* Un VRAI film (VP8/WebM, 2 s), repris du banc du luxe : la méthode doit enchaîner ses films. */
const WEBM = Buffer.from(/const WEBM = Buffer\.from\('([^']+)'/.exec(fs.readFileSync(new URL('./luxury.mjs', import.meta.url), 'utf8'))[1], 'base64');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const TOT = { stories:[{ id:'w1', text:'Slow is smooth', is:['focus'] }], visions:[{ id:'v1', text:'A studio by the sea', is:['express'] }],
  objectives:[{ id:'o1', text:'Marathon in May', is:['flow'] }], repulsions:[{ id:'r1', text:'Scrolling at night', is:['focus'] }],
  habits:[{ t:'Run the hill', i:'fight' }, { t:'Cold shower', is:['fight', 'focus'] }, { t:'Run the hill', i:'fight' }] };
const rpc = { my_totehm: TOT, my_boutique_board: () => ({ signed_in:true, pseudo:'Vallerand', cloths:[], luxury:[] }),
  my_media_shots: [{ id:'em1', kind:'w', ref:'w1', path:'u/m-1.jpg', txt:'sea' }, { id:'em2', kind:'h', ref:'Run the hill', path:'u/m-2.jpg', txt:'hill' }],
  spot_get: () => ({ok:true,spot:{exact:{lat:38.7223,lng:-9.1393}}}),
  my_spot_shots: [{ id:'sp1', habit:'Run the hill', path:'u/s-1.jpg', txt:'Lisbon' }] };
const tables = { totehm_cloth_support:[{ max_pieces:50, claimed:3 }], profiles:[{ pseudo:'Vallerand' }], subscribers:[] };
let CONTACT = null;
const functions = { contact: b => { CONTACT = b; return { ok:true }; } };
const SIGNES = [];
const network = (url, req) => {
  if(url.pathname.startsWith('/storage/v1/object/public/stoner-method/')) return { status:200, contentType:'video/webm', body:WEBM };
  if(url.pathname.startsWith('/storage/v1/object/public/higher_boutique/')) return { status:200, contentType:'video/webm', body:WEBM };
  /* La signature GROUPÉE des vignettes (`createSignedUrls`) : un tableau, chemin par chemin. */
  const m = /^\/storage\/v1\/object\/sign\/([\w-]+)$/.exec(url.pathname);
  if(m && req.method() === 'POST'){ const b = JSON.parse(req.postData() || '{}'); SIGNES.push(m[1]);
    return { status:200, contentType:'application/json', body: JSON.stringify((b.paths || []).map(p => ({ path:p, error:null, signedURL:'/object/sign/' + m[1] + '/' + p + '?token=t' }))) }; }
  if(url.pathname.startsWith('/storage/v1/object/sign/')&&req.method()==='GET')
    return {status:200,contentType:'image/png',body:PNG};
  if(url.host === 'www.totehm.space' && ['/', '/new-york'].includes(url.pathname)) return { status:200, contentType:'text/html', body:'<!doctype html><title>Totehm Space</title>' };
  if(url.host === 'www.totehm.com') return { status:200, contentType:'text/html', body:'<!doctype html><title>auth</title>' };
  return null;
};
const B = pg => pg.evaluate(() => window.__totehm_boutique());

for (const viewport of [{ width:320, height:568 }, { width:390, height:664 }, { width:568, height:320 }]) {
  const { pg, ctx } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', tables, session:false, hasTouch:true, viewport });
  await pg.goto('https://www.higher.boutique/');
  await pg.waitForFunction(() => window.__totehm_boutique && document.querySelector('#bq-start').classList.contains('eco-text-btn'));
  const cut = await pg.evaluate(() => {
    const bounds = selector => document.querySelector(selector).getBoundingClientRect();
    const inside = (inner, outer) => inner.left >= outer.left && inner.right <= outer.right
      && inner.top >= outer.top && inner.bottom <= outer.bottom;
    const screen = { left:0, top:0, right:innerWidth, bottom:innerHeight };
    const controls = ['#conn-bar', '#hi', '#bq-start', '#bq-select', '#bq-flip', '#bjoy', '#bq-sticker', '.mc-terms'];
    const cut = controls.filter(selector => !inside(bounds(selector), screen));
    for (const selector of ['#bq-start', '#bq-select']) {
      if (!inside(bounds(selector + ' .k2l'), bounds(selector))) cut.push(selector + ' .k2l');
    }
    if (bounds('#bq-line').bottom > bounds('#bjoy').top) cut.push('#bq-line');
    return cut;
  });
  ok(!cut.length, `${viewport.width} × ${viewport.height} · l'accueil tient à l'écran (${cut.join(', ') || 'toutes les commandes visibles'})`);
  await pg.tap('#bq-select');
  ok((await B(pg)).mode === 'streetwear', `${viewport.width} × ${viewport.height} · SELECT reste utilisable au doigt`);
  await ctx.close();
}

// ══ 1 · SANS COMPTE — la pochette, SELECT, GREATNESS, la porte ═══════════════════════════════════════════
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, functions, network, session:false });
  await pg.goto('https://www.higher.boutique/');
  await pg.waitForFunction(() => window.__totehm_boutique && /47 pieces left/.test(document.querySelector('#sw-col-sold').textContent));
  await pg.waitForTimeout(500);   // la ligne du mode arrive en fondu (0,35 s)
  const p = await pg.evaluate(() => {
    const r = s => document.querySelector(s).getBoundingClientRect(), vu = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > .5 && e.getBoundingClientRect().height > 0; };
    const hi = r('#hi'), keys = r('#bq-keys'), joy = r('#bj-box'), st = r('#bq-sticker'), tm = r('.mc-terms');
    return { mode: document.body.dataset.mode, lux: getComputedStyle(document.querySelector('#bq-select .bq-lx')).color,
      sw: getComputedStyle(document.querySelector('#bq-select .bq-sw')).color, ligneLx: vu('.bq-l-lx'), ligneSw: vu('.bq-l-sw'),
      start: document.querySelector('#bq-start').classList.contains('is-start'), flip: document.querySelector('#bq-flip').classList.contains('k2'),
      ordre: hi.bottom < keys.top && keys.bottom < joy.top, joyBas: joy.bottom > innerHeight * .78 && Math.abs(joy.left + joy.width / 2 - innerWidth / 2) < 2,
      sticker: document.querySelector('#bq-sticker').getAttribute('href'), stickerCoin: st.right > innerWidth - 40 && st.bottom > innerHeight - 120 && st.left > r('#bjoy').right,
      termes: tm.left < 40, decode: vu('#bn-dn .bj-label') };
  });
  ok(p.mode === 'luxury' && /255, 255, 255/.test(p.lux) && !/255, 255, 255/.test(p.sw) && p.ligneLx && !p.ligneSw,
    '28/11 · LUXURY allumé par défaut (Wah : « en premier, totehmize a stuff and cloth »), sa ligne seule : Hermès · LV · Gucci ' + JSON.stringify(p));
  ok(p.start && p.flip && p.ordre && p.joyBas, '28/11 · le Higher, puis ▶ ▭ ⟲, puis le manche en bas au centre — comme l\'atterrissage de totehm.com');
  ok(p.sticker === 'https://www.totehm.com' && p.stickerCoin && p.termes, '28/11 · le sticker Parental Advisory à droite, vers totehm.com, et les conditions à gauche');
  ok(p.decode, '28/11 · sans compte, DECODE se lit sous la flèche du bas');
  await pg.screenshot({ path: OUT + '/bp_landing.png' });
  // ▭ SELECT : les deux modes se voient, l'actif s'allume, sa ligne change — et le choix se retient.
  await pg.click('#bq-select'); await pg.waitForTimeout(450);
  const s = await pg.evaluate(() => ({ mode: document.body.dataset.mode, sw: getComputedStyle(document.querySelector('#bq-select .bq-sw')).color,
    ligne: document.querySelector('.bq-l-sw').textContent.replace(/\s+/g, ' ').trim(), o: +getComputedStyle(document.querySelector('.bq-l-sw')).opacity }));
  ok(s.mode === 'streetwear' && /255, 255, 255/.test(s.sw) && /Totehm x Champion 2026/.test(s.ligne) && /47 pieces left/.test(s.ligne) && s.o > .9,
    '28/11 · SELECT : STREETWEAR s\'allume, sa ligne dit la collection et ce qu\'il en reste ' + JSON.stringify(s));
  await pg.reload(); await pg.waitForFunction(() => window.__totehm_boutique);
  ok((await B(pg)).mode === 'streetwear', '28/11 · le mode choisi est retenu pour ce navigateur');
  await pg.click('#bq-start');
  await pg.waitForFunction(() => {
    const film = document.querySelector('#gt-vid');
    return window.__totehm_boutique().great && !film.paused && film.readyState >= 2;
  });
  const g = await pg.evaluate(() => ({
    source: document.querySelector('#gt-vid').currentSrc,
    texte: document.querySelector('#gt-go').textContent,
    lien: document.querySelector('#gt-go').href,
    videos: document.querySelectorAll('#bxd video').length,
    autres: document.querySelectorAll('#bxd iframe, #bxd .dc-s').length,
    manche: getComputedStyle(document.querySelector('#bjoy')).visibility
  }));
  ok(g.source.endsWith('/same_but_opposite.mp4') && g.texte === 'Enter the New York space'
     && g.lien === 'https://www.totehm.space/new-york' && g.videos === 1 && g.autres === 0 && g.manche === 'hidden',
    'GREATNESS joue le film et affiche le lien vers l’espace New York ' + JSON.stringify(g));
  await pg.keyboard.press('ArrowDown');
  ok((await B(pg)).great && await pg.locator('#gt-go').isVisible(), 'la flèche du bas reste dans le lecteur');
  await pg.waitForFunction(() => getComputedStyle(document.querySelector('#bxd')).opacity === '1');
  await pg.screenshot({ path: OUT + '/bp_greatness.png' });
  await pg.click('#bxd-x');
  await pg.waitForFunction(() => !window.__totehm_boutique().great && document.querySelector('#gt-vid').paused);
  ok(await pg.evaluate(() => document.activeElement.id === 'bq-start'), 'la croix arrête le film et rend le focus à GREATNESS');
  // Les deux services s’ouvrent depuis le joystick sans lancer un projet.
  await pg.mouse.move(195,560);await pg.mouse.wheel(0,240);
  await pg.getByRole('dialog',{name:'Dope news'}).waitFor();
  await pg.locator('#hb-news-n').waitFor();
  ok(!(await pg.locator('#hb-contact').isVisible()),'la molette ouvre News dans son tiroir');
  await pg.click('#hb-x');
  await pg.waitForFunction(()=>!window.__totehm_boutique().higher.ouvert);
  await pg.getByRole('button',{name:'Contact',exact:true}).click();
  await pg.getByRole('dialog',{name:'Contact'}).waitFor();
  await pg.locator('#hb-contact').waitFor();
  ok(!(await pg.locator('#hb-news-n').isVisible()),'un appui au centre ouvre Contact seul');
  await pg.click('#hb-x');
  await pg.waitForFunction(()=>!window.__totehm_boutique().higher.ouvert);
  await Promise.all([pg.waitForURL('**/streetwear'),pg.click('#bn-lf')]);
  await pg.waitForFunction(()=>window.__totehm_cloth?.().ready);
  ok(await pg.getByRole('button',{name:'Unfold my TOTEHM'}).isVisible(),'à gauche, Streetwear s’ouvre sur le TOTEHM');
  const porte=pg.waitForRequest(r=>/www\.totehm\.com\/auth\?client=boutique/.test(r.url()));
  await pg.getByRole('button',{name:'Unfold my TOTEHM'}).click();
  ok(!!(await porte),'un visiteur se connecte au moment de déplier son TOTEHM');
  ok(!log.errors.filter(e=>!/404|Failed to load/.test(e)).length,'sans compte : aucune erreur');
  await pg.context().close();
}

// ══ 2 · CONNECTÉ — les sources de projet restent disponibles par lien ══
{
  const { pg, ctx, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, functions, network, session:true, hasTouch:true });
  const versSource=async view=>{
    await pg.goto('https://www.higher.boutique/?view='+view+'&mode=luxury');
    await pg.waitForSelector('#bv.is-open');
  };
  await versSource('box');
  const select=await pg.locator('#bq-select').elementHandle();
  const logo = pg.getByRole('button',{name:'Unfold my TOTEHM'});
  ok(await logo.evaluate(b=>b===document.activeElement && b.querySelectorAll('use').length===3)
     && await pg.getByRole('button',{name:'My story',exact:true}).count()===0,
    '↑ · le logo seul ouvre le sélecteur');
  await logo.press('Enter');
  const story = pg.getByRole('button',{name:'My story',exact:true});
  const grind = pg.getByRole('button',{name:'My grind',exact:true});
  const vision = pg.getByRole('button',{name:'My vision',exact:true});
  ok(await story.isVisible() && await grind.isVisible() && await vision.isVisible(),
    'le logo se déploie en trois touches STORY · GRIND · VISION');
  await grind.tap();
  const stack = await pg.evaluate(()=>{
    const parent = document.querySelector('.bv-grind').getBoundingClientRect();
    const keys = [...document.querySelectorAll('#bv-grind-views button')];
    const rects = keys.map(key=>key.getBoundingClientRect());
    return keys.map((key,i)=>({ view:key.dataset.bvView, min:rects[i].top>=parent.top,
      max:rects[i].bottom<=parent.bottom, separate:i===0||rects[i].top>=rects[i-1].bottom }));
  });
  ok(stack.map(k=>k.view).join() === 'objectives,habits,repulsions' && stack.every(k=>k.min&&k.max&&k.separate)
     && await grind.count()===0 && await pg.locator('#bv-list .bv-bx').count()===4,
    'GRIND · les trois touches seules restent dans le papier et les box du GRIND se voient ensemble');
  const habits = pg.getByRole('button',{name:'My habits',exact:true});
  await habits.press('Space');
  const h = await pg.evaluate(() => ({
    n: document.querySelectorAll('#bv-list .bv-bx').length,
    natif: [...document.querySelectorAll('#bv-list .bv-bx')].every(b => b.classList.contains('dc-bx')),
    peau: getComputedStyle(document.querySelector('#bv-list .bv-bx')).backgroundColor, mode: document.body.dataset.mode,
    hab: [...document.querySelectorAll('#bv-list .bv-bx')].find(b => /Run the hill/.test(b.textContent))?.dataset.bvRef }));
  ok(await habits.getAttribute('aria-pressed')==='true' && h.n===2 && h.natif && h.peau==='rgb(51, 51, 102)' && h.mode==='luxury'
     && await habits.locator('span').evaluate(el=>getComputedStyle(el).textDecorationLine==='none'),
    'HABITS · deux box natives, avec une Habit en double comptée une fois ' + JSON.stringify(h));
  ok(h.hab === 'Run the hill', 'une Habit garde son texte comme référence · ' + h.hab);
  const habitsLink=pg.locator('#bv-list .bv-bx').first();
  await select.click();
  ok(await select.evaluate(b=>b.parentElement.id==='bv-select-slot') && await habits.getAttribute('aria-pressed')==='true'
    && (await B(pg)).mode==='streetwear' && await habitsLink.isVisible(), '↑ la touche SELECT d’origine suit la vue et garde la box sélectionnée');
  await select.click();
  await pg.waitForFunction(() => getComputedStyle(document.querySelector('#bv-grind-views')).opacity==='1'
    && document.querySelector('.bv-vision').getAnimations().length===0);
  await pg.screenshot({ path: OUT + '/bp_up.png' });
  await vision.click();
  ok(await pg.getByRole('button',{name:'My habits',exact:true}).count()===0 &&
     await pg.locator('#bv-list .bv-bx').count()===1 && /studio by the sea/.test(await pg.locator('#bv-list').textContent()),
    'VISION replie la pile et ouvre sa box');
  const close = pg.locator('#bv-x');
  const capuchon = await close.evaluate(b=>({w:b.offsetWidth,stroke:getComputedStyle(b.querySelector('svg')).stroke,base:getComputedStyle(b,'::before').content}));
  ok(capuchon.w===40 && capuchon.stroke==='rgb(176, 176, 186)' && capuchon.base==='""', 'la croix reprend le capuchon et son glyphe gris');
  await close.tap();
  /* 30/11 — LE CENTRE EST UN ARRÊT (la croix de totehm.com) : un geste pendant que la vue rentre est perdu ; on attend qu'elle soit rentrée. */
  await pg.waitForFunction(()=>!window.__totehm_boutique().vue && !document.querySelector('#bv.is-on'));
  ok(await select.evaluate(b=>b.parentElement.id==='bq-keys'), 'la même touche SELECT revient sur l’accueil');
  await versSource('box');
  ok(await logo.isVisible() && await pg.getByRole('button',{name:'My story',exact:true}).count()===0,
    'la croix rend la main au manche et la vue repart du logo');
  await logo.click();
  await story.click();
  ok(await pg.locator('#bv-list .bv-bx').count()===1
    && await pg.locator('#bv-list .bv-bx').getAttribute('data-bv-kind')==='story',
    'STORY affiche sa box dans le sélecteur');
  await pg.click('#bv-list .bv-bx');
  await pg.waitForSelector('#bv-project .bp-box');
  ok(await pg.locator('#bv-project [data-bp="continue"]').count()===0, 'la box ouvre d’abord le choix de sa matière');
  await pg.click('#bv-project [data-bp="photos"]');
  const versBox = pg.waitForRequest(r => /\/luxury\?project=[0-9a-f-]+$/.test(r.url()));
  await pg.click('#bv-project [data-bp="continue"]');
  ok(!!(await versBox), 'la box puis les photos passent au parcours Luxury');
  await versSource('media');
  const selectEnVue=pg.locator('#bv-select-slot #bq-select');
  // ← — mon média : des tuiles PERFORÉES (la grille de gauche de COM), vignette d'abord.
  await pg.waitForFunction(() => window.__totehm_boutique().vue === 'g'
    && document.querySelector('#bv-list .sh-t img[src]')?.getAttribute('src').includes('m-1.jpg.jpg'));
  const gm = await pg.evaluate(() => ({ n: document.querySelectorAll('#bv-list .sh-t.m').length,
    perfo: /svg/.test(getComputedStyle(document.querySelector('#bv-list .sh-t.m .sh-photo')).maskImage || getComputedStyle(document.querySelector('#bv-list .sh-t.m .sh-photo')).webkitMaskImage || ''),
    vignette: /m-1\.jpg\.jpg/.test(document.querySelector('#bv-list .sh-t img').getAttribute('src')),
    boxes: [...document.querySelectorAll('#bv-list .sh-t .dc-bx .nm')].map(b => b.textContent) }));
  ok(gm.n === 2 && gm.perfo && gm.vignette && SIGNES.includes('element-media'),
    '28/11 · ← (au clavier) : mes photos, perforées comme la grille de gauche de COM, la VIGNETTE d\'abord ' + JSON.stringify(gm));
  ok(gm.boxes.join('|')==='Slow is smooth|Run the hill','chaque média indique sa box liée');
  await selectEnVue.click();
  ok((await pg.locator('#bv-copy').textContent()).includes('create a Totehm Cloth')
    && await pg.locator('#bv-add').evaluate(b=>b.tagName==='BUTTON'),
    '← le mode commute sur place et la prise se fait dans Higher');
  await pg.locator('#bv-list .sh-t').first().click();
  ok(await pg.locator('#bv-project .bp-hero').isVisible()
    && await pg.locator('#bv-project [data-bp="include"]').getAttribute('aria-pressed')==='false'
    && (await pg.locator('#bv-project [data-bp="continue"]').textContent()).includes('Streetwear'),
    '← la photo est en premier et sa box est une option');
  await selectEnVue.click();
  await pg.click('#bv-project [data-bp="back"]');
  await pg.keyboard.press('Escape');
  await pg.waitForFunction(() => !window.__totehm_boutique().vue && !document.querySelector('#bv.is-on'));
  // → — mon spot : par le MANCHE tiré à droite.
  const jb = await pg.evaluate(() => { const r = document.querySelector('#bj-box').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await pg.mouse.move(jb.x, jb.y); await pg.mouse.down();
  for(let i = 1; i <= 6; i++) await pg.mouse.move(jb.x + i * 6, jb.y);
  const vise = await pg.evaluate(() => document.querySelector('#bjoy').classList.contains('vers-d'));
  await pg.mouse.up();
  await pg.waitForURL('**/luxury');
  ok(vise && await pg.getByRole('button',{name:'Unfold my TOTEHM'}).isVisible(),'le manche tiré à droite ouvre Luxury sur le TOTEHM');
  await versSource('spot');
  await pg.waitForFunction(() => window.__totehm_boutique().vue === 'd' && document.querySelectorAll('#bv-list .sh-t.s').length === 1);
  const sp = await pg.evaluate(() => {
    const t=document.querySelector('#bv-list .sh-t.s'), photo=t.querySelector('.sh-photo'), r=photo.getBoundingClientRect();
    return {coins:getComputedStyle(photo).borderRadius,photo:[r.width,r.height], lieu:t.querySelector('.sh-place').textContent,
      box:t.querySelector('.dc-bx .nm').textContent};
  });
  ok(vise && sp.coins==='50%' && Math.abs(sp.photo[0]-sp.photo[1])<1 && sp.lieu==='Lisbon'
    && sp.box==='Run the hill',
    '→ le spot reste rond et indique la Habit liée ' + JSON.stringify(sp));
  await pg.click('#bv-layout');   /* World ⇄ Grid : une touche SELECT */
  await pg.waitForFunction(()=>document.querySelector('#bv-map-note').textContent.includes('Choose a point'));
  const centre=await pg.locator('#rdr-map').boundingBox();
  await pg.mouse.click(centre.x+centre.width/2,centre.y+centre.height/2);
  await pg.waitForSelector('#bv-map-pick .dc-bx');
  ok(await pg.locator('#bv-list').isHidden() && await pg.locator('#bv-map-pick .nm').textContent()==='Run the hill',
    'World · le repère ouvre le spot et sa box');
  await selectEnVue.click();
  await pg.click('#bv-map-pick .sh-t');
  ok(await pg.locator('#bv-project .bp-hero').isVisible()
    && (await pg.locator('#bv-project [data-bp="continue"]').textContent()).includes('Streetwear'),
    'World · le repère choisi ouvre le projet dans le mode actif');
  await selectEnVue.click();
  await pg.click('#bv-project [data-bp="back"]');
  await pg.click('#bv-layout');
  ok(await pg.locator('#bv-map').isHidden() && await pg.locator('#bv-list .sh-t.s').isVisible(),
    'Grid · le spot reste disponible après le globe');
  await pg.click('#bv-x');
  await pg.waitForFunction(() => !window.__totehm_boutique().vue && !document.querySelector('#bv.is-on'));
  // ↑ au DOIGT : glisser vers le haut, hors du Higher.
  const cdp = await ctx.newCDPSession(pg);
  const pt = (x, y) => [{ x, y, radiusX:10, radiusY:10, force:1, id:1 }];
  await cdp.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints: pt(195, 620) });
  for(let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints: pt(195, 620 - i * 20) });
  await cdp.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints: [] });
  await pg.getByRole('dialog',{name:'Dope news'}).waitFor();
  await pg.locator('#hb-news-n').waitFor();
  ok(await pg.locator('#hb-news-n').isVisible(),'au doigt, glisser vers le haut ouvre News');
  await pg.click('#hb-x');
  await pg.waitForFunction(() => !window.__totehm_boutique().higher.ouvert);
  // Le Higher ouvre la page de Space adaptée à la boutique, au doigt.
  await Promise.all([pg.waitForURL('**/higher'), pg.tap('#hi')]);
  const player = pg.locator('#stoner-player');
  const film = pg.locator('#vid-wrap > video.on');
  await film.waitFor();
  const mobileVideo = await film.boundingBox();
  ok(Math.abs(mobileVideo.width-Math.min(390*.66,844*.4,280))<1 && Math.abs(mobileVideo.x+mobileVideo.width/2-195)<1,
    'Higher · sur téléphone, le lecteur est centré et adapté à la fenêtre');
  ok(/step_0_know_yourself\.mp4$/.test(await film.getAttribute('src'))
    && await pg.locator('#vid-wrap > video').count() === 2
    && await film.evaluate(v => getComputedStyle(v).borderWidth) === '0px',
    'Higher · les deux voies du lecteur jouent les films sans cadre');
  ok(await pg.locator('#neuro-panel, #neuro-toggle, #neuro-content').count() === 0
    && !(await player.innerText()).includes('Neurological'),
    'Higher · plus aucune raison neurologique sur la page');
  await pg.tap('#btn-low');
  await pg.waitForFunction(() => document.querySelector('#vid-wrap > video.on')?.dataset.step === '1');
  ok(!(await player.innerText()).includes('Repulse mentally'),
    'Higher · Low ouvre la première étape, sans la consigne corail');
  await pg.screenshot({ path: OUT + '/bp_methode.png' });
  await pg.goBack();
  await pg.waitForFunction(() => window.__totehm_boutique && !window.__totehm_boutique().higher.ouvert);
  // ⟲ — MON TABLEAU · MY ACCOUNT : dope news d'un tap, le contact.
  await pg.waitForTimeout(700);
  await pg.click('#bq-flip');
  await pg.waitForFunction(() => window.__totehm_boutique().higher.pret && window.__totehm_boutique().higher.mode === 'board');
  await pg.click('#hb-tabs button[data-hb-tab="account"]');
  await pg.waitForSelector('#hb-account [data-hb-news]');
  await pg.click('#hb-account [data-hb-news]');
  await pg.waitForFunction(() => /you're in|already in/.test(document.querySelector('#hb-news-n').textContent));
  ok(true, '28/11 · MY ACCOUNT : dope news d\'un tap — l\'adresse est celle de la session');
  const champ = await pg.evaluate(() => document.querySelector('#hb-contact [name="email"]').value);
  await pg.fill('#hb-contact [name="message"]', 'Hello from the street');
  await pg.click('#hb-contact button[type="submit"]');
  await pg.waitForFunction(() => /sent/.test(document.querySelector('#hb-contact-n').textContent));
  ok(champ === 'wah@example.test' && CONTACT && CONTACT.email === 'wah@example.test' && CONTACT.message === 'Hello from the street' && CONTACT.website === '',
    '28/11 · le contact part par la fonction `contact` (jamais un `mailto:`), le pot de miel vide ' + JSON.stringify(CONTACT));
  await pg.screenshot({ path: OUT + '/bp_account.png' });
  log.errors = log.errors.filter(e => !/404|Failed to load/.test(e));
  ok(!log.errors.length, 'connecté : aucune erreur ' + log.errors.join(' | '));
  await pg.context().close();
}

// Les formulaires du TOTEHM ramènent à la bonne vue avec la prise prête à choisir.
{
  const origin = 'https://www.higher.boutique';
  const { pg, ctx, log } = await page(browser, {
    dir:'boutique', origin, network, session:false, viewport:{ width:1360, height:900 }
  });
  await pg.goto(origin);
  await pg.waitForFunction(() => window.__totehm_boutique);
  const homeHigher = pg.locator('#hi');
  const raised = await homeHigher.locator('.higher-key-base').evaluate(base => getComputedStyle(base).transform);
  ok(raised.endsWith(', 4)'), 'Higher · le recto de la boutique reprend le socle des touches du sélecteur');
  await Promise.all([pg.waitForURL(origin + '/higher'), homeHigher.press('Enter')]);
  const player = pg.locator('#stoner-player');
  const film = await pg.locator('#vid-wrap').boundingBox();
  ok(film.width===340 && (film.x+film.width/2)===680,
    'Higher · sur ordinateur, le cadre vidéo reste centré et plafonné à 340 px');
  ok(await pg.locator('#totehm-mid').getAttribute('href') === 'https://www.totehm.com/'
    && (await pg.locator('#totehm-mid').textContent()).trim() === 'Write my Totehm'
    && await pg.locator('#go-higher-mid').getAttribute('href') === 'https://www.totehm.space/new-york',
    'Higher · le bouton Write my Totehm mène à totehm.com');
  await pg.locator('#btn-high-blue').click();
  const higher = pg.locator('#btn-slogan');
  await pg.waitForFunction(() => !document.querySelector('#btn-slogan').hasAttribute('aria-busy'));
  const key = await higher.boundingBox();
  await pg.mouse.move(key.x + key.width / 2, key.y + key.height / 2);
  await pg.mouse.down();
  await pg.waitForFunction(() => getComputedStyle(document.querySelector('#btn-slogan .higher-key-face')).transform.endsWith(', 3)'));
  await pg.mouse.move(0, 0);
  await pg.mouse.up();
  ok(await higher.evaluate(button => !button.classList.contains('is-press')), 'Higher · la touche des étapes s’enfonce puis se relève');
  for(let step = 2; step <= 10; step++) {
    await pg.waitForFunction(index => document.querySelector('#vid-wrap > video.on')?.dataset.step === String(index)
      && !document.querySelector('#btn-slogan').hasAttribute('aria-busy'), step);
    await higher.click();
  }
  await pg.locator('#close-screen').waitFor();
  ok(await pg.locator('#go-totehm').getAttribute('href') === 'https://www.totehm.com/'
    && (await pg.locator('#go-totehm').textContent()).trim() === 'Write my Totehm'
    && await pg.locator('#go-higher').getAttribute('href') === 'https://www.totehm.space/new-york'
    && (await pg.locator('#go-higher').textContent()).trim() === 'Get Higher to get it'
    && !(await player.innerText()).includes('Make it Happen')
    && await pg.locator('#wa-btn').getAttribute('href') === '/',
    'Higher · High part du souffle et permet de parcourir chaque étape jusqu’à la signature finale');
  const errors = log.errors.filter(error => error.startsWith('pageerror:'));
  ok(!errors.length, 'Higher · aucune erreur JavaScript ' + errors.join(' | '));
  await ctx.close();
}

{
  const { pg } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, functions, network });
  await pg.goto('https://www.higher.boutique/?view=spot&mode=streetwear&shot=sp1');
  await pg.waitForSelector('#bv-list .sh-t.is-new');
  ok((await B(pg)).vue==='d' && (await B(pg)).mode==='streetwear' &&
    (await pg.locator('#bv-list .sh-t.is-new .dc-bx .nm').textContent())==='Run the hill',
    'retour à Higher · la nouvelle prise est repérée, avec le mode choisi et sa box');
  await pg.context().close();
}

// /greatness reste une entrée directe vers le lecteur.
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, functions, network, session:false });
  await pg.goto('https://www.higher.boutique/greatness');
  await pg.waitForFunction(() => window.__totehm_boutique?.().great && !document.querySelector('#gt-vid').paused);
  await pg.click('#gt-go');
  await pg.waitForURL('https://www.totehm.space/new-york');
  ok(await pg.title() === 'Totehm Space', 'le bouton Enter the New York space mène à totehm.space/new-york');
  ok(!log.errors.filter(e => !/404|Failed to load/.test(e)).length, '/greatness : aucune erreur ' + log.errors.join(' | '));
}
await browser.close();
