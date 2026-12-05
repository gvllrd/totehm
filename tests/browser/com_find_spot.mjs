// FIND A SPOT WITH CHATGPT (05/12, Wah) — la box Habit n'envoie à ChatGPT qu'une référence opaque.
// Le bouton est dans la box ouverte ; la position se demande au clic (acceptée, refusée) ; la fenêtre part dans le geste ;
// l'URL ne porte ni le texte de la Habit ni une coordonnée ; sans connexion ChatGPT, la page de connexion.
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '/tmp'; const browser = await launch(); const origin = 'https://www.totehm.com';
const UID = '11111111-1111-4111-8111-111111111111', HABIT = 'Run the hill', REF = 'sr_' + 'a1'.repeat(12);
const STEPS = [{ t:HABIT, t0:HABIT, is:['flow'], f:'daily' }];
const trips = { signed_in:true, habits:STEPS, objectives:[], repulsions:[], visions:[], stories:[], objs:{} };
const land = { signed_in:true, pseudo:'wah', visibility:'private', offer:{ enabled:false },
  higher:{ active:false, price_cents:700, currency:'eur' }, thp:false, subscriptions:0, subscribers:0 };
const clic = (pg, sel) => pg.locator(sel).first().evaluate(e => e.click());

async function essai({ connecte = true, position = true } = {}){
  const { pg, log } = await page(browser, { dir:'com', origin,
    tables:{ profiles:[{ pseudo:'wah' }], totehms:[{ user_id:UID, habits:STEPS, vis:'private' }] },
    rpc:{ my_landing:land, my_totehm:trips, habit_spaces:{ ok:true, mine:true, habits:[] },
          my_box_audiences:{ ok:true, h:{}, t:{}, r:{}, w:{}, v:{} },
          chatgpt_spot_request:{ ok:true, ref:REF, connected:connecte, located:position } } });
  // La fenêtre ouverte dans le geste : on garde ce que la page y écrit.
  await pg.addInitScript(([pos]) => {
    window.__ouvertes = [];
    window.open = () => { const f = { closed:false, opener:1, document:{}, location:{ set href(v){ window.__ouvertes.push(v); } }, close(){ f.closed = true; window.__fermee = true; } }; window.__ouvertes.push('(blank)'); return f; };
    if(!pos) navigator.geolocation.getCurrentPosition = (ok, ko) => setTimeout(() => ko({ code:1 }), 10);
  }, [position]);
  await pg.goto(origin + '/totehm'); await pg.waitForSelector('body.member'); await pg.waitForTimeout(700);
  await pg.click('#gate-enter'); await pg.waitForFunction(() => !document.body.classList.contains('gate'), null, { timeout:6000 }).catch(() => {});
  await pg.waitForTimeout(1200);
  await clic(pg, '#habits [data-open^="h:"]'); await pg.waitForTimeout(500);
  const bouton = await pg.evaluate(() => [...document.querySelectorAll('#habits .habit.open .dash')].map(d => d.textContent));
  if(!connecte) await pg.route('**/chatgpt', r => r.fulfill({ status:200, contentType:'text/html', body:'<title>connect</title>' }));
  await clic(pg, '#habits .habit.open [data-gptspot]');
  await pg.waitForFunction(() => window.__ouvertes.length > 1 || window.__fermee, null, { timeout:15000 }).catch(() => {});
  await pg.waitForTimeout(400);
  const r = { bouton, appels:log.rpc.filter(c => c.name === 'chatgpt_spot_request').map(c => c.body),
    ouvertes:await pg.evaluate(() => window.__ouvertes || []).catch(() => []), adresse:pg.url() };
  await pg.screenshot({ path:OUT + '/find_spot_' + (connecte ? 'c' : 'n') + (position ? 'p' : 'r') + '.png' }).catch(() => {});
  await pg.close();
  return r;
}
try{
  const a = await essai();
  ok(a.bouton.includes('Find a Spot with ChatGPT'), 'la box Habit ouverte porte [Find a Spot with ChatGPT] → ' + a.bouton.join(' | '));
  ok(a.appels.length === 1 && a.appels[0].p_habit === HABIT && Math.abs(a.appels[0].p_lat - 38.7223) < 0.001 && Math.abs(a.appels[0].p_lng + 9.1393) < 0.001,
     'le clic demande la position et crée la demande au serveur (qui arrondit) → ' + JSON.stringify(a.appels));
  const url = a.ouvertes[1] || '';
  ok(a.ouvertes[0] === '(blank)' && url.startsWith('https://chatgpt.com/?q=') && decodeURIComponent(url).includes(REF),
     'la fenêtre s’ouvre dans le geste puis va sur ChatGPT avec la référence → ' + url.slice(0, 90));
  ok(!decodeURIComponent(url).includes(HABIT) && !/38\.7|9\.13/.test(decodeURIComponent(url)) && /Ask me only what is missing/.test(decodeURIComponent(url)),
     'l’URL ne porte ni la Habit ni une coordonnée, et demande seulement ce qui manque');

  const b = await essai({ position:false });
  ok(b.appels.length === 1 && b.appels[0].p_lat === null && b.appels[0].p_lng === null && (b.ouvertes[1] || '').includes(REF.slice(0, 8)),
     'position refusée : la demande part sans point, ChatGPT demandera la ville ou le quartier → ' + JSON.stringify(b.appels));

  const c = await essai({ connecte:false });
  ok(c.adresse.endsWith('/chatgpt') && c.appels.length === 1, 'ChatGPT pas encore relié : la fenêtre vide se referme et la page de connexion s’ouvre → ' + c.adresse);
}finally{ await browser.close(); }
