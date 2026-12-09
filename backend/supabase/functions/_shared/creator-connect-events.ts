import Stripe from "npm:stripe@14";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { CONNECT_API_VERSION, CONNECT_PRODUCT, connectApi, connectEnvironment, syncConnectAccount } from "./creator-connect.ts";
import { invoiceSubscriptionId, subscriptionState } from "./creator-sub.ts";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
  apiVersion: CONNECT_API_VERSION as Stripe.LatestApiVersion,
});
const cryptoProvider = Stripe.createSubtleCryptoProvider();

const accountEvents = new Set([
  "v2.core.account.closed", "v2.core.account.updated",
  "v2.core.account[configuration.merchant].capability_status_updated",
  "v2.core.account[configuration.merchant].updated",
  "v2.core.account[defaults].updated", "v2.core.account[requirements].updated",
]);

type AccountEvent = { type: string; livemode: boolean; related_object?: { id: string } };
type Payment = {
  invoice: string; amount_paid: number | null;
  payment: { type: string; payment_intent?: string | null; charge?: string | null };
};
type Invoice = {
  id: string; currency: string; amount_paid: number; status: string; billing_reason: string;
  lines?: { data: { period?: { end?: number }; amount: number }[] };
};
type Charge = {
  id: string; amount: number; refunded: boolean;
  payment_intent: string | null; invoice?: string | null;
};

function matchesMode(event: { livemode: boolean }) {
  const mode = connectEnvironment();
  return mode === "live" ? event.livemode === true : mode === "test" && event.livemode === false;
}

export async function connectEventResponse(admin: SupabaseClient, raw: string, signature: string) {
  const sources = [
    { thin: true, secret: Deno.env.get("STRIPE_CONNECT_ACCOUNT_WEBHOOK_SECRET") },
    { thin: false, secret: Deno.env.get("STRIPE_CONNECT_WEBHOOK_SECRET") },
  ];
  for (const source of sources) {
    if (!source.secret) continue;
    let event: Stripe.Event;
    try {
      event = await stripe.webhooks.constructEventAsync(raw, signature, source.secret, undefined, cryptoProvider);
    } catch {
      continue;
    }
    if (!matchesMode(event)) return new Response("wrong environment", { status: 400 });
    try {
      if (source.thin) await applyAccountEvent(admin, event as unknown as AccountEvent);
      else if (event.account) await applyPaymentEvent(admin, event, event.account);
      return new Response("ok");
    } catch (error) {
      console.error("[creator-connect-event]", event.id, error instanceof Error ? error.message : "database error");
      return new Response("retry", { status: 500 });
    }
  }
  return null;
}

async function applyAccountEvent(admin: SupabaseClient, event: AccountEvent) {
  const id = event.related_object?.id;
  if (!id?.startsWith("acct_") || !accountEvents.has(event.type)) return;
  const accounts = admin.from("creator_connect_accounts");
  const { data, error } = await accounts.select("stripe_account").eq("stripe_account", id).maybeSingle();
  if (error) throw error;
  if (!data) return;
  await syncConnectAccount(id, async (ready, checked_at) => {
    const { error } = await accounts.update({ ready, checked_at }).eq("stripe_account", id)
      .or(`checked_at.is.null,checked_at.lte.${checked_at}`);
    if (error) throw error;
  });
}

async function invoiceForCharge(stripeAccount: string, charge: Charge) {
  if (charge.invoice) return charge.invoice;
  if (!charge.payment_intent) return null;
  const query = new URLSearchParams({
    "payment[type]": "payment_intent", "payment[payment_intent]": charge.payment_intent, status: "paid", limit: "2",
  });
  const result = await connectApi<{ data: Payment[] }>(`/v1/invoice_payments?${query}`, { stripeAccount });
  if (result.data.length > 1) throw new Error("Ambiguous invoice payment");
  return result.data[0]?.invoice ?? null;
}

async function applyPaymentEvent(admin: SupabaseClient, event: Stripe.Event, stripeAccount: string) {
  const data = event.data.object;
  const attempts = admin.from("creator_connect_checkouts");
  if (event.type === "checkout.session.expired") {
    const session = data as Stripe.Checkout.Session;
    if (session.metadata?.product !== CONNECT_PRODUCT) return;
    const { error } = await attempts.update({ state: "expired", stripe_session: session.id })
      .eq("stripe_account", stripeAccount).eq("id", session.metadata.checkout_id).eq("state", "pending")
      .or(`stripe_session.is.null,stripe_session.eq.${session.id}`);
    if (error) throw error;
    return;
  }

  let invoiceId: string | null = null;
  let subId: string | null = null;
  let reversed = false;
  switch (event.type) {
    case "invoice.paid":
      invoiceId = (data as Stripe.Invoice).id;
      break;
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      if ((data as Stripe.Subscription).metadata?.product === CONNECT_PRODUCT) subId = (data as Stripe.Subscription).id;
      break;
    case "charge.refunded":
    case "refund.updated":
    case "charge.dispute.closed": {
      const refund = data as Stripe.Refund;
      const dispute = data as Stripe.Dispute;
      const chargeId = event.type === "charge.refunded" ? (data as Stripe.Charge).id
        : event.type === "refund.updated" ? refund.charge : dispute.charge;
      if (typeof chargeId !== "string") return;
      const charge = await connectApi<Charge>(`/v1/charges/${chargeId}`, { stripeAccount });
      reversed = charge.refunded || (event.type === "charge.dispute.closed" &&
        dispute.status === "lost" && dispute.amount >= charge.amount);
      if (!reversed) return;
      invoiceId = await invoiceForCharge(stripeAccount, charge);
      break;
    }
    default:
      return;
  }

  const invoice = invoiceId
    ? await connectApi<Invoice>(`/v1/invoices/${invoiceId}`, { stripeAccount })
    : null;
  if (invoice) subId = invoiceSubscriptionId(invoice);
  if (!subId) return;
  const sub = await stripe.subscriptions.retrieve(subId, { stripeAccount });
  if (sub.metadata?.product !== CONNECT_PRODUCT || !sub.metadata.checkout_id) return;
  const { data: attempt, error: readError } = await attempts.select("stripe_session,price_cents,stripe_subscription")
    .eq("stripe_account", stripeAccount).eq("id", sub.metadata.checkout_id).maybeSingle();
  if (readError) throw readError;
  if (!attempt) return;
  if (!attempt.stripe_subscription) {
    if (!attempt.stripe_session) throw new Error("Pending Checkout session");
    const session = await stripe.checkout.sessions.retrieve(attempt.stripe_session, { stripeAccount });
    if (session.subscription !== subId) return;
  }
  const state = subscriptionState(sub);
  const terminal = ["canceled", "incomplete_expired"].includes(sub.status);
  let paidUntil: string | null = null;
  if (invoice && !reversed) {
    if (invoice.currency !== "eur" || invoice.status !== "paid" || invoice.amount_paid < attempt.price_cents ||
        !["subscription_create", "subscription_cycle"].includes(invoice.billing_reason)) return;
    const params = new URLSearchParams({ invoice: invoice.id, status: "paid", limit: "100" });
    const payments = await connectApi<{ data: Payment[]; has_more: boolean }>(
      `/v1/invoice_payments?${params}`, { stripeAccount },
    );
    if (payments.has_more) throw new Error("Too many invoice payments to reconcile");
    const collected = payments.data
      .filter(p => p.payment.payment_intent || p.payment.charge)
      .reduce((total, p) => total + (p.amount_paid ?? 0), 0);
    if (collected < attempt.price_cents) return;
    const end = Math.max(0, ...(invoice.lines?.data ?? []).filter(l => l.amount > 0).map(l => l.period?.end ?? 0));
    if (!end) throw new Error("Paid invoice missing period");
    paidUntil = new Date(end * 1000).toISOString();
  }
  const { data: result, error } = await admin.rpc("creator_connect_apply", {
    p_checkout: sub.metadata.checkout_id, p_account: stripeAccount, p_subscription: subId,
    p_invoice: invoice?.id ?? null, p_paid_until: paidUntil, p_reversed: reversed,
    p_ending: state.ending, p_terminal: terminal,
  });
  if (error) throw error;
  if (result === "banned" || result === "duplicate") {
    if (!terminal) await stripe.subscriptions.cancel(subId, { prorate: false, invoice_now: false }, { stripeAccount });
    console.error("[creator-connect-event]", result, subId, stripeAccount, "review charged invoices");
  }
}
