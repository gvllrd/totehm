import Stripe from "npm:stripe@23.3.0";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { origineDe, SITE_BOUT, SITE_SPACE } from "./origins.ts";

/** Le site où revient l'acheteur : celui d'où part l'achat, dans une liste fermée (Space ou boutique). */
export function paperReturnSite(origin: string | null): string {
  return origineDe("boutique", origin) ? SITE_BOUT : SITE_SPACE;
}

type PaperReservation = {
  ok: boolean;
  why?: string;
  reservation: string;
  session: string | null;
  expires_at: number;
  price_cents: number;
  currency: string;
  email: string;
  kind: "primary" | "resale";
  consent_version: string | null;
  consent_at: string;
};

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function paperTestDeployment() {
  const project = Deno.env.get("SUPABASE_URL");
  return !!project && !project.includes("abujjbkbbiumxrokozph") &&
    project === Deno.env.get("PAPER_TEST_SUPABASE_URL") &&
    Deno.env.get("PAPER_STRIPE_MODE") === "test";
}

export function paperStripe(live: boolean) {
  const key = live ? Deno.env.get("STRIPE_SECRET_KEY") :
    Deno.env.get("STRIPE_PAPER_TEST_SECRET_KEY") ?? Deno.env.get("STRIPE_SECRET_KEY");
  if (!(live ? /^[sr]k_live_/ : /^[sr]k_test_/).test(key ?? "")) {
    throw new Error("paper_stripe_key_mode");
  }
  return new Stripe(key!, { httpClient: Stripe.createFetchHttpClient() });
}

export async function paperCheckout(
  admin: SupabaseClient,
  buyer: string,
  edition: string | null,
  consentVersion: string | null = null,
  returnSite: string = SITE_SPACE,
): Promise<{ body: Record<string, unknown>; status: number }> {
  const reply = (body: Record<string, unknown>, status = 200) => ({ body, status });
  const site = returnSite === SITE_BOUT ? SITE_BOUT : SITE_SPACE;
  const live = Deno.env.get("PAPER_STRIPE_MODE") === "live";
  if (!live && !paperTestDeployment()) return reply({ error: "paper_checkout_closed" }, 503);

  const reserve = async () => {
    const { data, error } = await admin.rpc("paper_reserve", {
      p_buyer: buyer, p_edition: edition, p_live: live, p_consent_version: consentVersion,
    });
    if (error || !data) throw new Error("paper_reservation_unavailable");
    return data as PaperReservation;
  };
  const cancel = async (reservation: PaperReservation, session: Stripe.Checkout.Session) => {
    if (session.status !== "expired") return false;
    const { error } = await admin.rpc("paper_release_checkout", {
      p_reservation: reservation.reservation, p_session: session.id,
    });
    if (error) throw new Error("paper_release_unavailable");
    return true;
  };

  try {
    const stripe = paperStripe(live);
    let reserved = await reserve();
    if (reserved.session) {
      const session = await stripe.checkout.sessions.retrieve(reserved.session);
      if (await cancel(reserved, session)) {
        reserved = await reserve();
      } else if (reserved.ok && session.status === "open" && session.url) {
        return reply({ url: session.url, amount: reserved.price_cents, currency: reserved.currency });
      } else {
        return reply({ error: "paper_purchase_pending" }, 409);
      }
    }
    if (!reserved.ok) {
      const status = reserved.why === "verified_email_required" ? 403 :
        reserved.why === "paper_rate_limited" ? 429 :
        reserved.why === "consent_version_required" ? 400 :
        reserved.why?.endsWith("_closed") ? 503 : 409;
      return reply({ error: reserved.why ?? "paper_unavailable" }, status);
    }
    // A second caller can reach create concurrently. The reservation supplies
    // stable parameters and an idempotency key, so Stripe opens one Checkout.
    if (reserved.expires_at - Math.floor(Date.now() / 1000) < 30 * 60) {
      return reply({ error: "paper_purchase_pending" }, 409);
    }
    const meta = {
      product: reserved.kind === "primary" ? "paper_primary" : "paper_resale",
      reservation: reserved.reservation,
      user_id: buyer,
      ...(reserved.kind === "primary" && reserved.consent_version ? {
        immediate_access_consent: "true",
        consent_version: reserved.consent_version,
        consent_recorded_at: reserved.consent_at,
      } : {}),
    };
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      adaptive_pricing: { enabled: false },
      integration_identifier: "totehm_paper_nxrcsveg",
      customer_email: reserved.email,
      client_reference_id: reserved.reservation,
      expires_at: reserved.expires_at,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: reserved.currency,
          unit_amount: reserved.price_cents,
          product_data: {
            name: "TOTEHM Paper",
            description: reserved.kind === "primary"
              ? "Individually numbered · Stoner, artistic experiences and Totehmisation requests"
              : "Transfer of an individually numbered Paper and its access",
          },
        },
      }],
      metadata: meta,
      payment_intent_data: { metadata: meta },
      success_url: `${site}/paper?payment=success`,
      cancel_url: `${site}/paper?payment=cancelled`,
    }, { idempotencyKey: `paper-checkout-${reserved.reservation}` });

    const { data, error } = await admin.rpc("paper_bind_checkout", {
      p_reservation: reserved.reservation, p_session: session.id,
    });
    if (error || data !== true || !session.url) {
      // The URL remains private until its reservation is durably attached.
      // Reusing the idempotency key can recover an uncertain network response.
      return reply({ error: "paper_checkout_unavailable" }, 503);
    }
    return reply({ url: session.url, amount: reserved.price_cents, currency: reserved.currency });
  } catch (error) {
    console.error("[paper-checkout]", error instanceof Error ? error.name : "unavailable");
    return reply({ error: "paper_checkout_unavailable" }, 503);
  }
}
