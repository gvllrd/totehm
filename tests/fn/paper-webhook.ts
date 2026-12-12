import assert from "node:assert/strict";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { paperWebhook } from "../../backend/supabase/functions/_shared/paper-webhook.ts";

const buyer = "c479f6a0-70cb-4eb6-84e6-d774e83bcb74";
const reservation = "4c3e3a9d-b70e-40d1-ae95-7aea7b10b4ce";
const metadata = { user_id: buyer, reservation, product: "paper_primary" };
const session = {
  id: "cs_simulated_paper",
  status: "complete",
  payment_status: "paid",
  payment_intent: "pi_simulated_paper",
  amount_total: 30000,
  currency: "eur",
  livemode: false,
  metadata,
  client_reference_id: reservation,
};
const payment = {
  id: "pi_simulated_paper",
  latest_charge: { id: "ch_simulated_paper", paid: true, captured: true, disputed: false, refunded: false },
  amount_received: 30000,
  currency: "eur",
  status: "succeeded",
  livemode: false,
  metadata,
};

Deno.test("verified paper callbacks re-read the payment and isolate access from failed or reversed sessions", async () => {
  const local = "http://127.0.0.1:54321";
  const values = new Map([
    ["SUPABASE_URL", local],
    ["PAPER_TEST_SUPABASE_URL", local],
    ["PAPER_STRIPE_MODE", "test"],
    ["STRIPE_PAPER_TEST_SECRET_KEY", ["sk", "test", "synthetic_pp"].join("_")],
  ]);
  const previous = [...values.keys()].map((key) => [key, Deno.env.get(key)] as const);
  values.forEach((value, key) => Deno.env.set(key, value));

  const actualFetch = globalThis.fetch;
  const roles: string[] = [];
  let providerPayment = payment;
  let providerSession = session;
  const rpc: { name: string; args: Record<string, unknown> }[] = [];
  const admin = {
    rpc: (name: string, args: Record<string, unknown>) => {
      rpc.push({ name, args });
      return Promise.resolve({ data: { ok: true }, error: null });
    },
  } as unknown as SupabaseClient;
  globalThis.fetch = async (input) => {
    const path = new URL(input instanceof Request ? input.url : input).pathname;
    roles.push(path);
    if (path === "/v1/checkout/sessions/" + session.id) return Response.json(providerSession);
    if (path === "/v1/payment_intents/" + payment.id) return Response.json(providerPayment);
    throw new Error("Unmocked Stripe request " + path);
  };
  const event = (type: string, object: unknown, id = "evt_local") =>
    ({ id, type, created: 1, livemode: false, data: { object } });

  try {
    assert.equal((await paperWebhook(admin, event("checkout.session.completed", session)))?.status, 200);
    assert.deepEqual(roles, ["/v1/checkout/sessions/" + session.id, "/v1/payment_intents/" + payment.id]);
    assert.deepEqual(rpc[0], {
      name: "paper_payment_confirm",
      args: {
        p_event: "evt_local", p_session: session.id, p_intent: payment.id, p_reservation: reservation,
        p_buyer: buyer, p_kind: "primary", p_amount: 30000, p_currency: "eur", p_live: false,
      },
    });

    rpc.length = 0;
    roles.length = 0;
    const pending = { ...session, payment_status: "unpaid" };
    await paperWebhook(admin, event("checkout.session.completed", pending));
    assert.deepEqual([rpc.length, roles.length], [0, 0]);

    providerSession = pending;
    await paperWebhook(admin, event("checkout.session.async_payment_failed", pending));
    assert.deepEqual(rpc[0], {
      name: "paper_release_checkout", args: { p_reservation: reservation, p_session: session.id },
    });

    rpc.length = 0;
    providerSession = session;
    providerPayment = { ...payment, currency: "usd" };
    await assert.rejects(() => paperWebhook(admin, event("checkout.session.async_payment_succeeded", session)),
      /paper_payment_not_confirmed/);
    assert.equal(rpc.length, 0);

    providerPayment = payment;
    await paperWebhook(admin, event("radar.early_fraud_warning.created", { payment_intent: payment.id }));
    assert.equal(rpc.at(0)?.args.p_reason, "paper_radar_warning");
    assert.equal(rpc.at(0)?.name, "paper_payment_risk");

    rpc.length = 0;
    roles.length = 0;
    Deno.env.set("SUPABASE_URL", "https://abujjbkbbiumxrokozph.supabase.co");
    await paperWebhook(admin, event("checkout.session.completed", session));
    assert.deepEqual([rpc.length, roles.length], [0, 0]);
  } finally {
    globalThis.fetch = actualFetch;
    for (const [key, value] of previous) {
      if (value === undefined) Deno.env.delete(key);
      else Deno.env.set(key, value);
    }
  }
});
