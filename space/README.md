# space/README.md — totehm.space

> L’état ACTUEL (≤ 60 lignes), réécrit en place. **totehm.space est la Totehmisation haut de gamme : une histoire ou une vision, un artiste, une pièce que l’on découvre à la fin** (Wah, 29/12). C’est aussi [la référence de marque](../MARQUE.md#totehmspace-la-référence) des quatre plateformes (Wah, 26/12), tenue dans `tools/charte.css`. `/` ouvre `/materialize`.

| fichier | adresse | rôle |
|---|---|---|
| `materialize.html` | `/materialize` | l’arrivée : l’encadré TOTEHM, « Your Greatness in art. », Artwork · Luxury, qui mènent chacune à leur branche, et Discover. Discover part de deux pièces finies, 0.road et 0.timekiller : on touche la pièce, puis sa plaque, et sa TOTEHM Card se projette ; elle se dit « Example ». Decode retourne l’encadré et cherche une Card ; `published()` n’y montre que ce qui est publié. My requests suit les demandes : l’acompte, le devis, les réponses |
| `totehmize.html` | `/artwork-totehmisation`, `/luxury-totehmisation` | **la demande en un losange** : un budget, une Story ou une Vision, une photo de l’objet (Luxury) ou d’un souvenir (Artwork, facultative), une photo du style que l’on aime, puis Totehmize. Une seule chose à la fois. L’artiste se nomme si l’on veut, sinon TOTEHM le cherche : en galerie pour Artwork, chez les customizers pour Luxury. Le nom gravé vient des premiers mots de la box. Une box peut s’écrire sur place : elle rejoint le TOTEHM, privée, à l’envoi. Le brouillon reste dans le navigateur |
| `card.js` · `card.css` | | la TOTEHM Card et le geste, communs à la recherche, au Discover, au Studio et à higher.boutique, dont elle affiche aussi les Totehm Cloths décodés (`cloth27`) ; `python3 tools/carte.py` les recopie dans `boutique/` (`--check` vérifie) |
| `studio.html` · `pieces.html` | `/studio` | graver le nom d'une pièce, retrouver une pièce ; `pieces.html` est l'ancienne vitrine à trois tuiles, conservée sans être servie |
| `galleries.html` · `invitation.html` | `/galleries`, `/invitation` | le bureau de Wah pour les lettres aux galeries, et la page qu'une galerie ouvre depuis la sienne pour accepter ou contre-proposer : prêts et éteints, voir [Galeries](../TOTEHM_OS/GALERIES.md). Tant que le mode est `off`, My requests n'en montre rien |
| `story.html` | `/story?piece=road`, `timekiller` | L’histoire derrière l’œuvre, ouverte depuis les emails aux galeries : on touche la toile ou le sac peint, puis le nom gravé, et sa TOTEHM Card se projette depuis le rectangle de la plaque. Visuels et box tirés de la maquette Materialize V25 (`assets/story/`). |
| `social.html` · `desktop.html` | `/social`, `/desktop` | le lecteur ouvert par totehm.com `/x/space` ; la page du téléphone |
| `vercel.json` · `api/card.js` · `api/location.js` | | les adresses, la Card en lien partagé, le diagnostic du pays |

## Les deux branches

| | Artwork | Luxury |
|---|---|---|
| ce que c’est | le monde de l’art et le luxe : une peinture tirée d’un élément du TOTEHM | une pièce que l’on possède, reprise par un artiste de la customisation |
| budget | dès 1 500 € | dès 500 € |
| artiste | cherché en galerie | cherché chez les customizers |

- **L’acompte est de 10 % du budget**, calculé par le serveur : 150 € au moins pour Artwork, 50 € pour Luxury. Il se déduit du prix final et se rend en entier si la demande finit sans devis accepté et payé. Une demande n’arrive à l’atelier qu’une fois son acompte payé. Le budget fixe les moyens : plus il est haut, plus l’artiste recherché peut être coté.
- **C’est une collaboration, pas une commande** : la personne apporte l’histoire ou la vision, l’artiste l’interprète, la pièce est une surprise. Aucune page ne dit que des artistes de galerie sont déjà partenaires : la recherche se fait à la demande.
- Le TOTEHM Paper est nécessaire pour envoyer. Il se découvre sur `totehm.com/paper`, s’achète sur higher.boutique, et la demande attend le membre.
- Prix, droits, montants et remboursements viennent du serveur (`totehmization_submit_v3`, `totehmization-checkout`, `stripe-webhook`). Une réponse perdue se relit dans My requests. Le paiement des demandes reste fermé tant que `TOTEHMIZATION_CHECKOUT_MODE` n’est pas posé.
- Les anciennes adresses `/artwork`, `/luxury` et `/totehmize` mènent aux deux branches ; un retour de paiement mène toujours à My requests.

## Ce qui dort ici

Les mondes 3D, le Paper, Stoner, Origins, Play Lisbon Street et Market sont servis par [higher.boutique](../boutique/README.md) : `vercel.json` y redirige, requête conservée. Leurs anciens fichiers restent dans ce dossier sans être servis par une page, avec 71 fichiers qui n’existent nulle part ailleurs (châteaux, temple, dôme, façades d’azulejos, `pieces.html`). Une modification d’un monde se fait dans `boutique/`. Les retirer demande le oui de Wah : une partie des tests joue encore ces copies.

Tests : `tests/browser/space_request.mjs` (le losange des deux branches, l’acompte, les refus, le retour), `space_entry.mjs` (l’arrivée, Decode, Discover, les anciennes adresses), `space_materialize.mjs` (les plaques, Studio, Decode public), `space_galleries.mjs` (membre, fondateur, galerie), `tests/fn/totehmization-sql.mjs` et `totehmize-deposit.mjs` (la vraie base et l’acompte de bout en bout).
