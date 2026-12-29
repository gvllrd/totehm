// 15/11 — DISCOVER : le moteur copié (jamais importé) dans chaque page, une idée par écran noir, 60 / 30 / 10.
import { readFileSync } from 'node:fs';
import { launch, page, ok } from './harness.mjs';
const OUT = process.argv[2] || '.';
const browser = await launch();
const norm = s => s.replace(/\r/g, '');
const JS = norm(readFileSync('../../tools/discover.js', 'utf8')).trim(), CSS = norm(readFileSync('../../tools/discover.css', 'utf8')).trim();
for(const f of ['creator', 'monetize']){
  const h = norm(readFileSync('../../com/' + f + '.html', 'utf8'));
  ok(h.includes(JS), f + ' : le moteur est la copie EXACTE de tools/discover.js');
  ok(h.includes(CSS), f + ' : le style est la copie EXACTE de tools/discover.css');
}
const erreurs = log => log.errors.filter(e => !/404|Failed to load resource/i.test(e));
const couleurs = pg => pg.evaluate(() => { const s = new Set();
  document.querySelectorAll('.dc-s.is-on *').forEach(e => { if(!e.offsetWidth) return; const c = getComputedStyle(e);
    /* une COULEUR = un écart de plus de 24 entre canaux (la même règle que com_accueil_discover) : les gris légèrement bleutés
       de la marque (#9a9aa2, #bdbdc4) restent des gris */
    for(const v of [c.color, c.backgroundColor]){ const m = v.match(/\d+(\.\d+)?/g); if(!m || (m[3] !== undefined && +m[3] === 0)) continue;
      const [r, g, b] = m.map(Number); if(Math.max(r, g, b) - Math.min(r, g, b) > 24) s.add(v); } });
  return [...s]; });

/* /monetize : quatre écrans, le package (20/12) : le processeur, Higher GPT, les Spots, un abonnement. */
{
  const { pg, log } = await page(browser, { dir:'com', origin:'https://www.totehm.com', session:false, viewport:{ width:390, height:844 } });
  await pg.goto('https://www.totehm.com/monetize');
  await pg.waitForFunction(() => window.__totehm_monetize?.().signed_in === false);
  const d = () => pg.evaluate(() => ({ ...window.__totehm_monetize().discover, on:document.querySelectorAll('.dc-s.is-on').length,
    titre:document.querySelector('.dc-s.is-on .dc-h')?.textContent.trim(), fond:getComputedStyle(document.getElementById('dc')).backgroundColor }));
  let a = await d();
  ok(a.n === 4 && a.i === 0 && a.on === 1 && a.fond === 'rgb(0, 0, 0)' && /^Your TOTEHM is the processor\./.test(a.titre), '/monetize : 4 écrans, UN visible, noir → ' + JSON.stringify(a));
  await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(800);
  a = await d(); ok(a.i === 1 && /^Higher GPT runs on it\./.test(a.titre), '↓ : « Higher GPT runs on it. » → ' + JSON.stringify(a));
  const t = await pg.textContent('#offer');
  ok(/Vision, Objectives, Actions, Repulsions, Story/.test(t) && /The book writes itself\./.test(t) && /powered by your processor/.test(t)
     && /Past, live or to come, they stay\./.test(t) && /Silent or social/.test(t) && /Keep 80%\./.test(t)
     && /Stripe handles the annual payment/.test(t) && /Private content stays private/.test(t), 'les quatre écrans donnent le package, les Spots qui restent et les conditions');
  await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(800);
  a = await d(); ok(a.i === 2 && /^Spots are the output\./.test(a.titre), '↓ : « Spots are the output. » → ' + JSON.stringify(a));
  await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(800);
  a = await d(); ok(a.i === 3 && /^One subscription\./.test(a.titre), 'le dernier écran : « One subscription. » → ' + JSON.stringify(a));
  ok(await pg.locator('#cta [data-setup]').getAttribute('href') === '/console', '[Set my price] est sous CHAQUE écran, ici le dernier → /console');
  const c = await couleurs(pg); ok(c.length === 0, '60 / 30 / 10 : noir + blanc + gris, AUCUN corail sur un écran sans nom ni art → ' + JSON.stringify(c));
  ok(!erreurs(log).length, '/monetize : aucune erreur ' + erreurs(log).join(' | '));
  await pg.screenshot({ path:OUT + '/monetize_discover.png' });
}
await browser.close();
