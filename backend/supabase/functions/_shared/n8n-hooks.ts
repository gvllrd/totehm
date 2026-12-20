// Les appels des fonctions vers n8n (20/12/2026).
// Le workflow A lance la génération d'une pièce Streetwear payée (stripe-webhook).
// 22/10 : le brouillon sécurisé de B authentifie son appelant (`serviceAuth` → `streetwear_service_ready`).
// La clé de service part en en-tête, jamais dans le corps ni dans l'URL.
const N8N_GENERATE = "https://n8n.higher.boutique/webhook/streetwear-generate";

export function n8nGenerate(clothId: unknown): Promise<Response> {
  return fetch(N8N_GENERATE, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      apikey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    },
    body: JSON.stringify({ cloth_id: clothId }),
  });
}
