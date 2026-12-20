// TOTEHM · shop-checkout — L'ACHAT DIRECT DE HIGHER BOUTIQUE · 20/12/2026
// ═══════════════════════════════════════════════════════════════════════
// why : Wah (mission du 20/12) : « dès la première visite, la collection, le prix, la taille, le panier
//       puis le paiement ». Sans compte : un visiteur achète un vêtement de la collection, tel quel.
// how : 1 · `shop_order_open` relit le panier EN BASE (prix, taille, stock) et ouvre la commande ;
//       2 · Stripe Checkout, 30 minutes, adresse de livraison et téléphone pour Printful ;
//       3 · le webhook (`product: shop`) appelle `shop_order_paid` : payée une fois, stock consommé en live,
//           emails à l'acheteur et à la boutique (la commande Printful reste une étape manuelle au début).
// LIVE : fermé tant que `SHOP_CHECKOUT_MODE` ≠ `live` (le oui de Wah sur un prix live).
// TEST : `{ test: true }` + la session d'un administrateur de la boutique + `STRIPE_TEST_SECRET_KEY` (sk_test_) ;
//        une commande de test ne touche jamais au stock.
// what : { url } | { open, live } (action: status) | { error }
// verify_jwt = false : un visiteur n'a pas de session ; l'identité d'un testeur est relue par `auth.getUser`.
import Stripe from "npm:stripe@14";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, SITE_BOUT } from "../_shared/origins.ts";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } });

/* La livraison est incluse dans le prix : l'Union européenne, le Royaume-Uni, la Suisse, la Norvège,
   les États-Unis et le Canada. */
const PAYS = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT",
  "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "GB", "CH", "NO", "US", "CA"] as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TAILLE = /^[0-9A-Z]{1,4}$/;

Deno.serve(async (req) => {
  const headers = { ...corsHeaders(req.headers.get("origin"), SITE_BOUT), "Cache-Control": "no-store" };
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "bad_json" }, 400);

  const liveKey = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
  const liveOpen = Deno.env.get("SHOP_CHECKOUT_MODE") === "live" && liveKey.startsWith("sk_live_");
  if (body.action === "status") return json({ open: liveOpen, live: liveOpen });

  /* Le test : seulement pour un administrateur de la boutique, avec la clé de test. */
  let test = false;
  if (body.test === true) {
    const token = /^Bearer (\S+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
    if (!token) return json({ error: "signin" }, 401);
    const { data: { user }, error } = await admin.auth.getUser(token);
    if (error || !user) return json({ error: "signin" }, 401);
    const { data: chef } = await admin.rpc("_boutique_admin", { p_user: user.id });
    if (chef !== true) return json({ error: "forbidden" }, 403);
    test = true;
  }
  const secret = test ? Deno.env.get("STRIPE_TEST_SECRET_KEY") ?? "" : liveKey;
  if (test ? !secret.startsWith("sk_test_") : !liveOpen) return json({ error: "checkout_closed" }, 503);

  /* Le panier : des id, des tailles, des quantités. Rien d'autre ne passe. */
  const items = Array.isArray(body.items) ? body.items.slice(0, 10) : [];
  const propres = items.map((i: Record<string, unknown>) => ({
    id: typeof i?.id === "string" && UUID.test(i.id) ? i.id : "",
    size: typeof i?.size === "string" && TAILLE.test(i.size) ? i.size : "",
    qty: Number.isInteger(i?.qty) ? i.qty as number : 1,
  }));
  if (!propres.length || propres.some((i: { id: string; size: string }) => !i.id || !i.size)) {
    return json({ error: "bad_cart" }, 400);
  }

  const { data: o, error: dbError } = await admin.rpc("shop_order_open", { p_items: propres, p_live: !test });
  if (dbError) { console.error("[shop] open:", dbError.message); return json({ error: "unavailable" }, 503); }
  if (!o?.ok) return json({ error: o?.error ?? "unavailable", title: o?.title, size: o?.size }, 409);

  const stripe = new Stripe(secret, { httpClient: Stripe.createFetchHttpClient() });
  try {
    const jours = Number(o.days) > 0 ? Number(o.days) : 0;
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      // Carte seule (Apple Pay et Google Pay compris) : le paiement est confirmé à `checkout.session.completed`,
      // le seul événement de commande que l'endpoint live reçoit. Un moyen à confirmation différée resterait ouvert.
      payment_method_types: ["card"],
      locale: "en",
      line_items: (o.lines as Array<Record<string, any>>).map((l) => ({
        quantity: l.qty,
        price_data: {
          currency: "eur",
          unit_amount: l.unit_cents,
          product_data: {
            name: `${l.title} · ${l.size}`,
            ...(typeof l.image === "string" && l.image.startsWith("https://") ? { images: [l.image] } : {}),
            metadata: { support_id: l.id, size: l.size, variant: String(l.variant ?? "") },
          },
        },
      })),
      shipping_address_collection: { allowed_countries: [...PAYS] },
      phone_number_collection: { enabled: true },
      metadata: { product: "shop", order_id: o.id, ...(test ? { test: "1" } : {}) },
      payment_intent_data: { metadata: { product: "shop", order_id: o.id } },
      custom_text: { submit: { message: "Shipping included. Made for you by Printful"
        + (jours ? `, ready in about ${jours} working days` : "") + "." } },
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
      success_url: `${SITE_BOUT}/?order=paid`,
      cancel_url: `${SITE_BOUT}/?order=cancelled`,
    });
    const { data: attache } = await admin.rpc("shop_order_session", { p_order: o.id, p_session: session.id });
    if (attache !== true) return json({ error: "unavailable" }, 503);
    return json({ url: session.url });
  } catch (e) {
    console.error("[shop] stripe:", e instanceof Error ? e.message : String(e));
    return json({ error: "stripe" }, 502);
  }
});
