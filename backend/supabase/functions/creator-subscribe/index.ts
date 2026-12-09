import Stripe from "npm:stripe@14";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, SITE_COM } from "../_shared/origins.ts";
import { checkoutExpiresAt, checkoutKey } from "../_shared/creator-checkout.ts";
import { CONNECT_API_VERSION, CONNECT_FEE_PERCENT, CONNECT_PRODUCT, connectEnvironment, creatorReturnUrls, syncConnectAccount }
  from "../_shared/creator-connect.ts";

const connectStripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
  apiVersion: CONNECT_API_VERSION as Stripe.LatestApiVersion,
});


const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
const sb = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

Deno.serve(async (req) => {
  const cors = corsHeaders(req.headers.get("origin"), SITE_COM);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  if (req.method !== "POST") return new Response("method", { status: 405, headers: cors });

  const { data: { user }, error: authErr } = await sb.auth.getUser(
    (req.headers.get("authorization") ?? "").replace("Bearer ", ""),
  );
  if (authErr || !user || user.is_anonymous) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: cors });
  }

  let pseudo = "";
  // ══ D'OÙ VIENT LA VENTE · 01/10/2026 ══ La page de vente (`/@nom`) ET
  // la console vivent sur totehm.com. Un NOM de porte, jamais une URL reçue.
  let depuis = "page";
  try {
    const body = await req.json();
    pseudo = String(body?.pseudo ?? "").trim();
    if (body?.from === "console") depuis = "console";
    // 18/11 : la recherche de [Members] vit sur le VERSO du TOTEHM — Stripe y ramène, chez ce membre.
    if (body?.from === "verso") depuis = "verso";
    if (!pseudo && body?.creator_id) {
      const { data: p } = await sb.from("profiles").select("pseudo")
        .eq("id", String(body.creator_id)).maybeSingle();
      pseudo = p?.pseudo ?? "";
    }
  } catch {
    return Response.json({ error: "bad request" }, { status: 400, headers: cors });
  }
  if (!pseudo) return Response.json({ error: "no creator" }, { status: 400, headers: cors });

  const { data: offer, error: oErr } = await sb.rpc("creator_connect_checkout",
    { p_pseudo: pseudo, p_fan: user.id, p_origin: depuis });
  if (oErr) {
    console.error("[creator-subscribe] offer", oErr.message);
    return Response.json({ error: "try again" }, { status: 503, headers: cors });
  }
  if (!offer?.ok) {
    if (offer?.why === "already") return Response.json({ already: true }, { headers: cors });
    return Response.json({ error: offer?.why ?? "closed" }, { status: 409, headers: cors });
  }

  try {
    const reservation = offer.reservation;
    if (reservation) {
      if (!connectEnvironment()) return Response.json({ error: "payments unavailable" }, { status: 503, headers: cors });
      const stripeAccount = reservation.stripe_account as string;
      const ready = await syncConnectAccount(stripeAccount, async (ready, checked_at) => {
        const { error } = await sb.from("creator_connect_accounts").update({ ready, checked_at })
          .eq("stripe_account", stripeAccount).or(`checked_at.is.null,checked_at.lte.${checked_at}`);
        if (error) throw error;
      });
      if (!ready) return Response.json({ error: "payments unavailable" }, { status: 409, headers: cors });
      if (reservation.stripe_session) {
        const session = await connectStripe.checkout.sessions.retrieve(reservation.stripe_session, { stripeAccount });
        if (session.status === "open" && session.url && reservation.price_cents === offer.price_cents) {
          return Response.json({ url: session.url }, { headers: cors });
        }
        if (session.status === "open") await connectStripe.checkout.sessions.expire(session.id, { stripeAccount });
        if (session.status === "open" || session.status === "expired") {
          const { error } = await sb.from("creator_connect_checkouts").update({ state: "expired" })
            .eq("id", reservation.id).eq("state", "pending");
          if (error) throw error;
          return Response.json({ error: "price changed · try again" }, { status: 409, headers: cors });
        }
        return Response.json({ error: "checkout_pending" }, { status: 409, headers: cors });
      }
      const expiresAt = Math.floor(Date.parse(reservation.expires_at) / 1000);
      if (expiresAt - Math.floor(Date.now() / 1000) <= 1800) {
        return Response.json({ error: "checkout_pending" }, { status: 409, headers: cors });
      }
      const meta = { product: CONNECT_PRODUCT, checkout_id: reservation.id };
      const directParams = {
        mode: "subscription",
        integration_identifier: "totehm_creator_cvnwmjfq",
        line_items: [{
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: reservation.price_cents,
            recurring: { interval: "year" },
            product_data: { name: `TOTEHM — ${reservation.pseudo} · yearly` },
          },
        }],
        subscription_data: { metadata: meta, application_fee_percent: CONNECT_FEE_PERCENT },
        metadata: meta,
        expires_at: expiresAt,
        ...creatorReturnUrls(reservation.pseudo, reservation.origin),
      } satisfies Stripe.Checkout.SessionCreateParams & { integration_identifier: string };
      const session = await connectStripe.checkout.sessions.create(directParams,
        { stripeAccount, idempotencyKey: "creator-checkout-" + reservation.id });
      const { error } = await sb.from("creator_connect_checkouts").update({ stripe_session: session.id })
        .eq("id", reservation.id).is("stripe_session", null);
      if (error) throw error;
      return Response.json({ url: session.url }, { headers: cors });
    }
    const meta = { product: "creator_sub", creator_id: offer.creator_id, fan_id: user.id };
    const now = Date.now();
    const params: Stripe.Checkout.SessionCreateParams = {
      mode: "subscription",
      customer_email: user.email ?? undefined,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: offer.currency ?? "eur",
          unit_amount: offer.price_cents,
          // ⚠️ ANNUEL (brief du 01/10) : le créateur fixe un prix PAR AN.
          // Le grand livre crédite 80/20 sur chaque `invoice.paid`, quelle
          // que soit la période — rien d'autre ne change.
          recurring: { interval: "year" },
          product_data: { name: `TOTEHM — ${pseudo} · yearly` },
        },
      }],
      subscription_data: { metadata: meta },
      metadata: meta,
      // 23/11 (Wah : « on doit pouvoir mettre 0 euro ») : un abonnement à 0 € passe par Stripe comme les autres
      // (le webhook écrit l'accès), sans demander de carte.
      ...(offer.price_cents === 0 ? { payment_method_collection: "if_required" as const } : {}),
      // 16/11 : la session ne vit qu'une demi-heure (deux au plus), comme sa clé d'idempotence.
      expires_at: checkoutExpiresAt(now),
      ...creatorReturnUrls(pseudo, depuis),
    };
    const session = await stripe.checkout.sessions.create(params,
      { idempotencyKey: checkoutKey(offer.creator_id, user.id, offer.price_cents, depuis, now) });
    return Response.json({ url: session.url }, { headers: cors });
  } catch (e) {
    console.error("[creator-subscribe]", e instanceof Error ? e.message : e);
    return Response.json({ error: "checkout unavailable" }, { status: 502, headers: cors });
  }
});
