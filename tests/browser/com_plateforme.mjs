// 12/10/2026 — UNE PLATEFORME (Wah) : SPACE vit dans totehm.com (`/x/space`, même origine, même session, sans pont),
// dans une couche chargée d'avance. 29/10 : le Club n'y est plus — un spot s'ouvre dans la visionneuse de la vue de
// droite (`VX`), au-dessus du Totehm ; la croix, Échap et « précédent » rendent le Totehm. Et COM parle moins :
// plus de [Higher] STRATEGY ni de phrase, le nom écrit sur le papier navy, Get Higher à GAUCHE, la recherche
// EN HAUT, le trackpad lu comme SPACE (deltaX > 0 → la vue de droite). 13/10 : la croix de Wah → com_croix.mjs. Tout est simulé. LANCER : node com_plateforme.mjs /tmp
import fs from 'node:fs';
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '/tmp'; fs.mkdirSync(OUT, { recursive:true });
const origin = 'https://www.totehm.com', now = Date.now();
const erreurs = log => log.errors.filter(e => e.startsWith('pageerror'));
const land = { signed_in:true, pseudo:'wahigher', visibility:'private', offer:{ enabled:false }, higher:{ active:false, price_cents:700, currency:'eur', period:'month' }, thp:false, subscriptions:0, subscribers:0 };
const item = (id, format) => ({ id, format, habit:'Deep practice', intentions:['focus'], visibility:'shared', location:format==='space'?'off':'on', mode:'silent', city:'Lisbon',
  starts_at:new Date(now + 3600000).toISOString(), ends_at:new Date(now + 7200000).toISOString(), duration_min:60, exact:null, creator:'studio', mine:false });
const habits = [{ name:'Deep practice', freq:'daily', ints:['focus'], objectives:[{ text:'Build a practice' }], repulsions:[] }, { name:'Run the hill', freq:'every_morning', ints:['fight'], objectives:[], repulsions:[] }];
const rpc = { my_landing:land, habit_spaces:{ ok:true, mine:true, habits:[{ habit:'Deep practice', total:2, total_spaces:1, total_spots:1, spaces:[item('s1','space')], spots:[item('p1','spot')] }] },
  my_totehm:{ signed_in:true, objectives:[{ id:'o1', text:'Build a practice', is:['focus'] }], repulsions:[], stories:[], visions:[] }, element_cloths:{ ok:true, mine:true, elements:[] },
  spot_get:b => ({ ok:true, spot:item(b.p_id, b.p_id.startsWith('p') ? 'spot' : 'space') }), spot_rules:{ clip_seconds:33, duration_min:5, duration_max:720, horizon_days:90 },
  my_box_audiences:{ok:true,h:{'Deep practice':'subscribers'},t:{},r:{},w:{},v:{}},
  spot_schedule_audience:{ ok:true, id:'p9', state:'will' }, spot_box_set:{ ok:true },
  club_spots_of:b => ({ ok:true, items:b.p_period === 'future' && b.p_filters && b.p_filters.habit === 'Deep practice' ? [item('p1','spot')] : [], total:0 }),
  space_feed:{ ok:true, spots:[], more:false }, space_pulse:{ spaces_week:1, vibes_week:0 }, space_habits:{ ok:true, habits }, space_discover:{ spots:[], more:false }, spots_feed:{ spots:[], more:false } };
const tables = { profiles:[{ pseudo:'wahigher' }], totehms:[{ user_id:'u', habits:[{ t:'Deep practice', f:'daily', is:['focus'], i:'focus' }], totehm_visibility:'private' }] };
const xo = pg => pg.evaluate(() => window.__totehm_xo());
const browser = await launch();
try{
 /* ── 1 · l'atterrissage : moins de mots, le nom sur le papier, la croix, le trackpad ── */
 { const { pg, log } = await page(browser, { dir:'com', origin, tables, rpc, viewport:{ width:1280, height:800 } });
   await pg.goto(origin + '/totehm'); await pg.waitForSelector('body.member'); await pg.waitForTimeout(900);
   const c = await pg.evaluate(() => ({ why:!!document.getElementById('lv-why'), strat:/strategy/i.test(document.getElementById('lv-slogan').textContent),
     /* 16/10 : le nom a quitté le recto du papier — il vit EN HAUT, au centre, en petit, et il n'en bouge jamais. */
     connAbs:!document.getElementById('conn-bar'),
     sigInPaper:!document.getElementById('ast-sig'), nameBtn:getComputedStyle(document.getElementById('name-btn')).display,
     thp:!!document.getElementById('lv-thp-say'), tag:!!document.getElementById('lv-b-tag'), build:window.__totehm_lv().build,
     actions:[...document.querySelectorAll('#lv-aux-keys .k2r, #lv-tree-home')].filter(b=>b.getClientRects().length).map(b=>b.getAttribute('aria-label')||b.textContent.trim()) }));
   ok(!c.why && !c.strat && !c.thp && !c.tag, 'COM : plus de « [Higher] STRATEGY », de phrase sous lui, de texte du THP ni de slogan TotehmSM');
   /* 11/12 (8a91645) : `#lv-keys` n'existe plus ; sous le Paper, Search à gauche, Greatness à droite, Tree dessous. */
   ok(c.actions.join('|')==='Search|Discover your greatness|Tree', 'Search, Greatness et Tree sont les touches de l’accueil du membre → '+c.actions.join('|'));
   ok(c.connAbs && c.sigInPaper && c.nameBtn === 'none', 'le nom du Totehm ne vit QUE sur la face verso (18/10) — ni en haut de l\'atterrissage, ni sur le recto du papier');
   ok(/^20\d\d-\d\d-\d\d-[a-z0-9-]+$/.test(c.build), 'BUILD de la page (une date, puis le lot) : ' + c.build);   // il change à chaque lot : on vérifie sa forme, pas sa valeur
   await pg.screenshot({ path:OUT + '/plateforme_centre.png' });
   /* 15/10 : les trois vues, leurs gestes, la galaxie et la Reflection sont dans com_processeur.mjs. */
   /* La couche se réchauffe toute seule, sans rien charger dans SPACE ni le Club. */
   await pg.waitForFunction(() => window.__totehm_xo && window.__totehm_xo().prets.length === 1, null, { timeout:12000 }).catch(() => {});
   await pg.waitForTimeout(600);
   const x = await xo(pg);
   ok(x.prets.join(',') === 'space' && !x.actif && !(await pg.locator('#xo iframe[data-k="club"]').count()),
      'SPACE est chargé d\'avance, invisible — et plus aucun cadre figher.club (29/10) → ' + x.prets.join(','));
   ok(!log.rpc.some(r => r.name === 'space_feed' || r.name === 'space_discover') && !log.functions.some(f => f.name === 'create-bunny-upload'),
     'réchauffés, ils ne lisent ni le fil, ni les spots, ni la vidéo');
   ok(!erreurs(log).length, 'atterrissage : aucune erreur ' + erreurs(log).join(' | '));
   await pg.context().close(); }

 /* ── 2 · 12/12 : un spot s'annonce depuis la vue de droite (Add Spots to Grind), sur place — la box ne porte plus ses spots ── */
 { const { pg, log } = await page(browser, { dir:'com', origin, tables, rpc, viewport:{ width:390, height:844 }, hasTouch:true,
     functions:{ 'create-bunny-upload':{ available:false }, 'sso-mint':{ code:'x'.repeat(64) } } });
   await pg.emulateMedia({ reducedMotion:'reduce' });
   await pg.goto(origin + '/totehm'); await pg.waitForSelector('body.member'); await pg.waitForTimeout(600);
   const url0 = pg.url();
   await pg.click('#lvn-rt'); await pg.waitForFunction(() => window.__totehm_lv().vue === 'd' && !window.__totehm_lv().bouge, null, { timeout:12000 });
   await pg.getByRole('button', { name:'Add Spots to Grind', exact:true }).click();
   await pg.waitForFunction(() => !document.getElementById('rdr-new').hidden, null, { timeout:12000 });
   const sn = await pg.evaluate(() => ({ vue:window.__totehm_lv().vue, xo:window.__totehm_xo().actif,
     ancien:!!document.querySelector('[data-sn],[data-spotgo]'), prise:window.__totehm_nspot() }));
   ok(sn.vue==='d'&&!sn.xo&&!sn.ancien&&sn.prise.etape==='media',
     'la vue de droite ouvre la prise sur place : ni cadre figher.club, ni ancien questionnaire → ' + JSON.stringify(sn));
   const panel=pg.locator('#rdr-new'), suite=panel.locator('[data-ns="continue"]');
   await panel.locator('[data-ns="skip"]').click();
   await panel.locator('.sfb').filter({ hasText:'Deep practice' }).click();
   await panel.locator('[data-ns="quand"][data-v="later"]').click();
   await suite.click();
   await panel.locator('[data-ns="ou"][data-v="ici"]').click();
   await panel.locator('[data-nsi="place"]').fill('the hill');
   await suite.click();
   await panel.locator('[data-ns="aud"][data-v="figher"]').click();
   await suite.click();
   await panel.locator('[data-ns="mode"][data-v="silent"]').click();
   await panel.locator('[data-ns="dur"][data-v="60"]').click();
   await panel.locator('[data-ns="go"]').click();
   await pg.waitForFunction(() => !document.body.classList.contains('is-nspot'), null, { timeout:12000 }).catch(() => {});
   const an = log.rpc.find(r => r.name === 'spot_schedule_audience');
   ok(an && an.body.p_habit === 'Deep practice' && an.body.p_place === 'the hill' && an.body.p_audience === 'figher'
      && an.body.p_location === 'on' && an.body.p_mode === 'silent' && typeof an.body.p_lat === 'number',
     'annoncer : spot_schedule_audience avec MA Habit, le lieu, qui le voit et le POINT (ma position, jamais une fausse)');
   ok(pg.url() === url0 && !log.functions.some(f => f.name === 'sso-mint'), 'aucune autre page ni pont SSO de tout le parcours');
   ok(!erreurs(log).length, 'parcours : aucune erreur ' + erreurs(log).join(' | '));
   await pg.context().close(); }

 /* ── 3 · 15/10 : le lecteur social conservé ; galerie et Club consultatif à leur entrée ── */
 { const { pg, log } = await page(browser, { dir:'space', origin:'https://www.totehm.space', tables, rpc });
   await pg.goto('https://www.totehm.space/social'); await pg.waitForFunction(() => window.__totehm_space?.().view === 'feed');
   ok(true, 'le lecteur social demeure accessible à son adresse conservée');
   ok(await pg.$eval('#joy-box', e => e.style.getPropertyValue('--joy-vue')) === 'var(--rep)' && await pg.$eval('#joy-box', e => e.classList.contains('is-side')), 'au fil, la manette garde ses couleurs d\'avant (rouge-violet)');
   await pg.click('#cur-g'); await pg.waitForFunction(() => window.__totehm_space().view === 'home');
   ok(!(await pg.locator('#home-what').count()) && await pg.locator('#x-back').isHidden(), 'à gauche du fil, SPACE sans phrase ; hors de COM, pas de croix');
   ok(!erreurs(log).length, 'SPACE seul : aucune erreur');
   await pg.context().close(); }
 { const { pg, log } = await page(browser, { dir:'space', origin:'https://www.totehm.space', tables, rpc });
   /* ⚠️ 18/10 — le compte de salles était épinglé à 4 ; le temple du 17/10 en a changé le nombre et
      cette suite PLANTAIT (le compteur de PASS masquait l'exception : 20 au lieu de 23, fail=0).
      Ce contrôle ne porte pas sur le nombre de salles — il porte sur « l'entrée SPACE sert les
      œuvres sans charger le fil social ». On attend donc une galerie VIVANTE, pas un chiffre. */
   await pg.goto('https://www.totehm.space/'); await pg.waitForFunction(() => window.__totehm_gallery?.().rooms > 0);
   ok(await pg.locator('a[href^="/get_higher"]').count()>0 && !log.rpc.some(r=>r.name==='space_feed'), 'entrée SPACE : les œuvres, sans chargement du fil social');
   await pg.context().close(); }
 { const { pg, log } = await page(browser, { dir:'club', origin:'https://www.figher.club', tables, rpc:{...rpc,club_spots:{ok:true,items:[],total:0,has_more:false,next_offset:0,as_of:new Date().toISOString()}} });
   /* Le Club n'a plus que deux vues : le radar (l'entrée) et la grille. */
   await pg.goto('https://www.figher.club/'); await pg.waitForFunction(() => window.__totehm_club?.().mode === 'radar');
   ok(await pg.locator('#v-radar.is-on').count() === 1 && await pg.locator('#v-grid').count() === 1, 'entrée Club : le radar, puis la grille');
   ok(!erreurs(log).length, 'Club seul : aucune erreur');
   await pg.context().close(); }
}finally{ await browser.close(); }
