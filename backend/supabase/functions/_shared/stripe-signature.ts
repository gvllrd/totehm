// La vérification de signature des événements Stripe (05/10/2026, sortie de stripe-webhook/index.ts le 20/12/2026).
// Deux endpoints signent : LIVE et TEST (mode test Stripe, pour les essais de la boutique).
// Une signature valide pour l'un ou l'autre ; rien d'autre ne passe.
import type Stripe from "npm:stripe@14";

export async function verifierEvenement(stripe: Stripe, raw: string, signature: string, crypto: Stripe.CryptoProvider)
  : Promise<{ event: Stripe.Event; test: boolean } | null> {
  try {
    const event = await stripe.webhooks.constructEventAsync(raw, signature, Deno.env.get("STRIPE_WEBHOOK_SECRET")!, undefined, crypto);
    return { event, test: false };
  } catch (err) {
    const secretTest = Deno.env.get("STRIPE_TEST_WEBHOOK_SECRET");
    try {
      if (!secretTest) throw err;
      const event = await stripe.webhooks.constructEventAsync(raw, signature, secretTest, undefined, crypto);
      return { event, test: true };
    } catch (_) {
      console.error("signature invalide:", err instanceof Error ? err.message : "unknown");
      return null;
    }
  }
}

// Les deux endpoints Connect (20/12/2026, sortis de creator-connect-events.ts) : événements fins, puis complets.
export function sourcesConnect(): Array<{ thin: boolean; secret?: string }> {
  return [
    { thin: true, secret: Deno.env.get("STRIPE_CONNECT_ACCOUNT_WEBHOOK_SECRET") },
    { thin: false, secret: Deno.env.get("STRIPE_CONNECT_WEBHOOK_SECRET") },
  ];
}
