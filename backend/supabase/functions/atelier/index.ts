// TOTEHM · atelier — CONQUER THE WORLD : LA PORTE ET LES ENVOIS · 12/11/2026
// why : Wah — « un superbe dashboard Commercial et communication, gamifié, où
//       ça envoie automatiquement en appuyant sur des boutons ». Les boutons
//       sont dans `/conquer` ; ce qui PART passe ici, parce qu'un email de
//       prospection a besoin d'une clé (Resend) qu'une page ne doit jamais voir.
//       Et `/atelier` a besoin d'une porte ouverte : une galerie n'a pas de
//       TOTEHM, elle ne peut pas se connecter pour se présenter.
// how : deux gestes.
//       apply — SANS session : une galerie ou un artiste se présente. Tout est
//               validé en base (`outreach_apply`, qui freine aussi un robot),
//               et Wah reçoit un email.
//       send  — un administrateur (`_boutique_admin`) seulement. On RÉSERVE
//               d'abord (`outreach_claim` passe les lignes à « contacté »),
//               puis on envoie une par une, puis on écrit le grand livre
//               (`outreach_sent`). Réserver d'abord est ce qui empêche un
//               double tap d'écrire deux fois à la même galerie ; un envoi qui
//               échoue REND la ligne à la file avec son motif.
//       ⚠️ Les mots viennent de la BASE (`outreach_templates`) : Wah les
//       réécrit sans déployer. Les {{champs}} viennent du prospect, des
//       chiffres de `outreach_claim` et de `outreach_settings` ; un champ vide
//       BLOQUE l'envoi — on n'invente JAMAIS une phrase sur un prospect.
//       enrich — chiffres publics YouTube (API officielle) des créateurs.
//       ?stop=<jeton> — désinscription en un clic, sans session.
// what : { ok, sent, failed } ou { error }

import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, SITE_BOUT } from "../_shared/origins.ts";

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

// L'adresse qui ENVOIE est aussi celle qui REÇOIT : une boîte `no-reply` sur un
// email de prospection, c'est une réponse perdue.
const FROM = "TOTEHM <atelier@higher.boutique>";
const REPLY = "atelier@higher.boutique";
const PAGE = SITE_BOUT + "/atelier";
const clean = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const dors = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Le corps part en TEXTE BRUT : un email de prospection en HTML tombe plus
// souvent en indésirable, et celui-ci se lit très bien sans mise en forme.
async function envoyer(to: string, subject: string, text: string, stop = ""): Promise<string | null> {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return "no_key";
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY, subject, text,
        ...(stop ? { headers: { "List-Unsubscribe": `<${stop}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}) }),
    });
    if (r.ok) return null;
    return (await r.text()).slice(0, 200);
  } catch (e) {
    return String(e).slice(0, 200);
  }
}

// 19/12 · LES CRÉATEURS : chaque {{champ}} vient de la base (prospect, chiffres
// calculés par `outreach_claim`, réglages). Un champ VIDE n'est pas remplacé ;
// `manque()` le voit et l'email ne part pas — on n'envoie jamais un « tes
// chiffres ( abonnés, ~ vues, ) ».
const nombre = (v: unknown) => (v === null || v === undefined || v === "" ? "" :
  Number(v).toLocaleString("fr-FR", { maximumFractionDigits: 2 }).replace(/\u202f/g, " "));
// La base garde un code (`youtube`), l'email écrit le nom de la marque.
const PLATEFORME: Record<string, string> = {
  youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok", twitch: "Twitch", x: "X", other: "",
};
function champs(p: Record<string, unknown>, s: Record<string, unknown> = {}): Record<string, string> {
  const stop = p.stop_token && s.stop_url ? String(s.stop_url) + String(p.stop_token) : "";
  return {
    name: clean(p.name, 120), city: clean(p.city, 80), segment: clean(p.segment, 20),
    first_name: clean(p.first_name, 60), platform: PLATEFORME[clean(p.platform, 20)] ?? clean(p.platform, 20),
    channel: clean(p.channel, 120),
    last_video: clean(p.last_video, 160),
    followers: nombre(p.followers), avg_views: nombre(p.avg_views),
    proj_members: nombre(p.proj_members), annual_price: nombre(p.annual_price), proj_net: nombre(p.proj_net),
    creator_share: clean(s.creator_share, 6),
    sender_footer: String(s.sender_footer ?? "").trim().slice(0, 300),
    stop_link: stop,
  };
}
function remplir(t: string, f: Record<string, string>) {
  return String(t ?? "").replace(/\{\{(\w+)\}\}/g, (m, k) => (f[k] ? f[k] : m));
}
const manque = (...textes: string[]) => [...new Set(textes.join(" ").match(/\{\{\w+\}\}/g) ?? [])];

// L'enrichissement YouTube : chiffres PUBLICS de la chaîne, par l'API officielle
// (jamais de scraping). Abonnés, moyenne des 10 dernières vidéos, titre de la dernière.
async function youtube(channel: string): Promise<Record<string, unknown> | string> {
  const key = Deno.env.get("YOUTUBE_API_KEY");
  if (!key) return "no_youtube_key";
  const api = "https://www.googleapis.com/youtube/v3/";
  const h = channel.replace(/^https?:\/\/(www\.)?youtube\.com\//, "").replace(/\/.*$/, "");
  const q = h.startsWith("@") ? `forHandle=${encodeURIComponent(h)}`
    : h.startsWith("UC") ? `id=${encodeURIComponent(h)}` : `forHandle=@${encodeURIComponent(h)}`;
  try {
    const c = await (await fetch(`${api}channels?part=statistics,contentDetails&${q}&key=${key}`)).json();
    const ch = c?.items?.[0];
    if (!ch) return "channel_not_found";
    const up = ch.contentDetails?.relatedPlaylists?.uploads;
    const pl = await (await fetch(`${api}playlistItems?part=contentDetails,snippet&maxResults=10&playlistId=${up}&key=${key}`)).json();
    const ids = (pl?.items ?? []).map((i: any) => i.contentDetails?.videoId).filter(Boolean);
    let avg: number | null = null;
    if (ids.length) {
      const v = await (await fetch(`${api}videos?part=statistics&id=${ids.join(",")}&key=${key}`)).json();
      const vues = (v?.items ?? []).map((i: any) => Number(i.statistics?.viewCount ?? 0));
      if (vues.length) avg = Math.round(vues.reduce((a: number, b: number) => a + b, 0) / vues.length);
    }
    return {
      followers: ch.statistics?.hiddenSubscriberCount ? null : Number(ch.statistics?.subscriberCount ?? 0),
      avg_views: avg,
      last_video: clean(pl?.items?.[0]?.snippet?.title, 160) || null,
    };
  } catch (e) {
    return String(e).slice(0, 120);
  }
}

Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get("origin"), SITE_BOUT);
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers });
  if (req.method === "OPTIONS") return new Response("ok", { headers });

  // ── LA DÉSINSCRIPTION — un clic depuis l'email (GET) ou le bouton de la
  //    messagerie (POST one-click). Sans session : le jeton suffit.
  const stop = new URL(req.url).searchParams.get("stop");
  if (stop) {
    const ok = /^[0-9a-f-]{36}$/i.test(stop);
    if (ok) {
      const { error } = await admin.rpc("outreach_stop", { p_token: stop });
      if (error) console.error("[atelier] stop:", error.message);
    }
    return new Response(ok ? "C'est noté : tu ne recevras plus d'email de TOTEHM." : "Lien invalide.",
      { status: ok ? 200 : 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  if (req.method !== "POST") return json({ error: "method" }, 405);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch (_) { return json({ error: "bad_request" }, 400); }
  const action = String(body.action ?? "");

  // ── LA PORTE — sans session : une galerie n'a pas de TOTEHM ───────────
  if (action === "apply") {
    // Le pot de miel : un champ que personne ne voit et qu'un robot remplit.
    if (clean(body.website, 80)) return json({ ok: true });
    const kind = String(body.kind ?? "");
    const { data, error } = await admin.rpc("outreach_apply", {
      p_kind: kind,
      p_name: clean(body.name, 120),
      p_city: clean(body.city, 80),
      p_email: clean(body.email, 160),
      p_link: clean(body.link, 300) || null,
      p_word: clean(body.word, 600) || null,
    });
    if (error) { console.error("[atelier] apply:", error.message); return json({ error: "unavailable" }, 503); }
    if (data?.error) return json({ error: data.error }, 422);
    // Wah l'apprend tout de suite : une galerie qui se présente n'attend pas.
    const quoi = kind === "gallery" ? "GALLERY" : "ARTIST";
    const { data: adms } = await admin.from("boutique_admins").select("user_id");
    const to: string[] = [];
    for (const a of adms ?? []) {
      const { data: u } = await admin.auth.admin.getUserById(a.user_id);
      if (u?.user?.email) to.push(u.user.email);
    }
    for (const t of to) {
      await envoyer(t, `${quoi} · ${clean(body.name, 60)} · ${clean(body.city, 40)}`,
        `${quoi}\n${clean(body.name, 120)} — ${clean(body.city, 80)}\n${clean(body.email, 160)}\n` +
        `${clean(body.link, 300)}\n\n${clean(body.word, 600)}\n\n${SITE_BOUT}/conquer`);
    }
    return json({ ok: true });
  }

  // ── LES ENVOIS — un administrateur seulement ──────────────────────────
  const auth = req.headers.get("Authorization");
  if (!auth) return json({ error: "no_session" }, 401);
  const { data: { user }, error: authErr } = await admin.auth.getUser(auth.replace("Bearer ", ""));
  if (authErr || !user?.email) return json({ error: "no_session" }, 401);
  const { data: isAdmin, error: aErr } = await admin.rpc("_boutique_admin", { p_user: user.id });
  if (aErr) { console.error("[atelier] admin:", aErr.message); return json({ error: "unavailable" }, 503); }
  if (isAdmin !== true) return json({ error: "forbidden" }, 403);

  if (action === "send") {
    if (Deno.env.get("TOTEHM_OUTREACH_APPROVED") !== "enabled") return json({ error: "outreach_paused" }, 409);
    const kind = body.kind === "followup" ? "followup" : "first";
    const city = clean(body.city, 80) || null;
    // ⚠️ VINGT AU PLUS, PAR TAP. Au-delà, le domaine se fait classer en
    // indésirable et l'on brûle higher.boutique pour de bon.
    const n = Math.max(1, Math.min(Number(body.limit) || 10, 20));
    const { data: lot, error } = await admin.rpc("outreach_claim", { p_kind: kind, p_city: city, p_limit: n });
    if (error) { console.error("[atelier] claim:", error.message); return json({ error: "unavailable" }, 503); }
    if (lot?.error) return json({ error: lot.error }, 422);
    const jobs = Array.isArray(lot?.jobs) ? lot.jobs : [];
    const T = (lot?.templates ?? {}) as Record<string, { subject?: string; body?: string }>;
    const S = (lot?.settings ?? {}) as Record<string, unknown>;
    let sent = 0; const failed: { name: string; why: string }[] = [];
    for (const j of jobs) {
      const p = j as Record<string, unknown>;
      // Les mots les plus précis d'abord : creator_grind_first → creator_first → gallery_first.
      const slugs = [p.profile ? `${p.segment}_${p.profile}_${kind}` : "", `${p.segment}_${kind}`, `gallery_${kind}`].filter(Boolean);
      const slug = slugs.find((x) => T[x]?.subject && T[x]?.body);
      if (!slug) {
        await admin.rpc("outreach_sent", { p_id: p.id, p_kind: kind, p_subject: null, p_ok: false, p_error: "no_template:" + slugs[0] });
        failed.push({ name: String(p.name), why: "no_template" });
        continue;
      }
      const f = champs(p, S);
      const subject = remplir(T[slug].subject!, f), text = remplir(T[slug].body!, f);
      // UNE VALEUR MANQUANTE = PAS D'ENVOI : la ligne revient à la file avec ce qui manque.
      const trous = manque(subject, text);
      if (trous.length) {
        const why = "missing:" + trous.join(",").replace(/[{}]/g, "");
        await admin.rpc("outreach_sent", { p_id: p.id, p_kind: kind, p_subject: subject, p_ok: false, p_error: why });
        failed.push({ name: String(p.name), why: why.slice(0, 80) });
        continue;
      }
      const why = await envoyer(String(p.email), subject, text, f.stop_link);
      await admin.rpc("outreach_sent", { p_id: p.id, p_kind: kind, p_subject: subject, p_ok: !why, p_error: why });
      if (why) failed.push({ name: String(p.name), why: why.slice(0, 80) }); else sent++;
      // Resend accepte deux requêtes par seconde : on reste poli.
      await dors(600);
    }
    return json({ ok: true, claimed: jobs.length, sent, failed });
  }

  // ── UN ESSAI — l'email part à l'administrateur, à personne d'autre ────
  if (action === "preview") {
    const slug = clean(body.slug, 60) || "gallery_first";
    const { data: t } = await admin.from("outreach_templates").select("subject, body").eq("slug", slug).maybeSingle();
    if (!t) return json({ error: "no_template" }, 404);
    const createur = slug.startsWith("creator");
    const faux = createur
      ? { name: "Exemple", city: "Lisbon", segment: "creator", first_name: "Alex", platform: "youtube",
          channel: "@exemple", followers: 48200, avg_views: 6100,
          proj_members: 39, annual_price: 120, proj_net: 3040 }
      : { name: clean(body.name, 120) || "Galeria Exemplo", city: clean(body.city, 80) || "Lisbon", segment: "gallery" };
    const { data: st } = await admin.from("outreach_settings").select("key, value");
    const S = Object.fromEntries((st ?? []).map((r: { key: string; value: string }) => [r.key, r.value]));
    const f = champs(faux, { ...S, sender_footer: S.sender_footer || "[pied de mail à remplir]" });
    const why = await envoyer(user.email, "[TEST] " + remplir(t.subject, f), remplir(t.body, f));
    return why ? json({ error: "send", why }, 502) : json({ ok: true, to: user.email });
  }

  // ── L'ENRICHISSEMENT — les chiffres publics des chaînes YouTube encore vides ──
  if (action === "enrich") {
    const n = Math.max(1, Math.min(Number(body.limit) || 10, 20));
    const { data: rows, error } = await admin.from("outreach_prospects")
      .select("id, name, channel").eq("segment", "creator").eq("platform", "youtube")
      .is("enriched_at", null).not("channel", "is", null).limit(n);
    if (error) { console.error("[atelier] enrich:", error.message); return json({ error: "unavailable" }, 503); }
    let enriched = 0; const failed: { name: string; why: string }[] = [];
    for (const r of rows ?? []) {
      const y = await youtube(String(r.channel));
      if (typeof y === "string") { failed.push({ name: String(r.name), why: y }); if (y === "no_youtube_key") break; continue; }
      await admin.from("outreach_prospects").update({ ...y, enriched_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", r.id);
      enriched++;
    }
    return json({ ok: true, enriched, failed });
  }

  return json({ error: "action" }, 400);
});
