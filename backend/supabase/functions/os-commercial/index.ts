// TOTEHM OS — commercial founder gateway. No email sending.
import { createClient } from "npm:@supabase/supabase-js@2.49.10";

const url = Deno.env.get("SUPABASE_URL") ?? "";
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const origins = new Set(["https://totehm.com", "https://www.totehm.com", "https://higher.boutique", "https://www.higher.boutique"]);
const db = createClient(url, service, { auth: { persistSession: false } });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin") ?? "";
  const headers: Record<string, string> = { "content-type": "application/json", "cache-control": "no-store", "vary": "Origin" };
  if (origins.has(origin)) {
    headers["access-control-allow-origin"] = origin;
    headers["access-control-allow-headers"] = "authorization, content-type, apikey";
    headers["access-control-allow-methods"] = "POST, OPTIONS";
  }
  const reply = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });

  if (req.method === "OPTIONS") {
    return origins.has(origin) ? new Response("", { status: 204, headers }) : reply({ error: "origin" }, 403);
  }
  if (req.method !== "POST") return reply({ error: "method" }, 405);
  if (!url || !service) return reply({ error: "configuration" }, 503);

  const bearer = req.headers.get("Authorization");
  if (!bearer?.startsWith("Bearer ")) return reply({ error: "authentication" }, 401);
  const { data: { user }, error: authError } = await db.auth.getUser(bearer.slice(7));
  if (authError || !user) return reply({ error: "authentication" }, 401);
  const { data: isAdmin, error: roleError } = await db.rpc("_boutique_admin", { p_user: user.id });
  if (roleError || isAdmin !== true) return reply({ error: "forbidden" }, 403);

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
    if (!body || Array.isArray(body) || typeof body !== "object") throw new Error("body");
  } catch {
    return reply({ error: "invalid_json" }, 400);
  }
  const action = String(body.action ?? "");

  if (action === "enqueue") {
    const kind = String(body.kind ?? "sales_research");
    const idempotency = String(body.idempotency_key ?? "").trim();
    const request = body.request;
    if (kind !== "sales_research" || !/^[a-zA-Z0-9._:-]{12,120}$/.test(idempotency)
      || !request || typeof request !== "object" || Array.isArray(request)) {
      return reply({ error: "invalid_job" }, 422);
    }
    const spec = request as Record<string, unknown>;
    if (spec.product !== "creator_economy" || typeof spec.brief !== "string"
      || spec.brief.length < 10 || spec.brief.length > 2000
      || JSON.stringify(spec).length > 12000) {
      return reply({ error: "invalid_brief" }, 422);
    }
    const { data, error } = await db.from("os_jobs")
      .upsert({ kind: "sales_research", status: "queued", request: spec, idempotency_key: idempotency }, {
        onConflict: "idempotency_key", ignoreDuplicates: true
      }).select("id,status,created_at").maybeSingle();
    if (error) return reply({ error: "database_unavailable" }, 503);
    if (!data) {
      const current = await db.from("os_jobs").select("id,status,created_at")
        .eq("idempotency_key", idempotency).eq("kind", "sales_research").single();
      if (current.error) return reply({ error: "database_unavailable" }, 503);
      return reply({ ok: true, job: current.data, existing: true });
    }
    return reply({ ok: true, job: data, existing: false }, 201);
  }
  if (action === "desk") {
    const [dossiers, jobs] = await Promise.all([
      db.from("os_dossiers")
        .select("id,department,status,version,title,why_text,how_text,what_text,content_hash,created_at")
        .is("pilot_phase", null).order("created_at", { ascending: false }).limit(10),
      db.from("os_jobs")
        .select("id,kind,status,attempts,created_at")
        .in("kind", ["sales_research", "sales_send"])
        .order("created_at", { ascending: false }).limit(10)
    ]);
    if (dossiers.error || jobs.error) return reply({ error: "database_unavailable" }, 503);
    return reply({ ok: true, dossiers: dossiers.data, jobs: jobs.data });
  }
  if (action === "read") {
    const id = String(body.dossier_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) return reply({ error: "invalid_dossier" }, 422);
    const { data, error } = await db.from("os_dossiers").select("*").eq("id", id).is("pilot_phase", null).single();
    if (error || !data) return reply({ error: "not_found" }, 404);
    return reply({ ok: true, dossier: data });
  }
  if (action === "decide") {
    const id = String(body.dossier_id ?? "");
    const hash = String(body.content_hash ?? "");
    const version = Number(body.version);
    const decision = String(body.decision ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f]{64}$/.test(hash)
        || !Number.isInteger(version) || version < 1
        || !["approved", "rejected"].includes(decision)) return reply({ error: "invalid_approval" }, 422);
    const { data, error } = await db.rpc("os_sales_decide", {
      p_dossier: id, p_version: version, p_hash: hash, p_actor: user.id, p_decision: decision
    });
    if (error) return reply({ error: "stale_or_unauthorized" }, 409);
    return reply({ ok: true, decision: data });
  }
  return reply({ error: "unknown_action" }, 404);
});
