// TOTEHM · sso-name — ENTRER AVEC SON TOTEHM (son NOM) · 07/12/2026
// why : Wah — « en haut, simplement CONNECT, puisqu'ensuite on a deux possibilités : se connecter avec son
//       TOTEHM sur totehm.com, ou via son email et un code de confirmation ».
// how : totehm.com/auth envoie { action:'send', name } puis { action:'verify', name, code }. Tout se fait
//       ICI : le nom → le compte (`sso_name_user`) → son email (admin) → un code par l'Auth (/otp, jamais un
//       compte créé), puis la vérification (/verify) qui rend la session à la page. L'EMAIL NE SORT JAMAIS.
//       Bornes (`sso_name_tries`, IP HACHÉE) : 6 envois par heure et par IP, 4 par heure et par nom ;
//       6 codes faux par nom en 15 min, 20 par IP en une heure. Seule l'origine totehm.com est servie.
//       L'Auth est appelée par `fetch`, jamais par le client admin : un `verifyOtp` posé sur un client
//       partagé y installerait la session d'un membre pour les requêtes suivantes.
// what : send   → { ok } | { error: 'name' | 'unknown' | 'no_email' | 'later' | 'unavailable' }
//        verify → { access_token, refresh_token } | { error: 'code' | 'wrong' | 'later' | … }

import { createClient } from "npm:@supabase/supabase-js@2";
import { CIBLES, corsHeaders, SITE_COM } from "../_shared/origins.ts";

const SB = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(SB, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const NOM = /^[^\u0000-\u001f]{3,24}$/u;
const ENVOIS_IP = 6, ENVOIS_NOM = 4, FAUX_NOM = 6, FAUX_IP = 20;

async function hacher(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("totehm-sso-name:" + s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

async function compte(kind: string, col: "name_key" | "ip_hash", val: string, depuis: number, ok?: boolean) {
  let q = admin.from("sso_name_tries").select("id", { count: "exact", head: true })
    .eq("kind", kind).eq(col, val).gte("created_at", new Date(Date.now() - depuis).toISOString());
  if (ok !== undefined) q = q.eq("ok", ok);
  const { count, error } = await q;
  if (error) throw new Error("count: " + error.message);
  return count ?? 0;
}

async function noter(kind: string, name_key: string, ip_hash: string, ok: boolean) {
  const { error } = await admin.from("sso_name_tries").insert({ kind, name_key, ip_hash, ok });
  if (error) console.error("[sso-name] note:", error.message);
}

/** Le nom → l'email du compte, ou la raison. */
async function emailDe(name: string): Promise<{ email?: string; why?: string }> {
  const { data: uid, error } = await admin.rpc("sso_name_user", { p_name: name });
  if (error) { console.error("[sso-name] user:", error.message); return { why: "unavailable" }; }
  if (!uid) return { why: "unknown" };
  const { data, error: uErr } = await admin.auth.admin.getUserById(uid as string);
  if (uErr) { console.error("[sso-name] getUser:", uErr.message); return { why: "unavailable" }; }
  const email = data?.user?.email;
  return email ? { email } : { why: "no_email" };
}

function auth(path: string, body: unknown) {
  return fetch(SB + "/auth/v1/" + path, {
    method: "POST",
    headers: { apikey: ANON, authorization: "Bearer " + ANON, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const headers = corsHeaders(origin, SITE_COM);
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers });
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (!CIBLES.com.includes(origin ?? "")) return json({ error: "origin" }, 403);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch (_) { return json({ error: "bad_request" }, 400); }
  const name = String(body.name ?? "").trim().slice(0, 40);
  if (!NOM.test(name)) return json({ error: "name" }, 422);
  const key = name.toLowerCase();
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "inconnue";
  const ipHash = await hacher(ip);

  try {
    if (body.action === "send") {
      const [parIp, parNom] = await Promise.all([
        compte("send", "ip_hash", ipHash, 3600_000),
        compte("send", "name_key", key, 3600_000),
      ]);
      if (parIp >= ENVOIS_IP || parNom >= ENVOIS_NOM) return json({ error: "later" }, 429);
      const { email, why } = await emailDe(name);
      await noter("send", key, ipHash, !!email);
      if (!email) return json({ error: why }, why === "unavailable" ? 503 : 404);
      const r = await auth("otp", { email, create_user: false });
      if (!r.ok) {
        console.error("[sso-name] otp:", r.status, (await r.text()).slice(0, 110));
        return json({ error: r.status === 429 ? "later" : "unavailable" }, r.status === 429 ? 429 : 503);
      }
      return json({ ok: true });
    }

    if (body.action === "verify") {
      const code = String(body.code ?? "").replace(/\D/g, "");
      if (code.length !== 6) return json({ error: "code" }, 422);
      const [fauxNom, fauxIp] = await Promise.all([
        compte("verify", "name_key", key, 15 * 60_000, false),
        compte("verify", "ip_hash", ipHash, 3600_000, false),
      ]);
      if (fauxNom >= FAUX_NOM || fauxIp >= FAUX_IP) return json({ error: "later" }, 429);
      const { email, why } = await emailDe(name);
      if (!email) { await noter("verify", key, ipHash, false); return json({ error: why }, why === "unavailable" ? 503 : 404); }
      const r = await auth("verify", { type: "email", email, token: code });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.access_token || !j.refresh_token) {
        // L'Auth dit la même chose d'un code faux et d'un code périmé : la page propose les deux issues.
        await noter("verify", key, ipHash, false);
        return json({ error: "wrong" }, 401);
      }
      await noter("verify", key, ipHash, true);
      return json({ access_token: j.access_token, refresh_token: j.refresh_token });
    }
  } catch (e) {
    console.error("[sso-name]", String(e).slice(0, 160));
    return json({ error: "unavailable" }, 503);
  }
  return json({ error: "action" }, 400);
});
