# TOTEHM OS — Signature → exécution vérifiée

> **Principe fondateur : la signature déclenche l'exécution, elle ne termine pas le travail.** Le fondateur donne la vision et signe le WHAT exact; il ne rédige pas, ne copie pas, n'envoie pas et ne publie pas à la place des équipes. Ce document est une **spécification à implémenter et tester** : sa présence sur GitHub n'active aucun bouton, webhook, email, déploiement ni paiement.

## 1. Chaîne opérationnelle obligatoire

1. **PRÉPARER (équipes)** — Recherches MD et web pertinentes, production du livrable intégral, références, destinataires/URLs, coûts, vérifications, contre-avis et plan d'exécution. Coordination par le comité.
2. **PRÉSENTER (bureau)** — Une carte minimale `WHY → HOW → WHAT`, aperçu authentique et version exacte disponible intégralement. `WHAT` détaille **ce qui sera exécuté après la signature**, pas seulement ce qui est approuvé conceptuellement.
3. **SIGNER (fondateur)** — Un contrôle réellement connecté, authentifié et explicite enregistre `dossier_id`, `version`, empreinte du contenu, `approver_id`, action(s) autorisée(s), portée, destinataires/URL, plafond de coût, horodatage et expiration. Une conversation, un bouton décoratif, le silence ou « ça me plaît » ne sont **jamais** des autorisations exécutables.
4. **CONTRÔLER (pré-vol)** — Vérifier autorisation, version immuable, droits du connecteur, conformité du canal/pays, garde-fous de confidentialité, plafond des dépenses, état réel des outils, validité des liens et absence d'opposition ou de doublon. Toute divergence `blocked` ou `needs_reapproval` : **ne rien envoyer/publier**.
5. **EXÉCUTER (workflow/équipe)** — Mettre en file un seul ordre idempotent; l'orchestrateur route au service et à l'exécuteur connectés. Aucun geste manuel demandé au fondateur. Chaque étape écrit ses tentatives et les preuves, avec reprises bornées, contrôles d'erreur et compensation lorsque possible.
6. **VÉRIFIER (système)** — Confirmer le résultat externe (ID fournisseur, réponse API, état de déploiement, URL vérifiée, confirmation financière réellement disponible). Une acceptation d'API ne suffit pas toujours à prouver un envoi délivré ou un paiement encaissé.
7. **RESTITUER (comité)** — Rapport « exécuté / partiel / bloqué / échoué / vérifié » dans le dossier et dans le digest quotidien. Pas de pluie de notifications; alerte exceptionnelle si risque matériel, action échouée irréversible ou sécurité.

`research → draft → ready_for_review → approved → queued → preflight → executing → executed → verified`

Branches alternatives : `rejected`, `changes_requested`, `blocked`, `failed`, `needs_reapproval`, `partially_executed`. Ne jamais confondre `approved` avec `sent`, `published`, `paid` ou `verified`.

## 2. Contrat de l'ordre d'exécution

Créer un stockage privé transactionnel des dossiers, versions, approbations, étapes, journaux et résultats; utiliser des identifiants stables, un verrou contre les exécutions concurrentes et des contraintes uniques. **Ne pas stocker de clés, données privées ou listes de contacts dans un dépôt public.**

Champs minimum :
- `dossier_id`, `dossier_version`, `payload_hash`, `workflow_type`, `actions[]` avec entrées *figées*, `owner_department` et `executor`.
- `approver_id`, `approval_event_id`, `approved_at`, `expires_at`, `approved_scope`, `max_cost`, `recipient_ids` / `target_urls` selon la mission.
- `idempotency_key`, `status`, `step_statuses`, `attempt_count`, `provider_result_ids`, `evidence_urls`, `error_code`, `verified_at`.

L'événement d'approbation doit être signé/autorisé côté serveur par une identité vérifiée, non déduit d'une phrase en chat. L'exécuteur doit vérifier une transaction de changement d'état atomique et refuser un événement répété ou périmé. Revue des permissions au moment de l'exécution, pas seulement lors de la préparation.

## 3. Routage par type de dossier

| WHAT signé | Exécution attendue, après contrôles |
|---|---|
| **Prospection commerciale** | Envoyer via le fournisseur autorisé les **emails exacts** aux **destinataires exacts** approuvés; inscrire IDs et statuts; préparer les relances selon conditions et autorisations explicites. Vérifier le droit de prospection et les oppositions. |
| **Publication site / design** | Créer ou mettre à jour branche/PR, lancer tests/CI, appliquer le processus de revue, déployer sur la cible explicitement autorisée puis vérifier l'URL. Ne pas fusionner ni déployer une modification non comprise dans la signature. |
| **Juridique** | Finaliser le document approuvé, obtenir une revue juridique professionnelle si nécessaire, publier seulement la version et la juridiction autorisées; garder le document précédent et la preuve de publication. |
| **Produit / technique** | Ouvrir/mettre en œuvre le changement ciblé, tests, sécurité, environnement de validation, puis production uniquement dans le périmètre signé, avec rollback documenté. |
| **Finance / commandes** | Exécuter uniquement la transaction spécifique autorisée après vérifications financières, plafonds, double contrôle pour risques élevés et preuves du fournisseur. **Aucun paiement ou engagement financier implicite.** |

Une signature couvre les étapes *prévisibles et explicitement décrites*, pas des modifications substantielles ultérieures. Si le workflow doit changer le texte, le destinataire, le tarif, la cible de publication, le risque ou le coût, il revient pour **nouvelle signature**.

## 4. Architecture cible (pas un état déjà actif)

- **MD GitHub** : règles, expertises, définition des rôles, version du livrable et de ses critères.
- **Base privée (ex. Supabase)** : dossiers, version immuable, autorisations, file d'ordres, état, preuves, permissions et historique.
- **Orchestrateur (ex. n8n)** : reçoit l'ordre déjà autorisé, déclenche des services connectés, contrôle les étapes, journalise, relance sans doublons et fait remonter les incidents.
- **Interfaces** : bureau du fondateur avec contrôle d'approbation réellement authentifié; ChatGPT peut présenter le dossier, mais ne crée pas magiquement un événement de signature.
- **Connecteurs spécialisés** : email, GitHub/CI/CD, publication, juridique, outils de paiement et plateformes approuvées. Chaque connecteur nécessite droits minimaux et tests avant production.

## 5. Mise en service : conditions de preuve

1. Créer le contrat d'ordre, le journal des décisions et le contrôle d'approbation serveur/authentification. Le statut initial est `not_connected` tant qu'aucune preuve n'existe.
2. Construire **un pilote de bout en bout sans effet commercial réel** : brouillon → approbation authentifiée → tâche idempotente → exécution sur une cible de test → vérification → rapport. Tester rejet, double clic, changement de version, panne, opposition et annulation.
3. Après réussite, activer séparément chaque connecteur de production, avec les autorisations requises, tests de conformité et procédure de retour arrière. Aucun envoi ou déploiement réel avant ces contrôles.
4. Ajouter au digest du comité un champ **statut d'exécution et preuve** : `proposé`, `signé`, `en cours`, `vérifié`, `bloqué`. L'utilisateur ne reçoit pas les micro-événements de chaque équipe.

**Critère de réussite :** le fondateur signe une fois un WHAT exactement défini; les systèmes accomplissent les tâches autorisées sans lui déléguer le travail et lui fournissent la preuve du résultat. En cas de blocage, ils demandent uniquement la nouvelle décision nécessaire.
