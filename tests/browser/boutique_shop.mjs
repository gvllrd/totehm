// HIGHER BOUTIQUE · L'ACHAT DIRECT (20/12/2026) — preuve Playwright locale, sans réseau ni paiement.
// Passer un dossier pour produire les captures : node tests/browser/boutique_shop.mjs /tmp/captures
import { launch, page } from './harness.mjs';

const origin = 'https://www.higher.boutique', out = process.argv[2], browser = await launch();
let fails = 0;
const ok = (v, m) => { console.log((v ? 'PASS ' : 'FAIL ') + m); if (!v) fails++; };
const svg = c => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="' + c + '"/></svg>');
const SWEAT = 'c615b050-cd3e-4560-a1aa-ce943192f34e', TEE = '9b2f1c0e-2d1e-4c1a-9f3e-0a1b2c3d4e5f';
const sizes = ['S', 'M', 'L', 'XL', '2XL'].map(size => ({ size, open: size !== '2XL' }));
const CATALOGUE = [
  { id: SWEAT, title: 'Higher Champion Sweatshirt', details: 'Champion reverse weave.', price_cents: 17000, currency: 'eur', edition: 177, remaining: 177, sizes, image: svg('#111'), photos: [], days: 7 },
  { id: TEE, title: "Men's Champion T-Shirt", details: '', price_cents: 7000, currency: 'eur', edition: 150, remaining: 2, sizes, image: svg('#222'), photos: [], days: 7 },
];
let paiement = { error: 'checkout_closed' };
const opts = viewport => ({ dir: 'boutique', origin, viewport, hasTouch: viewport.width < 600, session: false,
  rpc: { shop_catalog: CATALOGUE }, functions: { 'shop-checkout': body => (paiement.url ? { url: paiement.url } : paiement) } });
const etat = pg => pg.evaluate(() => window.__higher_shop());
const deborde = pg => pg.evaluate(() => document.scrollingElement.scrollWidth > innerWidth + 1);

try {
  /* 1 · la première visite : la collection, tout de suite */
  {
    const { pg, log } = await page(browser, opts({ width: 390, height: 844 }));
    await pg.goto(origin + '/');
    await pg.waitForFunction(() => window.__higher_shop?.().charge === true);
    ok((await pg.locator('.piece').count()) === 2, 'la collection s’affiche dès l’arrivée : 2 pièces');
    const nom = await pg.locator('.piece .name').first().evaluate(n => ({ t: n.textContent, c: getComputedStyle(n).color, f: getComputedStyle(n).fontFamily }));
    ok(nom.t === 'Higher Champion Sweatshirt' && nom.c === 'rgb(251, 213, 202)' && nom.f.includes('Quantico'), 'le nom de la pièce : Quantico coral → ' + JSON.stringify(nom));
    ok(/€170/.test(await pg.locator('.piece').first().innerText()) && /177 left/.test(await pg.locator('.piece').first().innerText()), 'le prix et les pièces restantes, lus en base');
    ok(await pg.locator('.piece').first().locator('[data-size="2XL"]').isDisabled(), 'une taille fermée ne se choisit pas');
    ok(!(await deborde(pg)), 'aucun débordement horizontal à 390 px');
    if (out) await pg.screenshot({ path: out + '/shop_arrivee_390.png', fullPage: true });

    /* 2 · la taille est obligatoire, puis le panier */
    await pg.locator('.piece').first().locator('[data-add]').click();
    ok(/Choose your size/.test((await etat(pg)).say), 'sans taille : « Choose your size. »');
    await pg.locator('.piece').first().locator('[data-size="M"]').click();
    await pg.locator('.piece').first().locator('[data-add]').click();
    await pg.locator('.piece').nth(1).locator('[data-size="L"]').click();
    await pg.locator('.piece').nth(1).locator('[data-add]').click();
    let e = await etat(pg);
    ok(e.cart.length === 2 && e.total === 24000 && await pg.locator('#bar').isVisible(), 'deux pièces au panier, 240 €, la barre de paiement visible');

    /* 3 · le retour garde le panier, la taille et la pièce */
    await pg.reload(); await pg.waitForFunction(() => window.__higher_shop?.().charge === true);
    e = await etat(pg);
    ok(e.cart.length === 2 && e.total === 24000, 'au rechargement, le panier est là');
    ok((await pg.locator('.piece').first().locator('[data-size="M"]').getAttribute('aria-checked')) === 'true', 'la taille choisie reste choisie');

    /* 4 · le panier : +, la limite du stock, retirer */
    await pg.locator('#bar-cart').click();
    await pg.locator('.line').nth(1).locator('[data-q="1"]').click();
    await pg.locator('.line').nth(1).locator('[data-q="1"]').click();
    e = await etat(pg);
    ok(e.cart[1].qty === 2 && e.total === 31000, 'le t-shirt plafonne au stock restant (2) → ' + JSON.stringify(e.cart));
    if (out) await pg.screenshot({ path: out + '/shop_panier_390.png' });

    /* 5 · le paiement fermé, puis ouvert */
    await pg.locator('#pay').click();
    await pg.waitForFunction(() => /opens very soon/.test(window.__higher_shop().cartSay));
    ok(true, 'paiement fermé : « Payment opens very soon. »');
    const envoi = log.functions.find(f => f.name === 'shop-checkout');
    ok(envoi && JSON.stringify(envoi.body.items) === JSON.stringify([{ id: SWEAT, size: 'M', qty: 1 }, { id: TEE, size: 'L', qty: 2 }]),
      'le navigateur n’envoie que des id, des tailles et des quantités → ' + JSON.stringify(envoi?.body));
    paiement = { url: 'https://checkout.stripe.com/c/pay/cs_test_shop' };
    const vers = pg.waitForRequest(r => r.url().startsWith('https://checkout.stripe.com/'), { timeout: 8000 }).then(() => true, () => false);
    await pg.locator('#pay').click();
    ok(await vers, 'paiement ouvert : direction Stripe Checkout');
    ok(!log.errors.some(x => x.startsWith('pageerror')), 'aucune erreur de page ' + log.errors.join(' | '));
    await pg.context().close();
  }

  /* 6 · le retour de Stripe, et les anciens liens */
  {
    const { pg } = await page(browser, opts({ width: 390, height: 844 }));
    await pg.goto(origin + '/');
    await pg.waitForFunction(() => window.__higher_shop?.().charge === true);
    await pg.locator('.piece').first().locator('[data-size="S"]').click();
    await pg.locator('.piece').first().locator('[data-add]').click();
    await pg.goto(origin + '/?order=cancelled');
    await pg.waitForFunction(() => window.__higher_shop?.().charge === true);
    let e = await etat(pg);
    ok(e.cart.length === 1 && /cancelled/.test(e.say) && !/order=/.test(pg.url()), 'paiement annulé : le panier reste, l’adresse se nettoie');
    await pg.goto(origin + '/?order=paid');
    await pg.waitForFunction(() => window.__higher_shop?.().charge === true);
    e = await etat(pg);
    ok(e.cart.length === 0 && /confirmed/.test(e.say), 'paiement réussi : le panier se vide, « Your order is confirmed »');
    await pg.goto(origin + '/?mode=totehmize');
    await pg.waitForURL(u => u.pathname === '/experience', { timeout: 8000 }).catch(() => {});
    ok(new URL(pg.url()).pathname === '/experience' && new URL(pg.url()).searchParams.get('mode') === 'totehmize', 'un ancien lien (?mode=totehmize) va à /experience, paramètres gardés → ' + pg.url());
    await pg.goto(origin + '/#sso_error=cancelled&state=' + 'x'.repeat(24));
    await pg.waitForURL(u => u.pathname === '/experience', { timeout: 8000 }).catch(() => {});
    ok(new URL(pg.url()).pathname === '/experience', 'un retour de connexion arrivé sur / (#sso…) repart vers /experience, qui le lit → ' + pg.url());
    await pg.context().close();
  }

  /* 7 · petit écran et ordinateur */
  for (const [nom, viewport] of [['320', { width: 320, height: 640 }], ['ordi', { width: 1280, height: 800 }]]) {
    const { pg } = await page(browser, opts(viewport));
    await pg.goto(origin + '/');
    await pg.waitForFunction(() => window.__higher_shop?.().charge === true);
    await pg.locator('.piece').first().locator('[data-size="L"]').click();
    await pg.locator('.piece').first().locator('[data-add]').click();
    ok(!(await deborde(pg)), 'aucun débordement horizontal à ' + viewport.width + ' px');
    const barre = await pg.locator('#bar-pay').boundingBox();
    ok(barre && barre.y + barre.height <= viewport.height + 1 && barre.width >= 44, 'le bouton Pay reste visible et touchable à ' + viewport.width + ' px');
    if (out) await pg.screenshot({ path: out + '/shop_' + nom + '.png' });
    await pg.context().close();
  }
} finally { await browser.close(); }
console.log(fails ? fails + ' ÉCHEC(S)' : 'TOUT PASSE');
process.exit(fails ? 1 : 0);
