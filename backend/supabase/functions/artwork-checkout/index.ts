import { corsHeaders, SITE_SPACE } from "../_shared/origins.ts";

// Primary sale in Space now lives in higher-checkout. Historical "artwork"
// sessions already on Stripe still settle through stripe-webhook and art_settle.
Deno.serve((req) => {
  const headers = { ...corsHeaders(req.headers.get("origin"), SITE_SPACE), "Cache-Control": "no-store" };
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  const status = req.method === "POST" ? 410 : 405;
  return new Response(JSON.stringify({ error: status === 410 ? "artwork_primary_closed" : "method" }),
    { status, headers });
});
