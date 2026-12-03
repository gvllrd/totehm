// higher.boutique — la page d'atterrissage et la page d'un Cloth décodé (08/10/2026). Zéro réseau.
// LANCER : node boutique_home.mjs /tmp
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '.';
const browser = await launch();
const CLOTHS = {
  '0.hill': { found:true, name:'0.Hill', legacy:false, level:'public', public:true, line:'streetwear', view:'habits', created_at:'2026-10-05', palette:['#E24B4A'], text:'Run the hill',
              is:['fight'], owner:'nia', matter:null, garment:'Higher Champion Sweatshirt', size:'L', style:'Ink Realism', stage:'making', edition:3, edition_of:177, art:false,
              style_no:3, style_of:41, owner_id:'u-nia', garment_details:'82% cotton, 18% polyester', dopes:12, i_doped:false },
  '0.lock': { found:true, name:'0.Lock', legacy:false, level:'locked', line:'streetwear', view:'wisdom', created_at:'2026-10-05', palette:null, text:null, is:null, owner:null, matter:null,
              garment:'Higher Champion Sweatshirt', size:null, style:'Ink Realism', stage:'production', edition:1, edition_of:177, art:false, dopes:0, i_doped:false },
  '0.old':  { found:true, name:'0.Old', legacy:true, level:'full', message:'I stay higher', created_at:'2026-09-01' },
  '0.sea':  { found:true, name:'0.Sea', legacy:false, level:'full', line:'streetwear', view:'visions', created_at:'2026-10-06', palette:['#1D9E75'], text:'A studio by the sea',
              is:['express'], owner:'wah', matter:{ objectives:[{ text:'Save 10k' }], wisdom:[{ text:'Start before dawn' }] }, garment:'Higher Champion Sweatshirt', size:'M', style:'Analog Grain', stage:'shipped', edition:2, edition_of:177, art:true, mine:true,
              style_no:2, style_of:9, owner_id:'u-wah', garment_details:'82% cotton', dopes:3, i_doped:true },
};
const BOARD = { signed_in:true, pseudo:'Vallerand',
  cloths:[{ name:'0.Sea', stage:'shipped', size:'M', price:170, garment:'Higher Champion Sweatshirt', at:'2026-10-06',
            tracking:'https://track.test/1', test:false, art:true, text:'A studio by the sea', view:'visions' }],
  luxury:[{ name:'0.Bag', status:'quoted', brand:'Hermès', piece:'bag', cents:50000, currency:'eur', at:'2026-10-24', text:'Slow is smooth' }] };
const SHOTS = [{ kind:'media', id:'em1', bucket:'element-media', path:'u/m-1.jpg', txt:'sea.jpg' },
               { kind:'spot',  id:'sp1', bucket:'moments',       path:'u/s-1.jpg', txt:'the hill' }];
const lire = b => CLOTHS[String(b.p_name).toLowerCase()] || { found:false };
const DOPE = [];
const rpc = { reveal_cloth: lire, cloth_page: lire,
              cloth_dopers: () => ({ found:true, dopers:[{ id:'u-nia', pseudo:'nia' }, { id:'u-wah', pseudo:'wah' }] }),
              cloth_dope: b => { DOPE.push(String(b.p_name)); return { ok:true, doped:true, count:13 }; },
              my_boutique_board: () => BOARD, cloth_shots: () => SHOTS };
const tables = { totehm_cloth_support: [{ max_pieces:50, claimed:3 }], profiles: [{ pseudo:'Vallerand' }], subscribers: [] };
const ART = [];
const functions = { 'cloth-art': b => { ART.push(b.name); return { url:'https://abujjbkbbiumxrokozph.supabase.co/storage/v1/object/sign/streetwear-generations/x/final.png?token=t' }; } };
const geo = url => url.pathname === '/api/geo' ? { status:200, contentType:'application/json', body:'{"country":"FR","lisbon":false}' } : null;
const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, functions, session:false, network:geo });
await pg.goto('https://www.higher.boutique/');
await pg.waitForFunction(() => window.__totehm_boutique && /47 pieces left/.test(document.querySelector('#sw-col-sold').textContent));
const d = await pg.evaluate(() => window.__totehm_boutique());
/* 28/11 — LA POCHETTE (Wah : « moderniser sur la base de totehm.com, la gamifier, la rendre plus minimaliste ») :
   le Higher, trois touches, le manche — et plus de menu empilé. Les gestes eux-mêmes : `boutique_pochette.mjs`. */
ok(/^20\d\d-\d\d-\d\d-[a-z0-9-]+$/.test(d.build) && d.keys.start && d.keys.select && d.keys.flip && d.manche && !d.member_window,
  '28/11 · la pochette : le Higher, ▶ ▭ ⟲ et le manche ; aucune fenêtre membre ici');
// 30/10 (Wah) : « la face verso du [Higher] doit avoir EXACTEMENT les mêmes
// perforations que la face recto — logique, on retourne la même pièce ». Donc
// UN SEUL masque dans le document, et les deux faces le référencent.
const piece = await pg.evaluate(() => {
  const m = [...document.querySelectorAll('mask')].filter(x => x.id === 'hmask');
  const faces = [...document.querySelectorAll('#slogan use')].map(u => u.getAttribute('href'));
  const refs = [...document.querySelectorAll('symbol#higher-slogan rect, symbol#higher-dos rect')].map(r => r.getAttribute('mask'));
  const f = document.querySelector('.hi-front svg').getBoundingClientRect();
  const b = document.querySelector('#sl-dos').getBoundingClientRect();
  return { masques: m.length, trous: m[0] ? m[0].querySelectorAll('circle').length : 0,
    faces: faces.join(','), refs: refs.join(','),
    memeBoite: Math.abs(f.width - b.width) < 1 && Math.abs(f.height - b.height) < 1,
    ratio: +(b.width / b.height).toFixed(2) };
});
ok(piece.masques === 1 && piece.trous === 18 && piece.faces === '#higher-slogan,#higher-dos'
   && piece.refs === 'url(#hmask),url(#hmask)' && piece.memeBoite && piece.ratio === 3,
  '30/10 · une seule pièce : les deux faces partagent LE MÊME masque (18 trous) et la même boîte ' + JSON.stringify(piece));
ok(!(await pg.$('.seam')) && !/one seam/i.test(await pg.textContent('body')), 'the landing page is bare again: no seam drawing, no caption');
const nu = await pg.evaluate(() => ({ menu: !!document.querySelector('#decode-btn,#menu-main,a[href="streetwear.html"],a[href="/luxury"],#bq-line,#context,.tagline'),
  defile: document.scrollingElement.scrollHeight > innerHeight + 1 }));
ok(!nu.menu && !nu.defile, '28/11 · plus de menu empilé ni de section vidéo : UN écran, qui ne défile pas ' + JSON.stringify(nu));
// 27/10 (Wah) : le Higher se retourne SUR PLACE, et le nom s'écrit À SON DOS — 28/11 : par ↓, comme ↓ sur totehm.com.
await pg.click('#bq-select');   /* 03/12 · ▭ : le premier appui ouvre SEARCH (le Decode) */
await pg.waitForFunction(() => document.activeElement === document.querySelector('#decode-q'));
await pg.waitForTimeout(760);
const dec = await pg.evaluate(() => { const i = document.querySelector('#decode-q'), s = getComputedStyle(i);
  const sl = document.querySelector('#slogan'), r = sl.getBoundingClientRect();
  return { col: s.color, focus: document.activeElement === i, v: i.value, caret: i.selectionStart,
    dos: sl.classList.contains('is-back'), pose: sl.classList.contains('is-flat'),
    dans: (() => { const b = i.getBoundingClientRect();
      return b.top >= r.top - 1 && b.bottom <= r.bottom + 1 && b.left >= r.left - 1; })(),
    papier: !!document.querySelector('#sl-dos use[href="#higher-dos"]'),
    ecrit: document.querySelector('#hi').classList.contains('is-ecrit'),
    plein: document.querySelector('#hb').classList.contains('is-on'),
    large: Math.round(r.width) };
});
ok(dec.focus && dec.v === '0.' && dec.caret === 2 && /251, 213, 202/.test(dec.col) && dec.dos && dec.pose
   && dec.dans && dec.papier && dec.ecrit && !dec.plein && dec.large < 260,
  '27/10 · le Higher se retourne SUR PLACE : le nom s\'écrit à son DOS (le même papier perforé), et rien ne passe en plein écran ' + JSON.stringify(dec));
await pg.screenshot({ path: OUT + '/bq_dos.png' });
await pg.reload(); await pg.waitForFunction(() => window.__totehm_boutique && /47 pieces left/.test(document.querySelector('#sw-col-sold').textContent));
ok(await pg.locator('#higher-btn,#lisbon-btn,a[href="/market"],a[href="/origins"]').count()===0 && d.club_links === 0,
  'the physical homepage keeps its Cloth paths: no digital-art detour, no Club link');
ok(d.collab && d.logos === 0, 'Totehm x Champion 2026, written, no logo');
await pg.screenshot({ path: OUT + '/bq_landing.png' });
await pg.click('#bq-select');   /* 03/12 · ▭ : le premier appui ouvre SEARCH (le Decode) */
await pg.waitForFunction(() => document.activeElement === document.querySelector('#decode-q'));
await pg.waitForTimeout(700);   // le Higher finit de tourner : à 90° il n'a plus de largeur
for(const [name, re, lvl] of [['0.hill', /Run the hill/, 'public'], ['0.lock', /reserved for its owner and their subscribers/, 'locked'], ['0.old', /I stay higher/, 'full']]){
  await pg.fill('#decode-q', name); await pg.press('#decode-q', 'Enter');
  await pg.waitForFunction(n => document.querySelector('#decode-fs').classList.contains('show') && window.__totehm_boutique().decode, name);
  ok(re.test(await pg.textContent('#decode-msg')) && (await pg.evaluate(() => window.__totehm_boutique().decode.level)) === lvl, 'decode ' + lvl + ': cloth_page');
  /* 28/11 (Wah : « rendre le decode gratuit pour la street ») : sans compte, la rue lit la box imprimée,
     puis on lui vend l'écosystème — [Subscribe to <nom>] mène à SA page d'abonnement sur COM. */
  const abo = await pg.evaluate(() => { const a = document.querySelector('#dc-read'); return a ? { href: a.getAttribute('href'), mot: a.textContent.trim() } : null; });
  if(lvl === 'public') ok(abo && abo.href === 'https://www.totehm.com/@nia' && abo.mot === 'Subscribe to nia' && !/collectors/.test(await pg.textContent('#decode-msg')),
    '28/11 · Decode gratuit : la box imprimée se lit sans compte, puis [Subscribe to nia] · ' + JSON.stringify(abo));
  else ok(!abo, '28/11 · pas d\'abonnement proposé sans totehmisateur montré · ' + name);
  if(lvl === 'public'){
    /* ══ 09/11 (Wah) · LA CARD ════════════════════════════════════════════
       « Là où se trouve l'œuvre, on trouve de l'autre côté tout ce qui s'y
       trouve derrière, comme une certification. Le format de la card doit être
       le même sur mobile que sur ordinateur. » */
    const c = await pg.evaluate(() => { const m = document.querySelector('#decode-msg'),
      p = m.querySelector('#dc-piece'), r = p.getBoundingClientRect();
      return { ordre:[...m.children].map(e => e.id || e.className.split(' ')[0]).join(','),
        cadre: getComputedStyle(document.querySelector('#decode-fs')).borderImageSource,
        ratio: +(r.width / r.height).toFixed(3), l: Math.round(r.width), h: Math.round(r.height),
        skin: getComputedStyle(p).getPropertyValue('--skin').trim(),
        oeuvre: !!p.querySelector('.dc-devant .dc-art'),
        certif: !!p.querySelector('.dc-dos .dc-scroll'),
        reglette: p.querySelectorAll('.dc-dos .tick i').length,
        t_totehm: !!p.querySelector('.dc-cap use[href="#lg-t"]'),
        mot_totehm: !!p.querySelector('.dc-wm use[href="#lg-wm"]'),
        papier_profil: p.querySelector('.dc-sig .pap') ? /svg/.test(getComputedStyle(p.querySelector('.dc-sig .pap')).maskImage || getComputedStyle(p.querySelector('.dc-sig .pap')).webkitMaskImage || '') : false,
        piece_higher: !!document.querySelector('#dc-tile use[href="#higher-dos"]'),
        tuile: document.querySelector('#dc-tile').textContent.trim() }; });
    ok(c.ordre.startsWith('dc-card-frame,dc-joint'), 'la card et sa loupe précèdent la tuile · ' + c.ordre);
    ok(c.cadre === 'none', 'plus de bordure perforee autour de l ecran');
    ok(c.ratio === 0.667 && c.oeuvre && c.certif,
       "09/11 · une CARD a format FIXE (2/3) : l oeuvre devant, la certification derriere · " + JSON.stringify(c));
    ok(c.reglette === 1 && c.t_totehm && c.mot_totehm && c.papier_profil,
       "09/11 · le verso porte la reglette, le T, le mot TOTEHM en JONCTION et le PAPIER perfore du membre (trous en masque) · " + JSON.stringify(c));
    /* ⚠️ LE FORMAT DU NOM NE CHANGE JAMAIS (09/11, Wah : « pour la dixième
       fois »). Celui qui PRÉVAUT est `#sl-name`, le résultat de recherche de
       [Decode a Totehm Cloth] : Quantico 700, 13 px, .02em, coral, une ligne.
       Le test les COMPARE — s'ils divergent un jour, il tombe. */
    const fmt = await pg.evaluate(() => {
      const lu = (el) => { const c = getComputedStyle(el);
        return [c.fontFamily, c.fontWeight, c.fontSize, c.letterSpacing, c.color, c.whiteSpace].join('|'); };
      return { reference: lu(document.querySelector('#sl-name')),
               card: lu(document.querySelector('#dc-tile .t')) };
    });
    ok(fmt.reference === fmt.card,
       "09/11 · le nom du Cloth a EXACTEMENT le format du resultat de recherche · " + JSON.stringify(fmt));
    ok(c.piece_higher,
       "09/11 · le nom du Cloth est porte par la PIECE [HIGHER] elle-meme (#higher-dos, 600x200, 18 trous), jamais une tuile qui l imite");
    ok(c.tuile === '0.Hill',
       '09/11 · au RECTO la tuile sous la card porte le NOM du Cloth · ' + c.tuile);
    /* La couleur de la card suit la VUE : habits = navy. */
    ok(c.skin === '#333366', 'une box HABITS fait une card navy · ' + c.skin);
    const txt = await pg.textContent('#decode-msg');
    ok(/no\. 3 \/ 41/.test(txt) && /Ink Realism/.test(txt) && /in the making/i.test(txt) && /nia/.test(txt),
       'le rang dans le STYLE, le style, l etape, le totehmisateur');
    ok(/Higher Champion Sweatshirt · L/.test(txt) && !/82% cotton/.test(txt),
       "09/11 · le vetement entre dans la certification, SANS sa description (Wah : « pas besoin »)");
    /* ── LE RETOURNEMENT, et la tuile qui se TRANSFORME ─────────────────── */
    const tour = await pg.evaluate(async () => {
      const p = document.querySelector('#dc-piece');
      const avant = p.classList.contains('is-back');
      p.querySelector('.dc-devant').click();
      await new Promise(r => setTimeout(r, 150));
      const sc = p.querySelector('#dc-scroll');
      return { avant, apres: p.classList.contains('is-back'),
               mot: document.querySelector('#dc-turn').textContent.trim(),
               tuile: document.querySelector('#dc-tile').textContent.trim(),
               defile: getComputedStyle(sc).overflowY };
    });
    ok(!tour.avant && tour.apres && /See the artwork/.test(tour.mot),
       "09/11 · un tap sur l oeuvre RETOURNE la card " + JSON.stringify(tour));
    ok(tour.tuile === 'dope12',
       "09/11 · au VERSO la MEME piece Higher devient « dope N » · " + tour.tuile);
    ok(tour.defile === 'auto',
       'le verso DEFILE chez lui quand la box est longue · ' + tour.defile);
    await pg.waitForFunction(()=>document.querySelector('.dc-faces').getAnimations().length===0);
    const mesurer=()=>pg.evaluate(()=>{const p=document.querySelector('#dc-piece'), vue=document.querySelector('#dc-card-view');
      const r=p.getBoundingClientRect(), texte=p.querySelector('.dc-dos .nm'), mot=document.createRange();
      mot.selectNodeContents(texte);
      return {l:r.width,h:r.height,texte:mot.getBoundingClientRect().height,debord:vue.scrollWidth-vue.clientWidth,
        pan:vue.scrollLeft,verso:p.classList.contains('is-back'),pressed:document.querySelector('#dc-zoom').getAttribute('aria-pressed')};});
    const normal=await mesurer();
    await pg.locator('#dc-zoom').click();
    const agrandi=await mesurer();
    ok(agrandi.pressed==='true' && agrandi.verso && Math.abs(agrandi.l/normal.l-1.25)<.01
      && Math.abs(agrandi.l/agrandi.h-2/3)<.01 && agrandi.texte>normal.texte && agrandi.debord>0 && agrandi.pan>0,
      'la loupe agrandit aussi le texte de la certification et permet de cadrer la card sur mobile');
    await pg.locator('#dc-zoom').click();
    const retabli=await mesurer();
    ok(retabli.verso && retabli.pressed==='false' && retabli.l===normal.l && retabli.pan===0, 'la loupe rend le cadrage d’origine et garde le verso');
    /* ── ON RETOURNE AU SWIPE HORIZONTAL · 09/11 (Wah) ──────────────────
       « Ça ne va pas, le scroll pour retourner la card : ça interfère avec le
       défilement de la liste. Pour retourner, on utilise seulement le SWIPE
       HORIZONTAL. » Le vertical doit donc rester au verso et à la page. */
    const sw = await pg.evaluate(async () => {
      const p = document.querySelector('#dc-piece'), fs = document.querySelector('#decode-fs');
      /* `TouchEvent` exige de vrais objets `Touch` : on les fabrique. */
      const t = (x, y) => new Touch({ identifier:1, target:p, clientX:x, clientY:y });
      const geste = async (dx, dy) => {
        p.dispatchEvent(new TouchEvent('touchstart', { bubbles:true, cancelable:true, touches:[t(200,400)] }));
        p.dispatchEvent(new TouchEvent('touchmove', { bubbles:true, cancelable:true, touches:[t(200+dx,400+dy)] }));
        await new Promise(r => setTimeout(r, 60));
      };
      const out = { depart: p.classList.contains('is-back') };
      await geste(0, -120);                       // un scroll VERTICAL : il ne tourne pas
      out.vertical = p.classList.contains('is-back');
      await new Promise(r => setTimeout(r, 600));
      await geste(-120, 10);                      // un SWIPE horizontal : il tourne
      out.horizontal = p.classList.contains('is-back');
      out.tuile = document.querySelector('#dc-tile').textContent.trim();
      return out;
    });
    ok(sw.depart === true && sw.vertical === true && sw.horizontal === false && sw.tuile === '0.Hill',
       "09/11 · le VERTICAL ne retourne plus rien (il est au defilement) ; seul le SWIPE HORIZONTAL tourne la card, et ramene l oeuvre ET son nom · "
       + JSON.stringify(sw));
    await pg.evaluate(() => document.querySelector('#dc-turn').click());
    await pg.waitForTimeout(700);
    /* ── QUI A DOPÉ : des TOTEHM VERSO, le nom en coral ─────────────────── */
    const dope = await pg.evaluate(async () => {
      document.querySelector('#dc-dope-n').click();
      await new Promise(r => setTimeout(r, 120));
      const a = document.querySelector('#dc-who a'), sp = a && a.querySelector('span');
      return { ouverte: document.querySelector('#dc-who').classList.contains('is-open'),
        qui: [...document.querySelectorAll('#dc-who a')].map(x => x.textContent.trim() + '>' + x.getAttribute('href')),
        carre: a ? +(a.getBoundingClientRect().width / a.getBoundingClientRect().height).toFixed(2) : 0,
        papier: a && a.querySelector('i') ? /svg/.test(getComputedStyle(a.querySelector('i')).maskImage || getComputedStyle(a.querySelector('i')).webkitMaskImage || '') : false,
        couleur: sp ? getComputedStyle(sp).color : null };
    });
    ok(dope.ouverte && dope.qui.length === 2 && dope.qui[0] === 'nia>https://www.totehm.com/@nia',
       'le NOMBRE ouvre la liste, et un nom mene a sa page d ABONNEMENT (/@nom) · ' + dope.qui.join(' '));
    /* « Avec 2 ça va, mais avec 10 000 voire 231 999 tu fais comment ? » Le
       NOMBRE se dit court ; la piece et le corps du texte ne bougent pas. */
    const gros = await pg.evaluate(() => {
      const dire = (n) => { window.__dcTest = n; return null; };
      const b = document.querySelector('#dc-tile');
      const avant = Math.round(b.getBoundingClientRect().width);
      const corps = getComputedStyle(b.querySelector('.t')).fontSize;
      return { avant, corps };
    });
    ok(gros.corps === '13px',
       "09/11 · au verso, « dope » garde le corps 13 px du format de reference · " + gros.corps);
    ok(dope.carre === 1 && dope.papier && dope.couleur === 'rgb(251, 213, 202)',
       "09/11 · la liste est faite de TOTEHM VERSO, le nom en CORAL au milieu · " + JSON.stringify(dope));
    await pg.evaluate(() => document.querySelector('#dc-turn').click());
    await pg.waitForTimeout(120);
    ok(/lands with the cloth/.test(txt) && !ART.length, 'not shipped: the artwork stays a surprise, cloth-art not called');
    ok(/decode=0\.Hill/.test(pg.url()), 'the address follows the decoded cloth (shareable)');
    ok(!/\bbox\b/i.test(txt), 'on screen: "element", never "box"');
    /* Sans session, le bouton existe et dit le compte, mais ne dope pas : il connecte
       d'abord. Le chemin connecte (le compte qui monte) n'est pas joue ici — cette page
       de test tourne deconnectee, et un tap partirait vers `totehm.com/auth`. */
    const pret = await pg.evaluate(() => { const b = document.querySelector('#dc-tile');
      return { presse: b.getAttribute('aria-pressed'), actif: !b.disabled }; });
    ok(pret.presse === 'false' && pret.actif && DOPE.length === 0,
       'DOPE attend un geste : rien n est envoye au serveur tant qu on ne tape pas');
    ok(!(await pg.$('#decode-msg .dc-pal, #decode-msg [style*="#E24B4A"] i')), 'no colour palette on the cloth page (Wah, 08/10 bis)');
    await pg.screenshot({ path: OUT + '/bq_decode_member.png' });
  }
  if(lvl === 'locked'){
    ok(!/Run the hill/.test(await pg.textContent('#decode-msg')) && await pg.isVisible('#decode-msg [data-eco-connect]'), 'decode locked: no element text, CONNECT WITH MY TOTEHM');
    ok(/in production/i.test(await pg.textContent('#decode-msg')) && /my story/i.test(await pg.textContent('.dc-dos')), 'locked still says the view (MY STORY, 19/11), the cloth and the stage');
    ok('#743169' === await pg.evaluate(() => getComputedStyle(document.querySelector('#dc-piece')).getPropertyValue('--skin').trim()),
       '09/11 · MY STORY fait une card rouge-violet');
  }
  await pg.click('#decode-back');
  ok(!/decode=/.test(pg.url()), 'la croix referme et nettoie l adresse');
}
await pg.fill('#decode-q', '0.none'); await pg.press('#decode-q', 'Enter');
await pg.waitForFunction(() => /no Totehm Cloth/.test(document.querySelector('#dc-note').textContent));
ok(true, 'decode unknown: said');
ok(!log.errors.length, 'no page error: ' + log.errors.join(' | '));

// Le lien direct d'une pièce expédiée : la page s'ouvre, l'œuvre se montre.
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, functions, session:false, network:geo });
  await pg.goto('https://www.higher.boutique/?decode=0.sea');
  await pg.waitForFunction(() => document.querySelector('#decode-fs').classList.contains('show') && document.querySelector('#dc-art img'));
  const txt = await pg.textContent('#decode-msg');
  ok(ART.includes('0.Sea') && /A studio by the sea/.test(txt) && /Save 10k/.test(txt) && /shipped/i.test(txt), 'shipped: the artwork shows (cloth-art), with the element, its matter and the stage');
  const lecon=await pg.locator('.dc-dos .dc-mi.w').evaluate(el=>{const s=getComputedStyle(el);
    return {label:el.previousElementSibling.textContent,texte:el.textContent,police:s.fontFamily,couleur:s.color,fond:s.backgroundColor,trait:s.textDecorationLine};});
  ok(lecon.label==='learned from' && lecon.texte==='Start before dawn' && lecon.police.includes('Quantico')
    && lecon.couleur==='rgb(255, 255, 255)' && lecon.fond==='rgb(116, 49, 105)' && lecon.trait==='none',
    'Decode montre la mini-box liée en Quantico blanc sous « learned from »');
  /* 09/11 (Wah) : la couleur de la CARD suit la vue — vision = le bleu clair. */
  ok('#36498c' === await pg.evaluate(() => getComputedStyle(document.querySelector('#dc-piece')).getPropertyValue('--skin').trim()),
     'une VISION fait une card bleu clair');
  ok(!log.errors.length, 'deep link: no page error ' + log.errors.join(' | '));
  await pg.screenshot({ path: OUT + '/bq_decode_shipped.png', fullPage:true });
}
// ══ 26/10 · LE TABLEAU DE BORD DU HIGHER — mes pièces, mes projets, mon compte ══
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, functions, session:true, network:geo });
  await pg.goto('https://www.higher.boutique/');
  await pg.waitForFunction(() => window.__totehm_boutique);
  await pg.click('#bq-flip');
  const depart = await pg.evaluate(() => {
    const h = window.__totehm_boutique().higher;
    const $ = id => document.getElementById(id);
    return { tourne: h.tourne, face: h.face, nom: getComputedStyle($('hb-nom')).visibility,
      couche: $('hb').classList.contains('is-on'), touche: getComputedStyle($('bq-flip'), '::before').content };
  });
  ok(depart.tourne && depart.face === 0 && !depart.couche && depart.nom === 'hidden' && depart.touche === '""',
    'la nouvelle touche lance le retournement sur place, le nom et le tableau restent cachés ' + JSON.stringify(depart));
  await pg.waitForFunction(() => document.querySelector('#hb-bg').getAnimations().length > 0);
  const zoom = await pg.evaluate(() => {
    const h = window.__totehm_boutique().higher;
    const $ = id => document.getElementById(id);
    return { face: h.face, tourne: h.tourne, pret: h.pret,
      nom: $('hb-nom').getAnimations().length > 0 && getComputedStyle($('hb-nom')).visibility === 'visible',
      copie: getComputedStyle($('sl-name')).visibility, onglets: getComputedStyle($('hb-tabs')).visibility };
  });
  ok(zoom.face === 1 && !zoom.tourne && !zoom.pret && zoom.nom && zoom.copie === 'hidden' && zoom.onglets === 'hidden',
    'le zoom part du verso posé et emporte le nom avant les onglets ' + JSON.stringify(zoom));
  await pg.waitForFunction(() => window.__totehm_boutique().higher.pret);
  await pg.waitForFunction(() => document.querySelectorAll('#hb-cloths .hb-row').length === 1);
  await pg.waitForTimeout(400);
  const t = await pg.evaluate(() => ({
    onglet: window.__totehm_boutique().higher.onglet,
    pseudo: document.querySelector('#hb-nom').textContent.trim(),
    dos: document.querySelector('#sl-name').textContent.trim(),
    /* 03/12 (§ 7) : News et Contact ont QUITTÉ My account pour leur propre onglet — ce sont les trois
       seuls panneaux qui portent un champ. Le tableau, lui, n'est toujours pas une recherche. */
    rien: !document.querySelector('#hb input:not(#hb-account input):not(#hb-news input):not(#hb-contact-p input)'),
    plein: (() => { const b = document.querySelector('#hb-bg').getBoundingClientRect();
      return b.width >= innerWidth && b.height >= innerHeight; })(),
    /* 03/12 (§ 7) : CINQ onglets — les trois d'avant sur une rangée, News et Contact sur la suivante. */
    rang: (() => { const b = [...document.querySelectorAll('#hb-tabs button')].map(e => Math.round(e.getBoundingClientRect().top));
      return b.length === 5 && b[0] === b[1] && b[1] === b[2] && b[3] === b[4] && b[3] > b[2]; })(),
    cloth: document.querySelector('#hb-cloths .hb-row').textContent.replace(/\s+/g, ' ').trim(),
    luxVisible: document.querySelector('#hb-luxury').offsetParent !== null,
    coral: getComputedStyle(document.querySelector('#hb-cloths .hb-row b')).color }));
  ok(t.pseudo === 'Vallerand' && t.dos === 'Vallerand' && t.rien && t.plein,
    '27/10 · le tableau vient du Higher RETOURNÉ, en plein écran : il porte le PSEUDO, jamais une recherche ' + JSON.stringify({p:t.pseudo,d:t.dos,r:t.rien,pl:t.plein}));
  // 02/11 (Wah) : « c'est le SLOGAN HIGHER qui doit se retourner et s'agrandir
  // jusqu'au fullscreen navy ». Le plein écran est donc `#higher-dos` — la même
  // pièce, son masque — et jamais le papier CARRÉ du Totehm.
  const grand = await pg.evaluate(() => { const bg = document.querySelector('#hb-bg');
    const u = bg.querySelector('use'), r = bg.getBoundingClientRect();
    return { piece: u ? u.getAttribute('href') : null,
      carre: /224\.88|224\.08/.test(getComputedStyle(bg).backgroundImage),
      ratio: +(r.width / r.height).toFixed(2),
      couvre: r.width >= innerWidth && r.height >= innerHeight,
      masque: (document.querySelector('symbol#higher-dos rect') || {}).getAttribute?.('mask') }; });
  ok(grand.piece === '#higher-dos' && !grand.carre && grand.ratio === 3 && grand.couvre
     && grand.masque === 'url(#hmask)',
    '02/11 · le plein écran est LE HIGHER agrandi (sa pièce, son masque, son rapport 3), jamais le papier du Totehm ' + JSON.stringify(grand));
  ok(t.onglet === 'cloths' && t.rang && /0\.Sea/.test(t.cloth) && /Higher Champion Sweatshirt · M · 2026-10-06/.test(t.cloth)
     && /shipped/.test(t.cloth) && /track it/.test(t.cloth) && !t.luxVisible && /251, 213, 202/.test(t.coral),
    '26/10 · onglet MY CLOTHS : les trois onglets sur UNE rangée, ma pièce, son vêtement, son état, son suivi — le nom en Coral ' + JSON.stringify(t));
  await pg.screenshot({ path: OUT + '/bq_higher.png' });
  await pg.click('#hb-tabs button[data-hb-tab="luxury"]');
  await pg.waitForFunction(() => window.__totehm_boutique().higher.onglet === 'luxury');
  ok(/Hermès · bag/.test(await pg.textContent('#hb-luxury')) && /deposited/.test(await pg.textContent('#hb-luxury'))
     && !(await pg.evaluate(() => document.querySelector('#hb-cloths').offsetParent !== null)),
    'onglet MY LUXURY : le projet déposé, et les pièces s\'effacent');
  await pg.click('#hb-tabs button[data-hb-tab="account"]');
  await pg.waitForFunction(() => window.__totehm_boutique().higher.onglet === 'account');
  const compte = await pg.textContent('#hb-account');
  ok(await pg.textContent('#hb-nom') === 'Vallerand' && !compte.includes('Vallerand') && /my totehm/i.test(compte)
     && /sign out/i.test(compte), 'dans MY ACCOUNT, le nom ne se voit qu’en tête du verso');
  // Un tap sur « decode it » décode la pièce depuis le tableau, et montre MES photos.
  await pg.click('#hb-tabs button[data-hb-tab="cloths"]');
  await pg.click('#hb-cloths .hb-row [data-hb-decode]');
  await pg.waitForFunction(() => document.querySelector('#decode-fs').classList.contains('show'));
  await pg.waitForSelector('#dc-shots figure');
  /* 09/11 : les photos vivent DANS la card, au verso. Tant qu'elle montre
     l'œuvre, le dos ne reçoit aucun tap : on la retourne d'abord, exactement
     comme le membre le fait. */
  await pg.evaluate(() => document.querySelector('#dc-turn').click());
  await pg.waitForTimeout(700);
  const ph = await pg.evaluate(() => { const l = [...document.querySelectorAll('#dc-shots figure')];
    const mi = document.querySelector('.dc-dos .mi');
    return { n: l.length, m: l[0].classList.contains('m'), lieu: (l[1].querySelector('figcaption') || {}).textContent || '',
      mat: mi ? mi.textContent.trim() : '', dedans: !!(mi && mi.closest('.dc-dos')),
      curseur: l[0] ? getComputedStyle(l[0]).cursor : '' }; });
  ok(ph.n === 2 && ph.m && ph.lieu === 'the hill' && ph.mat === 'Save 10k' && ph.dedans,
    '26/10 · Decode montre TOUT ce qui a été sélectionné — et depuis le 06/11 les mini-boxes sont DANS leur box-mère ' + JSON.stringify(ph));
  /* 06/11 (Wah) : « les media photos ou spots doivent pouvoir être affichés en full-screen ». */
  await pg.click('#dc-shots figure:first-child');
  const plein = await pg.evaluate(() => { const w = document.querySelector('#dc-full');
    return { ouvert: w.classList.contains('show'), img: !!document.querySelector('#dc-full img[src]') }; });
  ok(plein.ouvert && plein.img && ph.curseur === 'zoom-in', 'une photo tapée s ouvre en plein écran');
  await pg.click('#dc-full-x');
  ok(!(await pg.evaluate(() => document.querySelector('#dc-full').classList.contains('show'))), 'et la croix la referme');
  await pg.screenshot({ path: OUT + '/bq_decode_mine.png' });
  ok(!log.errors.length, 'le Higher retourné : aucune erreur ' + log.errors.join(' | '));
  await pg.context().close();
}
// ══ 30/10 · ON LE TOURNE À LA MAIN — à la souris ET au doigt ═══════════════
// Wah : « on doit pouvoir tourner le [Higher] sur mobile et ordinateur
// exactement comme le totehm sur totehm.com dans la vue centrale ».
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, functions, session:true, network:geo });
  await pg.goto('https://www.higher.boutique/');
  await pg.waitForFunction(() => window.__totehm_boutique);
  const boite = await pg.evaluate(() => { const r = document.querySelector('#hi').getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), w: Math.round(r.width) }; });
  // LA SOURIS : on prend la pièce et on la tourne. Un quart de tour suffit.
  await pg.mouse.move(boite.x, boite.y);
  await pg.mouse.down();
  const angles = [];
  for(let i = 1; i <= 10; i++){
    await pg.mouse.move(boite.x + i * 18, boite.y);
    angles.push(await pg.evaluate(() => { const m = getComputedStyle(document.querySelector('#slogan')).transform;
      return m === 'none' ? 0 : 1; }));
  }
  const tenu = await pg.evaluate(() => ({ suit: getComputedStyle(document.querySelector('#slogan')).transform,
    tenue: document.querySelector('#hi').classList.contains('tenu'),
    libre: !document.querySelector('#slogan').classList.contains('is-flat') }));
  ok(angles.every(a => a === 1) && /matrix3d/.test(tenu.suit) && tenu.tenue && tenu.libre,
    '30/10 · à la souris, la pièce SUIT la main pendant le geste (et le curseur dit qu\'on la tient)');
  await pg.mouse.up();
  await pg.waitForFunction(() => window.__totehm_boutique().higher.ouvert, null, { timeout:4000 });
  await pg.waitForTimeout(900);
  const pose = await pg.evaluate(() => ({ face: window.__totehm_boutique().higher.face,
    mode: window.__totehm_boutique().higher.mode,
    plat: document.querySelector('#slogan').classList.contains('is-flat'),
    dos: document.querySelector('#slogan').classList.contains('is-back'),
    net: getComputedStyle(document.querySelector('#slogan')).transform,
    plein: document.querySelector('#hb').classList.contains('is-open') }));
  ok(pose.face === 1 && pose.mode === 'board' && pose.plat && pose.dos && pose.net === 'none' && pose.plein,
    '30/10 · un quart de tour à la main le POSE sur son dos et ouvre MON TABLEAU — posé, aucune transformation ne reste ' + JSON.stringify(pose));
  await pg.screenshot({ path: OUT + '/bq_tourne.png' });
  // LE DOIGT : le même geste, en tactile — et il referme en revenant sur sa face.
  await pg.click('#hb-x');
  await pg.waitForFunction(() => document.querySelector('#hb-bg').getAnimations().length > 0);
  const dezoom = await pg.evaluate(() => {
    const h = window.__totehm_boutique().higher;
    return { face: h.face, tourne: h.tourne, pret: h.pret,
      taille: document.querySelector('#hb-bg').getBoundingClientRect().height,
      nom: document.querySelector('#hb-nom').getAnimations().length > 0 };
  });
  ok(dezoom.face === 1 && !dezoom.tourne && !dezoom.pret && dezoom.taille > 0 && dezoom.nom,
    'la croix masque le tableau, puis le verso et son nom rétrécissent ensemble ' + JSON.stringify(dezoom));
  await pg.waitForFunction(() => {
    const h = window.__totehm_boutique().higher;
    return h.tourne && !document.querySelector('#hb').classList.contains('is-on');
  });
  await pg.waitForFunction(() => !window.__totehm_boutique().higher.ouvert);
  const t2 = await pg.evaluate(() => ({ face: window.__totehm_boutique().higher.face,
    plat: document.querySelector('#slogan').classList.contains('is-flat'),
    nomCache: document.querySelector('#sl-back').getAttribute('aria-hidden') === 'true' }));
  ok(t2.face === 0 && t2.plat && t2.nomCache, 'après le dézoom, le Higher se retourne et retrouve son recto, posé');
  await pg.touchscreen.tap(boite.x, boite.y).catch(() => {});
  const doigt = await pg.evaluate(async b => {
    const hi = document.querySelector('#hi');
    const env = (t, x) => hi.dispatchEvent(new PointerEvent(t, { pointerId:1, pointerType:'touch', isPrimary:true,
      clientX:x, clientY:b.y, bubbles:true, cancelable:true, button:0 }));
    env('pointerdown', b.x);
    for(let i = 1; i <= 10; i++){ env('pointermove', b.x + i * 18); await new Promise(f => requestAnimationFrame(f)); }
    const suit = getComputedStyle(document.querySelector('#slogan')).transform;
    env('pointerup', b.x + 180);
    return { suit, tactile: getComputedStyle(hi).touchAction };
  }, boite);
  await pg.waitForFunction(() => window.__totehm_boutique().higher.ouvert, null, { timeout:4000 });
  ok(/matrix3d/.test(doigt.suit) && doigt.tactile === 'none',
    '30/10 · au doigt, le même geste tourne la pièce : le rouleau de la page ne la vole pas (touch-action:none)');
  ok(!log.errors.length, 'le geste du Higher : aucune erreur ' + log.errors.join(' | '));

  /* 03/11 · SIGN OUT doit TENIR. Le repère `totehm_sso_known` s'efface DANS le
     geste, avant tout rechargement : laissé en place, il relance l'aller-retour
     silencieux vers totehm.com, qui redonne un code — on revient connecté et le
     bouton paraît mort. `ssoLogout` pose ses trois repères avant son premier
     `await`, donc l'état est déjà juste au retour du clic. */
  const sortie = await pg.evaluate(() => {
    localStorage.setItem('totehm_sso_known', '1');
    sessionStorage.removeItem('totehm_sso_tried');
    const b = document.querySelector('[data-hb-out]');
    if(!b) return { absent:true };
    b.click();
    return { known: localStorage.getItem('totehm_sso_known'),
             tried: sessionStorage.getItem('totehm_sso_tried'),
             pkce:  sessionStorage.getItem('totehm_sso_pkce') };
  });
  ok(!sortie.absent && sortie.known === null && sortie.tried === '1' && sortie.pkce === null,
    '03/11 · SIGN OUT tient : le repère est effacé dans le geste, la page ne repart pas en SSO ' + JSON.stringify(sortie));
  await pg.context().close();
}

/* ══ 08/11 · SORTIR DE TOTEHM.COM SORT D'ICI AUSSI ══════════════════════
   Wah : « je ne peux pas me déconnecter d'un compte sur un domaine quand je me
   déconnecte de totehm.com ». La console pose un NUMÉRO DE SORTIE ; ce site le
   retient, le relit au démarrage et au retour d'onglet, et sort s'il a grandi. */
{
  let numero = 4;
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique',
    rpc:{ ...rpc, sso_epoch: () => numero }, tables, functions, session:true, network:geo });
  await pg.goto('https://www.higher.boutique/');
  await pg.waitForFunction(() => window.__totehm_boutique);
  await pg.waitForFunction(() => localStorage.getItem('totehm_sso_epoch') !== null, null, { timeout:4000 }).catch(()=>{});
  const vu = await pg.evaluate(() => localStorage.getItem('totehm_sso_epoch'));
  ok(vu === '4' && log.rpc.some(r => r.name === 'sso_epoch'),
    "08/11 · au démarrage, le site RETIENT le numéro de sortie de la console (vu=" + vu + ')');

  /* Le même numéro ne déconnecte personne : sinon chaque chargement sortirait. */
  await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await pg.waitForTimeout(250);
  const stable = await pg.evaluate(() => ({ known: localStorage.getItem('totehm_sso_known'),
                                            epoch: localStorage.getItem('totehm_sso_epoch') }));
  ok(stable.epoch === '4', '08/11 · un numéro INCHANGÉ laisse la session tranquille ' + JSON.stringify(stable));

  /* Une erreur de la base ne déconnecte JAMAIS — sinon une coupure réseau
     jetterait tous les membres dehors. */
  numero = NaN;
  await pg.evaluate(() => { localStorage.setItem('totehm_sso_known','1');
                            document.dispatchEvent(new Event('visibilitychange')); });
  await pg.waitForTimeout(250);
  const malgre = await pg.evaluate(() => localStorage.getItem('totehm_sso_known'));
  ok(malgre === '1', '08/11 · un numéro illisible ne déconnecte pas (known=' + malgre + ')');

  /* La console a fermé : le numéro a grandi → on sort, et le repère s'efface
     AVANT le rechargement, sinon l'aller-retour silencieux nous reconnecte. */
  /* ⚠️ On mesure le RECHARGEMENT, pas l'état d'après : le harnais réinjecte une
     session à chaque chargement, donc `totehm_sso_known` revient tout seul ici —
     en production il n'y a plus de session à réinjecter. Le rechargement, lui,
     n'arrive QUE par cette sortie : c'est le signal propre. */
  let recharge = 0;
  pg.on('framenavigated', fr => { if(fr === pg.mainFrame()) recharge++; });
  numero = 4;
  await pg.evaluate(() => { localStorage.setItem('totehm_sso_epoch','4');
                            document.dispatchEvent(new Event('visibilitychange')); });
  await pg.waitForTimeout(600);
  const calme = recharge;
  numero = 9;
  await pg.evaluate(() => { localStorage.setItem('totehm_sso_epoch','4');
                            document.dispatchEvent(new Event('visibilitychange')); });
  await pg.waitForTimeout(1200);
  ok(calme === 0 && recharge === 1,
    "08/11 · un numéro PLUS GRAND fait sortir le satellite ; le même ne recharge rien " +
    JSON.stringify({ inchange:calme, plus_grand:recharge }));
  await pg.context().close();
}
{
  const {pg:search,log:searchLog}=await page(browser,{dir:'boutique',origin:'https://www.higher.boutique',session:false,network:geo});
  await search.goto('https://www.higher.boutique/?decode');
  await search.waitForFunction(()=>document.activeElement?.id==='decode-q');
  ok(await search.inputValue('#decode-q')==='0.'&&!searchLog.rpc.some(call=>call.name==='cloth_page'),
    'The direct Decode link focuses the cloth search without submitting it');
  await search.context().close();
}
await browser.close();
