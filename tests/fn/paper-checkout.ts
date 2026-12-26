import assert from "node:assert/strict";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { paperCheckout, paperReturnSite } from "../../backend/supabase/functions/_shared/paper-checkout.ts";

// The real checkout module. Stripe and the database answer from here: no network, no account, no real key.
const BOUTIQUE = "https://www.higher.boutique";
const PRODUCTION = "https://abujjbkbbiumxrokozph.supabase.co";
const CONSENT = "paper-immediate-access-2026-12-12";
const buyer = "c479f6a0-70cb-4eb6-84e6-d774e83bcb74";
const reservation = "4c3e3a9d-b70e-40d1-ae95-7aea7b10b4ce";
const key = (mode: string) => ["sk", mode, "synthetic_pp"].join("_");
const names = ["SUPABASE_URL", "PAPER_TEST_SUPABASE_URL", "PAPER_STRIPE_MODE", "STRIPE_SECRET_KEY", "STRIPE_PAPER_TEST_SECRET_KEY"];

type Call = { name: string; args: Record<string, unknown> };
type Sent = { method: string; path: string; body: URLSearchParams; once: string | null };

async function buy(env: Record<string, string>, options: {
  reserved?: Record<string, unknown>[];
  session?: Record<string, unknown>;
  bound?: boolean;
  site?: string;
} = {}) {
  const previous = names.map((name) => [name, Deno.env.get(name)] as const);
  const actualFetch = globalThis.fetch;
  const rpc: Call[] = [];
  const stripe: Sent[] = [];
  const held = {
    ok: true, reservation, session: null, expires_at: Math.floor(Date.now() / 1000) + 34 * 60,
    price_cents: 30000, currency: "eur", email: "member@example.test", kind: "primary",
    consent_version: CONSENT, consent_at: "2026-12-26T10:00:00Z",
  };
  const answers = (options.reserved ?? [{}]).map((change) => ({ ...held, ...change }));
  const admin = {
    rpc: (name: string, args: Record<string, unknown>) => {
      rpc.push({ name, args });
      const data = name === "paper_reserve" ? answers.shift() : name === "paper_bind_checkout" ? options.bound ?? true : true;
      return Promise.resolve({ data, error: null });
    },
  } as unknown as SupabaseClient;
  names.forEach((name) => env[name] === undefined ? Deno.env.delete(name) : Deno.env.set(name, env[name]));
  globalThis.fetch = async (input, init) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const path = new URL(request.url).pathname;
    stripe.push({
      method: request.method, path, body: new URLSearchParams(await request.text()), once: request.headers.get("idempotency-key"),
    });
    if (request.method === "GET") return Response.json({ id: "cs_simulated_held", ...options.session });
    return Response.json({ id: "cs_simulated_new", url: "https://checkout.stripe.com/c/pay/cs_simulated_new", status: "open" });
  };
  const silent = console.error;
  console.error = () => {};
  try {
    const result = await paperCheckout(admin, buyer, null, CONSENT, options.site ?? paperReturnSite(BOUTIQUE));
    return { ...result, rpc, stripe };
  } finally {
    console.error = silent;
    globalThis.fetch = actualFetch;
    for (const [name, value] of previous) value === undefined ? Deno.env.delete(name) : Deno.env.set(name, value);
  }
}

const LIVE = { SUPABASE_URL: PRODUCTION, PAPER_STRIPE_MODE: "live", STRIPE_SECRET_KEY: key("live") };

Deno.test("without the live switch, production reserves nothing and calls nobody", async () => {
  for (const mode of [undefined, "", "test", "LIVE"]) {
    const env: Record<string, string> = {
      SUPABASE_URL: PRODUCTION, PAPER_TEST_SUPABASE_URL: PRODUCTION, STRIPE_SECRET_KEY: key("live"), STRIPE_PAPER_TEST_SECRET_KEY: key("test"),
    };
    if (mode !== undefined) env.PAPER_STRIPE_MODE = mode;
    const { status, body, rpc, stripe } = await buy(env);
    assert.deepEqual([status, body, rpc.length, stripe.length], [503, { error: "paper_checkout_closed" }, 0, 0], String(mode));
  }
});

Deno.test("a live switch with a test key stops before any reservation", async () => {
  const { status, body, rpc, stripe } = await buy({ ...LIVE, STRIPE_SECRET_KEY: key("test") });
  assert.deepEqual([status, body, rpc.length, stripe.length], [503, { error: "paper_checkout_unavailable" }, 0, 0]);
});

Deno.test("an open sale asks Stripe for the price of the base and comes back to the page that sold it", async () => {
  const { status, body, rpc, stripe } = await buy(LIVE);
  assert.deepEqual([status, body], [200, {
    url: "https://checkout.stripe.com/c/pay/cs_simulated_new", amount: 30000, currency: "eur",
  }]);
  assert.equal(stripe.length, 1);
  const [{ method, path, body: sent, once }] = stripe;
  assert.deepEqual([method, path, once], ["POST", "/v1/checkout/sessions", "paper-checkout-" + reservation]);
  assert.deepEqual({
    mode: sent.get("mode"), amount: sent.get("line_items[0][price_data][unit_amount]"),
    currency: sent.get("line_items[0][price_data][currency]"), quantity: sent.get("line_items[0][quantity]"),
    name: sent.get("line_items[0][price_data][product_data][name]"), email: sent.get("customer_email"),
    converted: sent.get("adaptive_pricing[enabled]"),
  }, { mode: "payment", amount: "30000", currency: "eur", quantity: "1", name: "TOTEHM Paper", email: "member@example.test", converted: "false" });
  assert.deepEqual([sent.get("success_url"), sent.get("cancel_url")],
    [BOUTIQUE + "/paper?payment=success", BOUTIQUE + "/paper?payment=cancelled"]);
  // The consent travels with the payment itself, so the proof stays with the charge.
  for (const at of ["metadata", "payment_intent_data[metadata]"]) {
    assert.deepEqual(["product", "reservation", "user_id", "immediate_access_consent", "consent_version", "consent_recorded_at"]
      .map((name) => sent.get(`${at}[${name}]`)),
      ["paper_primary", reservation, buyer, "true", CONSENT, "2026-12-26T10:00:00Z"], at);
  }
  assert.deepEqual(rpc.map(({ name }) => name), ["paper_reserve", "paper_bind_checkout"]);
  assert.deepEqual(rpc[0].args, { p_buyer: buyer, p_edition: null, p_live: true, p_consent_version: CONSENT });
});

Deno.test("the return address is one of ours, whatever the page claims", async () => {
  assert.equal(paperReturnSite("https://higher.boutique"), BOUTIQUE);
  assert.equal(paperReturnSite("https://elsewhere.invalid"), "https://www.totehm.space");
  const { stripe } = await buy(LIVE, { site: "https://elsewhere.invalid" });
  assert.equal(stripe[0].body.get("success_url"), "https://www.totehm.space/paper?payment=success");
});

Deno.test("a refusal of the base never reaches Stripe", async () => {
  for (const [why, expected] of [["paper_primary_closed", 503], ["paper_already_owned", 409], ["sold_out", 409],
    ["paper_rate_limited", 429], ["verified_email_required", 403], ["consent_version_required", 400]] as const) {
    const { status, body, stripe } = await buy(LIVE, { reserved: [{ ok: false, why }] });
    assert.deepEqual([status, body, stripe.length], [expected, { error: why }, 0], why);
  }
});

Deno.test("a second tap reopens the same payment, and an expired one starts again", async () => {
  const open = await buy(LIVE, {
    reserved: [{ session: "cs_simulated_held" }],
    session: { status: "open", url: "https://checkout.stripe.com/c/pay/cs_simulated_held" },
  });
  assert.equal(open.body.url, "https://checkout.stripe.com/c/pay/cs_simulated_held");
  assert.deepEqual(open.stripe.map(({ method }) => method), ["GET"]);

  const expired = await buy(LIVE, { reserved: [{ session: "cs_simulated_held" }, {}], session: { status: "expired" } });
  assert.equal(expired.body.url, "https://checkout.stripe.com/c/pay/cs_simulated_new");
  assert.deepEqual(expired.rpc.map(({ name }) => name),
    ["paper_reserve", "paper_release_checkout", "paper_reserve", "paper_bind_checkout"]);

  const paid = await buy(LIVE, { reserved: [{ session: "cs_simulated_held" }], session: { status: "complete" } });
  assert.deepEqual([paid.status, paid.body], [409, { error: "paper_purchase_pending" }]);
});

Deno.test("a payment page that could not be attached to its reservation is never shown", async () => {
  const { status, body } = await buy(LIVE, { bound: false });
  assert.deepEqual([status, body], [503, { error: "paper_checkout_unavailable" }]);
});
