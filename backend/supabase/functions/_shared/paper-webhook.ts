import Stripe from "npm:stripe@23.3.0";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { paperStripe, paperTestDeployment, UUID_PATTERN } from "./paper-checkout.ts";

type SignedEvent = {
  id: string;
  type: string;
  created: number;
  livemode: boolean;
  data: { object: unknown };
};

const paperProduct = (product: string | undefined) => product === "paper_primary" || product === "paper_resale";
const sessionEvents = [
  "checkout.session.completed", "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed", "checkout.session.expired",
];
const riskEvents = [
  "charge.refunded", "refund.updated", "charge.dispute.created", "charge.dispute.closed",
  "radar.early_fraud_warning.created",
];

function stripeId(value: string | { id: string } | null | undefined) {
  return typeof value === "string" ? value : value?.id;
}

export async function paperWebhook(admin: SupabaseClient, event: SignedEvent): Promise<Response | null> {
  const acknowledge = () => new Response("ok", { status: 200 });
  const call = async (name: string, args: Record<string, unknown>) => {
    const { data, error } = await admin.rpc(name, args);
    if (error) throw new Error(name + "_unavailable");
    return data;
  };

  const recordRisk = async (
    intent: Stripe.PaymentIntent, reason: string, refunded: number, eventId = event.id,
  ) => {
    const reservation = intent.metadata.reservation;
    if (!UUID_PATTERN.test(reservation ?? "")) throw new Error("paper_reservation_metadata");
    return await call("paper_payment_risk", {
      p_event: eventId, p_created: event.created, p_intent: intent.id,
      p_reservation: reservation, p_refunded: refunded, p_reason: reason, p_live: event.livemode,
    });
  };

  const approvedRefunds = async (stripe: Stripe, charge: Stripe.Charge) => {
    if (!charge.amount_refunded && !charge.refunded) return 0;
    let refunded = 0;
    for await (const refund of stripe.refunds.list({ charge: charge.id, limit: 100 })) {
      if (refund.status === "succeeded") refunded += refund.amount;
    }
    return refunded;
  };

  const fulfill = async (stripe: Stripe, session: Stripe.Checkout.Session) => {
    const reservation = session.metadata?.reservation;
    const user = session.metadata?.user_id;
    const product = session.metadata?.product;
    const intentId = stripeId(session.payment_intent);
    if (session.status !== "complete" || session.payment_status !== "paid") return;
    if (!reservation || !user || !UUID_PATTERN.test(reservation) || !UUID_PATTERN.test(user) || !intentId ||
        session.client_reference_id !== reservation || session.livemode !== event.livemode) {
      throw new Error("paper_checkout_metadata");
    }
    const intent = await stripe.paymentIntents.retrieve(intentId, { expand: ["latest_charge"] });
    const charge = intent.latest_charge;
    if (intent.status !== "succeeded" || intent.livemode !== event.livemode ||
        intent.metadata.product !== product || intent.metadata.reservation !== reservation ||
        intent.metadata.user_id !== user || !charge || typeof charge === "string" || !charge.captured ||
        !charge.paid || intent.amount_received !== session.amount_total || intent.currency !== session.currency) {
      throw new Error("paper_payment_not_confirmed");
    }
    // A reversal can precede its own webhook delivery. Consult the current
    // charge before an old completion event can unlock an entitlement.
    const refunded = await approvedRefunds(stripe, charge);
    if (refunded > 0) await recordRisk(intent, "paper_refund", refunded, event.id + ":refund");
    if (charge.disputed) {
      const disputes = await stripe.disputes.list({ charge: charge.id, limit: 10 });
      const current = disputes.data[0];
      if (!current) throw new Error("paper_dispute_details_unavailable");
      const reason = current.status === "won" || current.status === "warning_closed" ? "paper_dispute_won" :
        current.status === "lost" ? "paper_dispute_lost" : "paper_dispute_open";
      await recordRisk(intent, reason, 0, event.id + ":dispute");
    }
    const result = await call("paper_payment_confirm", {
      p_event: event.id, p_session: session.id, p_intent: intent.id, p_reservation: reservation,
      p_buyer: user, p_kind: product === "paper_primary" ? "primary" : "resale",
      p_amount: session.amount_total, p_currency: session.currency, p_live: event.livemode,
    });
    if (!result?.ok) console.error("Paper payment review", event.id, result?.why ?? "unknown");
  };

  if (sessionEvents.includes(event.type)) {
    const signedSession = event.data.object as Stripe.Checkout.Session;
    if (!paperProduct(signedSession.metadata?.product)) return null;
    if (!event.livemode && !paperTestDeployment()) return acknowledge();

    const reservation = signedSession.metadata?.reservation;
    if (!UUID_PATTERN.test(reservation ?? "")) throw new Error("paper_session_reservation");
    if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
      const stripe = paperStripe(event.livemode);
      const current = await stripe.checkout.sessions.retrieve(signedSession.id);
      if (current.payment_status === "paid") {
        await fulfill(stripe, current);
      } else if (current.status === "expired" || event.type === "checkout.session.async_payment_failed") {
        await call("paper_release_checkout", { p_reservation: reservation, p_session: signedSession.id });
      }
      return acknowledge();
    }
    if (signedSession.payment_status === "paid") {
      const stripe = paperStripe(event.livemode);
      await fulfill(stripe, await stripe.checkout.sessions.retrieve(signedSession.id));
    }
    return acknowledge();
  }

  if (!riskEvents.includes(event.type) || (!event.livemode && !paperTestDeployment())) return null;
  const object = event.data.object as Stripe.Charge | Stripe.Refund | Stripe.Dispute | Stripe.Radar.EarlyFraudWarning;
  const intentId = stripeId(object.payment_intent);
  if (!intentId) return null;
  const stripe = paperStripe(event.livemode);
  const intent = await stripe.paymentIntents.retrieve(intentId, { expand: ["latest_charge"] });
  if (!paperProduct(intent.metadata.product)) return null;
  if (intent.livemode !== event.livemode) throw new Error("paper_risk_livemode");

  if (event.type === "charge.refunded" || event.type === "refund.updated") {
    const charge = intent.latest_charge;
    if (!charge || typeof charge === "string") throw new Error("paper_refund_charge");
    const refunded = await approvedRefunds(stripe, charge);
    if (refunded > 0) await recordRisk(intent, "paper_refund", refunded);
  } else if (event.type === "radar.early_fraud_warning.created") {
    await recordRisk(intent, "paper_radar_warning", 0);
  } else {
    const dispute = object as Stripe.Dispute;
    const reason = event.type === "charge.dispute.created" ? "paper_dispute_open" :
      dispute.status === "won" || dispute.status === "warning_closed" ? "paper_dispute_won" :
      dispute.status === "lost" ? "paper_dispute_lost" : "paper_dispute_open";
    const result = await recordRisk(intent, reason, 0);
    if (reason === "paper_dispute_won" && result?.pending) {
      const sessions = await stripe.checkout.sessions.list({ payment_intent: intent.id, limit: 1 });
      if (sessions.data[0]) await fulfill(stripe, sessions.data[0]);
    }
  }
  return acknowledge();
}
