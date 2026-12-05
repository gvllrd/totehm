# boutique/CLAUDE.md — higher.boutique

> L'état ACTUEL et les pièges (≤ 60 lignes). Le sens d'un vêtement : `BRAND.md`. Un lot réécrit ces lignes, en place. **Règle n° 1 : les boxes sont le branding essentiel ; conserver partout leur rendu natif intégral, sans réinterprétation locale (voir `BRAND.md`, règle n° 1).**

Des vêtements totehmisés : **n'importe quelle box** d'un membre, un style déterminé, produits par Printful. Higher GPT prépare sur demande un lien vers la sélection native : UUID/numérique en `?wear=kind:ref`, Habit sans libellé en query. SSO et `my_totehm` revérifient le propriétaire (les Habits se lisent dans `my_totehm().habits`, TOUTES, dans leur ordre — jamais reconstituées par les objectifs) ; aucune commande, photo ou style n'est sélectionné par le helper.
**UNE SEULE PAGE** (Wah, 03/12 : « higher.boutique en one page ») : `index.html` est le site. `streetwear.html` et `luxury.html` n'existent plus — **aucun rechargement entre deux écrans**, c'est le critère n° 1, la FLUIDITÉ. Le mot « Luxury » devient **Hand Painting** à l'écran ; `?mode=luxury`, `luxury-quote` et `luxury_access` gardent leurs noms côté serveur.

## L’accueil et le losange

- **Play dope branding** lance le premier film du Totem Paper. Higher fait avancer les films. La phrase « Tap on the slogan to play the logo » apparaît sous Higher pendant le premier film. Le lecteur peut atteindre 248 px et reste au-dessus du slogan. Deux pistes vidéo assurent le fondu, avec le seul film suivant préchargé. Un clic sur la vidéo ouvre New York par le pont SSO.
- **Selection** ouvre le Decode sur le verso de Higher, puis remet le slogan à l’endroit. La touche ⟲ ouvre le tableau de bord.
- **Le premier scroll** fait remonter Higher en haut et ouvre directement le choix du Totehm. Ensuite, le plan voyage dans l’ordre de `streetwear.html` historique. ↑ élément · ← pièce · → style · ↓ nom · paiement sous le losange. La croix et Échap ramènent à l’accueil. Les touches « ? » expliquent l’étape en cours, dont les titres sont masqués dans le parcours.
- **Touches**. L’accueil reprend exactement les touches Play et Select de totehm.com. Dans l’atelier, une touche Select alterne entre Streetwear et Hand Painting. Hand Painting est actif par défaut, et son processus se lit sous la touche « ? ».
- **Élément**. Un appui déploie les mêmes calques du logo en cinq vues. Une fois la box choisie, ses mini-boxes en Quantico sont barrées par défaut et ses photos apparaissent dessous, assombries. Les médias gardent le masque perforé et les spots les coins arrondis. [Continue to the piece] conduit à la pièce depuis cet écran. `my_box_matter` et `my_box_shots` fournissent les références que les fonctions de paiement revérifient.
- **Pièce et style**. Streetwear propose un vêtement et une taille disponible. Hand Painting réutilise la photo de la pièce liée à la box ou propose [Snap your piece], avec les trois maisons admises sous la touche. [Discover] montre un sac fictif peint d’après une box TOTEHM. La croix, Échap et le retour du navigateur referment la couche. La vue du style reçoit le budget de l’œuvre. Les aperçus de style ont des contours irréguliers et une loupe.
- **Nom et paiement**. Le nom s’écrit au dos de Higher avec le préfixe de collection affiché en permanence dans une zone non modifiable. Le récapitulatif est dans la vue de paiement et réutilise le rendu natif de la box. Chaque choix peut y rouvrir sa vue. Les fonctions `create-checkout`, `luxury-quote` et `luxury-checkout` valident la commande et calculent son montant.
- **Decode public**. L’étape de paiement précise que le nom de la pièce permet de retrouver son élément. Avec `public:true`, `reveal_cloth` montre le texte et les intentions de la box, puis l’abonnement au créateur. Les projets à photo seule restent accessibles à leur propriétaire.
- **Sources**. Le parcours commence par une box. Les anciennes adresses `?view=media|spot` ouvrent aussi le Totehm. La boutique présente les photos déjà liées à la box. Les nouvelles photos s’ajoutent sur totehm.com. L’éditeur `tools/boutique_project.js` reste copié dans `index.html`.

⚠️ `terms_of_sale.html`, `space/market.html` et `space/stoner_terms.html` gardent leurs copies d’époque d’`ecosystem_ui` avec des paddings locaux. `recopier.py` les réécrit.

| fichier | rôle |
|---|---|
| `index.html` | LE SITE : l'atterrissage neutre, le Totem Paper, le Decode sur le verso du Higher, le losange des cinq vues, le tableau de bord (cloths · luxury · account · news · contact) et les retours de paiement (`?paid`, `?cancel`). `?wear=<kind>:<ref>` et `&shot=<id>` gardent leur sélection après vérification serveur |
| `vercel.json` | `/streetwear` et `/luxury` sont RÉÉCRITS vers `/` (la query passe entière, `TZ.arriver` lit le chemin, l'URL se nettoie) ; les 301 ne visent que les liens NUS (condition `missing`) et les `.html`. **Un 301 dont la destination porte une query écrase celle de la requête** — d'où la réécriture |
| seau `totehm-cloth-support` | `<dossier>/` = les vues GÉNÉRALES · `<dossier>/print/` = la ZONE D'IMPRESSION. L'ordre vient des NOMS. Sans dossier : `image_url` (Printful, n8n F) |
| `atelier.html` | **LA PAGE QU'ON MET DANS UN EMAIL** (12/11) : ce qu'on propose à une GALERIE (20 %, UNE par ville, 6 mois d'exclusivité) et à un ARTISTE (55 %), les six chiffres, l'accord en une page, deux portes de candidature. ⚠️ **ELLE NE DIT QUE DES CHOSES VRAIES** : aucun nom emprunté (un banc le refuse). Sans session : un seul appel à `atelier` (`apply`), tout validé par le serveur, avec un pot de miel |
| `conquer.html` | **LE COCKPIT COMMERCIAL** (12/11) : administrateurs seuls. **Une VILLE est conquise quand une galerie y a signé** — le seul chiffre qui fasse monter le rang (SCOUT → FIRST BLOOD → ENVOY → CONQUEROR → EMPIRE). ⚠️ **Rien ne part de la page** : un tap appelle `atelier`, qui RÉSERVE avant d'écrire ; **vingt par tap au plus**, sinon le domaine se fait classer en indésirable |
| `terms_of_sale.html` | les conditions de vente. **§ 9 dit le Hand Painting tel qu'il est** : les deux SEULS cas de remboursement de l'acompte, la perte du droit de rétractation dès que l'étude commence, la pièce sous la garde ET l'assurance de la galerie, la responsabilité plafonnée au payé. On la quitte par la touche CROIX fixe en haut à droite (`#back`, capuchon de la boutique : copies de `ps2.*` et `boutique_keys.css`), jamais un « Back ». ⚠️ à faire relire par un juriste avant le premier vrai acompte |
| `art-bridge.html` | `/get_higher`, `/stoner`, `/market`… y sont réécrits : il consomme le code SSO de la boutique puis en émet un pour SPACE — c'est aussi là que revient l'achat du THP (`/stoner?checked=1`) |

## Le parcours d'une pièce

`draft` → **paid** (`stripe-webhook`, `cloth`) → **generating** (n8n B : sept concepts) → **curation** (Telegram ; n8n C, `compose-artwork`) → **production** (n8n D) → **shipped** (n8n E) → l'œuvre visible (`cloth-art`).
- **L'œuvre ne porte QUE sa signature** (04/11, Wah) : nom + `0.` d'epoch en Quantico coral sur la box navy perforée, CENTRÉE en bas, 200 px.
- **La curation est une MISSION payée** (03/11, Wah) : bonjour, le GAIN annoncé (`GAIN_CURATEUR` = **20 €**, en dur dans B et C), et à la fin une confirmation qui MONTRE l'œuvre composée (`preview_url`, JPEG 1400 px). Tout en ANGLAIS. **Plus de REGEN.**
- **La curation montre TOUTE la commande** : vêtement · taille · style, la VUE et le texte de la box, les intentions, la matière reliée, la palette, le compte des photos ; puis les photos ALLUMÉES ; puis les sept concepts. ⚠️ Un ALBUM Telegram ne porte AUCUN bouton par image : chaque concept part SEUL, légendé « — N sur 7 — ».
- Le serveur pose le `0.` ; `create-checkout` v44 relit la box dans le Totehm de la session (une habit = son TEXTE).
- Une pièce de TEST (`boutique_testers`) suit le MÊME chemin jusqu'à l'œuvre composée puis s'arrête : `test_stop`, `test_budget` (3 générations / 7 jours), stock intact. `streetwear-assets` et `compose-artwork` ne lui ferment QUE le fichier d'impression.
- n8n F tient `totehm_cloth_support` depuis Printful ; prix, stock, édition viennent d'un « oui » de Wah. Ce qui tient la chaîne côté serveur est dans `backend/CLAUDE.md`, section n8n.

## Écarts connus

- **La chaîne entière a tourné** (05/11) : paiement → sept concepts → Telegram → curation → œuvre composée → maquette Printful. Un job en attente repart seul (`streetwear-tick`). Banc : `offline.mjs` **80/80**.
- **L'essai visuel est OUVERT** (03/11) : endpoint de test `we_1UXQzu`. `telegram_shared_key_valid` reste à faux (il mesure `TELEGRAM_BOT_TOKEN` côté Supabase, pas Telegram) ; sans effet sur la curation.
- **Le contrôle qualité Printful et le bouton RETRY n'ont jamais tourné en vrai.**
- **`chatgpt-connector` sert encore l'ancien lien** (v27) : la source dit `/?mode=totehmize`, la production dit `/streetwear?wear=…` — qui MARCHE (réécriture, 200, query entière). Au prochain déploiement de cette fonction, le lien se nettoie.
- **COM** : « + totehmize » est offert dans les CINQ vues — `?wear=<kind>:<ref>` vers `/?mode=totehmize`. Reste à faire : `element_cloths` ne rend encore que les Cloths de MY STORY.
Tests : `tests/browser/` streetwear (56, la totémisation de bout en bout), boutique_project (11, les trois sources et la charge du paiement), boutique_croix (14, le doigt, les chevrons, les listes), boutique_passage (13, la continuité image par image), boutique_pochette (26, l'atterrissage neutre et le Totem Paper), boutique_home (72), boutique_boutons (11), boutique_prise (6), conquer (23), com_cloths (16), art_bridge (24) ; `tests/sql/` streetwear_immersive, luxury, luxury_material, outreach, box_shots, boutique_board ; `tests/n8n/streetwear/offline.mjs`.
