import { SITE_COM } from "./origins.ts";

export const CONNECT_PRODUCT = "creator_sub_connect";
export const CONNECT_FEE_PERCENT = 20;
export const CONNECT_API_VERSION = "2026-11-18.endive";

export function connectEnvironment() {
  const mode = Deno.env.get("CREATOR_CONNECT_EVENT_MODE");
  const keyMode = /^(?:sk|rk)_(live|test)_/.exec(Deno.env.get("STRIPE_SECRET_KEY") ?? "")?.[1];
  if (mode === keyMode && Deno.env.get("STRIPE_CONNECT_WEBHOOK_SECRET") &&
      Deno.env.get("STRIPE_CONNECT_ACCOUNT_WEBHOOK_SECRET")) return keyMode;
  return undefined;
}

export type ConnectAccount = {
  id: string;
  closed?: boolean;
  dashboard?: string;
  defaults?: { responsibilities?: { fees_collector?: string; losses_collector?: string } };
  configuration?: {
    merchant?: {
      capabilities?: {
        card_payments?: { status?: string };
        stripe_balance?: { payouts?: { status?: string } };
      };
    };
  };
};

export function paymentsVerified(account: ConnectAccount): boolean {
  const capabilities = account.configuration?.merchant?.capabilities;
  const responsibilities = account.defaults?.responsibilities;
  return !account.closed && account.dashboard === "full" &&
    responsibilities?.fees_collector === "stripe" && responsibilities?.losses_collector === "stripe" &&
    capabilities?.card_payments?.status === "active" && capabilities.stripe_balance?.payouts?.status === "active";
}

export class ConnectApiError extends Error {
  constructor(public status: number, public code?: string) {
    super(`Stripe Connect HTTP ${status}${code ? ": " + code : ""}`);
  }
}

export async function connectApi<T>(path: string, options: {
  body?: object;
  idempotencyKey?: string;
  stripeAccount?: string;
} = {}): Promise<T> {
  const key = Deno.env.get("STRIPE_SECRET_KEY");
  if (!key) throw new Error("Missing Stripe API key");
  const headers = new Headers({ Authorization: `Bearer ${key}`, "Stripe-Version": CONNECT_API_VERSION });
  if (options.idempotencyKey) headers.set("Idempotency-Key", options.idempotencyKey);
  if (options.stripeAccount) headers.set("Stripe-Account", options.stripeAccount);
  if (options.body) headers.set("Content-Type", "application/json");
  const response = await fetch("https://api.stripe.com" + path, {
    method: options.body ? "POST" : "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json();
  if (!response.ok) throw new ConnectApiError(response.status, result.error?.code);
  return result as T;
}

export async function syncConnectAccount(id: string, save: (ready: boolean, checkedAt: string) => Promise<void>) {
  const checkedAt = new Date().toISOString();
  const params = new URLSearchParams();
  params.append("include[]", "configuration.merchant");
  params.append("include[]", "defaults");
  let ready = false;
  try {
    ready = paymentsVerified(await connectApi<ConnectAccount>(
      `/v2/core/accounts/${encodeURIComponent(id)}?${params}`,
    ));
  } catch (error) {
    if (!(error instanceof ConnectApiError && error.status === 404)) throw error;
  }
  await save(ready, checkedAt);
  return ready;
}

export function creatorReturnUrls(pseudo: string, origin: string) {
  const name = encodeURIComponent(pseudo);
  if (origin === "console") {
    return { success_url: `${SITE_COM}/console?subscribed=${name}`, cancel_url: `${SITE_COM}/console` };
  }
  const url = origin === "verso" ? `${SITE_COM}/totehm?members=${name}` : `${SITE_COM}/@${name}`;
  return { success_url: url + (origin === "verso" ? "&subscribed=1" : "?subscribed=1"), cancel_url: url };
}

export function stripeAccountOptions(account: string | null) {
  return account ? { stripeAccount: account } : undefined;
}
