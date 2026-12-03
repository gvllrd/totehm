# Consignes — higher.boutique en one page (lot unique)

> **TEMPORAIRE** (règle anti-chaos de `CLAUDE.md`). À la fin du lot : écrire l'état final dans `boutique/CLAUDE.md` (≤ 60 lignes) et dans la ligne « higher.boutique » de `CLAUDE.md` (l'accueil n'est plus ↑ ma box · ← mon média · → mon spot · ↓ Decode), puis `git rm CONSIGNES_ONE_PAGE.md`.
> Source : Wah, 03/12/2026. Un lot complet, sans plan à valider ; rapport final = un tableau de valeurs mesurées.

## 0. Objectif

`index.html` devient la seule page de higher.boutique : plus aucun rechargement entre les écrans. Le slogan Higher en est l'ancre et ne disparaît jamais. Deux modes : **Search** (Decode) et **Totehmize** (le losange de totémisation, repris de `streetwear.html`). Critère de réussite n° 1 : la **fluidité** d'une vue à l'autre.

Fichiers : `boutique/index.html` (cible) · `boutique/streetwear.html` et `boutique/luxury.html` (sources, supprimés en fin de lot) · `space/stoner.html` (lecteur vidéo) · `com/totehm.html` (gestes du manche) · `tools/ps2.*` · `boutique/vercel.json`.

## 1. Règles du dépôt à respecter

- Jamais un gros fichier en entier : `grep -n` puis une plage. Un bloc commun se copie depuis `tools/` par `python3 tools/recopier.py`, jamais à la main. Jamais `git add .`, un commit par changement logique, push sur `main`.
- Règle n° 1 : une box garde son rendu natif partout (y compris dans la zone de compte rendu du § 6). Corail = nom du membre et art de Wah seulement. Pas de nouvelle couleur de marque.
- Retirer un nœud = retirer son câblage. Chaque page garde `BUILD` et son diagnostic `__totehm_*()`. Aucun secret dans un fichier. Le prix et l'accès viennent du serveur ; ne pas toucher au webhook ni aux prix.
- `prefers-reduced-motion` respecté partout. Animations en `transform` / `opacity`.

## 2. Atterrissage (état neutre)

- Aucun mode au départ : ni Decode, ni joystick, ni totem, ni Totem Paper. Contenu : le slogan Higher (`#hi`), les touches ▶ « Play dope branding » · ▭ sélecteur · ⟲ retourner (dashboard), et, inchangés : le totem du membre en haut à gauche (`ECO_AUTH`), « Simple terms of use » (`.mc-terms`), le sticker « No traditional social media » (`#bq-sticker`).
- Plus rien ne dépend de streetwear / luxury à l'atterrissage : retirer `body[data-mode]`, `.bq-sw/.bq-lx`, `.bq-l-lx/.bq-l-sw` (~l.52, ~l.79) et la mémoire `bq_mode`. `#bq-line` quitte l'atterrissage : « Totehm x Champion 2026 » va dans la vue Streetwear, les noms de marques dans la vue Hand Painting (§ 5.2).

## 3. Totem Paper (méthode Stoner sur l'atterrissage)

- Il n'existe qu'après un clic sur le slogan Higher ou sur « Play dope branding ». Avant : aucune vidéo, aucun cadre, aucun effet.
- Un seul petit objet « paper », nettement plus petit que le lecteur de `stoner.html` et moins imposant que le slogan, suspendu dans l'espace : flottement lent et léger, ombre diffuse dessous, très légère inclinaison en perspective (esprit de `#hi`). Un cadre, une voie visible à la fois, fondu entre les vidéos, pas de grille.
- Les 11 films, dans l'ordre exact de `STEPS` (`stoner.html` ~l.618, `step_0_know_yourself` … `step_10_Time`), lus depuis la même source. Le slogan se transforme à chaque step comme dans la méthode (`slogan: 'grind' | 'love' | 'slogan'`, textes `{H}`).
- Lecteur : porter tel quel le lecteur à deux voies de `stoner.html` (~l.810-950 : `stage()`, `blobFor()`, `prepareNext()`, `evict()`, fondu 160 ms, `busy`, URLs signées `stoner-gate`). Aucune vidéo avant le premier clic ; ensuite on ne précharge QUE le step suivant (egress payant). Jamais de noir entre deux vidéos.
- « Play dope branding » (ex « Think same but opposite », `#bq-start`, triangle PS2) ne lance QUE le step 0, puis une phrase sous le slogan dit de continuer avec Higher (proposition : « Tap Higher to continue. »). À partir du step 1, seul le slogan fait avancer. Après le lancement, le bouton est masqué ; il revient à l'état neutre. Visible à l'état neutre et en Search, masqué en Totehmize.
- Clic sur une vidéo : vers `https://www.totehm.space/new-york`, par le mécanisme SSO des liens `space` (`ssoVersDomaine(sb,'space',…)`, ~l.2572).
- Le dialogue `#bxd` (film + « Enter the New York space », ~l.1350) n'est plus ouvert par rien : le laisser, le signaler comme code mort.

## 4. Sélecteur de mode et mode Search

- `#bq-select` et `MODE` (~l.2582) : trois états, `neutre` → `search` ↔ `totehmize`. Premier appui : Search (proposé). Un seul bouton dont le libellé bascule Search / Totehmize. La croix PS2 ramène à `neutre`.
- Search : lance le Decode Totem (ex vue du bas : `decoder()`, `#decode-q`), sans changer de page, sans joystick.

## 5. Mode Totehmize

- Disparaissent : ▶ « Play dope branding » et `#bq-line`. Restent visibles : ▭ sélecteur (pour revenir) et ⟲ dashboard.
- **Totem-bouton** (au centre, avec le slogan) : d'abord un logo. Un clic le déploie en sélecteur des 5 vues (`#tz-papers`, aujourd'hui caché dans `#bv` ; le sortir ; garder `is-split` / `is-grind` ~l.3200) : my story · my objectives · my habits · my repulsions · my vision (my grind = le logo qui se déplie en 3). Il sert à choisir la box de départ et l'élément précis. Une fois la box choisie, il se replie en logo, avec un léger ombrage teinté selon la box choisie. Un appui le rouvre pour changer.
- **Le joystick en losange** apparaît (logique de `streetwear.html` : `creerAtelier`, `data-position`, `nav.atelier-joy`, `st-next`) :

| position | vue |
|---|---|
| centre | slogan Higher + totem (Home et Element fusionnés) |
| gauche | Cloth |
| haut | Name (le slogan Higher se retourne, on y signe le nom du Totehm Cloth) |
| droite | Style |
| bas | Order |
| hors losange | Done (« In the making »), affiché après la commande |

- Name passe donc du bas au haut, Order prend le bas. Login membre obligatoire avant paiement. Supprimer « Back to Higher ». Mêmes Edge Functions, mêmes `metadata` de `create-checkout` (`cloth_id`, `product: 'cloth'`).

### 5.1 Vue de gauche : Streetwear / Hand Painting

Sélecteur à deux positions, comme `#bq-select` (Hand Painting remplace Luxury ; le mot Luxury disparaît de l'interface).
- **Streetwear** : le vêtement avec taille et toutes les infos de la vue Cloth actuelle (variantes Printful, stock), format plus artistique, choisi pas à pas en diapositives : un déplacement = un vêtement (`#viewer`, `#vw-track`, `placeViewer`).
- **Hand Painting** : fait à la main par un artiste. L'utilisateur choisit la photo, la vidéo ou le fichier de l'article (capture/import de `luxury.html`). Phrase (touche « ? ») : « Hand painting: your TOTEHM is the reference, but the artwork is painted by hand, by an artist, directly on the item you choose. Pick the photo of your piece. » Afficher Hermès · Louis Vuitton · Gucci (noms seulement, jamais les logos) + « Independent. Not affiliated with these brands. » Une touche PS2 « plus d'informations » ouvre une FAQ en tiroirs (`<details class="atelier-drawer">`, un seul ouvert à la fois), une question par tiroir, réponses = textes de `luxury.html` (~l.1135 et ~l.1301-1330) avec « Luxury » → « Hand Painting » : Totehmize my piece · Pigments that outlive us · Thirty days, or refunded · We read the material · We find your artist, where you are · We prepare the piece · The artist paints it by hand · It holds · A gallery, or an artist? · The deposit. Le prix lu à la même source que `#how-price`.
- Même Order pour les deux. En Hand Painting : le parcours de DÉPÔT de `luxury.html` (770 €, confirmé toujours d'actualité ; remboursé si aucun artiste en 30 jours ; accès réservé aux détenteurs du TotehmPaper, `#s-nothp`), repris tel quel, sans toucher au prix. Bouton « Deposit my project » en bas de la FAQ.

### 5.2 Vue de droite : Style

Styles en colonne VERTICALE, dans de gros ronds bien visibles, sur un écran beaucoup plus plein que `#st-rail`. Détail d'un style à la demande, par une touche PS2 (loupe `.k2-z`).

### 5.3 Touches PS2

`tools/ps2.css` + `ps2.js` (déjà dans `index.html`, ~l.44 et ~l.703) : `.k2` touche ronde, `.k2-x` croix rouge-violet = fermer (avec `.side-close`, `aria-label="Close"`), `.k2-z` loupe = détail, `.k2-f` retournement, `.k2r` touche + intitulé. Touches au FRONT des vues, un panneau de détail garde ses boutons. Nouvelle touche « ? » (explications), à créer dans `tools/ps2.css` puis `recopier.py`, posée dans Cloth (Streetwear et Hand Painting) et Style.

## 6. Fluidité, gestes, éléments voyageurs

- **Gestes identiques au joystick de totehm.com**, au trackpad, au doigt et à la souris : lire `com/totehm.html` ~l.13320-13560 (`POUSSE_JOY`, la molette sur `#joy`, le doigt) et le manche `.k2j`. Trackpad : 70 px cumulés en Y, 75 en X (160 max par événement), remise à zéro après 180 ms ou au changement de sens, verrou de 350 ms prolongé de 260 ms par chaque événement d'inertie. Deux doigts vers le haut = vue du haut, vers la gauche = vue de gauche. Un geste = une seule vue (le bug « trois vues d'un seul geste » ne doit jamais revenir). Dans une liste, le geste suit le défilement ; au bord seulement il change de vue. Clavier et chevrons poussent le manche comme `POUSSE_JOY`.
- Le `creerAtelier` de `streetwear.html` (`turnPage`, `aim`, `release`) n'est PAS gardé tel quel : l'aligner sur ces seuils et ce verrou.
- Déplacement continu du plan (`transform` sur `#stages-roll`), jamais de saut.
- **Éléments voyageurs** (différence avec totehm.com : ici des conteneurs bougent et les éléments qui ont du sens les accompagnent, sans être recréés) : le slogan, le totem et chaque sélection (vêtement ou pièce, style, box, nom) se déplacent de façon continue d'une vue à l'autre (mesurer avant / après, animer en `transform`, jamais détruire puis recréer). Préférer le déplacement à un fondu.
- **Zone de compte rendu**, toujours visible : chaque choix, une fois fait, vient s'y poser en voyageant depuis sa vue ; la box y garde son rendu natif. Un appui sur un élément ramène à sa vue. Order affiche cette même zone (pas de récapitulatif séparé).
- Ordinateur : le centre reste à l'écran, chaque vue prend une partie de l'écran comme des fenêtres voisines d'un seul grand écran ; forme exacte (côte à côte ou superposée) tranchée à la construction. Mobile : même principe en plus petit, bandeau compact pour la zone.
- Charger écrans et images à la demande (`index.html` ~4 350 lignes, `streetwear.html` ~2 750).

## 7. Dashboard (⟲, `#bq-flip`)

Onglets actuels conservés (mes cloths streetwear, mes totéhmisations, mon compte) + **News** et **Contact**.

## 8. Liens entrants à ne pas casser

D'autres domaines pointent déjà vers la boutique : `com/totehm.html` (~l.12580, `/streetwear?wear=…`), `space/gallery-opposites.mjs`, `backend/supabase/functions/_shared/chatgpt-boutique.ts`, plus les retours SSO (`?view=box|media|spot&mode=…&project=…`, ~l.3255, 3305, 3690). Faire un `grep` sur `com club space backend` pour `higher.boutique/streetwear`, `/luxury` et `mode=`. Redirections 301 dans `boutique/vercel.json` qui CONSERVENT la query string (`wear`, `view`, `project`) : `/streetwear` → `/?mode=totehmize` (position Streetwear), `/luxury` → `/?mode=totehmize` (position Hand Painting). Les anciennes valeurs `?mode=streetwear|luxury` restent lues et traduites. Mettre à jour ces liens à la source.

## 9. Nettoyage

Retirer le losange News / Streetwear / Contact / Luxury / Decode (`#bjoy`). Supprimer `streetwear.html` et `luxury.html` quand le flux tourne dans `index.html`. `tests/browser/streetwear.mjs` vise `index.html` en mode Totehmize. Une règle de `CLAUDE.md` à réécrire (pas à contourner) : la FAQ en tiroirs de Hand Painting sort de la règle « un texte qui explique se découvre, une nomenclature `tools/discover.*` ».

## 10. Ordre de construction

1. Atterrissage neutre + sélecteur à trois états + masquages. 2. Totem Paper et lecteur à deux voies + « Play dope branding ». 3. Totem-bouton et losange avec gestes de totehm.com. 4. Vues Cloth (Streetwear / Hand Painting + FAQ), Style, touches PS2. 5. Éléments voyageurs et zone de compte rendu. 6. Dashboard. 7. Liens entrants et redirections. 8. Écran partagé ordinateur. 9. Nettoyage.

## 11. Vérification avant de pousser

Mobile et ordinateur, au doigt, au trackpad, à la souris : aucun rechargement ; slogan visible sur toutes les vues ; un geste = une vue ; aucune vidéo sur le réseau avant le clic, puis seulement le step suivant ; pas de noir entre deux vidéos ; Name retourne le slogan ; totem replié avec ombrage ; commande test Stripe (carte 4242) de bout en bout ; dépôt Hand Painting jusqu'au paiement test ; anciens liens (`/streetwear?wear=…`, retours SSO) fonctionnels ; diagnostic `__totehm_*()` à jour.
