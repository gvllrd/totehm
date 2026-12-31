// higher.boutique — LA TOTÉMISATION, EN UNE SEULE PAGE (03/12/2026). Zéro réseau.
// `streetwear.html` et `luxury.html` n'existent plus : tout vit dans `index.html`, mode Totehmize.
// Le slogan Higher est l'ancre ; aucun rechargement entre les écrans.
// Higher au centre, puis élément en haut, vêtement à gauche, style à droite, nom et paiement en bas.
// LANCER : node streetwear.mjs /tmp
import { launch, page, ok, USER } from './harness.mjs';
const OUT = process.argv[2] || '.';
const supports = [
  { id:'s1', title:'Higher Champion Sweatshirt', max_pieces:177, claimed:0, price:170, active:true, position:1,
    storage_folder:'champ', details:'Heavy cotton.', image_url:'https://files.cdn.printful.test/champ.png',
    print_area:{ placement:'back', width_in:12, height_in:16 },
    printful_variant_map:{ S:{ sync_variant_id:1 }, M:{ sync_variant_id:2 }, L:{ sync_variant_id:3 },
      XL:{ sync_variant_id:4, availability:'discontinued' }, '2XL':{ sync_variant_id:5 } } },
  { id:'s2', title:'Tee white', max_pieces:5, claimed:5, price:44, active:true, position:2,
    image_url:'https://files.cdn.printful.test/tee.png' } ];
const styles = [
  { id:'st1', name:'Ink Realism', active:true, status:'active', position:1, remaining_capacity:7, total_capacity:7,
    image_url:'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2210%22 height=%2210%22/%3E' },
  { id:'st2', name:'Neon Glitch', active:true, status:'active', position:2, remaining_capacity:0, total_capacity:7 } ];
const NAMES = [];
const rpc = {
  name_available: b => { NAMES.push(b.candidate); return !/taken/i.test(b.candidate); },
  totehm_complete: { complete:true, any:true },
  my_totehm: {
    habits:[{ t:'Run the hill', f:'every_morning', i:'fight', o:'o1' }, { t:'Cold shower', i:'fight' }],
    objectives:[{ id:'o1', text:'Marathon in May', is:['flow'] }],
    repulsions:[{ id:'r1', text:'Scrolling at night', is:['focus'] }],
    stories:[{ id:'w1', text:'Slow is smooth', is:['focus'] }],
    visions:[{ id:'v1', text:'A studio by the sea', is:['express'] }] },
  my_box_matter: b => ({ text:b.p_ref || 'Run the hill', view:'habits', palette:['#E24B4A'],
    matter:{ objectives:[{ text:'Marathon in May' }],
      habits:[{ text:'Run the hill again before anyone else wakes up, even when the rain has turned the trail into a river' }] },
    extra:{ freq:'every_morning' } }),
  my_box_shots: () => ([{ kind:'media', id:'em1', bucket:'element-media', path:'u/m-1.jpg', txt:'hill.jpg', at:'2026-10-20' }]),
  my_streetwear_test_mode: true,
  luxury_access: { ok:true, thp:true, test_mode:true },
  my_media_shots: [], my_spot_shots: [], sso_epoch: 1,
};
const tables = { totehm_cloth_support: supports, artistic_styles: styles,
  totehm_cloth_support_views: [], cloth_support_views: [] };
const network = url => {
  if(url.hostname==='checkout.stripe.test') return {status:200,contentType:'text/html',body:'<title>Test checkout</title>'};
  if(/files\.cdn\.printful\.test/.test(url.host))
    return { status:200, contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>' };
  if(/stoner-method/.test(url.pathname)) return { status:200, contentType:'video/mp4', body:'' };
  return null;
};
const D = pg => pg.evaluate(() => window.__totehm_boutique());
const geste = async (pg, key) => { await pg.evaluate(k => window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true})), key);
  await pg.waitForTimeout(620); };
const browser = await launch();

// ══ 1 · LES ANCIENNES ADRESSES ARRIVENT SUR LA PAGE UNIQUE ════════════════
//    §8 : `/streetwear` et `/luxury` sont servis par `index.html`, leur requête INTACTE,
//    et l'adresse se nettoie en `/` — plus un seul rechargement.
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network });
  for(const [chemin, kind] of [['/streetwear','streetwear'], ['/luxury','hand'],
      ['/?mode=streetwear','streetwear'], ['/?mode=luxury','hand'], ['/?mode=totehmize','hand']]){
    await pg.goto('https://www.higher.boutique' + chemin);
    await pg.waitForFunction(() => window.__totehm_boutique && window.__totehm_boutique?.().tz.on);
    const d = await D(pg);
    ok(d.mode === 'totehmize' && d.tz.kind === kind && d.one_page,
      '§8 · ' + chemin + ' ouvre la page unique en Totehmize, mode ' + kind + ' ' + JSON.stringify({mode:d.mode,kind:d.tz.kind}));
    ok(await pg.evaluate(() => location.pathname === '/' && !location.search),
      '§8 · ' + chemin + ' : l\'adresse est nettoyée en `/`');
  }
  await pg.goto('https://www.higher.boutique/streetwear?wear=' + encodeURIComponent('vision:v1'));
  await pg.waitForFunction(() => window.__totehm_boutique().tz.element);
  ok((await D(pg)).tz.element === 'vision',
    '§8 · `/streetwear?wear=vision:v1` garde sa sélection (une 301 vers `/?mode=…` l\'aurait perdue)');
  await pg.goto('https://www.higher.boutique/streetwear?paid=1&cloth=c1');
  await pg.waitForFunction(() => window.__totehm_boutique().tz.ici === 'out');
  ok(true, '§8 · le retour de Stripe `?paid=1&cloth=…` arrive sur Done');
  log.errors = log.errors.filter(e => !/404|Failed to load|net::/.test(e));
  ok(!log.errors.length, 'adresses : aucune erreur ' + log.errors.join(' | '));
}

// ══ 2 · UN GESTE = UNE VUE ═══════════════════════════
//    §6 : les gestes de `com/totehm.html`, aux mêmes mesures. Le bug des
//    « trois vues en un geste » ne doit jamais revenir.
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network });
  await pg.goto('https://www.higher.boutique/?mode=totehmize');
  await pg.waitForFunction(() => window.__totehm_boutique?.().tz.on);
  const ou = async () => (await D(pg)).tz.ici;
  const roue = async (dx, dy, n = 1, pas = 0) => { await pg.evaluate(async ([dx,dy,n,pas]) => {
      for(let i=0;i<n;i++){ window.dispatchEvent(new WheelEvent('wheel',{deltaX:dx,deltaY:dy,cancelable:true,bubbles:true}));
        await new Promise(r=>setTimeout(r,pas)); } }, [dx,dy,n,pas]); await pg.waitForTimeout(680); };
  ok(await ou() === 'center', 'le losange s\'ouvre au CENTRE');
  await roue(0, 90);  ok(await ou() === 'up',     '§6 · molette +Y (deux doigts vers le haut) → la vue du HAUT');
  await roue(0, -90); ok(await ou() === 'center', '§6 · le retour passe par le centre');
  await roue(0, 40, 18, 14);
  ok(await ou() === 'up', '§6 · DIX-HUIT événements d\'inertie ne franchissent qu\'UNE vue');
  await pg.waitForTimeout(900);
  await geste(pg, 'PageDown'); ok(await ou() === 'left', 'le clavier ouvre le choix du Totehm à gauche');
  const voyage = await pg.evaluate(() => {
    const r = document.getElementById('hi').getBoundingClientRect();
    return r.width > 0 && r.left < innerWidth && r.right > 0 && r.top < innerHeight && r.bottom > 0; });
  ok(voyage, '§0 · le slogan Higher ne disparaît JAMAIS');
  log.errors = log.errors.filter(e => !/404|Failed to load|net::/.test(e));
  ok(!log.errors.length, 'gestes : aucune erreur ' + log.errors.join(' | '));
  await pg.screenshot({ path: OUT + '/tz_losange.png' });
}

// ══ 3 · LE TOTEM-BOUTON, LES CINQ VUES, LA ZONE DE COMPTE RENDU ═══════════
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network });
  await pg.goto('https://www.higher.boutique/?mode=totehmize');
  await pg.waitForFunction(() => window.__totehm_boutique?.().tz.on);
  await geste(pg,'PageDown');
  await pg.click('#tz-kind');
  await pg.click('#tz-cl-sizes .tz-sz:not([disabled])');
  await pg.click('#tz-cl-next');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
  ok(await pg.evaluate(()=>document.getElementById('tz-totem').getAttribute('aria-expanded')==='false'),
    'le sélecteur commence par le logo replié');
  await pg.evaluate(()=>{
    const paper=document.querySelector('.bv-vision'), start=performance.now();
    window.paperPositions=[];
    function frame(){
      window.paperPositions.push(Math.round(paper.getBoundingClientRect().x));
      if(performance.now()-start<700) requestAnimationFrame(frame);
    }
    frame();
    document.getElementById('tz-totem').click();
  });
  await pg.waitForTimeout(730);
  const vues=await pg.evaluate(()=>({
    keys:[...document.querySelectorAll('#tz-papers [data-bv-view]')].map(n=>n.dataset.bvView),
    positions:new Set(window.paperPositions).size
  }));
  ok(vues.keys.join(',')==='stories,objectives,habits,repulsions,visions'&&vues.positions>=8
    && await pg.getByRole('button',{name:'My Strategic Actions',exact:true}).isVisible(),
    'un appui déplie les trois papiers avec des positions intermédiaires ('+vues.positions+')');
  await pg.getByRole('button',{name:'My Strategic Actions',exact:true}).click();
  await pg.getByRole('button',{name:'My habits',exact:true}).click();
  await pg.waitForFunction(() => document.querySelectorAll('#tz-boxes .bv-bx').length > 0);
  ok((await pg.evaluate(() => document.querySelectorAll('#tz-boxes .bv-bx').length)) === 2,
    'les deux Habits du TOTEHM sont là, dans leur ordre');
  const formatBox=locator=>locator.first().evaluate(box=>{
    const n=box.querySelector('.nm'), texte=getComputedStyle(n);
    return {libelle:n.textContent, police:texte.font, casse:texte.textTransform, espacements:texte.letterSpacing,
      fond:getComputedStyle(box).backgroundColor, marques:[...box.querySelectorAll('.tick i')].map(i=>i.style.backgroundColor)};
  });
  const avant=await formatBox(pg.locator('#tz-boxes .bv-bx'));
  await pg.click('#tz-boxes .bv-bx');
  await pg.waitForFunction(() => window.__totehm_boutique().tz.element === 'habit');
  ok(await pg.locator('#tz-totem').getAttribute('aria-expanded')==='false', 'la box choisie replie le logo');
  const mini=pg.locator('#tz-chantier .bp-mini').first();
  await mini.waitFor();
  ok(await mini.evaluate(b=>getComputedStyle(b).textDecorationLine==='line-through'&&getComputedStyle(b).fontFamily.includes('Quantico')),
    'les mini-boxes sont barrées et composées en Quantico');
  const image=pg.locator('#tz-chantier .bp-pic .bp-image').first();
  await image.waitFor();
  ok(await image.evaluate(i=>+getComputedStyle(i).opacity<.55), 'les photos de la box sont visibles et assombries');
  ok((await D(pg)).tz.slots===0, 'le récapitulatif est réservé au paiement');
  await pg.click('#tz-chantier [data-bp="continue"]');
  /* 06/12 : on n'avance plus sans style (ni sans nom) — le chemin passe donc par eux, comme un membre. */
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='right'&&window.__totehm_boutique().tz.styles>0);
  await pg.click('#tz-styles .tz-style:not([disabled])');
  await geste(pg,'PageDown');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='name');
  await pg.fill('#nm-q','hillrunner');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.named);
  await geste(pg,'PageDown');
  const recap=await formatBox(pg.locator('#tz-report [data-slot="box"] .dc-bx'));
  ok(JSON.stringify(recap)===JSON.stringify(avant),'la box du récapitulatif reprend le rendu natif du sélecteur');
  await pg.click('#tz-report [data-slot="box"]');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.ici==='left');
  ok((await D(pg)).tz.ici==='left','la box du récapitulatif permet de rouvrir l’élément');
  log.errors = log.errors.filter(e => !/404|Failed to load|net::/.test(e));
  ok(!log.errors.length, 'totem : aucune erreur ' + log.errors.join(' | '));
  await pg.screenshot({ path: OUT + '/tz_totem.png' });
}

// ══ 4 · CLOTH — STREETWEAR ET HAND PAINTING ═════════════
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network });
  await pg.goto('https://www.higher.boutique/?mode=streetwear');
  await pg.waitForFunction(() => window.__totehm_boutique?.().tz.on);
  await geste(pg,'PageDown');
  ok((await D(pg)).tz.ici === 'up', 'la vue du haut présente les vêtements');
  await pg.waitForFunction(() => window.__totehm_boutique().tz.supports > 0);
  const sw = await pg.evaluate(() => ({ vu:!document.getElementById('tz-sw').hidden,
    cache:document.getElementById('tz-hp').hidden,
    tailles:[...document.querySelectorAll('#tz-cl-sizes .tz-sz')].map(b => b.textContent.trim()),
    morte:[...document.querySelectorAll('#tz-cl-sizes .tz-sz')].filter(b => b.disabled).map(b => b.textContent.trim()),
    collab:(document.getElementById('collab')||{}).textContent }));
  ok(sw.vu && sw.cache && sw.tailles.length === 5 && sw.morte.join() === 'XL',
    '§5.1 · Streetwear : le vêtement, ses tailles, la variante retirée éteinte ' + JSON.stringify(sw.tailles) + ' morte=' + sw.morte);
  ok(/Totehm x Champion 2026/.test(sw.collab || ''),
    '§2 · « Totehm x Champion 2026 » a quitté l\'atterrissage pour la vue Streetwear');
  await pg.click('#tz-kind'); await pg.waitForTimeout(550);
  const hpv = await pg.evaluate(() => ({ kind:window.__totehm_boutique().tz.kind,
    vu:!document.getElementById('tz-hp').hidden, cache:document.getElementById('tz-sw').hidden,
    marques:[...document.querySelectorAll('#tz-hp .brand-names')].map(n => n.textContent.trim()).join(' '),
    logos:document.querySelectorAll('#tz-hp img[src*="hermes"],#tz-hp img[src*="gucci"],#tz-hp img[src*="vuitton"]').length,
    luxe:/luxury/i.test(document.getElementById('tzv-cloth').textContent) }));
  ok(hpv.kind === 'hand' && hpv.vu && hpv.cache, 'la touche Hand Painting affiche la pièce à peindre');
  ok(/Hermès/.test(hpv.marques) && /Louis Vuitton/.test(hpv.marques) && /Gucci/.test(hpv.marques) && !hpv.logos,
    '§5.1 · les trois marques en NOMS seuls, jamais un logo ' + hpv.marques);
  ok(!hpv.luxe, '§5.1 · le mot « Luxury » a disparu de l\'interface');
  await pg.click('[aria-controls="tz-cl-info"]');
  ok(await pg.locator('#tz-cl-info').isVisible(), 'la touche explique le choix de la pièce');
  const faq = await pg.evaluate(() => { const ds = [...document.querySelectorAll('#tz-faq details')];
    ds[0].open = true; ds[1].open = true;
    return { ouvert:!document.getElementById('tz-cl-info').hidden, n:ds.length,
             ouverts:document.querySelectorAll('#tz-faq details[open]').length,
             prix:(document.getElementById('tz-how-price')||{}).textContent }; });
  ok(faq.ouvert && faq.n === 10 && faq.ouverts === 1,
    'la FAQ propose dix tiroirs, UN SEUL ouvert à la fois ' + JSON.stringify(faq));
  ok(/770/.test(faq.prix || ''), '§5.1 · le dépôt se lit à la MÊME source : ' + faq.prix);
  log.errors = log.errors.filter(e => !/404|Failed to load|net::/.test(e));
  ok(!log.errors.length, 'cloth : aucune erreur ' + log.errors.join(' | '));
  await pg.screenshot({ path: OUT + '/tz_cloth.png' });
}

// ══ 5 · NAME, STYLE, ET LA COMMANDE (mêmes `metadata`) ════════════════════
{
  const commandes = [];
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network,
    functions:{ 'create-checkout': b => { commandes.push(b); return { url:'https://checkout.stripe.test/c/1' }; } } });
  await pg.goto('https://www.higher.boutique/?mode=streetwear&wear=' + encodeURIComponent('habit:Run the hill'));
  await pg.waitForFunction(() => window.__totehm_boutique().tz.element === 'habit');
  await geste(pg,'PageDown');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.supports>0);
  await pg.click('#tz-cl-sizes .tz-sz:not([disabled])');
  await pg.click('[data-next="right"]');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.styles>0);
  const st = await pg.evaluate(() => { const l = [...document.querySelectorAll('#tz-styles .tz-style')];
    const r = l.map(n => n.getBoundingClientRect());
    return { n:l.length, colonne:r.every((b,i) => !i || b.top >= r[i-1].bottom - 1),
             gros:Math.round(r[0].width), plein:Math.round(r[0].width / innerWidth * 100),
             morte:l.filter(n => n.disabled).length, formes:new Set(l.map(n=>n.dataset.shape)).size, loupe:!!document.querySelector('#tzv-style .k2-z') }; });
  ok(st.n === 2 && st.colonne && st.plein >= 45 && st.morte === 1 && st.loupe && st.formes === 2,
    '§5.2 · les styles en taches de peinture distinctes (' + st.gros + ' px, ' + st.plein + ' % de la largeur), détail à la LOUPE');
  // la LOUPE s'ouvre sans choisir le style : l'image du rond ne doit pas lui prendre le tap
  const prise = await pg.locator('#tz-styles .tz-swatch').first().locator('.k2-z').click({timeout:4000})
    .then(() => true, () => false);
  ok(prise, 'la loupe reçoit bien le clic');
  const lo = await pg.evaluate(() => ({ ouvert:!document.querySelector('.tz-swatch .tz-panel').hidden,
    dit:document.querySelector('.tz-swatch .tz-panel').textContent.trim().length,
    choisi:!!window.__totehm_boutique().tz.style }));
  ok(lo.ouvert && lo.dit > 20 && !lo.choisi,
    '§5.2 · la LOUPE ouvre le détail (' + lo.dit + ' signes) SANS choisir le style');
  await pg.locator('#tz-styles .tz-swatch').first().locator('.k2-z').click();
  await pg.click('[aria-controls="tz-st-why"]');
  ok(await pg.locator('#tz-st-why').isVisible(),'la touche du style explique la direction artistique');
  // 06/12 (Wah) : la touche avant le choix ne reste pas muette (un doigt la touche ; Playwright refuse aria-disabled).
  await pg.locator('[data-next="name"]').dispatchEvent('click');
  await pg.waitForTimeout(150);
  ok((await D(pg)).tz.ici==='right' && /Choose your style/.test(await pg.textContent('#tz-st-note')),
    'sans style, la touche suivante dit ce qui manque et reste sur le style');
  await pg.click('#tz-styles .tz-style:not([disabled])');
  await pg.waitForFunction(() => window.__totehm_boutique().tz.style);
  // 06/12 (Wah) : « on a du mal à voir quand c'est sélectionné » — le style choisi reste SEUL, au centre, marqué.
  await pg.waitForFunction(() => document.getElementById('tz-styles').classList.contains('is-chosen'));
  const pli = await pg.evaluate(() => { const vis = [...document.querySelectorAll('#tz-styles .tz-swatch')].filter(n => n.offsetParent);
    const p = vis[0]?.getBoundingClientRect(), h = document.getElementById('tz-styles').getBoundingClientRect();
    return { visibles: vis.length, badge: !!vis[0]?.querySelector('.tz-st-ok')?.offsetParent,
      centre: p ? Math.abs((p.left + p.width / 2) - (h.left + h.width / 2)) < 3 : false }; });
  ok(pli.visibles === 1 && pli.badge && pli.centre, 'le style choisi reste seul, centré, marqué « Your style » ' + JSON.stringify(pli));
  await pg.click('#tz-styles .tz-swatch.is-pick .tz-style');
  await pg.waitForFunction(() => !document.getElementById('tz-styles').classList.contains('is-chosen'));
  ok((await pg.evaluate(() => [...document.querySelectorAll('#tz-styles .tz-swatch')].filter(n => n.offsetParent).length)) === 2
     && !!(await D(pg)).tz.style, 'retaper le style choisi rouvre la grille, sans perdre le choix');
  await pg.click('#tz-styles .tz-swatch.is-pick .tz-style');
  await pg.waitForFunction(() => document.getElementById('tz-styles').classList.contains('is-chosen'));
  await pg.click('[data-next="name"]');
  await pg.waitForFunction(()=>document.activeElement?.id==='nm-q');
  ok((await D(pg)).tz.ici==='name' && await pg.locator('#slogan').evaluate(n=>n.classList.contains('is-back')),
    'le nom se signe sur le verso de Higher');
  const prefix=pg.locator('#nm-prefix'), input=pg.locator('#nm-q'), annee=await prefix.textContent();
  ok(/^\d+\.$/.test(annee)&&await prefix.isVisible()&&await input.inputValue()==='',
    'le préfixe s’affiche avant la saisie');
  await input.fill(`${annee}hillrunner`);
  ok(await input.inputValue()==='hillrunner'&&await prefix.textContent()===annee,
    'un nom complet collé conserve un seul préfixe');
  await input.press('ControlOrMeta+a');
  await input.press('Backspace');
  ok(await input.inputValue()===''&&await prefix.isVisible()&&await prefix.textContent()===annee,
    'sélectionner et effacer le champ laisse le préfixe intact');
  await input.fill('hillrunner');
  await pg.waitForFunction(()=>window.__totehm_boutique().tz.named);
  ok(NAMES.includes(`${annee}hillrunner`), 'le serveur vérifie le nom avec son millésime');
  await pg.click('[data-next="down"]');
  const od = await pg.evaluate(() => ({ ici:window.__totehm_boutique().tz.ici,
    pret:window.__totehm_boutique().tz.ready, slots:window.__totehm_boutique().tz.slots,
    recap:document.querySelectorAll('#tzv-order .tz-slot, #tzv-order [data-slot]').length,
    accord:(document.getElementById('tz-od-public')||{}).textContent }));
  ok(od.ici === 'down' && od.pret && od.slots === 4 && od.recap === 4,
    '§6 · ORDER montre la MÊME zone de compte rendu : aucun second récapitulatif ' + JSON.stringify(od));
  ok(/Anyone who types this name/i.test(od.accord || ''),
    '28/11 · le Decode gratuit se DIT avant de payer : ' + (od.accord || '').slice(0, 44));
  await pg.click('#tz-od-go');
  await pg.waitForURL('https://checkout.stripe.test/c/1');
  ok(commandes.length === 1, 'un seul appel à `create-checkout`');
  const c = commandes[0] || {};
  ok(c.garment_id === 's1' && c.size && c.style_id === 'st1' && c.name === 'hillrunner' && c.public === true
     && c.box && c.box.kind === 'habit',
    'les `metadata` de `create-checkout` sont CELLES D\'AVANT ' + JSON.stringify({garment_id:c.garment_id,size:c.size,style_id:c.style_id,box:c.box&&c.box.kind,public:c.public}));
  ok(!JSON.stringify(c).includes('price') && !JSON.stringify(c).includes('amount'),
    'la page n\'envoie AUCUN prix : il vient du serveur');
  log.errors = log.errors.filter(e => !/404|Failed to load|net::/.test(e));
  ok(!log.errors.length, 'commande : aucune erreur ' + log.errors.join(' | '));
  await pg.screenshot({ path: OUT + '/tz_order.png' });
}

// ══ 6 · HAND PAINTING — LE DÉPÔT, SANS TOUCHER AU PRIX ════════════════════
{
  const devis = [];
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', rpc, tables, network,
    functions:{ 'luxury-quote': b => { devis.push(b); return { ok:true, id:'q1' }; },
                'luxury-checkout': () => ({ url:'https://checkout.stripe.test/c/2' }) } });
  await pg.goto('https://www.higher.boutique/luxury');
  await pg.waitForFunction(() => window.__totehm_boutique().tz.kind === 'hand' && window.__totehm_boutique().tz.thp === true);
  ok((await D(pg)).tz.thp === true, '§5.1 · le dépôt reste réservé aux porteurs du TotehmPaper (`luxury_access`)');
  await pg.click('[aria-controls="tz-cl-info"]');
  ok(await pg.locator('#tz-faq').isVisible(), 'le choix Hand Painting conserve la FAQ sur la pièce');
  log.errors = log.errors.filter(e => !/404|Failed to load|net::/.test(e));
  ok(!log.errors.length, 'hand painting : aucune erreur ' + log.errors.join(' | '));
}

// ══ 7 · LE TABLEAU DE BORD — NEWS ET CONTACT SONT DES ONGLETS (§ 7) ═══════
{
  const { pg, log } = await page(browser, { dir:'boutique', origin:'https://www.higher.boutique', tables, network,
    rpc:{ ...rpc, my_boutique_board:{ signed_in:true, pseudo:'wah', cloths:[], luxury:[] } } });
  await pg.goto('https://www.higher.boutique/cloths');
  await pg.waitForFunction(() => window.__totehm_boutique);
  await pg.click('#bq-flip');
  await pg.waitForFunction(() => window.__totehm_boutique().higher.pret);
  const tabs = await pg.evaluate(() => [...document.querySelectorAll('#hb-tabs button')].map(b => b.dataset.hbTab));
  ok(tabs.join(' ') === 'cloths luxury account news contact',
    '§7 · cinq onglets : les trois d\'avant, puis News et Contact ' + tabs.join(' · '));
  for(const t of ['news','contact']){
    await pg.click('#hb-tabs button[data-hb-tab="' + t + '"]');
    await pg.waitForTimeout(220);
    const v = await pg.evaluate(k => { const p = document.getElementById(k === 'news' ? 'hb-news' : 'hb-contact-p');
      return { vu:getComputedStyle(p).display !== 'none', plein:p.textContent.trim().length > 0,
               compte:document.getElementById('hb-account').textContent.includes('dope news') }; }, t);
    ok(v.vu && v.plein && !v.compte, '§7 · l\'onglet ' + t + ' a son propre panneau, hors de My account');
  }
  log.errors = log.errors.filter(e => !/404|Failed to load|net::/.test(e));
  ok(!log.errors.length, 'tableau de bord : aucune erreur ' + log.errors.join(' | '));
  await pg.screenshot({ path: OUT + '/tz_board.png' });
}
await browser.close();
