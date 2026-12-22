import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, SITE_SPACE } from "../_shared/origins.ts";
import { paperCheckout, paperReturnSite } from "../_shared/paper-checkout.ts";

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

Deno.serve(async (req) => {
  const headers = { ...corsHeaders(req.headers.get("origin"), SITE_SPACE), "Cache-Control": "no-store" };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "bad_json" }, 400);

  if (body.quote === true) {
    const { data, error } = await admin.rpc("paper_quote");
    return error || !data ? json({ error: "price_unavailable" }, 503) : json(data);
  }

  const token = req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return json({ error: "no_session" }, 401);
  const { data: { user }, error } = await admin.auth.getUser(token);
  if (error || !user?.email) return json({ error: "no_session" }, 401);
  if (!user.email_confirmed_at) return json({ error: "verified_email_required" }, 403);
  if (body.waiver !== true) return json({ error: "waiver_required" }, 400);

  if (typeof body.consent_version !== "string" || body.consent_version.length > 100) {
    return json({ error: "consent_version_required" }, 400);
  }

  const result = await paperCheckout(admin, user.id, null, body.consent_version,
    paperReturnSite(req.headers.get("origin")));
  return json(result.body, result.status);
});
