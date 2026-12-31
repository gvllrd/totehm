# club/README.md — figher.club

> L'état ACTUEL et les pièges (≤ 60 lignes). Un lot réécrit ces lignes, en place. **Règle n° 1 : les boxes sont le branding essentiel ; conserver partout leur rendu natif intégral, sans réinterprétation locale (voir `MARQUE.md`, règle n° 1).**
> **La marque : [totehm.space est la référence](../MARQUE.md#totehmspace-la-référence) (Wah, 26/12).** Le Club porte sa charte (`tools/charte.css`, `tools/matiere.css`, Jost servi depuis `assets/charte/`). Restent à lui le Radar, Grid, Refine, la box spatio-temporelle et la tuile ADD A SPOT.

**Strategic and Intentional Action, Time, Place, People** (Wah, 31/12 : « ça doit être le front du front ») : ces quatre mots sont le titre de l’arrivée, en grand, avec une idée de voyage, « Don’t stay in your place. Try other places, with a good energy. » : un autre lieu chaque jour, des gens dans le bon mood, avec des Strategic Actions qui ressemblent aux miennes. Le visiteur arrive à chaque visite sur ce front ; le membre arrive dans les **Shorts** : chaque geste ouvre un nouveau lieu. Derrière, le Radar et Grid prolongent la vue Spots de totehm.com, référence de leurs commandes. Le Club n’a que des Spots : aucune vue Vision.
**À QUOI SERT LE CLUB** (Wah, 14/11) Le Club fait se rencontrer les membres autour d’une action, d’un lieu et d’un moment. Une Habit Box représente l’habitude. Une Grind Box réunit cette Habit avec le WHY des Objectives et Visions et le combat des Repulsions. Un Spot matérialise une Grind Box dans le temps et l’espace.
Le Club présente la part autorisée de cette stratégie. À l’écran, Habit se dit Action et Grind se dit Strategic Action. L’onglet My Strategic Actions de Refine retrouve les Spots dont l’Action ressemble à la mienne.

| fichier | rôle |
|---|---|
| `index.html` | Shorts, Radar, Grid, Refine, prise d’un spot et Discover |
| `create.html` | **l'ancien moteur**, encore servi : `com/spot.html` (TotehmBot, Telegram) l'encadre par `/x/club` |
| `art-bridge.html` · `cities.json` · `video-capture.mjs` · `vendor/` | anciens liens d'œuvres → totehm.space · les villes · la caméra (de `create.html`) · hls.js |

Serveur : `club_spots`, `spot_get`, `spot_rules`, `space_habits`, `spot_create_audience`, `spot_schedule_audience`,
`spot_box_set`, `spot_sound_set`, `spot_music_set`, `spot_video_attach`, `spot_remove`, `figher_access`, `sso_epoch`. Droits : `_audience_ok`, `_spot_exact`, `_clip_readable`.

## La page (`grep -n` le repère)

| quoi | repères |
|---|---|
| les commandes | REFINE se centre en haut et SELECT se centre en bas ; téléphone couché, le libellé de SELECT passe à gauche de sa touche, devant le cadran. Le TOTEHM du membre tourne en haut à gauche et ouvre COM. START se place à droite, SHORTS en bas au centre. Sur le Radar, la molette, le doigt qui monte hors du cadran et la flèche du bas ouvrent aussi les Shorts. |
| le front (Discover) | Il accueille chaque visite sans compte (`sessionStorage.figher_discover`) ; START (`#club-disc`) le rouvre. Cinq écrans via `tools/discover.*` : les quatre mots (`.cd-quatre`) sont d’abord le titre, tous allumés, puis montent se ranger en haut quand on avance ; chacun mène à son écran. UN objet les traverse : la Terre (`TERRE`, un canvas perforé depuis `assets/earth.json`) : horizon d’une box native, éclairée par le vrai soleil du moment avec l’heure de la ville (`jour`), penchée sur un lieu et ce qui y passe, reliant une même Action. Les points sont des coordonnées, jamais un spot promis. La porte dit Connect with my TOTEHM au visiteur et Find my Spot au membre. |
| les Shorts | `SHORTS` les ouvre à l’arrivée du membre, sans étape dans l’historique : maintenant, bientôt, hier ; à moment égal, un lieu qui a son image passe devant. Le lieu d’abord (`lieuHTML`, `.dt-lieu`) : le moment, son nom, la ville, la distance, la box Habit native et GO THERE s’il a un point exact. SELECT [Info] déplie toute la fiche (`body.media-nu`, `totehm_media_nu`). **La musique s’appelle et se joue dans le spot** (Wah, 31/12 ; `AIR`) : celle du lieu, donnée par son auteur (`spot_plans.music`), ou la mienne pour chaque intention du spot ; un lien manquant se pose là ; changer de lieu l’arrête. Le lecteur est celui de la plateforme (`tools/musique.*`), et ne s’ouvre qu’au toucher. Test `club_musique.mjs`. Sans média, la Terre montre le lieu. Après le dernier, la ronde qui ajoute. La croix rend le Radar. |
| les vues | SELECT alterne Radar et Grid. ADD A SPOT a la première place dans les deux modes, une place vide en papier perforé (`tools/spot_front.*`, décalée par `--spot-haut`). |
| le Radar | La position est demandée dès la lecture de la page, visiteurs compris. Le favicon du Club à 20 px identifie les touches de localisation et marque ma position sur le Radar et le globe. Les spots reprennent leurs points lumineux aux couleurs des intentions, pleins pour un lieu exact et creux pour une ville. La touche de position permet de réessayer. L’anneau et la portée règlent le Radar. Le cadran est un écrin rond, une arête de lumière et une lueur bleue qui le suit (`draw()` écrit `--rd-x`, `--rd-y`, `--rd-r`). Un point ouvre son spot. |
| la grille | Deux colonnes sur téléphone, quatre à partir de 700 px et cinq à partir de 1 200 px. Chaque spot est en papier perforé, comme la touche d’ajout ; le Short qu’il ouvre garde le média entier (`tools/perfo.css`). |
| la lecture et le filtre | `CLUBSP` lit les trois temps par défaut avec pagination. Maintenant puis bientôt, selon la distance lorsqu’elle est connue. Le focus clavier reste dans Refine jusqu’à sa fermeture. Refine reprend le papier de My Strategic Actions et les touches noires arrondies à filet pointillé pour When, Where et Together. Les critères reprennent la forme de leur catégorie. Media utilise le papier noir perforé. Intentions réunit ses sept couleurs dans le rail. Ses tuiles défilent dans l’ordre du TOTEHM, avec leur nom, leur pilier et leur couleur. La liste se replie autour de la box choisie, qui conserve son rendu natif. Le focus clavier de la box a un fin contour pointillé (`tools/spot_capture.*`, `tools/spot_choices.css`). En visite, `club_vitrine()` rend la ville, les intentions et le temps. |
| la prise | `NSPOT` et `CAP` recopient `tools/spot_take.js` et `tools/spot_capture.*`. Média facultatif et quatre touches en losange (i, PHOTO, VIDEO, IMPORT). Le i Higher réemploie la fiche du Discover (`tools/discover_info.*`). La première touche compose l’Action navy `#333366`, son WHY bleu `#36498c` et ses Repulsions `#743169` dans un rectangle. WHEN · WHERE · ACCESS · TOGETHER · DURATION ont une surface noire arrondie et un filet blanc pointillé. ACCESS affiche Every member. Au récapitulatif, WHAT PLAYS THERE (facultatif) dit le son du lieu en un mot et donne le lien de sa musique : `spot_sound_set`, `spot_music_set` (migration `20261231110000`), lus dans les Shorts, la fiche et sur totehm.com (`tools/spot_card.*`). Une Habit privée s’ouvre aux abonnés en deux gestes. Modifier une adresse efface le point associé et les résultats antérieurs. La vidéo part chez Bunny ou dans `moments`. |
| un spot ouvert | Radar et Grid ouvrent le même flux vertical que les Shorts, avec une étape dans l’historique. Dans [Info], la box spatio-temporelle reprend PAST · NOW · FUTURE avec I WAS THERE · I AM HERE · I WILL BE HERE (`tools/spot_card.*`). Les données et le commentaire restent visibles et une loupe les agrandit. GO, SHARE, PASSES et DELETE (PASS et TAKE chez un autre membre ; sans abonnement, la feuille du pass porte [Subscribe], qui passe par le pont SSO vers `/@nom` sur totehm.com) sont des touches au format de totehm.com (`.k2r` + `.paper-key`), en vrai LOSANGE de PlayStation calé à droite, sur un disque noir translucide, touches RONDES noires à l'ombre navy, au-dessus du bloc noir, décollé de 4 px de la box Habit (`tools/spot_card.*`). Retour navigateur, Échap, la croix et le geste sur le trait referment le flux à sa vue de départ. Toutes les croix (`croixClub`, `toucheFermer`, `#cd-x`) ont l'ombre rouge-violet, la touche My position du Radar (`#rdr-here`) l'ombre bleue. |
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
- **Membre du Club = avoir un TOTEHM** (Wah, 29/12 ; serveur, `_figher().member`) : une box écrite, dans n’importe quelle vue. C’est la seule condition, et c’est gratuit. Sans TOTEHM, le Radar le dit après UNE lecture de `figher_access`. La box Habit d'un spot ou d'un membre (`_space_habit_box`, `spot_habit_context`) montre ses objectifs datés puis ses visions (`vision: true`, mini `.m-v`), comme dans le TOTEHM. FIGHER CLUB est le niveau le plus
  ouvert : il n'y a pas de PUBLIC.
- Le coin membre (`tools/totehm_name.js` + `member_corner.*`) = CONNECT WITH MY TOTEHM en bouton normal ; connecté =
  LE TOTEHM qui TOURNE (~24 s), tap vers COM. **Pas de SORTIR ici** : sortir de totehm.com sort de partout (`sso_epoch`).
- La connexion passe par `tools/otp_signin.js` (copié) : l'email en vol survit au rechargement, un seul essai à la fois.

## Écarts connus

- Le projet Vercel `club` (compte `gvllrds-projects`, comme les trois autres) est lié à `main` mais invisible du connecteur Vercel ; ses déploiements se lisent sur GitHub (`gh api repos/gvllrd/totehm/deployments`, environnement « Production – club ») : un déploiement refusé repart au push suivant (son `ignoreCommand` compare au dernier déploiement RÉUSSI). Vérifier www et l’apex par l’ETag de la page (= md5 du fichier de `main`).
- `create.html` garde l’ancien questionnaire des liens TotehmBot.

Tests : `com_club_spots.mjs`, `club_spots.mjs`, `club_discover.mjs`, `club_musique.mjs`, `club_v2.mjs`, `club_shorts.mjs`, `com_spot.mjs`, `tests/fn/club-access-sql.mjs`. Diagnostic : `__totehm_club()`.
