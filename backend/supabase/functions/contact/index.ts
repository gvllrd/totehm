// TOTEHM · contact — le formulaire de contact de higher.boutique · 28/11/2026
// why : Wah — « mettre l'email news et la prise de contact dans le dashboard ». higher.boutique ne
//       reçoit AUCUN email (aucun MX déclaré, mesuré le 28/11) : l'adresse des conditions de vente
//       n'arrive nulle part. Le contact passe donc par ici, et rien ne se perd : le message est
//       ÉCRIT avant d'être relayé.
// how : la page envoie { email, message, website } ; `website` est un POT DE MIEL (un robot le
//       remplit, un humain ne le voit pas : on lui dit oui et on ne fait rien). Le message s'écrit
//       dans `contact_messages` (RLS sans politique : ici seulement), puis part par email (Resend)
//       aux administrateurs de la boutique, `reply_to` = l'expéditeur : on lui répond d'un geste.
//       Trois messages par heure et par adresse IP (HACHÉE, jamais gardée en clair), trente par
//       heure en tout. Le compte, s'il y en a un, vient de la session — jamais du corps.
// what : { ok } ou { error }

import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, SITE_BOUT } from "../_shared/origins.ts";

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);
const FROM = "TOTEHM <no-reply@higher.boutique>";
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const PAR_IP = 3, EN_TOUT = 30;

async function adminEmails(): Promise<string[]> {
  const { data, error } = await admin.from("boutique_admins").select("user_id");
  if (error) { console.error("[contact] admins:", error.message); return []; }
  const out: string[] = [];
  for (const a of data ?? []) {
    const { data: u } = await admin.auth.admin.getUserById(a.user_id);
    if (u?.user?.email) out.push(u.user.email);
  }
  return out;
}

async function hacher(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("totehm-contact:" + s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get("origin"), SITE_BOUT);
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers });
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch (_) { return json({ error: "bad_request" }, 400); }
  if (String(body.website ?? "").trim()) return json({ ok: true });

  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 254);
  const message = String(body.message ?? "").replace(/\r\n?/g, "\n").trim().slice(0, 2000);
  if (!EMAIL.test(email)) return json({ error: "email" }, 422);
  if (message.length < 2) return json({ error: "message" }, 422);

  let user_id: string | null = null;
  const auth = req.headers.get("authorization") ?? "";
  if (auth.startsWith("Bearer ")) {
    const { data } = await admin.auth.getUser(auth.slice(7));
    user_id = data?.user?.id ?? null;
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()
    || req.headers.get("cf-connecting-ip") || "inconnue";
  const ip_hash = await hacher(ip);
  const depuis = new Date(Date.now() - 3600_000).toISOString();
  const [moi, tous] = await Promise.all([
    admin.from("contact_messages").select("id", { count: "exact", head: true }).eq("ip_hash", ip_hash).gte("created_at", depuis),
    admin.from("contact_messages").select("id", { count: "exact", head: true }).gte("created_at", depuis),
  ]);
  if (moi.error || tous.error) {
    console.error("[contact] count:", (moi.error ?? tous.error)?.message);
    return json({ error: "unavailable" }, 503);
  }
  if ((moi.count ?? 0) >= PAR_IP || (tous.count ?? 0) >= EN_TOUT) return json({ error: "later" }, 429);

  const { data: row, error } = await admin.from("contact_messages")
    .insert({ email, message, user_id, ip_hash }).select("id").single();
  if (error) { console.error("[contact] insert:", error.message); return json({ error: "db" }, 500); }

  // Le relais : un échec se NOTE (le message est déjà écrit), il n'est jamais perdu.
  let pourquoi: string | null = null;
  const key = Deno.env.get("RESEND_API_KEY");
  const to = await adminEmails();
  if (!key || !to.length) pourquoi = "no_key_or_admin";
  else {
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: FROM, to, reply_to: email, subject: `higher.boutique · contact · ${email}`,
          text: `${message}\n\n— ${email}${user_id ? " (member)" : ""}\nReply to this email to answer.` }),
      });
      if (!r.ok) pourquoi = `resend_${r.status}:` + (await r.text()).slice(0, 110);
    } catch (e) { pourquoi = "resend_exception:" + String(e).slice(0, 110); }
  }
  const { error: uErr } = await admin.from("contact_messages")
    .update(pourquoi ? { error: pourquoi } : { sent_at: new Date().toISOString() }).eq("id", row.id);
  if (uErr) console.error("[contact] update:", uErr.message);
  if (pourquoi) console.error("[contact] relay:", pourquoi);
  return json({ ok: true });
});
