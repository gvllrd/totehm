# Totehmize · Navigation et demandes

Les parcours d’une demande artistique, du choix de la branche au devis. Ce que fait chaque écran de Space est dans [son README](../space/README.md).

## Parcours

La vue du bas de totehm.com liste les accès du TOTEHM Paper : Higher boutique, TOTEHM Luxury et TOTEHM Artworks y mènent chacun à leur site, où le membre choisit sa box. Le comparatif, le Paper de 500 € et la collection se lisent sur `totehm.com/paper` et sur les sites de destination.

| Branche | Signature | Destination | Budget artistique dès | Point de départ |
|---|---|---|---:|---|
| Streetwear | Higher | `higher.boutique/streetwear` | 300 € | Une box de My Strategic Actions, la vie de tous les jours ; vêtement, taille et style puis signature |
| Luxury | TOTEHM | `totehm.space/luxury` | 500 € | La maison et la pièce, puis sa photo |
| Artwork | TOTEHM | `totehm.space/artwork` | 1 500 € | Le type d’art |

Higher confie le choix de l’artiste au studio. Le membre passe du style à la signature. Le récapitulatif annonce le prix de départ du devis et le dossier V2 utilise le minimum de 300 €. La touche Totehmize lance la création. Sur Space, le membre nomme un artiste ou laisse TOTEHM chercher, en galerie pour Artwork, chez les tatoueurs pour Luxury ; [l’appel d’offres](GALERIES.md) qui transmet la demande à toute la ville est écrit et éteint. La photo de l’objet reste privée.

## Référence visuelle et interaction

La Boutique reprend `boutique/index.html` au commit `1b53fa8` du 13 décembre, en ligne le 14 décembre. La pochette ouvre sur le Higher et ses trois touches historiques. Play lance Stoner, Decode retourne le Higher et la troisième touche ouvre le tableau privé. Le premier scroll ou glissé ouvre Cloth. Le Higher remonte sans changer d’échelle. Le sélecteur natif à cinq vues, les écrans Style et Review et la signature au verso du Higher gardent leurs déplacements d’origine. Le sélecteur issu de `7d66b2f` affiche les trois premières positions actives du catalogue Streetwear partagé.

Sur Space, chaque branche est **deux losanges et huit étapes** (Wah, 31/12 : l’ancien parcours, chaque étape simplifiable) : le premier décrit la pièce, le second lui trouve un artiste, un budget et un nom. À chaque étape, Simple ne pose qu’une question, Detailed ouvre tout le reste ; passer de l’un à l’autre ne perd rien. L’encadré monte, le T se retourne et mène de losange en losange jusqu’au récapitulatif. L’acompte de 10 % se paie à la fin, se déduit du prix final et revient en entier en cas de refus. Une Vision ou une Story conviennent aux deux branches ; une box d’Action est renvoyée vers le streetwear de higher.boutique. Une box peut s’écrire dans le parcours, ou se dire à voix haute dans totehm.com. totehm.com et higher.boutique proposent encore les trois branches pour chaque box.

Un choix depuis COM passe par le code SSO et un jeton de demande à usage unique de 15 minutes. La destination vérifie la propriété et laisse le choix modifiable avec ses mini-boxes et ses médias.

## Médias et crédits

| Exemple | Média local | À confirmer pour la version publiée |
|---|---|---|
| Higher · 0.forever · Champion S149 | Recto et verso extraits de `Totehmize-V9.mp4` fourni dans l’inbox | Titre et auteur de la référence du portrait. Total de la collection, avec une seule valeur `collectionTotal` dans `tools/totehm_examples.js`. |
| TOTEHM · 0.timekiller · Louis Vuitton Monogram Trunk | Vue entière et recadrage de détail du film V9. Anastasia Vandycheva est créditée pour la référence de l’étude Timekiller. | Original haute définition de la malle et détail de la peinture. Patch TOTEHM et attribution de la réalisation. |
| TOTEHM · 0.road · On the Road | Vue entière et détail du cadre issus de V9. « On the Road » est crédité à Emmanuelle Levesque. | Original haute définition, photo de détail et patch TOTEHM. |

La fiche de galerie confirme le crédit d’« On the Road » et ses caractéristiques, huile sur toile de 36 × 36 cm. [Carré d’artistes](https://www.carredartistes.com/en-nl/paintings-abstract-oil-urban-emmanuelle-levesque-on-the-road-p-2257.htm)

Chaque média de démonstration garde ses proportions, y compris au zoom. `patchFiles` attend un fichier approuvé par branche dans `assets/totehmize/`. Sur Space, le nom de la création apparaît en texte sur la réserve navy en attendant la photographie de la plaque. Ses coordonnées sont communes à l’image entière, au détail et au zoom. La signature à trois noms est réservée aux collaborations confirmées. La collection affiche « Limited collection » en attendant son tirage. Le tirage et le prix du Paper sont dans [son mode d’emploi](../backend/supabase/PAPER_RELEASE.md).

## Routes, données et recette

- `/streetwear` et ses anciens liens de sélection convergent sur la Boutique. `/luxury`, `/luxury.html` et `?mode=luxury` sur la Boutique transmettent vers Space. Ce passage termine d’abord une éventuelle connexion Boutique, puis utilise le pont Space. Les retours des anciennes sessions Checkout restent lisibles. `space/materialize.html` sert l’arrivée, `/artwork`, `/luxury` et le suivi (`/cards`) ; `/totehmize`, `/artwork-totehmisation` et `/luxury-totehmisation` y mènent.
- Le dispatch n8n V2 qualifie et oriente les dossiers automatiquement. Voir [Demandes artistiques V2](../backend/n8n/README.md#demandes-artistiques-v2).
- La migration `20261217124500_creation_choices.sql` remplace seulement la soumission V2. Elle vérifie les choix, recopie le nom du style depuis le catalogue et contrôle le propriétaire des originaux privés. Les demandes passent dans Conquer et les événements de revue dans `creation_tasks`. Le flux de génération des vêtements payés reste distinct.
- La migration `20261216114427_totehmization_diamond.sql` conserve la file V2 ainsi que les droits, journaux et consentements. Elle valide la localité, la marque Luxury et les trois minimums. Chaque nouvelle demande conserve son minimum artistique. Les anciens dossiers gardent leur règle et leurs devis. En recherche locale, l’artiste reste à renseigner dans le dossier avant tout accord ou partage.
- La migration `20261230100000_totehmize_deposit.sql` ouvre `totehmization_submit_v3` pour Space : une box, un budget, un ou deux originaux, et l’acompte de 10 % réglé par `totehmization-checkout` puis confirmé par `stripe-webhook`. `totehmization_submit_v2` ne sert plus que le Streetwear. Elle est appliquée, avec les deux fonctions. `20261231120000_totehmize_every_answer.sql` lui ajoute toutes les réponses des huit étapes ; elle attend le oui de Wah et la page fonctionne sans elle. Le paiement reste fermé tant que le secret `TOTEHMIZATION_CHECKOUT_MODE` ne vaut pas `live`.
- En préproduction, appliquer la migration après les deux migrations V2, publier la fonction de retour Checkout puis tester les trois routes ensemble. Les essais locaux ne déclenchent ni Stripe, ni notifications, ni n8n.

```sh
python3 tools/recopier.py --check
node tests/browser/boutique_pochette.mjs
node tests/fn/totehmization-sql.mjs
node tests/browser/totehm-diamond.mjs /tmp/totehm-diamond
node tests/browser/space_request.mjs /tmp/totehm-space
node tests/browser/creation-v2.mjs /tmp/totehm-decode
```

Le harnais sert les pages des trois origines localement, simule Supabase et SSO, compare la pochette à `1b53fa8` et enregistre la navigation Chromium. Les captures correspondent aux fenêtres 390 × 844 et 1280 × 840. `space_request.mjs` parcourt Space en 320, 375, 390, 430, 768 et 1366 px.

## Vérifier et revenir en arrière

Chromium vérifie les parcours en 390 × 844 et 1280 × 840. En 360 × 740, les quatre demandes de test envoyées par le navigateur à PostgreSQL local couvrent deux styles Streetwear sans référence, Luxury et Artwork. Vérifier la file opérateur et le signal de revue sans envoi externe. Les essais n’activent aucun paiement.

En cas de régression, restaurer le domaine concerné à son déploiement précédent et vérifier les empreintes des pages. La base conserve les demandes et les devis. Si le défaut concerne la soumission SQL, rétablir uniquement la définition et les droits de `totehmization_submit_v2` de `20261216114427_totehmization_diamond.sql` dans une migration corrective après retour des deux interfaces.
