# VENTE CRÉATEURS — le système de prospection des influenceurs

> État au 19/12/2026 · migrations `20261219180000_conquer_les_createurs`, `20261219190000_conquer_createurs_ecosysteme` et `20261219191500_conquer_createurs_acces_ecosysteme` et `20261219193000_conquer_createurs_sans_copy` et `20261220110000_conquer_createurs_package` appliquées · `atelier` v4 déployée.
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
- [x] `default_annual_price` = 120 (offre Coach) ; un `annual_price` par prospect le remplace.
- [ ] Confirmer la base « hors TVA » avec le fiscaliste (COM-03) ; les mots disent « du prix hors TVA ».
- [ ] Valider ou retoucher les cinq textes `creator_*`.
- [ ] Ajouter le secret `YOUTUBE_API_KEY` dans Supabase.
- [ ] Passer `TOTEHM_OUTREACH_APPROVED` à `enabled`.

## Ce qu'on vend : l'offre Coach (19/12)

Un seul abonnement annuel par créateur (`monetization_set`) : **l'accès à son écosystème, avec tout dedans** (Wah, 19/12). Le produit dit « ecosystem » (`/@nom` : « Enter N's ecosystem ») : les emails aussi. L'email mène l'influenceur à **/monetize** (une offre, trois écrans) ; ses fans entrent par **/@nom** (Inside the mind · Go to the spots · Meet them in reality · Pure access). Depuis le 20/12, emails et /monetize le vendent comme un **package** (Wah) : le TOTEHM est le processeur → Higher GPT tourne dessus pour les subscribers → les Spots en sont la sortie et restent (« Une story disparaît en 24 h. Un spot reste, passé ou à venir. ») → un abonnement. Le lien /@nom posté sur les réseaux affiche la carte du créateur (`com/api/carte.mjs`). Le détail de l'écosystème :

| Le créateur vend | Le subscriber obtient | Dans le produit |
|---|---|---|
| Le contenu secret (← Media) | Les photos et vidéos des boxes réservées aux subscribers | Box PRIVATE · SUBSCRIBERS, le média suit sa box |
| Sa stratégie | Visions, Objectives datés, Habits, Repulsions, Story | Le TOTEHM |
| L'autocoach des coachs | Le prochain pas préparé dans son ChatGPT, appuyé sur le TOTEHM du créateur | Higher GPT (`higher-gpt.ts`, abonnements = inspiration choisie) |
| Le terrain (→ Spots) | Les spots en live, en silence ou à plusieurs | Spots + Map |
| Le lien de vente | La page à mettre en bio | totehm.com/@nom |
| Le contrôle | Prix annuel, 80 %, coupure d'un accès | Monetize · Cut off |

COPY ne se vend pas (Wah, 19/12 : « bof de ouf, même la fonctionnalité en tant que telle ») ; TotehmBot, qui l'accompagnait dans l'argument, sort aussi des emails.
Chiffres d'exemple : 120 € par an, 0,08 % des abonnés (500 sur 634 000). Ce sont des hypothèses d'email, pas des prix.
« L'OnlyFans du grind » reste une phrase interne : dans un email, OnlyFans attire le contenu adulte.

## Ce que les textes ne promettent pas

Seulement ce qui existe en production. Pas de ticket pass, pas de rassemblement payant, pas d'offre de commission, pas de deuxième abonnement, pas de cercle sur sélection, pas de soirée privée, pas de visibilité sur ceux qui avancent.

## Les idées de Wah, pas encore construites

| Idée | Ce qu'il faut | Quand |
|---|---|---|
| Deux abonnements : Coach (~120 €) et Spots (~1 600 €) | Plusieurs offres par créateur, un niveau « Spots » sur boxes et spots, passage d'une offre à l'autre, TVA | Après le premier créateur payant |
| Le cercle : ~20 membres qui ont réussi, sur sélection | Demande → oui du créateur → paiement, jauge | Avec l'abonnement Spots |
| Soirées et sessions privées dans le lieu du créateur | Spot daté, jauge, adresse révélée aux membres, « je viens », vérification à l'entrée, CGU (le créateur organise), 18 ans et plus | Avec l'abonnement Spots |
| Voir qui avance | Origine des copies, partage choisi par le subscriber (règle de `tracking_summary.sql` l.88), compteur On It par Habit | Quand Wah le décide |

## Limite connue

`enrich`, `preview` et `send` demandent une session d'administrateur (`_boutique_admin`). n8n peut ajouter des prospects par le connecteur Supabase, mais pas encore déclencher l'envoi seul : il faudrait une route serveur dédiée, avec sa propre clé.
