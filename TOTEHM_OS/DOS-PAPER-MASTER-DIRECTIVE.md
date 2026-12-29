# DOS-PAPER-MASTER-DIRECTIVE — lancement du TOTEHM Paper

**Version 1 · Direction, Geeks, Financiers, Avocats, Vendeurs et Robots · validation de mise en service en attente**

**WHY** — Le Paper passe à 500 €, en 777 exemplaires, avec la prochaine mise en ligne, et ses droits sont vérifiés par les quatre domaines. Six numéros existent, dont cinq issus de sessions Stripe de test sans compte propriétaire rattaché. La vente est fermée et attend sa validation.

**HOW** — La base, les fonctions et les deux pages sont en service. Après validation, les équipes branchent les événements Stripe, envoient la confirmation à l’acheteur, répètent un achat en mode test, puis ouvrent d’un seul geste réversible. Les demandes artistiques arrivent dans une file commune.

**WHAT** — La première décision porte sur les [huit points à valider](../backend/supabase/PAPER_RELEASE.md#ce-que-le-fondateur-valide), puis sur l’ouverture de la seule vente primaire. Les demandes, la revente, les emails et Stripe Connect ont chacun leur périmètre d’activation.

## État constaté

Lecture du 26 décembre 2026 pour la vente du Paper, sans aucune écriture. Le détail et le geste d’ouverture sont dans le [mode d’emploi de la vente](../backend/supabase/PAPER_RELEASE.md).

| Contrôle en production | Résultat agrégé |
|---|---|
| `artworks` | `totehmpaper`, 30 000 centimes EUR, 777 000 au tirage, compteur de six, ventes primaire et secondaire fermées |
| `art_editions` | Six lignes en `historical_review`, numéros jusqu’à 6, un `owner_id`, aucune réservation ouverte |
| `art_transfers` | Six reprises `backfill` à zéro, aucun achat. Le registre ne conserve aucune référence Stripe directement sur ces reprises. |
| `stoner_access` | Cinq accès source `stripe` issus de sessions de test et un accès offert rattaché à un compte confirmé |
| Fonctions Edge | `higher-checkout` v49, `market-checkout` v15, `stripe-webhook` v57, `stoner-gate` v43, `stoner-personalize` v6, `artwork-checkout` v27 (vente retirée, réponse 410) |
| Stripe live | Une destination active, 5 événements sur les 13 attendus. Aucun email ne confirme l’achat. |
| Acquisition | `totehm.com/paper` fait découvrir le Paper, `higher.boutique/paper` le vend, sur téléphone comme sur ordinateur. La demande commencée, Artworks, Luxury ou Streetwear, suit jusqu’au paiement et l’acheteur y revient. |
| The Shelf | Relevé du 12 décembre : le catalogue contient deux supports Champion actifs avec photos et variantes synchronisées. La disponibilité réelle, l’autorisation des visuels et les trois supports supplémentaires restent à confirmer. |

## Éléments préparés

- **P0.** Le Paper numéroté utilise `art_editions`, `art_reservations` et `art_transfers`. `paper_status` distingue propriété et droits historiques. À l’acquisition le serveur vérifie l’email, la réservation, le prix, la devise et le règlement Stripe. Il protège le tirage et empêche les acquisitions concurrentes pour un même membre. L’interface `/paper` se teste sur mobile. Le brouillon galerie et son CTA figurent dans [le dossier Vendeurs](DOS-PAPER-GALERIES.md).
- **P1.** Les cinq vues de totehm.com préservent les commandes indépendantes et les rendus natifs. Artwork et Streetwear utilisent les mêmes demandes, décisions et devis. Le fondateur qualifie, refuse, propose un autre artiste ou budget et valide le devis dans `/conquer`. La commande privée `/os totehmize` ouvre la file depuis TotehmBot si le bureau Telegram existant est autorisé et actif. Le message contient un lien vers la file authentifiée. Le client accepte la version du devis avant Stripe. Un nouveau besoin artistique peut rester en attente pendant une suspension Paper. Les commandes historiques restent dans leurs parcours d’origine.
- **P2.** Market et My Collection préparent les nouvelles reventes. Le partage cible est de 9 % et 91 %. La configuration de l’offre secondaire reste fermée et les transactions historiques gardent leurs conditions.
- **P3.** Le traitement manuel est la base de départ. Le réseau d’artistes, la distribution et l’automatisation commerciale seront dimensionnés à partir des ventes vérifiées.

## Décisions du Président et preuves attendues

| Périmètre | Arbitrage ou preuve |
|---|---|
| Vente primaire à 500 € | Régler les [huit points à valider](../backend/supabase/PAPER_RELEASE.md#ce-que-le-fondateur-valide) : vendeur, TVA, conditions et rétractation, confirmation à l’acheteur, événements Stripe, visage Stripe, offre, répétition en mode test. [Conditions, rétractation et confirmation proposées](DOS-PAPER-CONDITIONS.md). [Checkout Stripe](https://docs.stripe.com/checkout/fulfillment?ui=full-page) · [Stripe Radar](https://docs.stripe.com/radar) · [Directive droits des consommateurs](https://eur-lex.europa.eu/eli/dir/2011/83/oj/eng) |
| Historique | Conserver les cinq numéros de test, leurs accès historiques et l’accès offert. Valider leur classification avant de retirer ou de convertir un droit historique. Un changement de statut commercial demande une preuve de règlement réel. |
| Vêtements | Approuver le fournisseur et les droits des visuels, puis relever à date stock, tailles, références et témoins pour les cinq supports. Le sélecteur n’expose que les supports vérifiés individuellement. |
| Demandes et devis | Valider les 30 %, leur assiette hors TVA et les lignes du devis. Le calcul local propose une assiette égale à la rémunération artistique. Confirmer le contrat, le délai de paiement, la responsabilité de l’encaissement et le traitement des litiges. Tester la recette interne et le paiement du devis séparément. |
| Revente | Approuver qui paie les frais, leur ventilation, la TVA, les versements vendeur, le traitement comptable et les conditions du marché. Autoriser ensuite le taux de 9 % et l’ouverture de la revente séparément. |
| Galeries | Formaliser le partage cible 50/50 et la règle d’attribution. Valider le dispositif avec les Financiers et Avocats, puis le texte, l’expéditeur et la liste exacte des destinataires. |
| Creator Economy | Le prix annuel et le partage historique 80/20 restent en service. Les validations de Stripe Connect suivent leur dossier dédié. [COM-02](COM-02-STRIPE-CONNECT.md) |

## Exécution et retour arrière

1. Vérifier la tête de `main`, les quotas Vercel, les versions Edge et les contrôles du [runbook Paper](../backend/supabase/PAPER_RELEASE.md). Photographier l’état des offres et compter les réservations en cours avant le basculement.
2. Les migrations et les fonctions sont en service, ventes fermées. Vérifier droits, historique et absence de dépassement avant d’ouvrir, et relever les versions Vercel à restaurer.
3. Recetter une vente à 500 € de bout en bout avec Stripe en test, dont paiement refusé, webhook dupliqué, concurrence, remboursement, litige et reprise mobile. Ouvrir P0 indépendamment du calendrier des demandes et devis.
4. Ouvrir seulement la vente primaire approuvée, avec [le script d’ouverture](../backend/supabase/release/paper_open_primary.sql) qui refuse tout écart, puis contrôler le premier achat. Les vérifications de P1 et P2 ont leur propre périmètre. Toute publication externe demande la version et les cibles validées.
5. En retour arrière, fermer d’abord le checkout, conserver en service le règlement des sessions déjà créées, vérifier les paiements en attente et les preuves, puis restaurer les interfaces si besoin. Appliquer le [SQL de fermeture des ventes](../backend/supabase/rollback/paper_close_sales.sql) et le [SQL de fermeture des nouvelles demandes](../backend/supabase/rollback/20261212120010_totehmization_requests.sql) selon le périmètre. Conserver les lignes de propriété, de règlement et d’accès historiques.

## Recette locale

Les résultats navigateur utilisent des comptes et des réponses de test. Les scénarios PostgreSQL locaux exécutent les contraintes et procédures réelles. La production a été lue uniquement. Les captures et journaux restent dans `~/totehm-master-directive-preuves`.

- Les tests Paper PostgreSQL passent sur les deux types de réservation concurrente, le dernier numéro, les rejeux Stripe, les droits historiques, la revente, les litiges, les remboursements et la fermeture réversible.
- Sur Chromium aux tailles d’ordinateur et de téléphone, les tests couvrent les nouvelles cinq vues, les demandes et devis Artwork, le relais Boutique opaque, le refus sans Paper, l’acquisition simulée, les replis natifs, Stoner, Market, Lisbonne et Origins.
- Les suites ciblées passent pour la confidentialité des boxes (40 contrôles SQL), Creator Economy (36 contrôles backend), le verso (23 contrôles), le Club et les 81 scénarios n8n historiques. Le lien du bureau fondateur est vérifié avec un transport Telegram simulé.
- Les suites larges `com_club_spots` et `com_composition` rencontrent deux échecs reproduits sur le code de référence, respectivement la loupe d’un spot futur devenue inactive pendant le test et l’ancien sélecteur `/higher`. Les suites ciblées détaillent les parcours validés.
- La campagne, le paiement Stripe de bout en bout avec un fournisseur réel de test et la vérification des supports physiques restent hors de la recette locale. Le connecteur Stripe disponible expose uniquement le compte live HIGHER.

## Correctif du 13 décembre · Artwork dans Space

**Statut du lot.** Préparé sur la branche `codex/directive-artwork-space`. La recette est locale et utilise des membres et demandes de test. La production reste sur `c4934b6` pour ce périmètre.

**WHY.** La décision nº 81 place la sélection de l’élément au départ dans COM. Les décisions nº 79 et 80 fixent le vocabulaire, la liberté artistique et l’intermédiation à la demande. Les décisions nº 77 et 78 distinguent l’offre Paper, les budgets minimums et les conditions commerciales encore à formaliser.

**HOW.** SELECT PS2 alterne Artwork et Streetwear sur COM. Le composant partagé reprend le papier et les commandes natives à cinq vues, sans surlignement. Le jeton opaque existant, lié au membre et valable 15 minutes, est validé à destination. Le serveur relit la propriété de l’élément. Le choix reste modifiable dans Space et HIGHER. Space Artwork n’instancie aucune galerie 3D. Une demande Artwork privée rejoint la même file que Streetwear. L’élément, l’artiste, le budget, l’éventuelle alternative et le devis restent visibles dans `/conquer`. Une nouvelle entrée de journal y garde le représentant, l’avancement de la recherche et la note du fondateur, sans exposition au membre.

**WHAT.** Les budgets sont libres dès 1 500 € pour Artwork, 500 € pour Luxury et 300 € pour Streetwear. Le Paper à 500 €, le partage galerie cible 50/50 et la commission cible de 30 % n’impliquent aucune activation de ce lot. L’assiette cible est le budget de création convenu, avec ventilation et traitement HT à formaliser. Le calcul historique du brouillon de devis reste intact jusqu’à validation distincte. La recherche initiale ne déclenche aucun frais. La réception de la demande ne déclenche aucun paiement. Les galeries de Space, Stoner, Paper et Figher Club gardent leur fonctionnement existant.

**Transmission Vendeurs préparée.** Le fondateur relève dans `/conquer` l’artiste, le représentant effectivement identifié, le budget autorisé et l’état du contact. Si une galerie représente l’artiste, elle est prioritaire. Avant tout partage, obtenir l’autorisation du membre pour le brief et une autorisation d’exécution pour le destinataire et le message exacts. Vérifier la représentation et limiter les éléments transmis à ceux approuvés. Le présent lot n’envoie rien.

**Recette.** Les scénarios `tests/browser/com_master_directive.mjs` et `tests/browser/boutique_totehmization.mjs` produisent les captures locales dans `~/totehm-previews/directive-artwork`. `tests/fn/totehmization-sql.mjs` exerce le SQL des demandes, les droits historiques et le contrôle fondateur des nouvelles notes, y compris le retour arrière. Les essais navigateur utilisent des réponses Supabase et SSO simulées. Les signatures des RPC du passage et des demandes ont été confirmées par lecture Supabase.

**Autorisation et retour arrière.** Après validation du lot, appliquer une seule fois la migration additive [recherche fondateur](../backend/supabase/migrations/20261213151322_totehmization_founder_research.sql), puis publier le commit sur `main` après vérification du quota. Vérifier le HTML des trois domaines et le flux avec un compte habilité. Restaurer les fichiers du lot précédent par un revert coordonné si nécessaire. Pour retirer l’extension de la file, exécuter le [rollback SQL](../backend/supabase/rollback/20261213151322_totehmization_founder_research.sql) après restauration de l’interface. Les demandes, devis et décisions déjà enregistrés restent en base. La commercialisation du Paper suit ses autorisations propres.
