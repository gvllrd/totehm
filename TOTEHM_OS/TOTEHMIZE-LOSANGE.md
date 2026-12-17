# Totehmize · Navigation et demandes

17 décembre 2026

Supabase a enregistré la migration du losange sous `20261216125037`. La fonction `totehmization-checkout` est en version 3.

## Parcours

La vue haute de totehm.com projette autour du Paper animé trois visuels détourés. Artwork est au-dessus, Streetwear et Luxury de part et d’autre sous le centre. La touche i TOTEHM ouvre le comparatif, explique le Paper de 300 € et donne le lien de collection. Le recto et le verso du S149 se retournent dans le même aperçu.

| Branche | Signature | Destination | Budget artistique dès | Point de départ |
|---|---|---|---:|---|
| Streetwear | Higher | `higher.boutique/streetwear` | 300 € | Element, vêtement, taille et style. Référence facultative |
| Luxury | TOTEHM | `totehm.space/luxury` | 700 € | Element, objet de marque acceptée et photo. Préférences et référence facultatives |
| Artwork | TOTEHM | `totehm.space/artwork` | 900 € | Element, format et artiste ou recherche locale. Brief, dimensions et photos facultatifs |

Le studio peut choisir l’artiste en Streetwear et Luxury. Dans les trois parcours, seule une recherche locale exige la ville et le pays. Le membre indique un nom et, si elle est connue, sa galerie, ou demande une recherche locale avec ville et pays. Les marques Luxury restent Hermès, Louis Vuitton et Gucci. La photo de l’objet et la référence Streetwear restent privées.

## Référence visuelle et interaction

La Boutique reprend `boutique/index.html` au commit `1b53fa8` du 13 décembre, en ligne le 14 décembre. La pochette ouvre sur le Higher et ses trois touches historiques. Play lance Stoner, Decode retourne le Higher et la troisième touche ouvre le tableau privé. Le premier scroll ou glissé ouvre Cloth. Le Higher remonte sans changer d’échelle. Le sélecteur natif à cinq vues, les écrans Style et Review et la signature au verso du Higher gardent leurs déplacements d’origine. Le sélecteur issu de `7d66b2f` affiche les trois premières positions actives du catalogue Streetwear partagé. Cloth accueille une référence facultative sur la touche Snap.

Sur Space, Luxury et Artwork reprennent le fond noir, la typographie et les touches en relief de la Boutique. Leur Paper TOTEHM déplie l’Element au centre. Les chevrons du losange historique de `fe83626` ouvrent Name en haut, Piece à gauche, Artist à droite et Order en bas. Le manche de 48 px, le glissé, le clavier et la molette ramènent au même Element. Les vues hors écran sont inertes. Chaque étape du formulaire mène à la suivante par Continue. Back revient à la précédente.

Un choix depuis COM passe par le code SSO et un jeton de demande à usage unique de 15 minutes. La destination vérifie la propriété et laisse le choix modifiable avec ses mini-boxes et ses médias.

## Médias et crédits

| Exemple | Média local | À confirmer pour la version publiée |
|---|---|---|
| Higher · 0.forever · Champion S149 | Recto et verso extraits de `Totehmize-V9.mp4` fourni dans l’inbox | Titre et auteur de la référence du portrait. Total de la collection, avec une seule valeur `collectionTotal` dans `tools/totehm_examples.js`. |
| TOTEHM · 0.timekiller · Louis Vuitton Monogram Trunk | Vue entière et recadrage de détail du film V9. Anastasia Vandycheva est créditée pour la référence de l’étude Timekiller. | Original haute définition de la malle et détail de la peinture. Patch TOTEHM et attribution de la réalisation. |
| TOTEHM · 0.road · On the Road | Vue entière et détail du cadre issus de V9. « On the Road » est crédité à Emmanuelle Levesque. | Original haute définition, photo de détail et patch TOTEHM. |

La fiche de galerie confirme le crédit d’« On the Road » et ses caractéristiques, huile sur toile de 36 × 36 cm. [Carré d’artistes](https://www.carredartistes.com/en-nl/paintings-abstract-oil-urban-emmanuelle-levesque-on-the-road-p-2257.htm)

Chaque média de démonstration garde ses proportions, y compris au zoom. `patchFiles` attend un fichier approuvé par branche dans `assets/totehmize/`. Une réserve navy couvre les anciens marquages Higher sur la malle et le cadre. Ses coordonnées sont communes à l’image entière, au détail et au zoom. La signature à trois noms est réservée aux collaborations confirmées. La collection affiche « Limited collection » en attendant son tirage. Les 770 000 évoqués dans le brief concernent le Paper. La migration historique du Paper fixe actuellement 777 000 exemplaires en base. Le lot conserve cette donnée et le prix du Paper.

## Routes, données et recette

- `/streetwear` et ses anciens liens de sélection convergent sur la Boutique. `/luxury`, `/luxury.html` et `?mode=luxury` sur la Boutique transmettent vers Space. Ce passage termine d’abord une éventuelle connexion Boutique, puis utilise le pont Space. Les retours des anciennes sessions Checkout restent lisibles. `space/artwork.html` sert les parcours `/artwork` et `/luxury` par réécriture locale au domaine, avec un suivi par branche.
- La migration `20261217124500_creation_choices.sql` remplace seulement la soumission V2. Elle vérifie les choix, recopie le nom du style depuis le catalogue et contrôle le propriétaire des originaux privés. Les demandes passent dans Conquer et les événements de revue dans `creation_tasks`. Le flux de génération des vêtements payés reste distinct.
- La migration `20261216114427_totehmization_diamond.sql` conserve la file V2 ainsi que les droits, journaux et consentements. Elle valide la localité, la marque Luxury et les trois minimums. Chaque nouvelle demande conserve son minimum artistique. Les anciens dossiers gardent leur règle et leurs devis. En recherche locale, l’artiste reste à renseigner dans le dossier avant tout accord ou partage.
- En préproduction, appliquer la migration après les deux migrations V2, publier la fonction de retour Checkout puis tester les trois routes ensemble. Les essais locaux ne déclenchent ni Stripe, ni notifications, ni n8n.

```sh
python3 tools/recopier.py --check
node tests/browser/boutique_pochette.mjs
node tests/fn/totehmization-sql.mjs
node tests/browser/totehm-diamond.mjs /tmp/totehm-diamond
node tests/browser/creation-v2.mjs /tmp/totehm-decode
```

Le harnais sert les pages des trois origines localement, simule Supabase et SSO, compare la pochette à `1b53fa8` et enregistre la navigation Chromium. Les captures correspondent aux fenêtres 390 × 844 et 1280 × 840. La capture Space en mouvement suit les touches et les retours du même navigateur tactile.

## Vérification et retour ciblé du 17 décembre

Chromium vérifie les parcours en 390 × 844 et 1280 × 840. En 360 × 740, les quatre demandes de test envoyées par le navigateur à PostgreSQL local couvrent Streetwear avec et sans référence, Luxury et Artwork. Vérifier la file opérateur et le signal de revue sans envoi externe. Les essais n’activent aucun paiement.

En cas de régression, restaurer le domaine concerné à son déploiement précédent et vérifier les empreintes des pages. La base conserve les demandes et les devis. Si le défaut concerne la soumission SQL, rétablir uniquement la définition et les droits de `totehmization_submit_v2` de `20261216114427_totehmization_diamond.sql` dans une migration corrective après retour des deux interfaces.
