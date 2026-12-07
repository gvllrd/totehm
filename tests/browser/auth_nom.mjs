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
// 4 · 07/12 (Wah) : « CONNECT WITH MY TOTEHM et l'envoi du code, il faut bien les dissocier » — deux parts, la touche
//     perforée, plus de surlignage navy ; un code en route se reprend, il ne se redemande pas.
{
  const r = await page(browser, { dir:'com', origin:'https://www.totehm.com', session:false });
  const { pg, log } = r;
  await pg.goto('https://www.totehm.com/auth' + Q);
  await pg.waitForFunction(() => window.__totehm_auth?.().step === 'email');
  await pg.waitForFunction(() => /path\(evenodd/.test(document.getElementById('send').style.getPropertyValue('--ticket-decoupe')));
  const vu = await pg.evaluate(() => {
    const g = id => document.getElementById(id), box = el => el.getBoundingClientRect();
    const send = g('send'), b = document.querySelector('#to b'), door = g('door');
    return { lbl: g('lbl').textContent, send: send.textContent, perfo: send.classList.contains('paper-ticket'),
      ratio: Math.round(box(send).width / box(send).height * 10) / 10,
      navy: getComputedStyle(b).backgroundColor, ecart: Math.round(box(door).top - box(g('to')).bottom),
      filet: getComputedStyle(door).borderTopWidth, dansLaPorte: door.contains(g('f-mail')) && !door.contains(g('h')) };
  });
  ok(vu.lbl === 'with my email' && vu.dansLaPorte && vu.ecart >= 20 && vu.filet === '1px',
    'deux parts : en haut CONNECT WITH MY TOTEHM et le domaine, sous un filet l\'email avec sa ligne ' + JSON.stringify(vu));
  ok(vu.send === 'Send code' && vu.perfo && vu.ratio === 3, '[Send code] = le papier gris perforé, au format du Higher (3:1)');
  ok(vu.navy === 'rgba(0, 0, 0, 0)', 'le domaine n\'est plus surligné en navy');
  ok(await pg.textContent('#to') === 'on TOTEHM.COM, then back to HIGHER.BOUTIQUE',
    'la ligne dit où l\'on entre — totehm.com, une fois — et où l\'on revient (Wah, 07/12)');
  if(OUT) await pg.screenshot({ path: OUT + '/auth_porte_email.png' });
  await pg.fill('#email', 'wah@example.test'); await pg.press('#email', 'Enter');
  await pg.waitForFunction(() => window.__totehm_auth?.().step === 'code');
  const code = await pg.evaluate(() => ({ lbl: document.getElementById('lbl').textContent,
    alt: ['resend', 'change'].every(id => document.getElementById(id).offsetParent) }));
  ok(code.lbl === 'the code sent to wah@example.test' && code.alt, 'l\'étape du code dit où il est parti, avec [Resend code] · [Change email] ' + JSON.stringify(code));
  if(OUT) await pg.screenshot({ path: OUT + '/auth_porte_code.png' });
  await pg.click('#resend'); await pg.waitForFunction(() => /new code/.test(document.getElementById('note').textContent));
  ok(true, '[Resend code] renvoie un code');
  await pg.reload(); await pg.waitForFunction(() => window.__totehm_auth?.().step);
  await pg.waitForTimeout(150);
  ok(await pg.evaluate(() => window.__totehm_auth().step === 'code' && /wah@example\.test/.test(document.getElementById('lbl').textContent)),
    'un onglet rechargé (retour de la boîte mail) reprend À L\'ÉTAPE DU CODE, sans redemander l\'email');
  await pg.click('#change');
  ok(await pg.evaluate(() => window.__totehm_auth().step === 'email' && document.getElementById('email').value === 'wah@example.test'),
    '[Change email] repart de l\'email, déjà écrit');
  log.errors = log.errors.filter(x => !/404|Failed to load|net::/.test(x));
  ok(!log.errors.length, 'aucune erreur ' + log.errors.join(' | '));
}
await browser.close();
