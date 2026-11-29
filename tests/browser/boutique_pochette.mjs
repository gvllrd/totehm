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
const TOT = { stories:[{ id:'w1', text:'Slow is smooth', is:['focus'] }], visions:[{ id:'v1', text:'A studio by the sea', is:['express'] }],
  objectives:[{ id:'o1', text:'Marathon in May', is:['flow'] }], repulsions:[{ id:'r1', text:'Scrolling at night', is:['focus'] }],
  habits:[{ t:'Run the hill', i:'fight' }, { t:'Cold shower', is:['fight', 'focus'] }, { t:'Run the hill', i:'fight' }] };
const rpc = { my_totehm: TOT, my_boutique_board: () => ({ signed_in:true, pseudo:'Vallerand', cloths:[], luxury:[] }),
  my_media_shots: [{ id:'em1', kind:'w', ref:'w1', path:'u/m-1.jpg', txt:'sea' }, { id:'em2', kind:'h', ref:'Run the hill', path:'u/m-2.jpg', txt:'hill' }],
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
  if(url.host === 'www.totehm.com') return { status:200, contentType:'text/html', body:'<!doctype html><title>auth</title>' };
  return null;
};
const B = pg => pg.evaluate(() => window.__totehm_boutique());

// ══ 1 · SANS COMPTE — la pochette, SELECT, le Discover, la porte ═══════════════════════════════════════════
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
      sticker: document.querySelector('#bq-sticker').getAttribute('href'), stickerCoin: st.left < 40 && st.bottom > innerHeight - 120,
      termes: tm.right > innerWidth - 40, decode: vu('#bn-dn-w') };
  });
  ok(p.mode === 'luxury' && /255, 255, 255/.test(p.lux) && !/255, 255, 255/.test(p.sw) && p.ligneLx && !p.ligneSw,
    '28/11 · LUXURY allumé par défaut (Wah : « en premier, totehmize a stuff and cloth »), sa ligne seule : Hermès · LV · Gucci ' + JSON.stringify(p));
  ok(p.start && p.flip && p.ordre && p.joyBas, '28/11 · le Higher, puis ▶ ▭ ⟲, puis le manche en bas au centre — comme l\'atterrissage de totehm.com');
  ok(p.sticker === 'https://www.totehm.com' && p.stickerCoin && p.termes, '28/11 · le sticker Parental Advisory dans le coin, vers totehm.com ; les conditions dans l\'autre');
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
  // ▶ GREATNESS : le Discover en couche, la vidéo d'abord, le geste du mode sous l'écran.
  await pg.click('#bq-start');
  await pg.waitForFunction(() => document.querySelector('#bxd.is-open iframe'));
  const fr = await (await pg.$('#bxd iframe')).contentFrame();
  await fr.waitForFunction(() => window.__totehm_greatness && window.__totehm_greatness().video.src);
  const g = await fr.evaluate(() => window.__totehm_greatness());
  const src = await pg.getAttribute('#bxd iframe', 'src'), allow = await pg.getAttribute('#bxd iframe', 'allow');
  ok(g.embed && g.i === 0 && g.n === 6 && g.mode === 'streetwear' && g.cta === 'streetwear' && /\/greatness\?embed=1&mode=streetwear&in=0/.test(src) && /autoplay/.test(allow),
    '28/11 · ▶ GREATNESS : le Discover en couche (même origine), Think same but opposite d\'abord, le geste du mode dessous ' + JSON.stringify({ g, src }));
  ok((await B(pg)).great && await pg.evaluate(() => getComputedStyle(document.querySelector('#bjoy')).visibility === 'hidden'),
    '28/11 · la couche ouverte, la pochette se tait dessous');
  await fr.press('body', 'ArrowDown'); await pg.waitForTimeout(800);
  const g2 = await fr.evaluate(() => window.__totehm_greatness());
  ok(g2.i === 1 && g2.cta === 'streetwear' && g2.video.paused, '28/11 · un écran plus loin : la vidéo s\'arrête, le vrai vêtement paraît ' + JSON.stringify(g2));
  await fr.evaluate(() => window.TOTEHM_DISCOVER && document.querySelector('#gt'));
  await fr.click('#gt-x');
  await pg.waitForFunction(() => !window.__totehm_boutique().great && !document.body.classList.contains('is-great'));
  ok(true, '28/11 · la croix du Discover referme la couche, l\'accueil n\'a pas bougé');
  // ↑ par la MOLETTE, sans compte : le Discover (comme le scroll de totehm.com sans compte).
  await pg.mouse.move(195, 560); await pg.mouse.wheel(0, 240);
  await pg.waitForFunction(() => window.__totehm_boutique().great);
  ok(true, '28/11 · la molette vers le haut, sans compte : le Discover');
  await fr.evaluate(() => document.querySelector('#gt-x').click());
  await pg.waitForFunction(() => !window.__totehm_boutique().great);
  ok(!log.errors.filter(e => !/404|Failed to load/.test(e)).length, 'sans compte : aucune erreur ' + log.errors.join(' | '));
  // ← sans compte : la porte (totehm.com/auth, PKCE).
  const porte = pg.waitForRequest(r => /www\.totehm\.com\/auth\?client=boutique/.test(r.url()));
  await pg.click('#bn-lf');
  ok(!!(await porte), '28/11 · ← sans compte : la porte de totehm.com — on ne choisit pas un média sans TOTEHM');
  await pg.context().close();
}

// ══ 2 · CONNECTÉ — ↑ ← →, la méthode, ⟲ et MY ACCOUNT ══════════════════════════════════════════════════════
{
  const { pg, ctx, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, functions, network, session:true, hasTouch:true });
  await pg.goto('https://www.higher.boutique/');
  await pg.waitForFunction(() => window.__totehm_boutique && document.body.classList.contains('is-in'));
  ok(await pg.evaluate(() => getComputedStyle(document.querySelector('#bn-dn-w')).display === 'none'), '28/11 · connecté, la flèche du bas se passe de son mot');
  // ↑ — ma box : le TOTEHM, dans l'ordre de streetwear, chaque box dans son rendu natif.
  await pg.click('#bn-up');
  await pg.waitForFunction(() => window.__totehm_boutique().vue === 'h' && document.querySelectorAll('#bv-list .bv-bx').length);
  const h = await pg.evaluate(() => ({ groupes: [...document.querySelectorAll('#bv-list .bv-g')].map(e => e.textContent),
    n: document.querySelectorAll('#bv-list .bv-bx').length, natif: [...document.querySelectorAll('#bv-list .bv-bx')].every(b => b.classList.contains('dc-bx')),
    peau: getComputedStyle(document.querySelector('#bv-list .bv-bx')).backgroundColor, mode: document.querySelector('#bv-mode').textContent,
    hab: [...document.querySelectorAll('#bv-list .bv-bx')].find(b => /Run the hill/.test(b.textContent))?.dataset.href }));
  ok(h.groupes.join(',') === 'my story,my objectives,my habits,my repulsions,my vision' && h.n === 6 && h.natif && h.peau === 'rgb(116, 49, 105)' && h.mode === 'luxury',
    '28/11 · ↑ : mon TOTEHM, cinq vues dans l\'ordre de streetwear, une Habit en double comptée une fois, la box native ' + JSON.stringify(h));
  ok(h.hab === '/luxury?wear=habit%3ARun%20the%20hill', '28/11 · une Habit a son TEXTE pour référence, et le mode allumé décide de l\'achat · ' + h.hab);
  await pg.screenshot({ path: OUT + '/bp_up.png' });
  const versBox = pg.waitForRequest(r => /\/luxury\?wear=story%3Aw1$/.test(r.url()));
  await pg.click('#bv-list .bv-bx >> nth=0');
  ok(!!(await versBox), '28/11 · une box tapée ouvre /luxury avec la box déjà choisie (?wear=story:w1)');
  await pg.goto('https://www.higher.boutique/');
  await pg.waitForFunction(() => window.__totehm_boutique && document.body.classList.contains('is-in'));
  // ← — mon média : des tuiles PERFORÉES (la grille de gauche de COM), vignette d'abord.
  await pg.keyboard.press('ArrowLeft');
  await pg.waitForFunction(() => window.__totehm_boutique().vue === 'g' && document.querySelectorAll('#bv-list .sh-t img[src]').length === 2);
  const gm = await pg.evaluate(() => ({ n: document.querySelectorAll('#bv-list .sh-t.m').length,
    perfo: /svg/.test(getComputedStyle(document.querySelector('#bv-list .sh-t.m img')).maskImage || getComputedStyle(document.querySelector('#bv-list .sh-t.m img')).webkitMaskImage || ''),
    vignette: /m-1\.jpg\.jpg/.test(document.querySelector('#bv-list .sh-t img').getAttribute('src')),
    hrefs: [...document.querySelectorAll('#bv-list .sh-t')].map(b => b.dataset.href) }));
  ok(gm.n === 2 && gm.perfo && gm.vignette && SIGNES.includes('element-media'),
    '28/11 · ← (au clavier) : mes photos, perforées comme la grille de gauche de COM, la VIGNETTE d\'abord ' + JSON.stringify(gm));
  ok(gm.hrefs[1] === '/luxury?wear=habit%3ARun%20the%20hill&shot=em2' && gm.hrefs[0] === '/luxury?wear=story%3Aw1&shot=em1',
    '28/11 · un média emmène SA box et SA photo (`&shot=`), la lettre de sa vue traduite (w → story, h → habit) ' + gm.hrefs.join(' '));
  await pg.keyboard.press('Escape');
  await pg.waitForFunction(() => !window.__totehm_boutique().vue);
  // → — mon spot : par le MANCHE tiré à droite.
  const jb = await pg.evaluate(() => { const r = document.querySelector('#bj-box').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await pg.mouse.move(jb.x, jb.y); await pg.mouse.down();
  for(let i = 1; i <= 6; i++) await pg.mouse.move(jb.x + i * 6, jb.y);
  const vise = await pg.evaluate(() => document.querySelector('#bjoy').classList.contains('vers-d'));
  await pg.mouse.up();
  await pg.waitForFunction(() => window.__totehm_boutique().vue === 'd' && document.querySelectorAll('#bv-list .sh-t.s').length === 1);
  const sp = await pg.evaluate(() => ({ coins: getComputedStyle(document.querySelector('#bv-list .sh-t.s')).borderRadius,
    lieu: document.querySelector('#bv-list .sh-t.s figcaption').textContent, href: document.querySelector('#bv-list .sh-t.s').dataset.href,
    l: Math.round(document.querySelector('#bv-list .sh-t.s').getBoundingClientRect().width), case: Math.round((document.querySelector('#bv-list').clientWidth - 6) / 3) }));
  ok(vise && sp.coins === '10px' && sp.lieu === 'Lisbon' && sp.href === '/luxury?wear=habit%3ARun%20the%20hill&shot=sp1',
    '28/11 · → (le manche tiré à droite, la flèche s\'allume) : mes spots aux coins arrondis, et un spot emmène SA Habit et SA photo ' + JSON.stringify(sp));
  ok(Math.abs(sp.l - sp.case) <= 1, '29/11 · la tuile d\'un spot garde sa case (un tiers de la liste) : sa légende n\'en fait pas un bouton de texte rétréci · ' + sp.l + ' px pour ' + sp.case);
  await pg.click('#bv-x');
  await pg.waitForFunction(() => !window.__totehm_boutique().vue);
  // ↑ au DOIGT : glisser vers le haut, hors du Higher.
  const cdp = await ctx.newCDPSession(pg);
  const pt = (x, y) => [{ x, y, radiusX:10, radiusY:10, force:1, id:1 }];
  await cdp.send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints: pt(195, 620) });
  for(let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints: pt(195, 620 - i * 20) });
  await cdp.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints: [] });
  await pg.waitForFunction(() => window.__totehm_boutique().vue === 'h');
  ok(true, '28/11 · au doigt, glisser vers le haut ouvre ↑ (ma box), comme sur totehm.com');
  await pg.click('#bv-x');
  await pg.waitForFunction(() => !window.__totehm_boutique().vue);
  // UN TAP SUR LE HIGHER : la méthode Stoner, ses onze films, sans un mot.
  await pg.click('#hi');
  await pg.waitForFunction(() => window.__totehm_boutique().methode.actif && window.__totehm_boutique().higher.pret);
  const m = await pg.evaluate(() => ({ mode: window.__totehm_boutique().higher.mode, face: window.__totehm_boutique().higher.face,
    src: document.querySelector('#hm-vid').getAttribute('src'), rail: document.querySelectorAll('#hm-rail span').length,
    mots: document.querySelector('#hm').innerText.replace(/\s+/g, ' ').trim(), board: getComputedStyle(document.querySelector('#hb-ui')).display }));
  ok(m.mode === 'method' && m.face === 0 && /\/stoner-method\/step_0_know_yourself\.mp4$/.test(m.src) && m.rail === 11 && m.board === 'none',
    '28/11 · un tap sur le Higher : il GRANDIT (sans se retourner) et joue la méthode, film 0 sur 11 ' + JSON.stringify(m));
  await pg.waitForFunction(() => window.__totehm_boutique().methode.film >= 1, null, { timeout:9000 });
  ok(!/repulse|breathe|higher your|step by step/i.test(m.mots), '28/11 · les films s\'enchaînent, SANS les phrases de la méthode · ' + m.mots);
  await pg.screenshot({ path: OUT + '/bp_methode.png' });
  await pg.click('#hb-x');
  await pg.waitForFunction(() => !window.__totehm_boutique().higher.ouvert && !window.__totehm_boutique().methode.actif);
  ok(!(await pg.evaluate(() => document.querySelector('#hm-vid').getAttribute('src'))), '28/11 · la croix arrête la méthode et rend le film');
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

// ══ 3 · /greatness SEULE — elle marche hors de la couche ════════════════════════════════════════════════════
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, functions, network, session:false });
  await pg.goto('https://www.higher.boutique/greatness');
  await pg.waitForFunction(() => window.__totehm_greatness && /pieces left/.test(document.querySelector('#gt-left').textContent));
  const g = await pg.evaluate(() => ({ d: window.__totehm_greatness(), sig: !!document.querySelector('.dc-sig use[href="#higher-slogan"]'),
    mots: [...document.querySelectorAll('.dc-s')].map(e => e.dataset.g).join(','), lx: document.querySelector('[data-g="luxury"]').textContent }));
  ok(!g.d.embed && g.d.n === 6 && g.d.mode === 'luxury' && g.d.cta === 'luxury' && g.sig && g.mots === 'film,cloth,luxury,streetwear,box,brand'
     && /Hermès · Louis Vuitton · Gucci/.test(g.lx) && /Not affiliated/.test(g.lx),
    '28/11 · /greatness seule : six écrans — la vidéo, le vêtement, le luxe (les trois marques), le streetwear, une box suffit, la marque ' + JSON.stringify(g.d));
  await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(760);
  await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(760);
  await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(760);
  await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(760);
  const b = await pg.evaluate(() => window.__totehm_greatness());
  ok(b.i === 4 && b.cta === 'connect', '28/11 · « One box is enough » : sans compte, la porte ' + JSON.stringify(b));
  log.errors = log.errors.filter(e => !/404|Failed to load/.test(e));
  ok(!log.errors.length, '/greatness : aucune erreur ' + log.errors.join(' | '));
}
await browser.close();
