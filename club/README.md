# club/README.md — figher.club

> L'état ACTUEL et les pièges (≤ 60 lignes). Un lot réécrit ces lignes, en place. **Règle n° 1 : les boxes sont le branding essentiel ; conserver partout leur rendu natif intégral, sans réinterprétation locale (voir `MARQUE.md`, règle n° 1).**

**La sixième vue** : le prolongement de la vue → Spots de totehm.com. Deux choses — TROUVER les spots visibles autour
de soi, en PUBLIER un sans passer par com. Un spot = une Habit du TOTEHM devenue une action dans un temps et un lieu
précis (I WILL BE HERE · I AM HERE · I WAS THERE).
**À QUOI SERT LE CLUB** (Wah, 14/11) : à la RENCONTRE des membres, dans un contexte et une action déterminés, sur une
vue PARTIELLE du grind — la box Habit dont il est question, avec ses objectifs et ses répulsions (le GRIND = TOUTES les
box Habits du TOTEHM avec leurs objectifs et leurs répulsions). Voir la stratégie derrière le geste, c'est ÇA aussi
l'intérêt du Club : un spot en Figher Club y montre ses sous-box. Filtrer par Habits SEMBLABLES est sa raison d'être.
Le Club propose les spots autorisés de tous les membres avec Radar et Grid. L’onglet My Grind de Refine retrouve des actions par Habit semblable et affiche leurs objectifs et répulsions.

| fichier | rôle |
|---|---|
| `index.html` | Radar, Grid, Refine, Shorts et prise d’un spot |
| `create.html` | **l'ancien moteur**, encore servi : `com/spot.html` (TotehmBot, Telegram) l'encadre par `/x/club` |
| `art-bridge.html` · `cities.json` · `video-capture.mjs` · `vendor/` | anciens liens d'œuvres → totehm.space · les villes · la caméra (de `create.html`) · hls.js |

Serveur : `club_spots`, `spot_get`, `spot_rules`, `space_habits`, `spot_create_audience`, `spot_schedule_audience`,
`spot_box_set`, `spot_video_attach`, `spot_remove`, `sso_epoch`. Droits : `_audience_ok`, `_spot_exact`, `_clip_readable`.

## La page (`grep -n` le repère)

| quoi | repères |
|---|---|
| l'en-tête | Le coin membre ouvre COM. Refine se centre en haut. SELECT se centre en bas, avec le mode actif éclairé en blanc. |
| le Discover | `#club-disc` (visiteur : en bas au centre ; membre : discret en bas à droite) ouvre `#cd`, avec le même bouton gris perforé que totehm.com — 7 écrans, moteur `tools/discover.*` COPIÉ (`tools/recopier.py`), la porte sous chacun : CONNECT sans compte, POST A SPOT avec (`const CD=`, `__totehm_club_discover()`) |
| les vues | Radar à l’arrivée. SELECT bascule Radar et Grid. Une tuile ouvre directement le Short correspondant. |
| le Radar | La position est demandée dès la lecture de la page, visiteurs compris. Le favicon du Club à 20 px identifie les touches de localisation et marque ma position sur le Radar et le globe. Les spots reprennent leurs points lumineux aux couleurs des intentions, pleins pour un lieu exact et creux pour une ville. La touche de position permet de réessayer. La boussole, l’anneau et la portée règlent le Radar. Le bouton Spots et le défilement autour du cadran ouvrent la liste. |
| la grille | Tuiles rondes, deux colonnes sur téléphone, ajout en tête. Le filet d’intention suit l’arc extérieur sous le média. Les vignettes restent légères. |
| la lecture et le filtre | `CLUBSP` lit les trois temps par défaut avec pagination. Maintenant puis bientôt, selon la distance lorsqu’elle est connue. Le focus clavier reste dans Refine jusqu’à sa fermeture. Les boutons gris perforés ouvrent les étapes My Grind, When, Where, Together, Intentions et Media. Les choix dans Refine et Add a Spot sont arrondis, avec un filet blanc pour les choix sélectionnés et les champs actifs (`tools/spot_choices.css`, commun avec totehm.com). En visite, `club_vitrine()` rend la ville, les intentions et le temps. |
| la prise | `NSPOT` et `CAP` utilisent les sources communes de `tools/spot_take.js` et `tools/spot_capture.*`. Photo, Video et Import reprennent les touches rondes de COM. Média facultatif, Habit → When → Where → Access → Together → Duration → Publish. Le Club affiche Every member. Modifier une adresse retire le point associé et écarte les résultats de l’ancienne recherche. Pour ouvrir une Habit privée, un geste explique l’effet sur la box avant la confirmation. La vidéo part chez Bunny, ou dans `moments`. |
| un spot ouvert | Radar et Grid ouvrent le même flux vertical. La box spatio-temporelle et le commentaire restent visibles et une loupe les agrandit. GO, SHARE, PASSES et DELETE sont des touches au format de totehm.com (`.k2r` + `.paper-key`), en vrai LOSANGE de PlayStation calé à droite, sur un disque noir translucide, capuchons RONDS navy (06/12 : plus de face perforée), au-dessus du bloc noir, décollé de 4 px de la box Habit (`tools/spot_card.*`). Une touche SELECT [Info] en haut au centre (`SELECT_INFO`) bascule le média seul ⇄ toutes les infos (`body.media-nu`, `totehm_media_nu`, comme totehm.com). Retour navigateur, Échap, la croix et le geste sur le trait referment le flux à sa vue de départ. Toutes les croix (`croixClub`, `toucheFermer`, `#cd-x`) et la touche My position du Radar (`#rdr-here`) ont le capuchon navy de totehm.com. |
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
- Le coin membre (`tools/totehm_name.js` + `member_corner.*`) = CONNECT WITH MY TOTEHM en bouton normal ; connecté =
  LE TOTEHM qui TOURNE (~24 s), tap vers COM. **Pas de SORTIR ici** : sortir de totehm.com sort de partout (`sso_epoch`).
- La connexion passe par `tools/otp_signin.js` (copié) : l'email en vol survit au rechargement, un seul essai à la fois.

## Écarts connus

- Le projet Vercel `club` (compte `gvllrds-projects`, comme les trois autres) est lié à `main` mais invisible du connecteur Vercel ; ses déploiements se lisent sur GitHub (`gh api repos/gvllrd/totehm/deployments`, environnement « Production – club ») : un déploiement refusé repart au push suivant (son `ignoreCommand` compare au dernier déploiement RÉUSSI). Vérifier www et l’apex par l’ETag de la page (= md5 du fichier de `main`).
- `create.html` garde l’ancien questionnaire des liens TotehmBot.

Tests : `club_spots.mjs`, `club_discover.mjs`, `club_v2.mjs`, `com_spot.mjs`. Diagnostic : `__totehm_club()`.
