// totehm.com/auth — LE NOM DU TOTEHM SE CHOISIT À L'INSCRIPTION, MÊME QUAND ON ARRIVE PAR UN DOMAINE (06/12). Zéro réseau.
// Wah : « le nom du totem, c'est à l'inscription sur totehm.com ». Un compte neuf venu de la boutique repartait sans
// nom ; la porte le demande désormais avant de le rendre, et ne demande rien à un membre déjà nommé.
// LANCER : node auth_nom.mjs /tmp
import { launch, page, ok } from './harness.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
// 0 · LA CSP DE /auth SUIT SON SCRIPT (06/12 : un script changé sans son empreinte a BLOQUÉ toute connexion —
//     le harnais ne sert pas les en-têtes de vercel.json, ce test-ci le vérifie donc à part).
{
  const html = readFileSync(new URL('../../com/auth.html', import.meta.url), 'utf8');
  const csp = readFileSync(new URL('../../com/vercel.json', import.meta.url), 'utf8');
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => 'sha256-' + createHash('sha256').update(m[1]).digest('base64'));
  ok(scripts.length > 0 && scripts.every(h => csp.includes("'" + h + "'")), 'la CSP de /auth autorise l\'empreinte EXACTE de son script ' + scripts.join(' '));
}
const OUT = process.argv[2] || '';
const Q = '?client=boutique&challenge=' + 'a'.repeat(43) + '&state=' + 'b'.repeat(24) + '&return=%2F';
const browser = await launch();
const porte = async ({ nomme, silent = false }) => {
  const INSERTS = [], MINTS = [];
  const tables = { profiles: (url, req) => { if(req.method() === 'POST'){ INSERTS.push(JSON.parse(req.postData() || '{}')); return []; }
    return nomme ? [{ id:'11111111-1111-4111-8111-111111111111' }] : []; } };
  const rpc = { pseudo_available: b => b.p.toLowerCase() !== 'taken' };
  const functions = { 'sso-mint': b => { MINTS.push(b); return { code: 'c'.repeat(64) }; } };
  const network = url => url.origin === 'https://www.higher.boutique' ? { status:200, contentType:'text/html', body:'<p>boutique</p>' } : null;
  const r = await page(browser, { dir:'com', origin:'https://www.totehm.com', rpc, tables, functions, network });
  await r.pg.goto('https://www.totehm.com/auth' + Q + (silent ? '&prompt=none' : ''));
  return { ...r, INSERTS, MINTS };
};
// 1 · Un membre déjà nommé : la porte ne demande rien, elle ouvre.
{
  const { pg, MINTS } = await porte({ nomme:true });
  await pg.waitForURL(u => u.origin === 'https://www.higher.boutique', { timeout: 8000, waitUntil:'commit' });
  ok(MINTS.length === 1 && /#sso=c{64}&state=b{24}$/.test(pg.url()), 'un membre nommé repart aussitôt vers la boutique, sans étape de plus');
}
// 2 · Un compte neuf : la porte demande le NOM DU TOTEHM, et seulement lui.
{
  const { pg, log, INSERTS, MINTS } = await porte({ nomme:false });
  await pg.waitForFunction(() => window.__totehm_auth?.().step === 'name');
  const vu = await pg.evaluate(() => ({ h: document.getElementById('h').textContent, to: document.getElementById('to').textContent,
    champ: !document.getElementById('f-name').classList.contains('hide'), ph: document.getElementById('pseudo').placeholder }));
  ok(vu.h === 'NAME MY TOTEHM' && vu.champ && vu.ph === 'your Totehm' && /name on a piece comes later/.test(vu.to) && !MINTS.length,
    'un compte neuf choisit le nom de son TOTEHM avant de repartir — et la page dit que le nom d\'une pièce viendra après ' + JSON.stringify(vu));
  if(OUT) await pg.screenshot({ path: OUT + '/auth_nom.png' });
  await pg.fill('#pseudo', 'ab'); await pg.waitForTimeout(80);
  ok(/at least 3/.test(await pg.textContent('#note')), 'moins de trois caractères : la porte le dit');
  await pg.fill('#pseudo', 'taken'); await pg.waitForFunction(() => /already taken/.test(document.getElementById('note').textContent));
  ok(true, 'un nom pris se dit AVANT de valider, comme sur totehm.com');
  await pg.fill('#pseudo', 'Vallerand'); await pg.waitForFunction(() => /available/.test(document.getElementById('note').textContent));
  await pg.press('#pseudo', 'Enter');
  await pg.waitForURL(u => u.origin === 'https://www.higher.boutique', { timeout: 8000, waitUntil:'commit' });
  ok(INSERTS.length === 1 && INSERTS[0].pseudo === 'Vallerand' && INSERTS[0].id && MINTS.length === 1,
    'le nom s\'écrit dans profiles, PUIS la porte rend la personne à la boutique ' + JSON.stringify(INSERTS[0]));
  log.errors = log.errors.filter(x => !/404|Failed to load|net::/.test(x));
  ok(!log.errors.length, 'aucune erreur ' + log.errors.join(' | '));
}
// 3 · L'aller-retour silencieux ne s'arrête jamais sur une question.
{
  const { pg, MINTS } = await porte({ nomme:false, silent:true });
  await pg.waitForURL(u => u.origin === 'https://www.higher.boutique', { timeout: 8000, waitUntil:'commit' });
  ok(/sso_error=login_required/.test(pg.url()) && !MINTS.length, 'en silence, un compte sans nom revient « à connecter » : le bouton le ramènera ici');
}
await browser.close();
