import assert from "node:assert/strict";
import Stripe from "npm:stripe@14";

Deno.test("Connect webhook accepts signed sandbox events only from the matching destination", async () => {
  Deno.env.set("STRIPE_SECRET_KEY", "sk_test_fixture");
  Deno.env.set("STRIPE_CONNECT_WEBHOOK_SECRET", "whsec_payments_fixture");
  Deno.env.set("STRIPE_CONNECT_ACCOUNT_WEBHOOK_SECRET", "whsec_accounts_fixture");
  Deno.env.set("CREATOR_CONNECT_EVENT_MODE", "test");
  const { connectEventResponse } = await import("../../backend/supabase/functions/_shared/creator-connect-events.ts");
  const { paymentsVerified } = await import("../../backend/supabase/functions/_shared/creator-connect.ts");
  const crypto = Stripe.createSubtleCryptoProvider();
  const recorded: object[] = [];
  const db = {
    from(name: string) {
      assert.equal(name, "creator_connect_checkouts");
      return {
        update(value: object) {
          recorded.push(value);
          return { eq: () => ({ eq: () => ({ eq: () => ({ or: () => ({ error: null }) }) }) }) };
        },
      };
    },
  } as unknown as Parameters<typeof connectEventResponse>[0];
  const event = {
    id: "evt_fixture", type: "checkout.session.expired", livemode: false, account: "acct_fixture",
    data: { object: { id: "cs_fixture", metadata: { product: "creator_sub_connect", checkout_id: "fixture" } } },
  };
  const send = async (value: object, secret: string) => {
    const raw = JSON.stringify(value);
    const timestamp = Math.floor(Date.now() / 1000);
    const digest = await crypto.computeHMACSignatureAsync(`${timestamp}.${raw}`, secret);
    const signature = `t=${timestamp},v1=${digest}`;
    return connectEventResponse(db, raw, signature);
  };
  assert.equal(await send(event, "whsec_wrong"), null);
  assert.equal((await send({ ...event, livemode: true }, "whsec_payments_fixture"))?.status, 400);
  assert.equal((await send(event, "whsec_accounts_fixture"))?.status, 200);
  assert.equal(recorded.length, 0);
  assert.equal((await send(event, "whsec_payments_fixture"))?.status, 200);
  assert.deepEqual(recorded, [{ state: "expired", stripe_session: "cs_fixture" }]);
  const account = {
    id: "acct_fixture", dashboard: "full",
    defaults: { responsibilities: { fees_collector: "stripe", losses_collector: "stripe" } },
    configuration: { merchant: { capabilities: {
      card_payments: { status: "active" }, stripe_balance: { payouts: { status: "active" } },
    } } },
  };
  assert.equal(paymentsVerified(account), true);
  assert.equal(paymentsVerified({ ...account, closed: true }), false);
  account.configuration.merchant.capabilities.stripe_balance.payouts.status = "restricted";
  assert.equal(paymentsVerified(account), false);
});
