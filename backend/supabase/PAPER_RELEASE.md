# Recette et mise en service du TOTEHM Paper

L’autorité commune lit les exemplaires dans `art_editions`. `paper_status()` utilise l’identité du SSO et rend le numéro, la propriété confirmée, les droits Stoner et expériences, le droit de Totehmisation et les accès historiques. Les Edge Functions vérifient l’autorité avant d’autoriser l’action. L’acquisition n’est confirmée qu’après lecture Stripe et règlement transactionnel par le webhook.

## État en service

La base, les fonctions et les deux pages sont en service. La vente est fermée et n’a enregistré aucun achat. Relevé du 26 décembre 2026, en lecture seule :

| Point | Constat |
|---|---|
| Ventes | `paper_primary_open` et `paper_resale_open` à faux, aucune réservation, aucun incident |
| Offre | 30 000 centimes EUR, 777 000 exemplaires, compteur et dernier numéro à 6 : le premier acheteur reçoit le numéro 7. La migration [20261230090000_paper_500.sql](migrations/20261230090000_paper_500.sql) porte l’offre à 50 000 centimes et 777 exemplaires ; les pages n’acceptent que ce prix, elle s’applique donc avec leur mise en ligne |
| Fonctions | `higher-checkout` v49 et `market-checkout` v15 créent le paiement, `stripe-webhook` v57 règle le titre |
| Destination Stripe | une seule en live, active, avec 5 événements sur les 13 attendus |
| Pages | la découverte sur `totehm.com/paper`, la vente sur `higher.boutique/paper`. La demande en cours, Artworks, Luxury ou Streetwear, suit le membre et l’acheteur y revient après le paiement |
| Confirmation | aucune : la fonction règle le titre et n’écrit pas à l’acheteur |
| Conditions | les deux pages mènent à `/stoner_terms`, écrite pour l’application, qui finit par un bloc provisoire visible |
| Interrupteur | `PAPER_STRIPE_MODE` est un secret, sa valeur ne se relit pas. Sans `live`, la fonction répond `paper_checkout_closed` et ne réserve rien |

## Ce que le fondateur valide

La vente s’ouvre quand les huit points sont réglés. Aucun n’est supposé acquis.

| | À valider | Ce qui manque | Avec qui |
|---|---|---|---|
| 1 | **Le vendeur** : nom, statut, adresse et pays | Les conditions citent TOTEHM à Lisbonne, sans nom légal, statut ni numéro. La même identité doit figurer dans Stripe, les conditions et la confirmation | Avocats |
| 2 | **La TVA** : 500 € toutes taxes comprises, régime, ventes dans les autres pays, facture | Le paiement ne calcule aucune taxe | Financiers, expert-comptable |
| 3 | **Les conditions du Paper et la rétractation** | Un texte propre au Paper : vendeur, prix, ce qu’il ouvre, remboursement, contact. Le bloc provisoire disparaît de `/stoner_terms`. La phrase d’accès immédiat peut ne plus suffire depuis [un arrêt européen de juillet 2026](../../TOTEHM_OS/DOS-PAPER-CONDITIONS.md#rétractation--la-question-à-trancher) | Avocats |
| 4 | **La confirmation envoyée à l’acheteur** | Le [texte proposé](../../TOTEHM_OS/DOS-PAPER-CONDITIONS.md#confirmation-à-lacheteur), puis son envoi, qui reste à construire | Avocats |
| 5 | **Les huit événements Stripe** | Sans eux, un remboursement ou un litige ne retire aucun droit et un paiement différé n’attribue aucun numéro | Geeks |
| 6 | **Le visage Stripe** : nom public, logo, couleurs, contact, moyens de paiement, règles Radar | La page de paiement affiche « Higher » sans logo ni email de contact | Créatifs |
| 7 | **L’offre** : 500 €, 777 exemplaires signés par wahigher, coffret numérique, un Paper par compte, sort des six premiers numéros | L’accord du fondateur | Financiers |
| 8 | **La répétition** : un achat complet avec Stripe en mode test | Une base de recette, qui n’existe pas encore : la production refuse le mode test. Le plan gratuit de Supabase s’arrête à [deux projets actifs](https://supabase.com/docs/guides/platform/billing-on-supabase), déjà pris : il faut en mettre un en pause le temps de la répétition, ou passer au plan payant | Geeks, Financiers |

La revente reste fermée et suit sa propre validation.

## Inventaire de départ

Le relevé en lecture seule du 12 décembre donne six numéros de 1 à 6, six lignes d’édition, six transferts historiques `backfill` et un compteur catalogue à six. Cinq transferts ont un accès `stripe` à la même adresse et horodaté exactement comme le transfert. Leurs cinq références Checkout sont des sessions de test Stripe distinctes. Le sixième est déjà rattaché à un compte confirmé. Son accès `grant` ne porte aucune référence Stripe. Les six numéros restent inscrits. La migration conserve les accès historiques et place les titres dans `historical_review`, sans droit de revente commerciale ni droit de demande lié au titre. Les accès par email exigent une adresse vérifiée. Le rapprochement du registre n’a trouvé aucune preuve de paiement live pour ces numéros.

La migration conserve toutes les lignes et retient le plus grand du compteur catalogue et du dernier numéro attribué. Un écart laisse une trace agrégée `paper_inventory_reconciliation` et ses numéros restent indisponibles jusqu’à ce que leurs origines soient validées. Le relevé du 12 décembre n’a pas retrouvé d’écart entre le compteur et les six éditions. Il a constaté l’écart entre six éditions et une édition déjà liée à un compte.

## Recette isolée

- Depuis la racine, `python3 tests/sql/paper_authority_concurrency.py` applique les fonctions, teste l’accès, les mutations, les litiges, les remboursements, des sessions Postgres concurrentes, l’ouverture et l’arrêt des ventes. Le test utilise un Postgres local jetable sans port réseau. Postgres refuse le compte root : dans un conteneur, `runuser -u postgres -- python3 …`.
- `npx -y deno test --allow-env --allow-net=127.0.0.1 --allow-read --no-lock --node-modules-dir=none tests/fn/paper-checkout.ts tests/fn/paper-webhook.ts` exécute la création et le règlement du paiement tels qu’ils sont en service, face à un Stripe simulé : interrupteur, prix, consentement, adresse de retour, reprise. `node tests/backend/gallery_checkout.mjs` vérifie les portes des fonctions.
- `tests/browser/com_paper_page.mjs`, `tests/browser/boutique_paper.mjs` et le scénario P de `tests/browser/space_request.mjs` jouent le parcours entier, de la demande au paiement simulé et au retour à la demande.
- Depuis la racine, `npx -y deno run tests/fn/lisbon-street-media.mjs` vérifie le verrou serveur de Lisbonne.
- Utiliser un projet Supabase de recette distinct. Régler `PAPER_STRIPE_MODE=test`, `PAPER_TEST_SUPABASE_URL` à l’URL interne correspondant à `SUPABASE_URL`, `STRIPE_PAPER_TEST_SECRET_KEY` à la clé test et utiliser la signature `STRIPE_TEST_WEBHOOK_SECRET` de la destination de recette. Les cartes et paiements de test restent dans cette recette. Le projet de production est explicitement exclu du mode Paper test.
- Tester le Checkout hébergé sur téléphone et ordinateur, le refuseur Stripe, le retour avant webhook, les événements asynchrones, la disposition d’après paiement et les cas de droit suspendu. Conserver les identifiants de recette et les captures de l’interface de test. Vérifier les autorisations Stripe de lecture des sessions, PaymentIntents, charges, remboursements et litiges.

## Ouverture

Chaque étape attend le oui du fondateur.

1. Réunir les huit points de la liste. Fermer tout ancien lien de paiement externe qui contournerait la page de vente.
2. Ajouter à la destination Stripe live les événements `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`, `refund.updated`, `charge.dispute.created`, `charge.dispute.closed` et `radar.early_fraud_warning.created`. Garder les cinq présents : `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`. La fonction `health` ne contrôle que ces cinq-là.
3. Régler le secret `PAPER_STRIPE_MODE=live`. La vente reste fermée tant que la base l’est.
4. Appliquer [l’ouverture](release/paper_open_primary.sql). Le script contrôle le prix, la devise, le tirage, le compteur, la revente et les réservations, puis change la seule case `paper_primary_open`. Au moindre écart, il s’arrête sans rien changer. Il rend l’offre lue par les pages, avec `primary_open` à vrai.
5. Suivre le premier achat : 50 000 centimes EUR encaissés dans Stripe, le numéro 7 au registre avec la version du consentement, la confirmation reçue, aucun incident.

```sql
select e.edition_no, e.paper_state, t.price_cents, t.currency, t.paper_consent_version, t.paper_consent_at
  from public.art_transfers t
  join public.art_editions e on e.id = t.edition_id
  join public.artworks a on a.id = e.artwork_id
 where a.slug = 'totehmpaper' and t.kind = 'primary'
 order by t.created_at desc limit 5;
select kind, count(*) from public.market_incidents where resolved_at is null and kind like 'paper_%' group by kind;
```

6. Pour la revente, attendre l’accord séparé des Financiers et des Avocats sur la TVA, les frais, le calcul du 9/91 et le traitement des litiges. Après autorisation, régler dans la même transaction `art_collections.royalty_bps=900` et `artworks.paper_resale_open=true` pour ce Paper. Les annonces antérieures en USD requièrent un prix EUR saisi par le vendeur.

Les œuvres du catalogue restent exposées et leur achat direct est arrêté. Les paiements d’œuvres déjà ouverts restent réglés par `art_settle`.

La version préparée du consentement est `paper-immediate-access-2026-12-12`. Le parcours affiche la phrase « I request immediate access to the digital content and acknowledge that I lose my right of withdrawal once access begins. » avant d’envoyer l’accord. Le serveur requiert la version correspondante et inscrit cette version et l’horodatage serveur de la réservation dans les métadonnées Stripe et dans le transfert immuable. La validation juridique doit confirmer le texte et les conditions du produit. Un nouveau texte prend une nouvelle version, dans la base et sur la page ensemble : si elles diffèrent, la page n’ouvre pas le paiement.

Le serveur exige une adresse vérifiée, une seule réservation active par membre et huit créations de réservation au maximum par période glissante de 24 heures. Les reprises du même Checkout ne consomment pas de réservation supplémentaire. Le signal Radar ouvre une ligne de revue. Les protections n’utilisent ni adresse IP ni appareil comme motif de blocage. Les réservations Stripe liées restent retenues tant que le paiement est en attente. L’expiration confirmée ou l’échec libère la réservation. En cas de retour réseau surprenant, vérifier Stripe avant une action manuelle.

Le litige en cours suspend les droits de cet exemplaire. Un remboursement intégral ou un litige perdu retire ces droits. Une revente suivante déjà payée par un acheteur différent reste inchangée et la réversion antérieure rejoint `market_incidents`. Pendant un remboursement ou litige de revente, les écritures d’ajustement du grand livre restent traçables. Un remboursement partiel suspend les droits concernés pendant la revue. Aucun webhook n’ordonne un remboursement Stripe.

## Arrêt des ventes

Appliquer [la fermeture réversible](rollback/paper_close_sales.sql) en cas d’incident après accord ou dans le cadre du plan d’exploitation approuvé. Cette opération ferme les nouvelles réservations et garde les titres, le prix cible, les journaux et le webhook de règlement pour les paiements déjà ouverts. Contrôler les sessions hébergées encore ouvertes dans Stripe. Les expirations manuelles s’appliquent après vérification de leur statut et selon la procédure autorisée. Garder les migrations et écritures historiques en place pendant la réconciliation. Restaurer un ancien binaire Checkout exige un nouveau lot signé, car il réactiverait les anciens termes.
