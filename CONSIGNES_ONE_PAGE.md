# Consignes Claude Code — higher.boutique en one page (v3)

> **TEMPORAIRE.** Brief de travail, pas un document permanent (règle « anti-chaos » de `CLAUDE.md`). À la fin du lot : réécrire l'état final dans `boutique/CLAUDE.md` (≤ 60 lignes), la ligne « higher.boutique » de `CLAUDE.md` (l'accueil n'est plus ↑ ma box · ← mon média · → mon spot · ↓ Decode), puis `git rm CONSIGNES_ONE_PAGE.md`.
> **Deux décisions de Wah contredisent des règles écrites, à réconcilier en réécrivant la règle, pas en la contournant :** (1) la FAQ en TIROIRS de Hand Painting contredit « un texte qui explique se DÉCOUVRE : un écran noir par idée, une seule nomenclature `tools/discover.*` » ; (2) l'atterrissage n'a plus ▶ ▭ ⟲ ni le manche en permanence.


Source : session avec Wah, 03/12/2026. Fichiers concernés : `boutique/index.html` (cible), `boutique/streetwear.html` (source du flux Totehmize, à supprimer en fin de lot), `boutique/luxury.html`, `boutique/vercel.json`, `space/stoner.html` (source du lecteur vidéo).
Règle de lecture : ne jamais lire ces fichiers en entier (grep puis plage). Un lot, pas de plan à valider.

## 1. Principe

Une seule page : `index.html`. Plus aucun rechargement entre les écrans. Le slogan Higher (`#hi` / `#slogan`) est présent en permanence, y compris pendant toutes les vues du joystick. Il ne disparaît jamais : c'est l'ancre de la page.

## 2. Phase initiale

- Pas de joystick. Le `#bjoy` actuel (News / Streetwear / Contact / Luxury / Decode) n'est plus affiché en permanence.
- Le slogan Higher devient le bouton de la méthode Stoner, intégrée TRÈS SUBTILEMENT à la page d'atterrissage : c'est la méthode Stoner de `space/stoner.html` (`#stoner-player`, `#btn-slogan`), pas une copie différente.
- Les vidéos sont groupées en UN petit paper, le Totem Paper, affiché sur l'écran d'atterrissage : nettement plus petit que le lecteur actuel de `stoner.html`, et moins imposant que le slogan (jamais en grand écran). Le slogan reste l'objet central.
- Effet de suspension : le paper semble suspendu dans l'espace, en lévitation douce (flottement lent et léger, ombre portée diffuse dessous, très légère inclinaison en perspective, dans l'esprit de la perspective de `#hi`). Subtil, jamais voyant. Désactivé sous `prefers-reduced-motion`. Animation en `transform` / `opacity` uniquement (pas de layout), pour ne pas gêner la lecture vidéo sur mobile.
- Le groupage : les vidéos forment un seul objet (un seul cadre, une seule voie visible à la fois, échange en fondu), pas une grille de vignettes.
- Ordre des vidéos : EXACTEMENT celui de `STEPS` dans `stoner.html` (~l.618) : `step_0_know_yourself`, `step_1_repulsion`, `step_2_breath`, `step_3_amplify_breath`, `step_4_fully_aware`, `step_5_determination`, `step_6_make_it_Happen`, `step_7_step_by_step`, `step_8_love_the_process`, `step_9_express`, `step_10_Time` (11 films). Ne pas redéfinir la liste : la lire depuis la même source que `stoner.html`.
- À chaque appui sur le bouton Higher, la vidéo suivante se lance automatiquement. Le slogan change et se transforme à chaque step, comme dans la méthode Stoner (variantes `slogan: 'grind' | 'love' | 'slogan'` de `STEPS`, mêmes textes `{H}`), jusqu'à la fin de l'expérience.
- Fluidité des vidéos : NE PAS réécrire un lecteur. Porter tel quel le lecteur à deux voies de `space/stoner.html` (~l.810-950 : `stage()`, `blobFor()`, `prepareNext()`, `evict()`, échange de calques en fondu 160 ms, `busy`, URLs signées via `stoner-gate`). Règles à conserver : le step suivant est téléchargé en blob et décodé dans la voie cachée dès que le courant est affiché ; l'ancien step reste à l'écran tant que le suivant n'est pas prêt (jamais de noir) ; un seul geste à la fois.
- Coût réseau : aucune vidéo avant le premier clic ; ensuite on ne précharge QUE le step suivant (egress Supabase payant). Ne pas précharger toute la série.
- Clic sur une vidéo du Totem Paper : renvoie directement vers l'espace New York de totehm.space (`https://www.totehm.space/new-york`, l'espace « Think same but opposite »), pas vers `/stoner` (Wah, 03/12 : l'utilisateur qui clique veut en savoir plus et n'a pas compris). Passer par le même mécanisme SSO que les autres liens `space` (index.html ~l.2572, lien avec `data-space="/new-york"`, `ssoVersDomaine(sb,'space',…)`).

## 2bis. Page d'atterrissage NEUTRE (Wah, 03/12)

- L'atterrissage n'est ni Streetwear ni Luxury / Hand Painting. Le choix Streetwear / Hand Painting ne se fait QUE dans la vue de gauche du mode Totehmize.
- Donc, sur l'atterrissage : plus aucun contenu qui dépend de `streetwear` / `luxury`. Retirer `body[data-mode="streetwear"|"luxury"]` et les règles associées (index.html ~l.52 `#bq-select .bq-sw/.bq-lx`, ~l.79 `.bq-l-lx/.bq-l-sw`). `#bq-line` (noms de marques Luxury, « Totehm x Champion 2026 ») quitte l'atterrissage : les noms Hermès · Louis Vuitton · Gucci + « Independent. Not affiliated with these brands. » vivent dans la vue Hand Painting ; la ligne collab « Totehm x Champion » vit dans la vue Streetwear.
- Contenu de l'atterrissage : le slogan Higher, le sélecteur Search / Totehmize, la touche retourner (dashboard), et ce qui reste en permanence tel quel (ne pas toucher) : le totem de l'utilisateur en haut à gauche (session `ECO_AUTH`), « Simple terms of use » (`.mc-terms`, l.1305) et le sticker « No traditional social media. We got our own. » (`#bq-sticker`, l.1304).
- Le Totem Paper ne s'affiche QUE lorsque l'utilisateur clique sur le slogan Higher. Avant ce clic il n'existe pas dans la page (aucune vidéo, aucun cadre, aucun effet de suspension).
- AUCUN mode au départ (Wah, 03/12) : au premier affichage, ni Search (Decode) ni Totehmize n'est lancé, et le mode par défaut n'est pas utile. L'utilisateur doit appuyer sur le sélecteur pour lancer un mode. Tant qu'il n'a pas appuyé : pas de Decode, pas de joystick, pas de totem, pas de rangée « Think same but opposite » modifiée.

## 2ter. « Think same but opposite » (`#bq-start`) devient « Play dope branding »

- Décision de Wah (03/12, annule la redirection New York) : le bouton ▶ START (`#bq-start`, touche PS2 triangle `.k2r.is-start`) est renommé « Play dope branding » (libellé `.k2l`, `aria-label`).
- Au clic, « Play dope branding » ne lance QUE le début de l'expérience : le Totem Paper apparaît et joue le step 0 (`step_0_know_yourself`, même fonction de départ que le clic sur le slogan Higher). Il ne fait PAS avancer les steps suivants.
- Aussitôt après, une phrase s'affiche sous le slogan Higher, pour dire à l'utilisateur que pour continuer il faut appuyer sur Higher (le slogan), et non sur « Play dope branding ». Proposition de texte : « Tap Higher to continue. » Elle reste tant que le step 1 n'a pas été lancé, puis est remplacée par le fonctionnement normal du slogan qui se transforme à chaque step.
- Après ce premier lancement, « Play dope branding » n'a plus de rôle : le masquer (ou l'inactiver) pour ne pas laisser croire qu'il fait avancer. Il ne revient qu'à l'état neutre (retour par la croix PS2).
- À partir du step 1, seul le slogan Higher fait avancer, comme dans la méthode Stoner.
- Visible à l'état neutre et en Search ; masqué en Totehmize (voir 5.1).
- Le dialogue `#bxd` (film `#gt-vid` + lien « Enter the New York space », ~l.1350) n'est plus ouvert par rien : l'entrée vers New York est désormais le clic sur une vidéo du Totem Paper. NE PAS le supprimer dans ce lot ; le laisser en place, sans déclencheur, et le signaler à Wah comme code mort à retirer.

## 3. Sélecteur de mode (remplace « streetwear / luxury »)

- Réutiliser `#bq-select` et `MODE` (index.html, ~l.2582). Les valeurs deviennent `search` et `totehmize`, plus l'état neutre initial. Trois états : `neutre` (au départ, rien de lancé), `search`, `totehmize`. Premier appui : neutre → search ; appuis suivants : search ↔ totehmize ; la croix PS2 (fermer) ramène à `neutre`. Ne plus mémoriser de choix streetwear / luxury pour l'atterrissage.
- Un seul bouton, à chaque appui le libellé bascule Search / Totehmize.
- Migrer la clé `localStorage` `bq_mode` (anciennes valeurs `luxury`/`streetwear` → `search`/`totehmize`). Mettre à jour `?mode=` dans les liens et dans le SSO (l.3255, 3305, 3690).

## 4. Mode Search

- Lance le Decode Totem (aujourd'hui la vue du bas : `#bn-dn`, `decoder()`, `#decode-q`). Aucun changement de page.
- Pas de joystick.

## 5. Mode Totehmize

### 5.1 Arrivée sur la page de totémisation
- Disparaissent : « Think same but opposite » (`#bq-start`, ouvre `#bxd`) et sa rangée de contrôle (`#bq-keys` sauf `#bq-select`, `#bq-line` avec les noms de marques). `#bq-select` reste visible pour revenir en Search. Retour en Search : tout revient comme avant.
- Le slogan Higher reste tel quel, au centre.
- Apparaît : le totem en bouton. Il est d'abord un simple logo. Un clic le déploie en sélecteur des 5 vues (`#tz-papers`, aujourd'hui caché dans le dialogue `#bv` ; le sortir et l'afficher sur la page, garder `is-split` / `is-grind`, ~l.3200) : my story · my objectives · my habits · my repulsions · my vision (My grind = le logo qui se déplie en 3).
- Quand une box est choisie, le totem se replie en logo normal (montre que l'œuvre vient d'une box). Un léger ombrage sur le logo, teinté selon la box choisie, indique qu'une box est sélectionnée.
- Pour retrouver ou changer la box : réappuyer sur le totem, les 5 vues se réaffichent, on en choisit une autre, il se replie de nouveau.

### 5.2 Le joystick en losange (même logique que `streetwear.html`)
- Il apparaît dès le mode Totehmize et lance l'expérience de totémisation.
- Centre : slogan Higher + totem (écran Home et écran Element fusionnés : le totem porte aussi le choix de l'élément précis de la box).
- Gauche : Cloth. Haut : Name. Droite : Style. Bas : Order. Done = écran « In the making » affiché après la commande, hors losange.
- Changement : Name passe du bas (aujourd'hui) vers le haut ; Order prend le bas.
- Name : c'est le slogan Higher lui-même qui se retourne, comme une signature au verso. On y saisit le nom du Totehm Cloth (la marque = une œuvre personnalisée issue du totem).
- Le slogan accompagne toutes les vues.

### 5.3 Vue de gauche (Cloth) : deux positions Streetwear / Hand Painting, comme `#bq-select` actuel
- Streetwear : le vêtement avec taille et toutes les infos de la vue Cloth actuelle de `streetwear.html` (variantes Printful, stock), avec un format plus artistique. Choix pas à pas, en diapositives : chaque déplacement fait défiler UN vêtement (comme le viewer actuel, `#viewer` / `#vw-track` / `placeViewer`).
- Hand Painting (remplace « Luxury » dans cette vue ; le mot Luxury disparaît de l'interface) : fait à la main, par un artiste. L'utilisateur prend une photo ou une vidéo, ou joint un fichier de l'article sur lequel l'artiste interviendra (on choisit la photo de l'item). Reprendre la capture/import de `luxury.html`.
  - Phrase explicative à afficher (en anglais, via la touche « ? ») : « Hand painting: your TOTEHM is the reference, but the artwork is painted by hand, by an artist, directly on the item you choose. Pick the photo of your piece. »
  - Garder les noms Gucci · Louis Vuitton · Hermès (NOMS uniquement, jamais les logos) avec la phrase exacte, déjà dans `index.html` (`.brand-legal`) : « Independent. Not affiliated with these brands. » Les deux sont dans la vue de GAUCHE, en mode Totehmize, en position Hand Painting seulement (Wah, 03/12). Jamais sur l'atterrissage.
- Touche « plus d'informations » (PS2, ronde, dans la vue de gauche en position Hand Painting) : ouvre une FAQ EN TIROIRS (décision de Wah, pas les écrans noirs du Discover). Un tiroir = une question, qui s'ouvre pour donner la réponse. Utiliser le motif existant `<details class="atelier-drawer"><summary>…</summary>…</details>` (déjà dans `luxury.html` et `streetwear.html`), un seul tiroir ouvert à la fois.
- Contenu : reprendre sans le réécrire le texte de `luxury.html` (Discover `#lxd`, ~l.1301-1330, et tiroir « How Luxury works » l.1135). Un tiroir par idée existante : Totehmize my piece · Pigments that outlive us · Thirty days, or refunded · We read the material · We find your artist, where you are · We prepare the piece · The artist paints it by hand · It holds · A gallery, or an artist? · The deposit. Les titres deviennent des questions courtes en anglais (ex. « What is hand painting? », « What paints do you use? », « What if no artist is found? », « How does the material get read? », « Who is the artist? », « How is the piece prepared? », « How long does it hold? », « Why a gallery? », « What does the deposit cover? »), les réponses restent les paragraphes actuels. Seul changement de mot : « Luxury » devient « Hand Painting ». Le prix du dépôt vient de la même source que `#how-price` (ne pas le recopier en dur).
- Un bouton « Deposit my project » (ex `#lxd-go`) reste en bas de la FAQ et mène au dépôt.
- Le tiroir « How Luxury works » (`<details>` l.1135) est remplacé par cette touche.
- Un seul parcours pour les deux modes : même losange, mêmes vues, même Order. En Hand Painting, Order ne part pas vers Printful (l'article vient de l'utilisateur, la peinture est faite par l'artiste) : traitement derrière à cadrer, l'écran reste identique.

### 5.4 Vue de droite (Style) et touches PS2
- Style artistique : affichage VERTICAL, pour épouser la structure en losange (vue de droite = colonne). Les styles sont présentés dans des ronds bien visibles, sur un écran beaucoup plus plein que la rangée actuelle (`#st-rail`).
- À la demande, un détail du style s'affiche (description du style) via une touche PS2.
- Touches PS2 : réutiliser `tools/ps2.css` et `tools/ps2.js`, déjà recopiés dans `index.html` (~l.44 et ~l.703). Nomenclature de `com/totehm.html` (~l.1111-1146) : `.k2` touche ronde, `.k2-x` croix rouge-violet `#743169` = FERMER (avec `.side-close`), `.k2-z` loupe blanche = détails / zoom, `.k2-f` retournement navy, `.k2.is-s` plus petit, `.k2r` touche + intitulé dessous. Appui : `is-press` posé par `ps2.js` au `pointerdown`.
- Règle de portée de Wah (26/11) : les touches PS2 sont au FRONT des vues (et pour fermer une vue). Un panneau de détail interne garde ses boutons à lui.
- Toutes les touches « fermer » des vues du losange = `.k2.k2-x.side-close`, avec `aria-label="Close"`.
- Touche d'explication : une touche ronde `.k2` à glyphe « ? » (nouvelle, à créer dans `tools/ps2.css` puis `python3 tools/recopier.py`, ne pas copier à la main), posée dans chaque vue où il y a quelque chose à expliquer : Cloth (Streetwear ET Luxury), Style, et partout où le visiteur doit choisir. Au clic elle affiche l'explication de la vue en place. Mêmes explications en mode Luxury et en mode Streetwear (aujourd'hui des notes de texte à choisir : à reprendre dans cette touche).

### 5.5 Fluidité et gestes du joystick (l'enjeu principal, Wah 03/12)
- La fluidité d'une vue à l'autre est LE critère de réussite du lot. Le déplacement dans le losange doit se faire exactement de la même manière que le joystick de totehm.com : mêmes mouvements, au trackpad comme au doigt sur mobile (et à la souris).
- Source de référence : `com/totehm.html` (~l.13320-13560 : la molette hors liste, `POUSSE_JOY`, la molette sur le manche `#joy`, le doigt) et le manche `.k2j` de `tools/ps2.css`. Principe (BRAND.md) : « le geste va où il pousse », vers le haut = la vue du haut ; aucun cerclage ni puits autour du dôme, la course du manche se voit (15 px).
- Règle trackpad / molette à reprendre à l'identique : 70 px accumulés en Y et 75 en X (160 au plus par événement), accumulation remise à zéro après 180 ms ou au changement de sens, puis verrou de 350 ms que CHAQUE événement d'inertie prolonge de 260 ms. Deux doigts vers le haut (`deltaY > 0`) vont en HAUT, vers la gauche (`deltaX > 0`) à GAUCHE : un manche. Un geste = une seule vue (bug connu à ne pas reproduire : objectifs → habitudes → répulsions d'un seul geste).
- Le joystick de l'atelier actuel est `creerAtelier` (`tools/boutique_atelier.js`, copié dans `streetwear.html` ~l.1458-1621 : `turnPage`, `aim`, `release`). Ne PAS le garder tel quel : comparer avec totehm.com et aligner ses seuils, son verrou d'inertie et son geste au doigt sur ceux de totehm.com. Passer par `tools/recopier.py` si le code est dans `tools/`, jamais de copie à la main.
- Mouvement : déplacement continu du plan (`transform` sur `#stages-roll`, coordonnées centre/haut/gauche/droite/bas), sans rechargement ni saut ; un seul geste à la fois (`busy`) ; respecter `prefers-reduced-motion`.
- Mobile : même mouvements au doigt que sur totehm.com, y compris dans les listes (le geste suit le défilement tant que la liste peut défiler ; au bord seulement, il change de vue).
- Les touches clavier / chevrons poussent le manche vers sa vue puis le lâchent (comme `POUSSE_JOY`).

### 5.5bis Éléments voyageurs et zone de compte rendu (précision de Wah, 03/12)
- Différence avec totehm.com : mêmes gestes, mais pas le même modèle. Sur totehm.com, de nouveaux éléments apparaissent à chaque changement de vue. Ici, ce sont des CONTENEURS qui se déplacent, et les éléments qui ont du sens ACCOMPAGNENT le changement de vue : ils bougent, ils ne sont pas recréés.
- Éléments voyageurs : le slogan Higher, le logo totem (replié avec son ombrage), et chaque sélection faite dans une vue (vêtement ou pièce, style, box, nom signé). Quand l'utilisateur change de vue, ces éléments se déplacent vers leur place dans la nouvelle vue, de façon continue (déplacement de l'élément existant : mesurer sa position avant / après et l'animer en `transform`, technique FLIP ; jamais détruire puis recréer).
- Zone de compte rendu : une zone toujours visible où chaque choix, dès qu'il est fait, VA se poser (il voyage depuis la vue où il a été choisi). Elle montre en permanence où en est la totémisation (vêtement, style, box, nom). Appuyer sur un élément de la zone ramène à sa vue pour le changer. Elle remplace tout récapitulatif séparé : Order en bas affiche la même zone.
- Place de la zone : ordinateur = partie fixe de l'écran partagé, le centre reste à l'écran (voir 5.6) ; mobile = bandeau compact en haut ou en bas, sans cacher la vue.
- À chaque fois que c'est possible, préférer le déplacement d'un élément qui a du sens à un simple fondu.

### 5.6 Comportement d'écran
- Ordinateur : le centre ne disparaît jamais. Chaque vue prend une partie de l'écran, comme des fenêtres voisines d'un seul grand écran ; le slogan et la box choisie se déplacent pour lui faire place. Ce qui est sélectionné (vêtement, style, box, nom) s'ajoute au centre et voyage avec l'utilisateur de vue en vue.
- Mobile : même principe en plus petit, fenêtres qui s'ajoutent les unes aux autres, déplacement conservé comme dans `streetwear.html`.
- Reprendre `creerAtelier`, `data-position`, `nav.atelier-joy`, le bouton Next et tout le flux (supports Printful, totémisation, vérification du nom, commande Stripe, `restore`) vers `index.html`. Mêmes Edge Functions, mêmes métadonnées `create-checkout` (`cloth_id`, `product: 'cloth'`). Login membre obligatoire avant paiement.
- Supprimer « Back to Higher » (source de la disruption).
- Charger les écrans et leurs images à la demande (index.html fait déjà ~4 350 lignes, streetwear ~2 750).

## 6. Dashboard (touche « retourner », `#bq-flip`)

- Garder les onglets existants : mes cloths streetwear, mes totéhmisations, mon compte.
- Ajouter deux onglets : News et Contact (ils sortent du losange).

## 7. Nettoyage

- Retirer le losange News / Streetwear / Contact / Luxury / Decode.
- `streetwear.html` : rediriger vers `/?mode=totehmize` (301 dans `vercel.json`), puis supprimer le fichier quand le flux tourne dans `index.html`.
- `luxury.html` : son contenu (capture / import) passe dans la vue de gauche en position Hand Painting ; rediriger puis supprimer à la fin.
- Mettre à jour `tests/browser/streetwear.mjs` pour viser `index.html` en mode Totehmize.

## 8. Ordre de construction conseillé (un seul lot, dans cet ordre)

1. Sélecteur Search / Totehmize et masquage de la rangée de contrôle.
2. Totem-bouton aux 5 vues sur la page, repli et ombrage.
3. Joystick en losange et les cinq vues, slogan retourné pour Name.
4. Vue de gauche Streetwear / Hand Painting (diapositives de vêtements), vue de droite Style (ronds, vertical), touches PS2 fermer / détails / explications.
5. Lecteur vidéo à deux voies sur la page d'atterrissage.
6. Dashboard (News, Contact).
7. Écran partagé desktop avec récapitulatif qui voyage : le plus coûteux, en dernier.
8. Nettoyage et redirections.

## 9. Points ouverts (Wah doit trancher, ne pas deviner)


1. Mode du premier appui sur le sélecteur (neutre → Search proposé) et le comportement du bouton « Play dope branding » après lancement (masqué proposé).
2. Order en Hand Painting : `luxury.html` a déjà un parcours de DÉPÔT (770 €, remboursé sous 30 jours si aucun artiste n'est trouvé, artiste local via une galerie partenaire, réservé aux détenteurs du TotehmPaper : `#s-nothp`). Proposition : le réutiliser tel quel derrière Order en Hand Painting (même Stripe, mêmes fonctions que `luxury.html`), sans toucher au prix. Wah a confirmé le 03/12 que les 770 € sont toujours d'actualité. Reste à confirmer que l'accès reste réservé aux détenteurs du TotehmPaper.
3. Écran partagé desktop : confirmer la forme exacte (fenêtres côte à côte ou superposées) au moment de construire.

## 10. Vérification avant de pousser

Parcours mobile et desktop (au doigt, au trackpad, à la souris : un geste = une vue, jamais deux ; même sensation que le joystick de totehm.com) : aucun rechargement entre Search, Totehmize, Decode, dashboard ; slogan visible sur toutes les vues ; aucune vidéo sur le réseau avant le clic, puis seulement le step suivant ; pas de noir entre deux vidéos ; commande test Stripe (carte 4242) de bout en bout ; Name retourne bien le slogan ; totem replié avec ombrage ; redirection de `streetwear.html`.
