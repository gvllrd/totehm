// TOTEHM · Stoner media authorisation uses the same server-side Paper rights as Space.

import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, SITE_SPACE } from "../_shared/origins.ts";

const BUCKET = "stoner-method";
const TTL_SECONDS = 900;

const DEEP_STEPS: Record<string, string> = {
  "0":  "step_0_know_yourself.mp4",
  "1":  "step_1_repulsion.mp4",
  "2":  "step_2_breath.mp4",
  "3":  "step_3_amplify_breath.mp4",
  "4":  "step_4_fully_aware.mp4",
  "5":  "step_5_determination.mp4",
  "6":  "step_6_make_it_Happen.mp4",
  "7":  "step_7_step_by_step.mp4",
  "8":  "step_8_love_the_process.mp4",
  "9":  "step_9_express.mp4",
  "10": "step_10_Time.mp4",
};

Deno.serve(async (req) => {
  const headers = { ...corsHeaders(req.headers.get("origin"), SITE_SPACE), "Cache-Control": "no-store" };

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers });
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers });

  if (req.method !== "POST") return json({ access: false, reason: "method_not_allowed" }, 405);
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ access: false, reason: "no_session" }, 200);

  const asUser = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: { user }, error: authErr } = await asUser.auth.getUser();
  if (authErr || !user?.email) {
    return json({ access: false, reason: "no_session" }, 200);
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const { data: rights, error: dbErr } = await admin.rpc("_paper_status", { p_member: user.id });

  if (dbErr) {
    console.error("paper rights unavailable:", dbErr.code);
    return json({ access: false, reason: "error" }, 500);
  }

  if (rights?.stoner !== true) {
    return json({ access: false, reason: "locked" }, 200);
  }

  const urls: Record<string, string> = {};
  for (const [step, file] of Object.entries(DEEP_STEPS)) {
    const { data: signed, error: sErr } = await admin
      .storage
      .from(BUCKET)
      .createSignedUrl(file, TTL_SECONDS);
    if (sErr) {
      console.error(`signature ${file}:`, sErr.message);
      continue;
    }
    if (signed?.signedUrl) urls[step] = signed.signedUrl;
  }

  return json({
    access: true,
    source: rights.owned ? "paper" : "legacy",
    expires_in: TTL_SECONDS,
    urls,
  }, 200);
});
