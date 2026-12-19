# VENTE CRÉATEURS — le système de prospection des influenceurs

> État au 19/12/2026 · migration `20261219180000_conquer_les_createurs` appliquée · `atelier` v3 déployée.
> Ce fichier est le mode d'emploi pour Wah, Claude, Codex et n8n : tout le monde lit et écrit au même endroit.

## Le principe

Un seul système de vente : celui des galeries (`outreach_*`, cockpit `/conquer`), avec un segment `creator`.
Les mots, les chiffres et les réglages vivent **en base** : on les change sans déployer.
**Une valeur manquante = pas d'envoi.** L'email ne part que si tous ses `{{champs}}` sont remplis ; sinon la ligne revient à la file avec `missing:champ` dans `last_error`.

## Les tables

| Table | Ce qu'elle garde | Qui écrit |
|---|---|---|
| `outreach_prospects` | Un créateur : `first_name`, `email`, `city`, `platform`, `channel`, `followers`, `avg_views`, `last_video`, `profile` (grind · mode · educateur), `proj_members`, `annual_price`, `status` | IA ou n8n (ajout), `atelier` (chiffres YouTube, statut) |
| `outreach_templates` | Les mots : `creator_{profil}_first`, `creator_first`, `creator_followup` | Wah (Table Editor) |
| `outreach_settings` | `creator_share` (80), `vat_rate` (23), `conversion_rate` (0.005), `default_annual_price`, `sender_footer`, `stop_url` | Wah |
| `outreach_sends` | Le grand livre des envois, en ajout seul, avec les échecs et leur motif | `atelier` |

## Le parcours

1. **Ajouter** — une IA avec le connecteur Supabase insère dans `outreach_prospects` (`segment = 'creator'`), ou un administrateur appelle `outreach_add(jsonb)`. Une adresse : l'email pro affiché publiquement par le créateur, jamais une adresse devinée ni aspirée.
2. **Enrichir** — `atelier` `{ "action": "enrich" }` lit les chiffres publics YouTube (API officielle, secret `YOUTUBE_API_KEY`) : abonnés, moyenne des 10 dernières vidéos, titre de la dernière.
3. **Essayer** — `atelier` `{ "action": "preview", "slug": "creator_grind_first" }` envoie un exemple à l'administrateur seulement.
4. **Envoyer** — `atelier` `{ "action": "send", "kind": "first" }` puis `"followup"` à J+5. Vingt au plus par appel. Coupé tant que `TOTEHM_OUTREACH_APPROVED` ≠ `enabled`.
5. **Suivre** — `outreach_sends` (ce qui est parti), `outreach_prospects.status` (contacted → followed → replied → meeting → signed), `last_error` (ce qui bloque).
6. **Désinscription** — chaque email porte `{{stop_link}}` et l'en-tête `List-Unsubscribe`. Un clic passe la ligne à `stopped` : plus aucun envoi.

La projection est calculée en SQL par `outreach_claim`, avec la formule du contrat :
`proj_net = membres × prix ÷ (1 + TVA) × part`, arrondi à la dizaine. Membres = `proj_members`, sinon `followers × conversion_rate`.

## Avant le premier envoi (Wah)

- [ ] Remplir `sender_footer` : raison sociale + adresse postale.
- [ ] Remplir `default_annual_price` (ou un `annual_price` par prospect).
- [ ] Confirmer la base « hors TVA » avec le fiscaliste (COM-03) ; les mots disent « du prix hors TVA ».
- [ ] Valider ou retoucher les cinq textes `creator_*`.
- [ ] Ajouter le secret `YOUTUBE_API_KEY` dans Supabase.
- [ ] Passer `TOTEHM_OUTREACH_APPROVED` à `enabled`.

## Ce que les textes ne promettent pas

Seulement ce qui existe en production : prix annuel, spots visibles par les subscribers, Map, couper un accès.
Pas de ticket pass, pas de rassemblement payant, pas d'offre de commission : rien de cela n'est construit.

## Limite connue

`enrich`, `preview` et `send` demandent une session d'administrateur (`_boutique_admin`). n8n peut ajouter des prospects par le connecteur Supabase, mais pas encore déclencher l'envoi seul : il faudrait une route serveur dédiée, avec sa propre clé.
