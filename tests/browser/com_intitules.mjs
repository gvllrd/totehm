// 12/11 — LES INTITULÉS DE LA STONER METHOD (Wah). Une box n'est pas une liste, c'est une PHRASE :
//   HABIT      why (ses objectifs DATÉS puis ses VISIONS, 05/12) · trigger · instead of (ses répulsions) · I was there to practice it
//   OBJECTIVE  how (ses habits) · vision · the big why (sa vision)
//   REPULSION  instead (ses habits) · why (ses leçons)
//   VISION     how (SES OBJECTIFS, puis les Habits qui la servent en direct) — plus de « learn from »
// 30/11 — L'ÉCHELLE (Wah) : vision ← objectif daté ← Habit ← répulsion ← story. Une Habit sert un objectif daté
// ou une vision (05/12 : « une habitude mène à une vision et pas forcément à un objectif »),
// un objectif daté mène à une vision ; un objectif neuf naît avec sa deadline ; une box ne change de marche (la
// date décide de la vue, 19/11) que si rien ne s'y accroche.
// Plus : « + totehmize » dans les cinq vues, [Add a media to visualize it], et la visibilité qui dit sa PORTÉE.
// LANCER : node com_intitules.mjs /tmp
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '/tmp'; const browser = await launch(); const origin = 'https://www.totehm.com';
const UID = '11111111-1111-4111-8111-111111111111';
const STEPS = [{ t:'Run the hill', t0:'Run the hill', is:['flow'], f:'daily', o:'o1' }];
const trips = { signed_in:true,
  objectives:[{ id:'o1', text:'Marathon in May', target_at:'2027-05-01T00:00:00Z', days_left:163, habits:['Run the hill'], visions:['v1'] },
         { id:'o2', text:'Run 10k', target_at:'2027-02-01T00:00:00Z', days_left:64, habits:[], visions:[] },
         { id:'o9', text:'', target_at:null, days_left:null, habits:[], visions:[] }],
  /* « Run the hill » → v1 : un lien direct Habit → vision ; depuis le 05/12 il se montre dans le why. */
  objs:{ 'Run the hill':['o1','v1'] },
  repulsions:[{ id:'r1', text:'Scrolling at night', hs:['Run the hill'], habits:['Run the hill'] }],
  stories:[{ id:'w1', text:'Slow is smooth' }],
  visions:[{ id:'v1', text:'A studio by the sea', os:['o1'] }, { id:'v2', text:'A quiet mind', os:[] }] };
const land = { signed_in:true, pseudo:'wah', visibility:'private', offer:{ enabled:false },
  higher:{ active:false, price_cents:700, currency:'eur' }, thp:false, subscriptions:0, subscribers:0 };
let neufs = 0;

async function ouvrir(pg){
  await pg.goto(origin + '/totehm'); await pg.waitForSelector('body.member'); await pg.waitForTimeout(700);
  await pg.click('#gate-enter'); await pg.waitForFunction(() => !document.body.classList.contains('gate'), null, { timeout:6000 }).catch(() => {});
  await pg.waitForTimeout(1200);
}
async function vers(pg, touche, vue){
  await pg.keyboard.press(touche); await pg.waitForFunction(v => window.__totehm_zone?.vue === v, vue, { timeout:6000 }); await pg.waitForTimeout(500);
}
const lire = (pg, sel) => pg.evaluate(s => {
  const b = document.querySelector(s); if(!b) return null;
  return { mots:[...b.querySelectorAll('.mg-l')].map(l => l.textContent),
    vu:[...b.querySelectorAll('.mg-l')].map(l => getComputedStyle(l).display),
    minis:[...b.querySelectorAll('.mg')].map(g => [g.querySelector('.mg-l')?.textContent,
      [...g.querySelectorAll('.mini,.mini-w,.mini-t')].filter(x => x.classList.contains('mini-t') || !x.querySelector('.mini-t')).map(x => x.textContent.replace('×', '').trim())]),
    wear:b.querySelector('[data-totehmize]')?.dataset.totehmize || '',
    media:[...b.querySelectorAll('.dash')].map(d => d.textContent),
    baud:[...b.querySelectorAll('.baud-o')].map(x => x.textContent),
    portee:b.querySelector('.baud-n')?.textContent || '' };
}, sel);
const groupeDe = (box, mot) => (box.minis.find(g => g[0] === mot) || [mot, []])[1].join(',');
const clic = (pg, sel) => pg.locator(sel).first().evaluate(e => e.click());
try{
 const { pg, log } = await page(browser, { dir:'com', origin,
   tables:{ profiles:[{ pseudo:'wah' }], totehms:[{ user_id:UID, habits:STEPS, vis:'private' }] },
   rpc:{ my_landing:land, my_totehm:trips, habit_spaces:{ ok:true, mine:true, habits:[] },
         my_box_audiences:{ ok:true, h:{}, t:{}, r:{}, w:{}, v:{} },
         objective_create:() => 'o-n' + (++neufs), objective_link:true, objective_unlink:true, objective_set_target:true } });
 await ouvrir(pg);
 const dit = () => pg.evaluate(() => document.getElementById('dit')?.textContent || '');
 const why = () => pg.evaluate(() => window.__totehm_why ? window.__totehm_why() : null);
 const appels = nom => log.rpc.filter(c => c.name === nom);

 /* ── LA HABIT : son why, ce sont ses objectifs DATÉS ── */
 await clic(pg, '#habits [data-open^="h:"]'); await pg.waitForTimeout(500);
 const h = await lire(pg, '#habits .habit.open');
 ok(h && h.vu.every(d => d !== 'none'), 'les intitulés SE VOIENT (ils étaient masqués depuis le 13/10) : ' + (h ? h.vu.join(',') : '—'));
 ok(h.mots.slice(0, 2).join(' | ') === 'why | trigger · instead of',
    'HABIT : « why » au-dessus des objectifs, « trigger · instead of » au-dessus des répulsions → ' + h.mots.join(' | '));
 ok(groupeDe(h, 'why') === 'Marathon in May,A studio by the sea',
    '05/12 · HABIT : son why montre SES OBJECTIFS DATÉS puis SES VISIONS → ' + groupeDe(h, 'why'));
 ok(await pg.evaluate(() => [...document.querySelectorAll('#habits .habit.open .mini')].some(m => m.classList.contains('m-v') && m.textContent.includes('A studio by the sea'))),
    '05/12 · la vision du why est une mini box VISION (sa couleur), pas un objectif');
 ok(h.media.includes('+ objective') && h.media.includes('+ vision'), 'HABIT : « + objective » et « + vision » → ' + h.media.join(' | '));
 /* une vision existante s'attache au why, puis s'en détache */
 await clic(pg, '#habits .habit.open [data-pk^="lien:hv:"]'); await pg.waitForTimeout(300);
 const visOff = await pg.evaluate(() => [...document.querySelectorAll('#habits .habit.open [data-lien^="hv:"]')].map(b => b.textContent));
 ok(visOff.join(',') === 'A quiet mind', '05/12 · « + vision » propose les visions pas encore liées → ' + visOff.join(','));
 await clic(pg, '#habits .habit.open [data-lien^="hv:"]'); await pg.waitForTimeout(300);
 ok(appels('objective_link').some(c => c.body.p_obj === 'v2' && c.body.p_habit === 'Run the hill')
    && groupeDe(await lire(pg, '#habits .habit.open'), 'why') === 'Marathon in May,A studio by the sea,A quiet mind',
    '05/12 · le lien Habit → vision part au serveur (objective_link) et se voit dans le why');
 await clic(pg, '#habits .habit.open [data-unlink$="|v2"]'); await pg.waitForTimeout(300);
 ok(appels('objective_unlink').some(c => c.body.p_obj === 'v2' && c.body.p_habit === 'Run the hill')
    && groupeDe(await lire(pg, '#habits .habit.open'), 'why') === 'Marathon in May,A studio by the sea',
    '05/12 · la croix le défait (objective_unlink)');
 ok(h.media.some(t => t === 'Add a media'), 'HABIT : [Add a media] (« visualize » est réservé à Vision et Objective, 22/11) → ' + h.media.join(' | '));
 ok(h.wear === 'habit:Run the hill', 'HABIT : « + totehmize » porte son TEXTE serveur → ' + h.wear);
 ok(h.baud.join(' · ') === 'private · subscribers' && h.portee === '' && !h.mots.includes('who sees this box'),
    '16/11 · la confidentialité est MINIMALE dans la box : deux mots, ni intitulé ni note au repos (la portée se dit à la confirmation) « ' + h.portee + ' »');
 await pg.screenshot({ path:OUT + '/com_box_habit.png' });

 /* ── L'OBJECTIF : how (ses Habits) · vision · the big why ── */
 await vers(pg, 'ArrowUp', 'objectives');
 await clic(pg, '#habits [data-open="t:o1"]'); await pg.waitForTimeout(500);
 const o = await lire(pg, '#habits .habit.open');
 ok(o.mots.slice(0, 2).join(' | ') === 'how | vision · the big why',
    '30/11 · OBJECTIVE : « how » au-dessus des habits, « vision · the big why » au-dessus de sa vision → ' + o.mots.join(' | '));
 ok(groupeDe(o, 'how') === 'Run the hill' && groupeDe(o, 'vision · the big why') === 'A studio by the sea',
    'OBJECTIVE : ses Habits en dessous, SA VISION au-dessus → ' + JSON.stringify(o.minis));
 ok(await pg.evaluate(() => !document.querySelector('#habits .habit.open .pk-say')?.textContent.includes('No deadline')),
    'OBJECTIVE daté : aucune ligne « No deadline »');
 ok(await pg.evaluate(() => !document.querySelector('#habits .habit.open [data-nodate]')),
    '30/11 · OBJECTIVE qui mène à une vision : pas de [no deadline]');
 await pg.locator('#habits .habit.open input[data-date="o1"]').fill(''); await pg.waitForTimeout(300);
 ok((await dit()) === 'It leads to a vision: it keeps its deadline.'
    && !appels('objective_set_target').some(c => c.body.p_obj === 'o1')
    && await pg.evaluate(() => document.querySelector('#habits .habit.open input[data-date="o1"]')?.value === '2027-05-01'),
    '30/11 · vider sa date est REFUSÉ, et une ligne dit pourquoi : « ' + (await dit()) + ' »');
 ok(o.wear === 'objective:o1', 'OBJECTIVE : « + totehmize » → ' + o.wear);
 await pg.screenshot({ path:OUT + '/com_box_objective.png' });

 /* ── un objectif daté mène à une vision : le lien s'écrit, il se voit des deux côtés, il se défait ── */
 await clic(pg, '#habits [data-open="t:o2"]'); await pg.waitForTimeout(400);
 await clic(pg, '#habits .habit.open [data-pk="lien:ov:o2"]'); await pg.waitForTimeout(300);
 const choix = await pg.evaluate(() => [...document.querySelectorAll('#habits .habit.open [data-lien^="ov:o2|"]')].map(b => b.textContent));
 ok(choix.join(',') === 'A studio by the sea,A quiet mind', 'OBJECTIVE : « + vision » propose les visions → ' + choix.join(','));
 await clic(pg, '#habits .habit.open [data-lien="ov:o2|v2"]'); await pg.waitForTimeout(300);
 ok(appels('objective_vision_link').some(c => c.body.p_obj === 'o2' && c.body.p_vision === 'v2'),
    '30/11 · le lien objectif → vision PART au serveur (objective_vision_link)');
 ok(groupeDe(await lire(pg, '#habits .habit.open'), 'vision · the big why') === 'A quiet mind', 'il se voit tout de suite dans l\'objectif');
 ok(await pg.evaluate(() => !document.querySelector('#habits .habit.open [data-nodate]')), '…et l\'objectif garde sa date (plus de [no deadline])');
 await clic(pg, '#habits .habit.open [data-unlink="ov:o2|v2"]'); await pg.waitForTimeout(300);
 ok(appels('objective_vision_unlink').some(c => c.body.p_obj === 'o2' && c.body.p_vision === 'v2')
    && groupeDe(await lire(pg, '#habits .habit.open'), 'vision · the big why') === '',
    'la croix défait le lien (objective_vision_unlink)');

 /* ── LA RÉPULSION ── */
 await vers(pg, 'ArrowDown', 'habits'); await vers(pg, 'ArrowDown', 'repulsions');
 await clic(pg, '#habits [data-open="r:r1"]'); await pg.waitForTimeout(500);
 const r = await lire(pg, '#habits .habit.open');
 ok(r.mots.slice(0, 2).join(' | ') === 'instead | why',
    'REPULSION : « instead » au-dessus des habits, « why » au-dessus des leçons → ' + r.mots.join(' | '));
 ok(r.wear === 'repulsion:r1', 'REPULSION : « + totehmize » → ' + r.wear);
 await pg.screenshot({ path:OUT + '/com_box_repulsion.png' });

 /* ── LA VISION : son how, ce sont SES OBJECTIFS, et elle s'arrête là ── */
 await vers(pg, 'ArrowUp', 'habits'); await vers(pg, 'ArrowRight', 'visions');
 await clic(pg, '#habits [data-open="v:v1"]'); await pg.waitForTimeout(500);
 const v = await lire(pg, '#habits .habit.open');
 ok(v.mots[0] === 'how' && !v.mots.includes('learn from'),
    '30/11 · VISION : « how » au-dessus de ses objectifs, plus de « learn from » → ' + v.mots.join(' | '));
 ok(groupeDe(v, 'how') === 'Marathon in May,Run the hill', '05/12 · VISION : son « how », SES OBJECTIFS puis la Habit qui la sert en direct → ' + groupeDe(v, 'how'));
 ok(v.media.includes('+ objective') && !v.media.includes('+ habit'), 'VISION : « + objective », plus « + habit » → ' + v.media.join(' | '));
 ok(await pg.evaluate(() => !document.querySelector('#habits .habit.open [data-vobj]')),
    '30/11 · VISION vers laquelle mène un objectif : pas de [Make it into an objective]');
 ok(v.wear === 'vision:v1', 'VISION : « + totehmize » → ' + v.wear);
 await pg.screenshot({ path:OUT + '/com_box_vision.png' });

 /* ── MY STORY ── */
 await vers(pg, 'ArrowLeft', 'habits'); await vers(pg, 'ArrowLeft', 'stories');
 await clic(pg, '#habits [data-open="w:w1"]'); await pg.waitForTimeout(500);
 const w = await lire(pg, '#habits .habit.open');
 ok(w.mots[0] === 'learned from' && w.wear === 'story:w1',
    'MY STORY : « learned from » gardé, « + totehmize » → ' + w.wear);

 /* ── 19/11 · UNE BOX SANS TEXTE NI DATE DISPARAÎT (Wah : « une box vide, elle disparaît ») ── */
 await vers(pg, 'ArrowRight', 'habits'); await vers(pg, 'ArrowUp', 'objectives');
 await clic(pg, '#habits [data-open="t:o9"]'); await pg.waitForTimeout(400);
 ok(await pg.evaluate(() => !document.querySelector('#habits .habit.open [data-pk^="lien:"]')),
    '30/11 · un objectif SANS date : rien ne s\'y accroche encore (pas de « + habit », pas de « + vision »)');
 await vers(pg, 'ArrowDown', 'habits');
 const vide = await why();
 ok(vide.objectifs === 2 && vide.visions === 2 && vide.vides === 1, 'box vide refermée : effacée, ni objectif ni vision vide → ' + JSON.stringify(vide));
 ok(log.rpc.some(c => c.name === 'vision_delete' && c.body.p_id === 'o9'), 'elle est supprimée côté serveur');

 /* ── 19/11 · LA DATE DÉCIDE DE LA VUE (une vision LIBRE : aucun objectif n'y mène) ── */
 await vers(pg, 'ArrowRight', 'visions');
 await clic(pg, '#habits [data-open="v:v2"]'); await pg.waitForTimeout(400);
 /* 23/11 (Wah) : la date d'une vision ne se montre qu'après « Make it into an objective » */
 const mk = await pg.evaluate(() => ({ b:(document.querySelector('#habits .habit.open [data-vobj="v2"]')||{}).textContent||'',
   d:!!document.querySelector('#habits .habit.open input[data-date="v2"]') }));
 ok(mk.b === 'Make it into an objective' && !mk.d, 'VISION : « Make it into an objective » AVANT le sélecteur de date → ' + JSON.stringify(mk));
 await clic(pg, '#habits .habit.open [data-vobj="v2"]'); await pg.waitForTimeout(300);
 await pg.locator('#habits .habit.open input[data-date="v2"]').fill('2027-06-01'); await pg.waitForTimeout(300);
 ok(await pg.evaluate(() => !!document.querySelector('#habits .habit.open')),
    'VISION datée : la box reste ouverte sous le doigt (elle change de vue à la fermeture)');
 await pg.evaluate(() => document.activeElement && document.activeElement.blur());
 await vers(pg, 'ArrowLeft', 'habits');
 let w1 = await why();
 ok(w1 && w1.objectifs === 3 && w1.visions === 1, 'VISION + date → rejoint les objectifs quand on la referme → ' + JSON.stringify(w1));
 ok((await dit()) === 'Deadline set · moved to Objectives', 'une ligne le dit : « ' + (await dit()) + ' »');
 ok(appels('objective_set_target').some(c => c.body.p_obj === 'v2' && String(c.body.p_target).startsWith('2027-06-01')),
    'la date part au serveur sur la MÊME box (objective_set_target)');
 await vers(pg, 'ArrowUp', 'objectives');
 await clic(pg, '#habits [data-open="t:v2"]'); await pg.waitForTimeout(400);
 await clic(pg, '#habits [data-nodate="v2"]'); await pg.waitForTimeout(300);
 ok(await pg.evaluate(() => (document.querySelector('#habits .habit.open .pk-say')?.textContent || '').startsWith('No deadline')),
    'OBJECTIVE sans date : la ligne prévient AVANT de refermer');
 await vers(pg, 'ArrowDown', 'habits');
 w1 = await why();
 ok(w1 && w1.objectifs === 2 && w1.visions === 2 && w1.deplaces === 2, 'OBJECTIVE libre sans deadline → part dans Vision → ' + JSON.stringify(w1));
 ok((await dit()) === 'No deadline · moved to Vision', 'une ligne le dit : « ' + (await dit()) + ' »');

 /* ── 30/11 · une vision reçoit un objectif EXISTANT (daté) dans son how ── */
 await vers(pg, 'ArrowRight', 'visions');
 await clic(pg, '#habits [data-open="v:v1"]'); await pg.waitForTimeout(400);
 await clic(pg, '#habits .habit.open [data-pk="lien:vo:v1"]'); await pg.waitForTimeout(300);
 const offerts = await pg.evaluate(() => [...document.querySelectorAll('#habits .habit.open [data-lien^="vo:v1|"]')].map(b => b.textContent));
 ok(offerts.join(',') === 'Run 10k', 'VISION : « + objective » ne propose que les objectifs DATÉS pas encore liés → ' + offerts.join(','));
 await clic(pg, '#habits .habit.open [data-lien="vo:v1|o2"]'); await pg.waitForTimeout(300);
 ok(appels('objective_vision_link').some(c => c.body.p_obj === 'o2' && c.body.p_vision === 'v1')
    && groupeDe(await lire(pg, '#habits .habit.open'), 'how') === 'Marathon in May,Run 10k,Run the hill',
    'la vision montre ses deux objectifs, et le lien part au serveur');

 /* ── 30/11 · un objectif NEUF depuis une Habit : le texte, PUIS la deadline ── */
 await vers(pg, 'ArrowLeft', 'habits');
 await clic(pg, '#habits [data-open^="h:"]'); await pg.waitForTimeout(400);
 await clic(pg, '#habits .habit.open [data-pk^="lien:o:"]'); await pg.waitForTimeout(300);
 const nw = pg.locator('#habits .habit.open input[data-nw^="o:"]');
 await nw.fill('Run a trail race'); await nw.press('Enter'); await pg.waitForTimeout(300);
 const etape = await pg.evaluate(() => ({ date:!!document.querySelector('#habits .habit.open input[data-nwdate^="o:"]'),
   dit:[...document.querySelectorAll('#habits .habit.open .pk-say')].map(s => s.textContent).join(' | ') }));
 ok(etape.date && etape.dit.includes('Run a trail race') && etape.dit.includes('An objective needs its deadline.') && !appels('objective_create').length,
    '30/11 · Entrée demande SA DEADLINE, rien n\'est créé avant → ' + JSON.stringify(etape));
 await pg.locator('#habits .habit.open input[data-nwdate^="o:"]').fill('2027-03-01'); await pg.waitForTimeout(500);
 const cree = appels('objective_create')[0];
 ok(cree && cree.body.p_text === 'Run a trail race' && String(cree.body.p_target).startsWith('2027-03-01'),
    'l\'objectif naît DATÉ (objective_create avec sa deadline) → ' + JSON.stringify(cree && cree.body));
 ok(appels('objective_link').some(c => c.body.p_obj === 'o-n1' && c.body.p_habit === 'Run the hill')
    && groupeDe(await lire(pg, '#habits .habit.open'), 'why') === 'Marathon in May,Run a trail race,A studio by the sea',
    '…puis il s\'attache à la Habit, qui le montre dans son why');
 await pg.screenshot({ path:OUT + '/com_box_habit_objectif_neuf.png' });

 /* ── le mot TOTEHM est la pièce, DANS l'app ── */
 const mot = await pg.evaluate(() => window.__totehm_mot ? window.__totehm_mot() : null);
 ok(mot && mot.pieces > 0 && mot.nom === 'wah',
    'le mot TOTEHM est la pièce, jusque dans l\'app : ' + JSON.stringify(mot));
 ok(await pg.evaluate(() => [...document.querySelectorAll('.v-name,[contenteditable],[data-edit]')].every(e => !e.querySelector('.tw'))),
    'aucune pièce dans ce que le membre a écrit');

 const errs = log.errors.filter(e => e.startsWith('pageerror'));
 ok(!errs.length, 'aucune erreur de page' + (errs.length ? ' → ' + errs.join(' | ') : ''));
 await pg.context().close();
}finally{ await browser.close(); }
