// Stripe hosts identity, bank collection and Dashboard for creators.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, SITE_COM } from "../_shared/origins.ts";
import { type ConnectAccount, connectApi, connectEnvironment, syncConnectAccount } from "../_shared/creator-connect.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } });

Deno.serve(async (req) => {
  const cors = corsHeaders(req.headers.get("origin"), SITE_COM);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (body: object, status = 200) => Response.json(body, { status, headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const { data: { user }, error } = await sb.auth.getUser((req.headers.get("authorization") ?? "").replace(/^Bearer /, ""));
  if (error || !user || user.is_anonymous) return json({ error: "unauthorized" }, 401);

  const body = await req.json().catch(() => null);
  const action = body?.action;
  if (!["onboard", "refresh", "dashboard", "options"].includes(action)) return json({ error: "action" }, 400);
  if (!connectEnvironment()) return json({ error: "payments unavailable" }, 503);
  try {
    const { data: settings, error: settingsError } = await sb.from("creator_connect_settings").select("mode").single();
    if (settingsError) throw settingsError;
    const countries = (Deno.env.get("CREATOR_CONNECT_COUNTRIES") ?? "").split(",")
      .map(value => value.trim()).filter(value => /^[A-Z]{2}$/.test(value));
    if (action === "options") return json({ countries: settings.mode === "connect" ? countries : [] });
    const table = sb.from("creator_connect_accounts");
    const fields = "stripe_account,request_id,requested_at,country";
    let { data: account, error: readError } = await table.select(fields).eq("creator_id", user.id).maybeSingle();
    if (readError) throw readError;
    if (!account && action === "refresh") return json({ verified: false });
    if (action === "onboard" && settings.mode !== "connect") return json({ error: "payments paused" }, 409);

    if (action === "onboard" && !account) {
      const country = typeof body.country === "string" ? body.country : "";
      if (!/^[A-Z]{2}$/.test(country) || !countries.includes(country)) return json({ error: "country unavailable" }, 409);
      const { error: reserveError } = await table.upsert({ creator_id: user.id, country },
        { onConflict: "creator_id", ignoreDuplicates: true });
      if (reserveError) throw reserveError;
      const { data, error: reservationError } = await table.select(fields).eq("creator_id", user.id).single();
      if (reservationError) throw reservationError;
      account = data;
    }

    let id = account?.stripe_account;
    if (action === "onboard" && !id && account) {
      if (Date.now() - Date.parse(account.requested_at) > 23 * 3600000) {
        return json({ error: "onboarding requires support" }, 409);
      }
      const stripeAccount = await connectApi<ConnectAccount>("/v2/core/accounts", {
        idempotencyKey: "creator-account-" + account.request_id,
        body: {
          dashboard: "full",
          identity: { country: account.country },
          defaults: { currency: "eur", responsibilities: { fees_collector: "stripe", losses_collector: "stripe" } },
          configuration: { merchant: { capabilities: { card_payments: { requested: true } } } },
        },
      });
      const { error: saveError } = await table.update({ stripe_account: stripeAccount.id })
        .eq("creator_id", user.id).is("stripe_account", null);
      if (saveError) throw saveError;
      id = stripeAccount.id;
    }

    if (!id) return json({ error: "connect first" }, 409);
    if (action === "refresh") {
      const verified = await syncConnectAccount(id, async (ready, checked_at) => {
        const { error: saveError } = await table.update({ ready, checked_at }).eq("stripe_account", id)
          .or(`checked_at.is.null,checked_at.lte.${checked_at}`);
        if (saveError) throw saveError;
      });
      return json({ verified });
    }

    const returnUrl = SITE_COM + "/totehm?payments=return";
    const refreshUrl = SITE_COM + "/totehm?payments=refresh";
    const link = await connectApi<{ url: string }>("/v2/core/account_links", {
      body: {
        account: id,
        use_case: action === "dashboard"
          ? { type: "account_dashboard", account_dashboard: { refresh_url: refreshUrl } }
          : { type: "account_onboarding", account_onboarding: {
            configurations: ["merchant"], refresh_url: refreshUrl, return_url: returnUrl,
          } },
      },
    });
    return json({ url: link.url });
  } catch (error) {
    console.error("[creator-connect]", error instanceof Error ? error.message : "database error");
    return json({ error: "payments unavailable" }, 502);
  }
});
