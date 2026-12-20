// LA PAGE DE CONNEXION NE RESTE PLUS VIDE (20/12/2026) — une session expirée dont le rafraîchissement ne répond pas :
// avant, la page restait vide sous CONNECT ; maintenant la porte s'ouvre au bout de 4 s.
import { launch, page } from './harness.mjs';

const origin = 'https://www.totehm.com', browser = await launch();
let fails = 0;
const ok = (v, m) => { console.log((v ? 'PASS ' : 'FAIL ') + m); if (!v) fails++; };
const challenge = 'a'.repeat(43), state = 'b'.repeat(24);
try {
  const { pg, log } = await page(browser, { dir: 'com', origin, viewport: { width: 390, height: 844 }, session: true,
    network: url => (url.pathname.startsWith('/auth/v1/token') ? new Promise(() => {}) : null) });
  await pg.context().addInitScript(() => {
    const k = 'sb-abujjbkbbiumxrokozph-auth-token', s = JSON.parse(localStorage.getItem(k) || '{}');
    localStorage.setItem(k, JSON.stringify({ ...s, expires_at: Math.floor(Date.now() / 1000) - 60 }));
  });
  const t0 = Date.now();
  await pg.goto(origin + '/auth?client=boutique&challenge=' + challenge + '&state=' + state);
  const porte = await pg.waitForSelector('#door:not(.hide)', { timeout: 9000 }).then(() => true, () => false);
  ok(porte && Date.now() - t0 < 8000, 'session qui ne répond pas : la porte s’ouvre (' + (Date.now() - t0) + ' ms)');
  ok(await pg.locator('#email, #tname').first().isVisible(), 'un champ pour se connecter est visible');
  ok(!log.errors.some(x => x.startsWith('pageerror')), 'aucune erreur de page ' + log.errors.join(' | '));
  await pg.context().close();
} finally { await browser.close(); }
console.log(fails ? fails + ' ÉCHEC(S)' : 'TOUT PASSE');
process.exit(fails ? 1 : 0);
