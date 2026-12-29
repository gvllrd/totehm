import Stripe from 'npm:stripe@14';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders, SITE_BOUT, SITE_SPACE } from '../_shared/origins.ts';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } });
const production = new URL(Deno.env.get('SUPABASE_URL')!).hostname === 'abujjbkbbiumxrokozph.supabase.co';
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

Deno.serve(async (req) => {
  const headers = { ...corsHeaders(req.headers.get('origin'), SITE_BOUT), 'Cache-Control': 'no-store' };
  const json = (body: object, status = 200) => Response.json(body, { status, headers });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const match = /^Bearer (\S+)$/i.exec(req.headers.get('authorization') ?? '');
  if (!match) return json({ error: 'signin' }, 401);
  const { data: { user }, error: noUser } = await admin.auth.getUser(match[1]);
  if (noUser || !user?.email_confirmed_at) return json({ error: 'signin' }, 401);
  const live = Deno.env.get('TOTEHMIZATION_CHECKOUT_MODE') === 'live';
  const test = !production && Deno.env.get('TOTEHMIZATION_CHECKOUT_MODE') === 'test';
  const secret = Deno.env.get(live ? 'STRIPE_SECRET_KEY' : 'STRIPE_TEST_SECRET_KEY');
  const { data: tester, error: testError } = test
    ? await admin.rpc('_boutique_test_mode', { p_user: user.id }) : { data: false, error: null };
  const enabled = (live && secret?.startsWith('sk_live_') || test && tester === true && secret?.startsWith('sk_test_')) === true;
  if (testError) return json({ error: 'unavailable' }, 503);
  const body = await req.json().catch(() => null);
  if (body?.action === 'status') return json({ enabled, live: live && enabled });
  if (!enabled) return json({ error: 'checkout_closed' }, 503);
  const id = typeof body?.request_id === 'string' ? body.request_id : '';
  if (!UUID.test(id)) return json({ error: 'bad_request' }, 400);
  // Three doors on one request: its deposit (10% of the budget), the rest of an accepted quote, and the deposit given back.
  const deposit = body.action === 'deposit', step = deposit ? 'totehmization_deposit' : 'totehmization_checkout';
  if (body.action === 'refund') {
    const { data: due, error: dueError } = await admin.rpc('totehmization_refund_begin', { p_actor: user.id, p_request: id, p_live: live });
    if (dueError) return json({ error: 'unavailable' }, 503);
    if (due?.refunded) return json({ refunded: true });
    if (!due?.intent) return json({ error: due?.error ?? 'unavailable' }, 409);
    try {
      const refund = await new Stripe(secret!).refunds.create({ payment_intent: due.intent, amount: due.amount,
        metadata: { product: 'totehmization', stage: 'deposit', request_id: id } }, { idempotencyKey: `totehmization-refund:${id}` });
      if (refund.status === 'failed' || refund.status === 'canceled') return json({ error: 'refund_unavailable' }, 503);
      return json({ refunded: true });   // the webhook writes it down when Stripe confirms
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'charge_already_refunded') return json({ refunded: true });
      console.error('[totehmization-refund]', (error as { type?: string })?.type ?? 'unknown');
      return json({ error: 'refund_unavailable' }, 503);
    }
  }
  const { data: quote, error: dbError } = await admin.rpc(step + '_begin', {
    p_member: user.id, p_request: id, p_live: live,
  });
  if (dbError) return json({ error: 'unavailable' }, 503);
  if (!quote || quote.error) return json({ error: quote?.error ?? 'unavailable' }, 409);
  const stripe = new Stripe(secret!);
  try {
    let session: Stripe.Checkout.Session;
    if (quote.session) {
      session = await stripe.checkout.sessions.retrieve(quote.session);
      if (session.status === 'expired') {
        const { error } = await admin.rpc(step + '_expire', { p_request: id, p_session: session.id, p_live: live });
        if (error) return json({ error: 'unavailable' }, 503);
        return json({ error: 'checkout_expired' }, 409);
      }
      if (session.status === 'complete') return json({ error: 'payment_processing' }, 409);
    } else {
      if (quote.expires_at < Math.floor(Date.now() / 1000) + 30 * 60) {
        return json({ error: 'checkout_pending' }, 409);
      }
      const returnPage = quote.kind === 'streetwear' ? SITE_BOUT + '/cloths' : SITE_SPACE + '/materialize';
      const metadata = { product: 'totehmization', request_id: id, ...(deposit ? { stage: 'deposit' } : {}) };
      const name = quote.kind === 'streetwear' ? 'Streetwear Totehmization' : quote.kind === 'luxury' ? 'Luxury Totehmization' : 'Artwork Totehmization';
      session = await stripe.checkout.sessions.create({
        mode: 'payment', expires_at: quote.expires_at,
        customer_email: user.email ?? undefined,
        line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: quote.amount,
          product_data: { name: deposit ? name + ', deposit' : name } } }],
        metadata, payment_intent_data: { metadata },
        success_url: returnPage + '?request_payment=complete', cancel_url: returnPage + '?request_payment=cancelled',
      }, { idempotencyKey: `totehmization${deposit ? '-deposit' : ''}:${quote.attempt}` });
      const { data: bound, error } = await admin.rpc(step + '_bind', {
        p_member: user.id, p_request: id, p_attempt: quote.attempt, p_session: session.id,
      });
      if (error || bound !== true) return json({ error: 'unavailable' }, 503);
    }
    if (session.livemode !== live || session.payment_status === 'paid' || !session.url) return json({ error: 'payment_processing' }, 409);
    return json({ url: session.url });
  } catch (error) {
    console.error('[totehmization-checkout]', (error as { type?: string })?.type ?? 'unknown');
    return json({ error: 'checkout_unavailable' }, 503);
  }
});
