# club/README.md — figher.club

> L'état ACTUEL et les pièges (≤ 60 lignes). Un lot réécrit ces lignes, en place. **Règle n° 1 : les boxes sont le branding essentiel ; conserver partout leur rendu natif intégral, sans réinterprétation locale (voir `MARQUE.md`, règle n° 1).**
> **La marque : [totehm.space est la référence](../MARQUE.md#totehmspace-la-référence) (Wah, 26/12).** Le Club porte sa charte (`tools/charte.css`, `tools/matiere.css`, Jost servi depuis `assets/charte/`). Restent à lui le Radar, Grid, Refine, la box spatio-temporelle et la tuile ADD SPOTS TO GRIND.

**La sixième vue** prolonge la vue → Spots de totehm.com, référence de l’atterrissage sur ordinateur et téléphone. Le Radar remplace la Map. Grid, Refine, la localisation et la tuile d’ajout suivent les commandes de cette vue. À droite du joystick, **What we want** prolonge What I want avec les Visions de tout l’écosystème. Le Club permet de trouver les Spots autorisés des membres et de publier depuis le Radar ou Grid.
**À QUOI SERT LE CLUB** (Wah, 14/11) Le Club fait se rencontrer les membres autour d’une action, d’un lieu et d’un moment. Une Habit Box représente l’habitude. Une Grind Box réunit cette Habit avec le WHY des Objectives et Visions et le combat des Repulsions. Un Spot matérialise une Grind Box dans le temps et l’espace.
Le Club présente la part autorisée de cette stratégie. L’onglet My Grind de Refine retrouve les Spots dont la Habit ressemble à la mienne.

| fichier | rôle |
|---|---|
| `index.html` | Radar, Grid, Refine, Shorts, prise d’un spot et What we want |
| `create.html` | **l'ancien moteur**, encore servi : `com/spot.html` (TotehmBot, Telegram) l'encadre par `/x/club` |
| `art-bridge.html` · `cities.json` · `video-capture.mjs` · `vendor/` | anciens liens d'œuvres → totehm.space · les villes · la caméra (de `create.html`) · hls.js |

Serveur : `club_spots`, `spot_get`, `spot_rules`, `space_habits`, `spot_create_audience`, `spot_schedule_audience`,
`spot_box_set`, `spot_video_attach`, `spot_remove`, `club_visions`, `vision_club_set`, `club_vision_report`, `club_report_decide`, `sso_epoch`. Droits : `_audience_ok`, `_spot_exact`, `_clip_readable`, `_vision_in_club`.

## La page (`grep -n` le repère)

| quoi | repères |
|---|---|
| les commandes | REFINE se centre en haut et SELECT se centre en bas ; téléphone couché, le libellé de SELECT passe à gauche de sa touche, devant le cadran. Le TOTEHM du membre tourne en haut à gauche et ouvre COM. START se place à droite. |
| le Discover | START (`#club-disc`) ouvre les sept écrans du Club via `tools/discover.*`. Le récit présente la pratique réelle, sociale ou silencieuse. La porte affiche CONNECT au visiteur et POST A SPOT au membre, selon l’adhésion existante (`__totehm_club_discover()`). |
| les vues | Le Radar s’affiche à l’arrivée. SELECT alterne Radar et Grid. La tuile ADD SPOTS TO GRIND reprend la première place dans les deux modes (`tools/spot_front.*`). |
| le Radar | La position est demandée dès la lecture de la page, visiteurs compris. Le favicon du Club à 20 px identifie les touches de localisation et marque ma position sur le Radar et le globe. Les spots reprennent leurs points lumineux aux couleurs des intentions, pleins pour un lieu exact et creux pour une ville. La touche de position permet de réessayer. L’anneau et la portée règlent le Radar. Le cadran est un écrin rond, une arête de lumière et une lueur bleue qui le suit (`draw()` écrit `--rd-x`, `--rd-y`, `--rd-r`). Un point ouvre son spot. |
| le joystick | `VUE`, le manche et les chevrons de l’accueil de totehm.com, sous SELECT : les Spots au centre, What we want à droite. Manche, chevrons et flèches du clavier. |
| What we want | `WANTS`, lu à l’arrivée dans la vue, page par page. Une tuile = une photo perforée, sa box Vision native, le nom de son auteur. Un tap ouvre l’image entière, la suivante est dessous, et le nom mène à `/@nom`. SHARE A VISION ouvre la prise de totehm.com (`/totehm?add=vision`). L’auteur retire sa Vision du Club en deux gestes. REPORT demande une raison et cache la photo à qui signale ; l’administrateur (`boutique_admins`) trouve la tuile REPORTED · DECIDE en tête et choisit KEEP ou REMOVE. Une Vision retirée ne revient pas au Club. Aucun email ne part. |
| la grille | Deux colonnes sur téléphone, quatre à partir de 700 px et cinq à partir de 1 200 px. Les tuiles rondes gardent leur halo d’intention et ouvrent le spot. |
| la lecture et le filtre | `CLUBSP` lit les trois temps par défaut avec pagination. Maintenant puis bientôt, selon la distance lorsqu’elle est connue. Le focus clavier reste dans Refine jusqu’à sa fermeture. Refine reprend le rectangle GRINDS pour My Grind et les touches noires arrondies à filet pointillé pour When, Where et Together. Les critères reprennent la forme de leur catégorie. Media utilise le papier noir perforé. Intentions réunit ses sept couleurs dans le rail. Ses tuiles défilent dans l’ordre du TOTEHM, avec leur nom, leur pilier et leur couleur. La liste se replie autour de la box choisie, qui conserve son rendu natif. Le focus clavier de la box a un fin contour pointillé (`tools/spot_capture.*`, `tools/spot_choices.css`). En visite, `club_vitrine()` rend la ville, les intentions et le temps. |
| la prise | `NSPOT` et `CAP` recopient `tools/spot_take.js` et `tools/spot_capture.*`. Média facultatif et quatre touches en losange (i, PHOTO, VIDEO, IMPORT). Le i Higher réemploie la fiche du Discover (`tools/discover_info.*`). GRINDS compose la Habit navy `#333366`, son WHY bleu `#36498c` et ses Repulsions `#743169` dans une touche rectangulaire. WHEN · WHERE · ACCESS · TOGETHER · DURATION ont une surface noire arrondie et un filet blanc pointillé. ACCESS affiche Every member. Une Habit privée s’ouvre aux abonnés en deux gestes. Modifier une adresse efface le point associé et les résultats antérieurs. La vidéo part chez Bunny ou dans `moments`. |
| un spot ouvert | Radar et Grid ouvrent le même flux vertical. La box spatio-temporelle reprend PAST · NOW · FUTURE avec I WAS THERE · I AM HERE · I WILL BE HERE (`tools/spot_card.*`). Les données et le commentaire restent visibles et une loupe les agrandit. GO, SHARE, PASSES et DELETE (PASS et TAKE chez un autre membre ; sans abonnement, la feuille du pass porte [Subscribe], qui passe par le pont SSO vers `/@nom` sur totehm.com) sont des touches au format de totehm.com (`.k2r` + `.paper-key`), en vrai LOSANGE de PlayStation calé à droite, sur un disque noir translucide, touches RONDES noires à l'ombre navy, au-dessus du bloc noir, décollé de 4 px de la box Habit (`tools/spot_card.*`). Une touche SELECT [Info] en haut au centre (`SELECT_INFO`) bascule le média seul ⇄ toutes les infos (`body.media-nu`, `totehm_media_nu`, comme totehm.com). Retour navigateur, Échap, la croix et le geste sur le trait referment le flux à sa vue de départ. Toutes les croix (`croixClub`, `toucheFermer`, `#cd-x`) ont l'ombre rouge-violet, la touche My position du Radar (`#rdr-here`) l'ombre bleue. |
| la vidéo | `const BUNNY=` (HLS signé au moment de jouer) · `urlMoments()` (seau `moments`, URL signée d'une heure) |

## Les règles

- **La parenté** (Wah), le cœur du Club : une Habit choisie au filtre ouvre les spots dont la Habit lui RESSEMBLE —
  `akin` part au serveur (`_habit_kin` : radicaux, trigrammes, intentions, pilier ; zéro centime ; depuis le 24/11 un mot commun suffit — 0.35 au moins — et des intentions communes SEULES ne suffisent plus — 0.29 au plus, seuil 0.30), les plus proches
  d'abord, et chaque spot DIT pourquoi (`kin.why`). `[exactly this one]` renvoie le filtre EXACT (`habit`). Le filtre
  garde TOUTES mes Habits, privées comprises : il cherche chez les autres, seule la PRISE a un plafond.
- **Le lieu** : un point est un POINT. Ma position, ou une ADRESSE lue par Nominatim — UNE requête par geste, jamais
  une par lettre, réponses gardées. La VILLE se déduit toujours de `cities.json`, jamais du géocodeur : c'est le
  vocabulaire de la carte et du filtre `city`.
- **WHEN décide de WHERE** : `now` impose `here` et ne montre aucune date ; `later` déplie la date et l'heure.
- Ce qui vient du TOTEHM reste tel quel (Habit Box, mini-boxes OBJECTIVES / REPULSIONS). Un spot montre SA box et ses
  sous-box, jamais les médias de la box : un média prend le niveau de SA box, et c'est l'abonnement qui l'ouvre.
- Membre du Club = une habit + un objectif DATÉ (l'échelle, 30/11 ; serveur, `_figher`) : un point de rencontre, pas le grind. La box Habit d'un spot ou d'un membre (`_space_habit_box`, `spot_habit_context`) montre ses objectifs datés puis ses visions (`vision: true`, mini `.m-v`), comme dans le TOTEHM. FIGHER CLUB est le niveau le plus
  ouvert : il n'y a pas de PUBLIC.
- **Une Vision au Club est le choix de son auteur**, Vision par Vision (`objectives.club_at`), jamais coché d’avance. Le Club montre sa phrase, ses intentions et ses médias, jamais ses objectifs ni le reste du TOTEHM : l’abonnement garde sa valeur. Privée ou datée, elle quitte le Club d’elle-même. Ne pas utiliser pour cela le niveau `figher` de `box_audience_set` : il ouvrirait tout le TOTEHM.
- Le coin membre (`tools/totehm_name.js` + `member_corner.*`) = CONNECT WITH MY TOTEHM en bouton normal ; connecté =
  LE TOTEHM qui TOURNE (~24 s), tap vers COM. **Pas de SORTIR ici** : sortir de totehm.com sort de partout (`sso_epoch`).
- La connexion passe par `tools/otp_signin.js` (copié) : l'email en vol survit au rechargement, un seul essai à la fois.

## Écarts connus

- Le projet Vercel `club` (compte `gvllrds-projects`, comme les trois autres) est lié à `main` mais invisible du connecteur Vercel ; ses déploiements se lisent sur GitHub (`gh api repos/gvllrd/totehm/deployments`, environnement « Production – club ») : un déploiement refusé repart au push suivant (son `ignoreCommand` compare au dernier déploiement RÉUSSI). Vérifier www et l’apex par l’ETag de la page (= md5 du fichier de `main`).
- `create.html` garde l’ancien questionnaire des liens TotehmBot.

Tests : `com_club_spots.mjs`, `club_spots.mjs`, `club_discover.mjs`, `club_v2.mjs`, `com_spot.mjs`, `club_visions.mjs`, `com_club_visions.mjs`, `tests/fn/club-visions-sql.mjs`. Diagnostic : `__totehm_club()`.
