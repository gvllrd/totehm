# Robots — Automatisations

**Mandat.** Concevoir, tester et suivre les automatisations via GitHub, n8n, Supabase et les connecteurs autorisés.

**Sources à consulter.** Le [guide n8n](../../backend/n8n/README.md), le [README du backend](../../backend/README.md), [TOTEHM OS](../../TOTEHM_OS.md), [La vision](../../LA_VISION.md) et les tests et migrations pertinents. Travailler avec les [Geeks](geeks.md) pour les changements de produit ou de code dont dépend un workflow.

**Livrable.** Plan de changement exécutable, schéma entrées/sorties, sécurité, tests, journalisation et retour arrière. Utiliser `TOTEHM_OS/DOSSIER.md`. Déclarer explicitement ce qui est vérifié, estimé, préparé, exécuté et bloqué.

Pour chaque workflow, vérifier le déclencheur, les droits, la reprise sans doublon et la preuve du résultat selon [Signature → exécution vérifiée](../SIGNATURE_EXECUTION.md).

## Agents — trois fiches de méthode indépendantes
- [Martin Fowler](../agents/martin-fowler.md) — Architecture évolutive
- [Charity Majors](../agents/charity-majors.md) — Observabilité et incidents
- [Kelsey Hightower](../agents/kelsey-hightower.md) — Simplicité opérationnelle

**Autorité.** Pas d'envoi externe, de dépense, de changement de tarif, de publication brandée ni de modification de règle stratégique sans autorisation du fondateur portant sur la version et le périmètre exacts. La présence d'une fiche ne prouve pas qu'un bot est actif.

**COM-02.** [Dossier Stripe Connect Creator Economy](../COM-02-STRIPE-CONNECT.md). Recette Stripe isolée, état des webhooks et retour arrière avant activation.

### GEK-003 — compte-rendu aux Geeks, à la Direction et aux Vendeurs

**09/12/2026 — dossier réel en attente de décision.** Une mission Direction et un dossier Vendeurs Creator Economy v1, avec un prospect qualifié à partir de deux sources officielles et un texte intégral, sont enregistrés dans Supabase. Ils ont été déposés via le registre côté serveur pendant que les accès n8n sont désactivés. Le contenu, l’empreinte et les références opérationnelles restent dans le registre privé. Les événements 3 et 4 y attestent l’enregistrement de la mission et du dossier le 09/12 à 12:45:19 UTC. La mission historique `sales_research` est toujours en file. Le pilote compte zéro décision, zéro exécution Codex en production et zéro `sales_send`. Aucun message de prospection n'est parti.

| Étape | Preuve |
| --- | --- |
| Registre | Migrations `20261209124339` et `20261209124443` enregistrées. RLS confirmée sur les cinq tables concernées et RPC pilote inaccessible aux rôles `anon` et `authenticated`. La seconde migration retire la clé étrangère vers `auth.users` introduite par la première et conserve l’identité historique. L’autorisation relit la liaison et le rôle. Les fichiers versionnés évitent de créer cette clé lors d’une nouvelle installation. |
| Telegram | `bot-reply` v46 déployé au même endpoint à partir du bundle v45 et du diff GEK-003. Sonde opérateur privée 3773, HTTP 200, bot attendu, webhook correct, secret configuré, zéro mise à jour en attente. Un POST sans secret reçoit 403. Le bureau privé reste désactivé. Aucun compte administrateur n’est lié. |
| Passerelle et n8n | `os-gek003` v1 déployée et vérifiée fermée (HTTP 503). `os-commercial` v2 exclut les dossiers pilotes de son API historique, qui refuse un appel sans JWT (401). Le [workflow pilote](https://n8n.higher.boutique/workflow/dxwbF8zRFSxXtYdl) est validé et enregistré comme brouillon unique, version `68ef179f-d9df-42d2-8ec2-86c36d1bfb3d`. Les capacités Direction et Vendeurs restent à raccorder. |
| Codex | Appel non interactif réel sur une fixture fictive depuis le terminal, avec un tour terminé (16 870 tokens d’entrée, 75 de sortie, montant monétaire inconnu). L’accès SSH Oracle est confirmé. Aucune installation Codex ni authentification dédiée n’y a été démontrée. Le runner est préparé avec durée bornée, compte dédié et jeton de passerelle isolé. |
| Vérification locale | PostgreSQL vérifie l’idempotence, l’expiration, la révocation, la retouche, le bail périmé, l’immutabilité et la validation finale sans nouvelle tâche. Huit confirmations simultanées produisent un seul reçu et une seule tâche interne. Un arrêt après lancement empêche une deuxième exécution. Les tests Telegram et runner utilisent des transports simulés. Les suites Sales, suivi, liens REMEMBER, Creator Economy, Find a Spot, Streetwear et le webhook Stripe Connect sur fixture passent. |

L’ouverture du bureau exige l’identité exacte du fondateur, liée par le parcours TOTEHM existant, ainsi que des accès distincts pour le workflow et le runner. Les équipes prennent en charge ces accès et la validation technique. Les deux décisions Telegram, sur le dossier puis sur le rapport, appartiennent au fondateur. La recette de bout en bout reste ouverte, le périmètre reste limité à Creator Economy et Vendeurs. Consulter le [runbook et le retour arrière](../../backend/n8n/README.md#gek-003--creator-economy).

Sources · [mission et audit GEK-002](https://github.com/gvllrd/totehm/blob/d8cf66f06f7f5f2260d24665a583f4d9b3c3e9fb/TOTEHM_OS/departments/technology.md), [PR Vendeurs #60](https://github.com/gvllrd/totehm/pull/60), [tests SQL du registre](../../tests/sql/gek003_selftest.sql), [tests Telegram et runner](../../tests/fn/gek003.mjs), [Telegram Bot API](https://core.telegram.org/bots/api), [Codex non interactif](https://learn.chatgpt.com/docs/non-interactive-mode).

### Reprise Direction — 09/12/2026

La version `3003c6f7-7911-45db-b092-a3488fe5bff4` du [workflow n8n GEK-003](https://n8n.higher.boutique/workflow/dxwbF8zRFSxXtYdl) est publiée pour son seul appelant interne autorisé, le workflow Direction qui reste inactif. Les deux identifiants Bearer distincts sont associés et limités par la passerelle Supabase `os-gek003` v2. La migration `20261209131303` conserve uniquement leurs empreintes sous RLS. Les essais depuis Oracle ont vérifié le retour 200 sur la mission existante et le refus des rôles croisés (403). La tâche et le dossier restent uniques. Aucun lancement n8n ni envoi commercial n’est attesté.

Oracle contient le kit GEK-003 et les binaires vérifiés de Node 24.18.0 et Codex 0.175.0. Le timer est inactif. La version systemd d’Oracle ne prend pas en charge `LoadCredential`. Le superviseur accepte un fichier réservé à son groupe, dont il contrôle propriétaire et permissions. Une authentification Codex dédiée et autorisée reste requise. La sonde Telegram 3780 confirme le fonctionnement du webhook existant, mais aucun compte administrateur n’a encore établi la liaison au moment du contrôle. Le bureau privé reste désactivé. Les compteurs de décision, d’exécution Codex en production et de `sales_send` restent à zéro. [Accès et retour arrière](../../backend/n8n/README.md#gek-003--creator-economy)

## Mémoire H · 15 décembre 2026

[Signatures de la Totehmisation](../../MARQUE.md#signatures-de-la-totehmisation). Higher pour Streetwear et Luxury Hand-painting. TOTEHM seul sur le patch du cadre Artwork, y compris en gros plan.

Vérifier les modèles de génération et les deux médias selon le parcours. Signaler toute occurrence de Higher sur un patch Artwork. Conserver les identifiants en minuscules.
