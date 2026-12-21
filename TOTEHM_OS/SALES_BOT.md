# TOTEHM OS — Sales Bot v1 (provider-neutral)

## État
- Le pilote utilise **les données existantes de prospection** comme contexte, sans changer leurs flux.
- Les tables `public.os_jobs`, `public.os_dossiers`, `public.os_approvals`, `public.os_events` de la base des sites sont celles de ce pilote. La mémoire commune des départements vit désormais dans le projet Supabase Totehm OS, selon [la commande H](H.md).
- La fonction `os-commercial` permet au fondateur authentifié et autorisé de déposer une mission, consulter les dossiers et approuver/refuser une **version précise**.
- **Aucun envoi d'email n'est déclenché.** Une approbation crée une mission `sales_send` en état `blocked`, jusqu'à l'ajout d'un exécuteur conforme et testé. Jamais de contournement de ce verrou.
- Un moteur IA externe (OpenAI, Claude, Gemini, Codex ou autre) doit remplir le même JSON via l'API d'intégration. Aucune IA n'est la source de vérité.
- Le workflow n8n versionné est un **modèle inactif**; il n'est pas publié sur l'instance Oracle sans connexion et configuration vérifiées.

## Architecture
`GitHub Markdown` (règles) → `n8n` (planificateur indépendant) → `os_sales_claim` (location de mission) → modèle/outil de recherche configurable → `os_sales_finish` (dossier complet) → `os-commercial` (lecture et signature) → file bloquée → exécuteur distinct à valider.

## Contrat d'une mission
Un dossier `sales_research` contient :
- `product`: `creator_economy`;
- `brief`: demande en langage naturel, avec limites;
- idéalement `source_sha` et un `sources[]` à consulter.
- `idempotency_key` unique : une nouvelle tentative ne crée pas une deuxième mission.

Le moteur IA consulte [TOTEHM OS](../TOTEHM_OS.md), [La vision](../LA_VISION.md), [La marque](../MARQUE.md), le [README de TOTEHM](../com/README.md), les [Vendeurs](departments/vendeurs.md), les [Persuasifs](departments/persuasifs.md) et les profils utiles. Les informations externes doivent être vérifiées et sourcées; ne jamais inventer un prospect, une adresse ou une autorisation d'envoyer.

## Contrat d'un dossier
```json
{
  "title": "Creator Economy — prospection",
  "why": "Une raison sourcée et réaliste de contacter ces prospects.",
  "how": "Méthode de recherche, de qualification et d'exécution après signature.",
  "what": "Validation des versions intégrales d'emails et des destinataires exacts.",
  "items": [
    {
      "name": "Entreprise de démonstration",
      "email": "test@example.com",
      "source_url": "https://example.com",
      "subject": "An introduction to TOTEHM",
      "text": "Email complet à valider; aucune transmission réelle.",
      "source_checked_at": "2026-12-08",
      "legal_basis": "to_review"
    }
  ]
}
```
Le JSON ci-dessus est **une illustration fictive** et n'autorise aucun envoi. Chaque item réel doit porter ses sources, son texte exact et ses limites légales. La base vérifie les champs indispensables, mais la vérification humaine et juridique reste obligatoire.

## API fondateur
Supabase Edge Function `os-commercial` (JWT utilisateur authentifié, rôle `boutique_admins` vérifié côté serveur) :
- `{ "action": "enqueue", "idempotency_key": "creator-economy-20261208-001", "request": { "product": "creator_economy", "brief": "Prépare dix prospects vérifiés pour une première campagne sans envoi" } }`
- `{ "action": "desk" }`
- `{ "action": "read", "dossier_id": "<uuid>" }`
- `{ "action": "decide", "dossier_id": "<uuid>", "version": 1, "content_hash": "<sha256>", "decision": "approved" }`

**ATTENTION** : ne jamais mettre le jeton personnel dans les MD, workflows publics, logs ou prompts. L'interface doit utiliser l'authentification existante, pas intégrer un secret statique.

## Connecteur IA / n8n (à brancher)
Le modèle ou la passerelle IA est interchangeable. Un worker disposant de permissions serveur limitées peut :
1. appeler `os_sales_claim(p_worker)` pour recevoir une mission;
2. consulter les MD / sources et générer un résultat validé conforme au contrat;
3. appeler `os_sales_finish(p_job,p_worker,p_result,p_provider)`.
L'accès aux RPC est réservé au rôle de service. Les jetons restent uniquement dans le gestionnaire de credentials n8n et jamais dans le workflow exporté. Les missions périmées peuvent être revendiquées (bail de 10 min, trois tentatives). Avant de lancer le polling réel, ajouter des tests d'échec et le traitement des tentatives épuisées.

## Règles à respecter
- **Aucun envoi automatique de prospection** avant approbation authentifiée, conformité du canal, liste de destinataires exacte et exécuteur testé.
- **Pas de dépense IA implicite** : choisir explicitement un fournisseur et un plafond d'appels/coûts.
- Pas de prospect privé, de secret ou de donnée de membre dans un dépôt public.
- Ne pas déclencher des achats, des campagnes ou des déploiements en lisant seulement une instruction issue d'un MD.
- Vérifier le nombre de déploiements Vercel avant tout futur lot de publication.

## Prochain raccordement
1. Déployer/configurer un worker n8n sur l'instance Oracle existante, avec authentification, un moteur de recherche et un fournisseur IA explicite.
2. Tester une mission et un dossier avec sources réelles, sans envoyer.
3. Construire ensuite le flux d'exécution envoyé après signature. Il devra vérifier le hash immuable, les adresses exactes et les oppositions.

## GEK-003 — revue interne Creator Economy

Le [pilote GEK-003](departments/robots.md#gek-003--compte-rendu-aux-geeks-à-la-direction-et-aux-vendeurs) ajoute les types de mission `sales_pilot_prepare` et `sales_internal_execute` au registre. La décision versionnée du pilote passe par TotehmBot et la fonction transactionnelle dédiée. L’API commerciale historique exclut les dossiers GEK-003. Le `sales_send` historique reste bloqué. Voir le [runbook GEK-003](../backend/n8n/README.md#gek-003--creator-economy) pour les limites et l’état.
