# DOS-PAPER-MASTER-DIRECTIVE — lancement du TOTEHM Paper

**Version 1 · Direction, Geeks, Financiers, Avocats, Vendeurs et Robots · validation de mise en service en attente**

**WHY** — Le tarif public de référence est de 17 USD. Six numéros existent, dont cinq issus de sessions Stripe de test sans compte propriétaire rattaché. Le lot prépare une vente à 300 € et des droits vérifiables par les quatre domaines.

**HOW** — Les équipes requalifient les six numéros en place, éprouvent les paiements en bac à sable et ouvrent l’acquisition mobile après validation. Les équipes traitent les demandes artistiques dans une file commune.

**WHAT** — La première décision porte sur le tarif, les conditions, la reprise des six numéros, puis l’ouverture de la seule vente primaire. Les demandes, la revente, les emails et Stripe Connect ont chacun leur périmètre d’activation.

## État constaté

Lecture du 12 décembre 2026. La branche locale historique `codex/totehm-md` pointe vers `5e55907`. GitHub `main` et la base du chantier local sont à `7d66b2f`. La branche isolée `codex/master-directive` a repris `6270363` puis `7d66b2f`, les deux retouches Refine publiées pendant le chantier. Le HTML public de totehm.com et de figher.club est identique octet pour octet à `7d66b2f`. Les entrées publiques Boutique et Space correspondent aussi aux mêmes fichiers dans `7d66b2f`. Pour les deux projets, Vercel indique respectivement les déploiements `544463a` et `fe5f400` contenant ces mêmes fichiers.

| Contrôle en production | Résultat agrégé |
|---|---|
| `artworks`, `art_collections` | `totehmpaper`, 17 USD, 777 000 au tirage, compteur de six, commission de revente de 7 % |
| `art_editions` | Six lignes, numéros jusqu’à 6, un `owner_id`, aucune réservation ouverte |
| `art_transfers` | Six reprises `backfill` à zéro. Le registre ne conserve aucune référence Stripe directement sur ces reprises. |
| `stoner_access` | Cinq accès source `stripe` avec une référence `cs_test_` et date identique à la reprise correspondante. Zéro référence `cs_live_` et aucun compte Auth confirmé correspondant à ces cinq lignes. Un accès offert est rattaché à un compte confirmé. |
| Contrôles de migration | Les deux signatures attendues de `_figher` et `my_collection` sont présentes. Les cinq tables vérifiées ont RLS active. |
| Fonctions Edge | `artwork-checkout` v26, `market-checkout` v13, `stoner-gate` v42, `stripe-webhook` v55, `stoner-personalize` v4 |
| Acquisition mobile | `/paper` répond 404 sur le site publié. L’ancienne entrée mobile `/get_higher?paper=1` renvoie sur `/desktop?paper=1`. |
| The Shelf | Le catalogue contient deux supports Champion actifs avec photos et variantes synchronisées. La disponibilité réelle, l’autorisation des visuels et les trois supports supplémentaires restent à confirmer. |

## Éléments préparés

- **P0.** Le Paper numéroté utilise `art_editions`, `art_reservations` et `art_transfers`. `paper_status` distingue propriété et droits historiques. À l’acquisition le serveur vérifie l’email, la réservation, le prix, la devise et le règlement Stripe. Il protège le tirage et empêche les acquisitions concurrentes pour un même membre. L’interface `/paper` se teste sur mobile. Le brouillon galerie et son CTA figurent dans [le dossier Vendeurs](DOS-PAPER-GALERIES.md).
- **P1.** Les cinq vues de totehm.com préservent les commandes indépendantes et les rendus natifs. Artwork et Streetwear utilisent les mêmes demandes, décisions et devis. Le fondateur qualifie, refuse, propose un autre artiste ou budget et valide le devis dans `/conquer`. La commande privée `/os totehmize` ouvre la file depuis TotehmBot si le bureau Telegram existant est autorisé et actif. Le message contient un lien vers la file authentifiée. Le client accepte la version du devis avant Stripe. Un nouveau besoin artistique peut rester en attente pendant une suspension Paper. Les commandes historiques restent dans leurs parcours d’origine.
- **P2.** Market et My Collection préparent les nouvelles reventes. Le partage cible est de 9 % et 91 %. La configuration de l’offre secondaire reste fermée et les transactions historiques gardent leurs conditions.
- **P3.** Le traitement manuel est la base de départ. Le réseau d’artistes, la distribution et l’automatisation commerciale seront dimensionnés à partir des ventes vérifiées.

## Décisions du Président et preuves attendues

| Périmètre | Arbitrage ou preuve |
|---|---|
| Vente primaire à 300 € | Valider le prix public TTC, la TVA par cas, le droit de rétractation et sa preuve sur support durable si applicable. Confirmer le plafond de 777 000 et la règle d’un exemplaire par compte. Vérifier la clé Stripe active, les événements reçus et les restrictions Radar, puis effectuer le cycle complet en bac à sable. [Conditions proposées](DOS-PAPER-CONDITIONS.md). [Checkout Stripe](https://docs.stripe.com/checkout/fulfillment?ui=full-page) · [Stripe Radar](https://docs.stripe.com/radar) · [Directive droits des consommateurs](https://eur-lex.europa.eu/eli/dir/2011/83/oj/eng) |
| Historique | Conserver les cinq numéros de test, leurs accès historiques et l’accès offert. Valider leur classification avant de retirer ou de convertir un droit historique. Un changement de statut commercial demande une preuve de règlement réel. |
| Vêtements | Approuver le fournisseur et les droits des visuels, puis relever à date stock, tailles, références et témoins pour les cinq supports. Le sélecteur n’expose que les supports vérifiés individuellement. |
| Demandes et devis | Valider les 30 %, leur assiette hors TVA et les lignes du devis. Le calcul local propose une assiette égale à la rémunération artistique. Confirmer le contrat, le délai de paiement, la responsabilité de l’encaissement et le traitement des litiges. Tester la recette interne et le paiement du devis séparément. |
| Revente | Approuver qui paie les frais, leur ventilation, la TVA, les versements vendeur, le traitement comptable et les conditions du marché. Autoriser ensuite le taux de 9 % et l’ouverture de la revente séparément. |
| Galeries | Formaliser le partage cible 50/50 et la règle d’attribution. Valider le dispositif avec les Financiers et Avocats, puis le texte, l’expéditeur et la liste exacte des destinataires. |
| Creator Economy | Le prix annuel et le partage historique 80/20 restent en service. Les validations de Stripe Connect suivent leur dossier dédié. [COM-02](COM-02-STRIPE-CONNECT.md) |

## Exécution et retour arrière

1. Vérifier la tête de `main`, les quotas Vercel, les versions Edge et les contrôles du [runbook Paper](../backend/supabase/PAPER_RELEASE.md). Photographier l’état des offres et compter les réservations en cours avant le basculement.
2. Après validation du périmètre, appliquer les migrations additives en gardant les ventes nouvelles fermées. Vérifier droits, historique et absence de dépassement. Préparer les bundles des fonctions modifiées et les versions Vercel à restaurer.
3. Recetter une vente à 300 € de bout en bout avec Stripe en test, dont paiement refusé, webhook dupliqué, concurrence, remboursement, litige et reprise mobile. Ouvrir P0 indépendamment du calendrier des demandes et devis.
4. Activer et contrôler seulement la vente primaire approuvée. Les vérifications de P1 et P2 ont leur propre périmètre. Toute publication externe demande la version et les cibles validées.
5. En retour arrière, fermer d’abord le checkout, conserver en service le règlement des sessions déjà créées, vérifier les paiements en attente et les preuves, puis restaurer les interfaces si besoin. Appliquer le [SQL de fermeture des ventes](../backend/supabase/rollback/paper_close_sales.sql) et le [SQL de fermeture des nouvelles demandes](../backend/supabase/rollback/20261212120010_totehmization_requests.sql) selon le périmètre. Conserver les lignes de propriété, de règlement et d’accès historiques.

## Recette locale

Les résultats navigateur utilisent des comptes et des réponses de test. Les scénarios PostgreSQL locaux exécutent les contraintes et procédures réelles. La production a été lue uniquement. Les captures et journaux restent dans `~/totehm-master-directive-preuves`.

- Les tests Paper PostgreSQL passent sur les deux types de réservation concurrente, le dernier numéro, les rejeux Stripe, les droits historiques, la revente, les litiges, les remboursements et la fermeture réversible.
- Sur Chromium aux tailles d’ordinateur et de téléphone, les tests couvrent les nouvelles cinq vues, les demandes et devis Artwork, le relais Boutique opaque, le refus sans Paper, l’acquisition simulée, les replis natifs, Stoner, Market, Lisbonne et Origins.
- Les suites ciblées passent pour la confidentialité des boxes (40 contrôles SQL), Creator Economy (36 contrôles backend), le verso (23 contrôles), le Club et les 81 scénarios n8n historiques. Le lien du bureau fondateur est vérifié avec un transport Telegram simulé.
- Les suites larges `com_club_spots` et `com_composition` rencontrent deux échecs reproduits sur le code de référence, respectivement la loupe d’un spot futur devenue inactive pendant le test et l’ancien sélecteur `/higher`. Les suites ciblées détaillent les parcours validés.
- La campagne, le paiement Stripe de bout en bout avec un fournisseur réel de test et la vérification des supports physiques restent hors de la recette locale. Le connecteur Stripe disponible expose uniquement le compte live HIGHER.
