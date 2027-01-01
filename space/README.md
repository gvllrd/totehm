# space/README.md — totehm.space

> L’état ACTUEL (≤ 60 lignes), réécrit en place. **totehm.space est la Totehmisation haut de gamme : une histoire ou une vision, un artiste, une pièce que l’on découvre à la fin, et une TOTEHM Card qui la raconte en musique** (Wah, 29 et 31/12). C’est aussi [la référence de marque](../MARQUE.md#totehmspace-la-référence) des quatre plateformes (Wah, 26/12), tenue dans `tools/charte.css`. `/` ouvre `/materialize`.

| fichier | adresse | rôle |
|---|---|---|
| `materialize.html` | `/materialize`, `/artwork`, `/luxury`, `/object`, `/cards`, `/0.nom` | **tout le parcours, sur une page.** L’encadré TOTEHM, « Your Greatness in art. », une touche pour les trois modes, Discover, Decode, puis le défilement Totehmize : l’encadré monte, le T du losange se retourne, la première étape s’ouvre sous lui. `/cards` retourne l’encadré sur My TOTEHM Cards, `/0.nom` ouvre une Card |
| `tools/creation.js` · `.css` | | le questionnaire d’Artworks et de Luxury (`TOTEHM_ORDER`), recopié dans la page : les réponses vivent dans `data`, le brouillon les garde vingt-quatre heures dans le navigateur, le serveur fait foi pour les champs obligatoires et les minimums |
| `object.js` | `/object` | le questionnaire d’Object (`TOTEHM_OBJECT`), mêmes pièces et mêmes gestes |
| `totehm-card.js` · `.css` | | **la TOTEHM Card** (`TCARD`), plein écran, la même partout : grille, Discover, Decode, `/story` |
| `card.js` · `card.css` | | la plaque vue de près et la carte des Totehm Cloths décodés, communes au Studio et à higher.boutique ; `python3 tools/carte.py` les recopie dans `boutique/` (`--check` vérifie) |
| `illustrations.js` · `cities.json` | | les dessins au trait et les sept fils · 7 342 villes (Natural Earth), lues sur place : la ville ne part vers aucun service |
| `galleries.html` · `invitation.html` | `/galleries`, `/invitation` | le bureau de Wah et la page d’une galerie ou d’un salon : [l’appel d’offres](../TOTEHM_OS/GALERIES.md), prêt et éteint. Tant qu’il est fermé, ni le questionnaire ni les Cards n’en parlent |
| `story.html` | `/story?piece=road`, `timekiller` | l’histoire derrière l’œuvre, ouverte depuis les emails aux galeries : la pièce, son nom gravé, puis sa Card |
| `studio.html` · `pieces.html` | `/studio` | graver le nom d'une pièce, retrouver une pièce ; `pieces.html` est l'ancienne vitrine, conservée sans être servie |
| `social.html` · `desktop.html` | `/social`, `/desktop` | le lecteur ouvert par totehm.com `/x/space` ; la page du téléphone |
| `vercel.json` · `api/card.js` · `api/location.js` · `api/houses.mjs` | | les adresses, le spot en lien partagé, le diagnostic du pays, la lecture d’une ville pour un appel d’offres (deux bibliothèques dans `package.json`) |

## Les trois modes

| | Artworks | Luxury | Object |
|---|---|---|---|
| ce que c’est | une œuvre tirée d’une Story ou d’une Vision | une pièce que l’on possède, reprise par un artiste | un objet que l’on possède, raconté |
| on commence par | le type d’art | la marque, puis la pièce | ce que c’est |
| budget | dès 1 500 € | dès 500 € | aucun |
| qui répond | l’artiste nommé ; sinon TOTEHM cherche, et les galeries de la ville quand l’appel d’offres sera ouvert | l’artiste nommé ; sinon TOTEHM cherche, et les salons de tatouage de la ville | personne : la Card naît tout de suite |
| il faut | le TOTEHM Paper | le TOTEHM Paper | un TOTEHM ; le Paper ajoute la certification et les vidéos |

- **Huit étapes sur deux losanges** (Wah, 31/12 : « garder le même processus de totehmisation » ; `PATH`). Artworks : le type d’art, le style, la box, les goûts, l’artiste, le budget, le nom gravé, le récapitulatif. Luxury : la pièce, sa photo, le style, la box, les goûts, l’artiste et le budget, le nom, le récapitulatif. Object : l’objet, ses photos, sa Story ou sa Vision, son intention, ce qu’il est, ses lieux, son nom, sa Card. À chaque étape, une touche va de **Simple** (une question) à **Detailed** (tout ce que l’on peut préciser). Une réponse facultative se passe.
- **L’acompte est de 10 % du budget**, calculé par le serveur : 150 € au moins pour Artworks, 50 € pour Luxury. Il se lit où l’on choisit son budget, se paie à la fin, se déduit du prix final et se rend en entier si la demande finit sans devis accepté et payé. Une demande n’arrive à l’atelier qu’une fois son acompte payé.
- **C’est une collaboration, pas une commande** : la personne raconte, l’artiste interprète, la pièce est une surprise. Aucune page ne dit que des galeries ou des salons sont déjà partenaires.
- **My TOTEHM Cards** (`/cards`) : une demande en cours est une carte noire qui dit ce qu’elle attend ; une Card a la couleur de son intention. Elle se montre ou se cache, donne son lien, se certifie, se change, se retire. Une pièce livrée a sa Card depuis sa demande. Une histoire se dit à voix haute autant qu’elle s’écrit (`tools/voix.*`), et sa musique est celle de son intention (`tools/musique.*`).
- Le TOTEHM Paper se découvre sur `totehm.com/paper` (`?for=artwork`, `luxury` ou `object`), s’achète sur higher.boutique, et la demande attend le membre.
- Prix, droits, montants et remboursements viennent du serveur (`totehmization_submit_v3`, `totehmization-checkout`, `stripe-webhook`, `totehm_card_*`). Une réponse perdue se relit dans My TOTEHM Cards. Le paiement des demandes reste fermé tant que `TOTEHMIZATION_CHECKOUT_MODE` n’est pas posé.
- Les anciennes adresses `/totehmize`, `/artwork-totehmisation` et `/luxury-totehmisation` mènent aux deux modes ; un retour de paiement mène toujours à `/cards`.
- Attendent le oui de Wah en base : `20261231120000_totehmize_every_answer` (sans elle, la page marche mais la base ne garde que l’essentiel) et `20261231130000_totehm_cards` (sans elle, la grille garde les demandes et Object ne peut pas enregistrer).

## Ce qui dort ici

Les mondes 3D, le Paper, Stoner, Origins, Play Lisbon Street et Market sont servis par [higher.boutique](../boutique/README.md) : `vercel.json` y redirige, requête conservée. Leurs anciens fichiers restent dans ce dossier sans être servis par une page, avec 71 fichiers qui n’existent nulle part ailleurs (châteaux, temple, dôme, façades d’azulejos, `pieces.html`). Une modification d’un monde se fait dans `boutique/`. Les retirer demande le oui de Wah : une partie des tests joue encore ces copies.

Tests : `tests/browser/space_request.mjs` (les deux questionnaires, l’acompte, les refus, l’appel, le retour), `space_object.mjs` (Object), `space_cards.mjs` (la grille et la Card), `space_entry.mjs` (l’arrivée, Decode, Discover, les adresses), `space_materialize.mjs` (les plaques, Studio, Decode public), `space_galleries.mjs` (membre, fondateur, galerie), `tests/fn/totehmization-sql.mjs`, `totehm-cards-sql.mjs` et `totehmize-deposit.mjs` (la vraie base et l’acompte de bout en bout).
