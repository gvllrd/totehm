# Geeks · Fondations de la Totehmisation V2

**WHY** Un membre matérialise une box personnelle grâce au travail d’un artiste de son choix.

**HOW** Trois parcours partagent la sélection, la demande privée, le devis et les autorisations. Une copie préparée pour Decode reste distincte des originaux.

**WHAT** Recette locale de la branche `codex/totehmisation-v2` sur `1b53fa8`. Aucune activation financière ou publication. Le nombre de demandes successives par Paper reste à trancher.

**Suite.** Les parcours, les minimums et l’acompte en vigueur sont dans [Losange Totehmize](TOTEHMIZE-LOSANGE.md) et [totehm.space](../space/README.md). Cette fiche conserve l’historique de la V2 publiée le 15 décembre : ses montants (Paper 300 €, Luxury et Artwork 700 €) et ses parcours Space ne s’appliquent plus.

## Portée

Le dossier est prêt pour revue locale. Références de travail dans `AGENTS.md`, `LA_VISION.md`, `MARQUE.md`, les README des domaines, [les décisions 77 à 81](DOS-PAPER-MASTER-DIRECTIVE.md) et la mission V2 du Président. Le mandat V2 remplace l’indication Luxury de 500 € et le losange de quatre touches. Les signatures et contrats historiques restent lisibles. Les nouvelles signatures utilisent le préfixe annuel du serveur. Ω.TIMEKILLER est une simulation locale distincte du registre des signatures.

| Demande | Minimum artistique | Éléments propres au projet |
|---|---:|---|
| Streetwear | 300 € | Œuvre de référence, titre, curation vérifiée, taille et préférences. L’artiste valide la pièce et produit l’illustration digitale destinée à l’impression. |
| Luxury | 700 € | Titre et référence, photo distincte, marque, modèle et catégorie si connus. Collecte, réception, peinture à la main, patch et restitution. |
| Artwork | 700 € | Création originale sans référence ni objet imposé. Brief, format, dimensions, support et technique facultatifs. |

Le Paper coûte 300 € indépendamment du budget. Le membre peut préparer sa demande avant acquisition. Sur totehm.space, le brouillon reste 24 heures dans le navigateur du membre, photos comprises. Le Paper se découvre sur `totehm.com/paper`, s’achète sur higher.boutique, puis le membre revient à sa demande. La soumission relit le droit. La base verrouille le membre, exige un exemplaire confirmé et enregistre son identifiant. Le droit Stoner seul ne suffit pas. L’index existant limite le membre à une demande active, toute branche confondue. Après refus, annulation ou livraison, il peut soumettre à nouveau s’il est toujours éligible. Aucun crédit à vie n’est déduit. La perte du droit suspend les dossiers impayés selon la règle antérieure.

## Parcours et conservation

- COM conserve le Paper animé. Les quatre illustrations vectorielles provisoires déclinent le temps et le sablier. Un choix dans les cinq vues produit au départ un jeton personnel à usage unique de 15 minutes. Sans choix, la destination propose sa sélection. Le SSO conserve le mode Luxury. Les anciens liens restent lisibles.
- Les sources communes sont `tools/creation_budget.js`, `tools/creation.js` et `tools/creation.css`. Le sélecteur, la box, le nom du membre, le masque Higher et la curation viennent des composants existants. La fonction SQL `totehmization_minimum` impose les seuils en centimes aux demandes, propositions et devis. Un test compare les constantes des pages et de la base.
- `totehmization_submit_v2` relit la box du membre, sa vue, le texte, les intentions et les mini-boxes choisies. Le snapshot fixe la couleur et ne retient que les identifiants de médias vérifiés par `_box_shots`. Les fichiers liés restent dans leurs seaux d’origine. Un snapshot conserve leurs références, sans dupliquer les octets. Les coordonnées, modalités logistiques, notes, montants et devis restent privés.
- `creation-originals` reçoit les JPEG, PNG et WebP jusqu’à 12 Mio à la soumission. Référence et support ont des chemins séparés sous l’identifiant du membre. Les dimensions sont relevées au décodage dans le navigateur. Storage borne type et poids. La RPC vérifie le chemin, les métadonnées et le rôle du fichier. Le membre lit ses fichiers et l’opérateur les originaux rattachés aux demandes. Les aperçus signés durent cinq minutes. Aucun effacement de commande historique. Avant ouverture, définir la durée de conservation, la suppression des orphelins après échec et le contrôle binaire des fichiers côté serveur.
- Dans `/conquer`, contrôler l’artiste ou son représentant, privilégier la galerie vérifiée, consigner le contact et la réponse dans la recherche privée. Avant tout partage, vérifier le consentement courant et faire approuver le destinataire, les fichiers et le texte exacts. La recherche ne contacte personne. L’accord artistique documente le support retenu, les conditions et les droits de reproduction. Toute contre-proposition acceptée réinitialise le partage. Le devis accepté est figé. Les plafonds du devis historique et du prestataire restent distincts du budget proposé.
- `requested` ouvre la demande, `qualified` et `accepted` couvrent la qualification. Le journal de recherche porte `researching`, `identified`, `contacted`, `awaiting_reply` ou `closed`. L’opérateur enregistre `artist_agreed`, `alternative` ou `declined`. `quoted` attend le membre, `customer_accepted` attend le paiement. Le règlement confirmé passe à `paid`. L’atelier passe à `in_production` puis `delivered`. Le détail `fulfillment` ajoute `collection_arranged` et `received` en Luxury avant `creating`, puis `completed` et `returning` avant livraison. La note de fin consigne la pose du patch et les références des preuves. Les statuts d’annulation, suspension et revue du paiement sont conservés.
- Les actions passent par la RPC existante avec rôle, état et verrou. Les notes et le contexte commercial restent dans `totehmization_decisions`. `creation_tasks` réserve au rôle serveur une projection sans brief ni montant. [Le routeur n8n](../backend/n8n/README.md) fournit des tâches à examiner. Aucun appel de fournisseur, message ou ordre de fabrication.

## Decode

La galerie verticale est limitée au résultat de recherche HIGHER. Elle conserve le papier Higher, l’œuvre dans ses proportions originales, le titre et le crédit, la box native, le papier du membre et son lien, les réalisations, les informations de production puis Dope. Artwork montre l’original une fois. Le clic ouvre l’image puis le zoom. Les données historiques utilisent toujours `cloth_page`, `reveal_cloth`, `cloth-art`, les médias privés du propriétaire et `cloth_dope`. Les demandes nouvelles utilisent `totehmization_decode` et `creation_dope`. Un vote par compte et par demande, compteur public, aucune liste nominative nouvelle.

1. Préparer hors des originaux une copie autorisée sans métadonnées sensibles dans `creation-gallery/<public_id>/<fichier>` avec un opérateur serveur. Ne copier aucune image de référence sans preuve du droit. L’import des dérivés reste une opération interne.
2. En session opérateur, appeler `creation_exhibit(p_id,p_slot,p_file,p_rights,p_studio)` pour chaque fichier. Fournir le chemin relatif au bucket, la preuve et les crédits expressément publiables. Les emplacements possibles sont `reference`, `illustration`, `front`, `back`, `final`, `detail`, `patch` ou uniquement `original` pour Artwork. Les champs publics du studio sont `reference_artist`, `credit`, `title`, `dimensions`, `technique`, `support`, `date`. Un chemin nul retire l’emplacement. Toute modification suspend la publication.
3. Vérifier la livraison et le règlement live sans litige, le consentement de la box principale, puis les options indépendantes de crédit du membre et de mini-boxes. Le fondateur publie dans `/conquer`. Les originaux et données commerciales n’entrent jamais dans la projection. Une image absente garde son emplacement explicite. Après retrait, aucune nouvelle signature ne doit être émise. Une URL déjà signée peut rester valide cinq minutes.

## Recette reproductible

Depuis la racine, utiliser le harnais de `tests/browser/harness.mjs`, Chromium, Playwright et PGlite. Ne pas ouvrir les pages de production pour cette recette. Les domaines et transports distants sont simulés par le harnais. Les essais SQL exécutent le code des migrations sur des tables de test, dont une simulation des métadonnées Storage. Les tests Paper utilisent un PostgreSQL jetable.

```sh
python3 tools/recopier.py --check
node tests/fn/totehmization-sql.mjs
python3 tests/sql/paper_authority_concurrency.py
node tests/n8n/streetwear/offline.mjs
node tests/n8n/creation-review.mjs
mkdir -p /tmp/creation-v2
node tests/browser/boutique_paper.mjs /tmp/creation-v2
for suite in creation-v2 com_master_directive boutique_totehmization boutique_home conquer
do
  node "tests/browser/$suite.mjs" /tmp/creation-v2
done
```

Le répertoire externe `CREATION_ASSETS` accepte `timekiller.json`, `nebuleuse.webp` (repli local `nebuleuse.jpg`), `patch-timekiller.png` et `Malle indigo au sablier cosmique.png`. Sans données locales, le test utilise une identité synthétique. Le titre reste à confirmer et le crédit de référence ne vaut pas attribution de la malle. Les captures intégrales utilisent une hauteur de fenêtre agrandie. Les captures ordinaires gardent 390 × 844 et 1280 × 840.

## Historique de production

Le 15 décembre 2026, Supabase a enregistré `creation_v2` sous `20261215125140` et `creation_decode` sous `20261215125142`. Ces versions correspondent aux deux fichiers SQL de ce lot. La fonction `totehmization-checkout` est passée à la version 2. Le workflow de revue reste inactif.

## Procédure de mise en service et de repli

1. Relever le SHA de main et le schéma effectivement présent. Vérifier les migrations Paper `20261212120000`, demandes `20261212120010` et recherche `20261213151322`. Sauvegarder, contrôler les permissions existantes sur Storage et rejouer le lot en préproduction. Revalider la curation, le stock, les variantes, les photos, les droits de reproduction, les visuels définitifs et le traitement des données. Faire arbitrer les demandes successives et le périmètre commercial.
2. Garder Checkout et les entrées historiques fermés. Appliquer une seule fois les deux migrations [demandes](../backend/supabase/migrations/20261215120000_creation_v2.sql) puis [Decode](../backend/supabase/migrations/20261215121000_creation_decode.sql). Le premier script retire la soumission V1 aux membres. Prévoir une fenêtre coordonnée avec les interfaces. Recharger le schéma PostgREST et tester les rôles anonyme, membre, autre membre, fondateur et serveur avec de vrais JWT de test.
3. Vérifier les uploads, l’expiration des signatures, les refus et retraits, l’acceptation d’un devis, le retour Space et les anciennes commandes sur un projet isolé. Tester sur téléphones physiques, avec les polices réelles, les galeries et la caméra. Valider séparément le passage Stripe de test et l’adaptation des dossiers approuvés à la chaîne Printful. Aucun changement de montant prestataire.
4. Après validation de version, vérifier le quota Vercel, préparer un seul commit, publier la fonction de retour `totehmization-checkout` avec Checkout fermé et les trois sites ensemble. Contrôler les chemins de retour, les droits et les erreurs. Aucun workflow ne doit démarrer avec ce déploiement.
5. Pour une activation ultérieure distincte, importer le sous-workflow inactif, brancher un consommateur authentifié avec déduplication persistante et reprise des événements, vérifier la validation humaine et le journal. Obtenir l’autorisation propre à chaque envoi, engagement, paiement et production.
6. Si nécessaire, fermer les nouvelles demandes par [rollback V2](../backend/supabase/rollback/20261215120000_creation_v2.sql), désactiver le consommateur et Checkout, retirer les publications concernées et restaurer les interfaces compatibles. Conserver les règlements en cours, les webhooks, la propriété, les consentements et les preuves. Réouvrir uniquement après revue des droits et rétablissement explicite des permissions.
