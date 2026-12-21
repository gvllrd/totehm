# TERMINAL_DE_WAH.md — les tâches du terminal de Wah
> Ce qui exige sa machine (VM Oracle, n8n, `psql`, la CLI Supabase). Une commande par ligne, aucun secret ici. Faite = section retirée.
> Rien de ce fichier ne se lance sans consigne signée : supprimer des fonctions, les secrets Stripe et l'endpoint webhook demandent le « oui » de Wah.
## 1 · Supprimer les douze fonctions Edge retirées
Elles répondent 410 en production depuis le 16/11 et ont quitté le dépôt (aucun appelant). Depuis `backend/` :
    supabase functions delete totehm-bot --project-ref abujjbkbbiumxrokozph
    supabase functions delete sync-knowledge --project-ref abujjbkbbiumxrokozph
    supabase functions delete generate-embeddings --project-ref abujjbkbbiumxrokozph
    supabase functions delete upload-leaf-videos --project-ref abujjbkbbiumxrokozph
    supabase functions delete ghost-factory --project-ref abujjbkbbiumxrokozph
    supabase functions delete embed-places --project-ref abujjbkbbiumxrokozph
    supabase functions delete generate_objective --project-ref abujjbkbbiumxrokozph
    supabase functions delete autobiographiste --project-ref abujjbkbbiumxrokozph
    supabase functions delete creator-onboard --project-ref abujjbkbbiumxrokozph
    supabase functions delete creator-dashboard --project-ref abujjbkbbiumxrokozph
    supabase functions delete higher-self --project-ref abujjbkbbiumxrokozph
    supabase functions delete prospects --project-ref abujjbkbbiumxrokozph
## 2 · La VM, quand tu y passes
Vérifier que les onze clés des Code nodes et `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` du `docker-compose.yml` correspondent
au `.env`, et qu'un Code node lit `$env.SB_KEY`.
    node tests/n8n/streetwear/offline.mjs                                   (attendu : 80 succès, zéro blocage)
Dans `TOTEHM_MASTER.md` (ta machine, hors dépôt), écrire en tête : « Domaines et accès : remplacés le 21/10/2026 par LA_VISION.md, La vision ».
## 3 · Redéployer trois fonctions (la vision dans le Why + Find a Spot with ChatGPT, 05/12) — le cloud n'a pas de jeton Supabase
    cd backend && supabase functions deploy bot-reply bot-tick chatgpt-connector --project-ref abujjbkbbiumxrokozph --no-verify-jwt --use-api
## 4 · Stripe live : la clé, le compte, le webhook — sans eux, personne ne peut s'abonner à un créateur
Les fonctions Edge lisent `STRIPE_SECRET_KEY` dans les Secrets Supabase, pas dans le `.env` de la VM. Sur la VM, avec la clé live du `.env` :
    export K=<clé sk_live du .env>
    curl -s -u "$K:" https://api.stripe.com/v1/balance | grep -o '"livemode": *[a-z]*'      (attendu : true)
    supabase secrets set STRIPE_SECRET_KEY="$K" --project-ref abujjbkbbiumxrokozph
    unset K
Si le curl répond `api_key_expired` : nouvelle clé dans Stripe (Higher, live, Developers › API keys), puis le `.env` de la VM et la commande ci-dessus.
Clé : `health` répondait `api_key_expired` (401) le 06/12.
Compte HIGHER : `charges_enabled` et `payouts_enabled` à false, identité refusée (`verification_failed_keyed_identity`, mesuré le 19/12).
Dans Stripe › Settings › Business, fournir une pièce d'identité ou une preuve de présence.
Webhook : aucun endpoint live (mesuré le 19/12). Dans Stripe › Developers › Webhooks, ajouter `https://abujjbkbbiumxrokozph.supabase.co/functions/v1/stripe-webhook`
avec `checkout.session.completed` `.expired` `.async_payment_succeeded` `.async_payment_failed`, `customer.subscription.updated` `.deleted`,
`invoice.paid` `.payment_failed`, `charge.refunded` `.dispute.created` `.dispute.closed`, puis :
    supabase secrets set STRIPE_WEBHOOK_SECRET=<whsec de cet endpoint> --project-ref abujjbkbbiumxrokozph
