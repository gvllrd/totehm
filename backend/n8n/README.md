# n8n · Oracle Cloud

## Essais Streetwear

Depuis la racine du dépôt :

```bash
node tests/n8n/streetwear/offline.mjs
```

Le banc exécute les Code nodes des exports archivés dans `tests/n8n/streetwear/snapshots/`.
Les requêtes HTTP et les RPC de base sont simulées ; aucun secret ni accès réseau n'est fourni.
Le résultat est écrit dans `tests/n8n/streetwear/results.json`. Les versions de source sont dans chaque
snapshot. Le modèle E préparé provient du commit `7bdd1223c2469f0d9bf5f3108e6959ad4dd27fb2`.

59 scénarios passent : refus anonymes, décisions de réservation, sept concepts, reprise de notification,
reprise d'agrandissement, brouillon Printful, métadonnées/photos du catalogue et suivi préparé.
Les décisions des RPC sont simulées : ce banc ne valide ni les verrous PostgreSQL ni les fournisseurs réels.

Les six défauts détectés sont des blocages, pas des succès de la chaîne : CONFIG publié avec `process.env`
dans B/C/D/E ; brouillon E sans vérification d'origine ni exclusion TEST ; distribution des expéditions
par F encore arrêtée avant E. Le E préparé est testé séparément et n'est pas publié.

F publié reste le catalogue corrigé. B/C/D/E doivent être raccordés et publiés ensemble avec un
`stripe-webhook` qui authentifie son appel à B. La réception Telegram et la distribution Printful sont
à raccorder dans le même lot, en conservant les autres usages du bot partagé.

Le contrôle manuel T vérifie des booléens sans envoyer de message ni de commande. Ses contrôles de
protection peuvent passer alors que `stripe_test_key`, `stripe_test_webhook` ou Telegram restent absents.
Les deux secrets Stripe TEST doivent être installés côté Supabase avant un achat fictif.
Une pièce TEST reste exclue de génération et de fabrication ; le pilote fournisseurs est distinct,
avec coût plafonné, commandes Printful en brouillon et expédition simulée vers une adresse de test.

---

```
Domaine   n8n.higher.boutique   (DNS Vercel, enregistrement A)
Serveur   Oracle Cloud Infrastructure, Ubuntu
Chemin    ~/n8n-server
Rôle      automatisation Totehm Cloth
Fuseau    Europe/Lisbon
```

Connexion :

```bash
ssh -i ~/totehm/oracle/oracle-vm-ssh ubuntu@<ip>
```

Les clés SSH restent dans `~/totehm/oracle/` en `chmod 400`, gitignoré.
**Ne jamais les déplacer dans `backend/`.**

---

## Caddyfile

```
n8n.higher.boutique {
    reverse_proxy n8n:5678
}
```

Caddy obtient et renouvelle le certificat TLS tout seul, à condition
que le DNS pointe correctement et que les ports 80 et 443 soient ouverts.

---

## .env — sur le serveur uniquement

```bash
N8N_USER=...
N8N_PASSWORD=...
N8N_ENCRYPTION_KEY=...     # openssl rand -hex 32
```

Sans `N8N_ENCRYPTION_KEY` fixe, n8n en génère une au démarrage et
**tous tes credentials deviennent illisibles au redémarrage suivant**.

---

## ⚠️ Deux points à traiter avant d'y faire passer des commandes

**1. L'IP publique est éphémère.**
Sur OCI, une IP éphémère est libérée si l'instance est arrêtée ou
redémarrée, et tu en récupères une différente. L'enregistrement A
pointe alors dans le vide, Caddy ne renouvelle plus son certificat,
et **tous les webhooks tombent en silence** — commandes perdues,
aucune alerte.

Correction : OCI → Networking → Reserved public IPs → réserver,
puis assigner à la VNIC. Gratuit tant qu'elle est attachée, 5 minutes.

**2. Ubuntu 20.04 est en fin de vie** (avril 2025).
Plus de correctifs de sécurité sur une machine exposée en 80/443
qui recevra des webhooks de paiement. Pas urgent, mais à planifier :
22.04 ou 24.04.

---

## Frontière avec Supabase

n8n **n'accorde jamais** l'accès Higher. Cette décision appartient
exclusivement à `stripe-webhook` et à la table `stoner_access`.

n8n s'occupe de Totehm Cloth : génération d'image, upscale, Printful,
email de confirmation. Deux systèmes, deux responsabilités, aucun
recouvrement.

## Flux L — l'étude de matière du Luxe (11/11/2026)

`workflows/n8n_L_luxury_material.js` EST la source du flux publié
(« TOTEHM L — Luxury material study »), écrite avec le SDK n8n et posée
depuis la session cloud par le MCP n8n : plus besoin de la machine de Wah
pour publier un flux. Toutes les 15 minutes il réserve au plus trois pièces
(`luxury_material_due`), signe leur image, la fait lire par un modèle de
vision et écrit l'étude (`luxury_material_set`). Les deux RPC sont réservées
à `service_role` : un membre ne déclenche jamais un appel payant.
⚠️ Le parseur du SDK refuse toute méthode native (`join`, `map`…) hors d'un
nœud Code : le code d'un nœud s'écrit en UNE chaîne, avec des `\n`.

## Flux M — le recto et le verso d'une pièce Streetwear

`workflows/n8n_M_mockups.js` EST la source du flux « TOTEHM M — Mockups recto ·
verso », posé depuis la session cloud et NON publié : on l'exécute à la main
(n8n, MCP) ou avec la clé de service. `mockups` rend, pour une pièce (`cloth_id`)
ou une démo (`demo_id`), le RECTO — l'aperçu Printful du produit, broderie Higher
comprise, que le générateur de maquettes du Champion S149 ne sait pas dessiner —
et le VERSO — le générateur, dos, avec le fichier composé ; avec `catalog`, il pose
l'œuvre sur un produit générique du catalogue (face et dos). `generate` fait 1 à 3
œuvres de démo par le prompt exact de B, sur une box d'un TOTEHM ou un EXEMPLE sans
compte (texte, mini-boxes, et une photo d'exemple faite dans la même exécution,
lue par le même modèle de vision et la même consigne que B), composées hors
commande par `compose-artwork` (`demo:true`, une à la fois : deux ensemble
dépassent les 2 s de calcul d'une fonction). `photo` fait une photo d'exemple,
`catalog` lit le catalogue Printful, `assets` relit en base64 le seau public
`higher_boutique` ou un fichier de démo. ⚠️ Un nœud Code n'envoie pas d'octets
bruts (un Buffer part en JSON) et un gabarit avale les barres obliques inverses.

## GEK-003 — Creator Economy

Le pilote réutilise le registre Sales et l’instance n8n Oracle. Le workflow `dxwbF8zRFSxXtYdl` est publié en version interne `3003c6f7-7911-45db-b092-a3488fe5bff4`. Il n’a ni horaire ni webhook. Le workflow Direction autorisé reste inactif. Son entrée interne est réservée au workflow Direction existant et reçoit `{ mission, dossier }`. Elle enregistre la mission puis la version fournie par les Vendeurs, sans journaliser le contenu dans les exécutions. La préparation des sources se fait en amont. Pour le premier dossier, les sources ont été vérifiées directement et le dossier a été inscrit côté serveur sans appel de modèle de recherche. Les workflows historiques Direction et Sales gardent leurs versions inactives. Après ouverture, le fondateur ouvre `/os` en conversation privée pour consulter le dossier ou le résultat.

Depuis la racine, le test local du pilote s’exécute avec `deno test --node-modules-dir=none tests/fn/gek003.mjs`.

### Mise en service et reprises

- Les opérateurs confirment l’identité TOTEHM exacte du fondateur et sa liaison Telegram existante. Les contrôles lisent `boutique_admins` et `profiles` à chaque accès. Le bureau reste fermé tant que la liaison, les droits et la réception privée ne sont pas prouvés. L’identifiant épinglé est un UUID TOTEHM configuré côté serveur, jamais un identifiant Telegram saisi ou forcé.
- `os-gek003` rejette toute requête dépourvue d’une capacité active. Les capacités `OS_GEK003_DIRECTION_TOKEN`, `OS_GEK003_SALES_TOKEN`, `OS_GEK003_MONITOR_TOKEN` et `OS_GEK003_RUNNER_TOKEN` sont distinctes et ne donnent aucun accès direct à la base. Les deux premières correspondent aux credentials Bearer n8n. La passerelle v2 peut lire leurs empreintes à durée limitée dans `os_pilot_capabilities` (RLS, lecture serveur seule). n8n conserve les jetons Direction et Vendeurs chiffrés. Leurs empreintes expirent le 16/12/2026, rotation avant l’échéance si le pilote continue. Les deux rôles ont été contrôlés depuis Oracle, dont le rejeu de la mission existante sans nouvelle création et les refus croisés. Aucun jeton de runner ni de supervision n’est actif. La passerelle et le bureau ont des interrupteurs indépendants `OS_GEK003_GATEWAY_ENABLED` et `OS_GEK003_TELEGRAM_ENABLED`. `OS_GEK003_FOUNDER_ID` épingle le compte vérifié. Éviter les journaux d’exécution n8n contenant des entrées ou sorties.
- Sur Oracle, `/opt/totehm-gek003` contient le superviseur, les unités inactives et les binaires vérifiés Node 24.18.0 et Codex 0.175.0. Les opérateurs configurent une authentification dédiée et un modèle autorisé selon le quota disponible. Les fichiers d’exécution et le nom du modèle sont sous contrôle de root. Les comptes distincts `totehm-gek003` et `totehm-gek003-codex` sont non privilégiés. La seule délégation sudo autorise le premier à appeler `/opt/totehm-gek003/codex-check` **sans argument** comme le second, avec réinitialisation d’environnement. Le systemd Oracle ne prend pas en charge `LoadCredential`. Le superviseur ouvre `/etc/totehm-gek003/runner-token` sans suivre de lien symbolique et exige un fichier régulier `root:totehm-gek003` en mode `0640`. Garder son répertoire sous contrôle de root. Le compte Codex ne doit jamais appartenir à ce groupe. Le compte Codex utilise uniquement sa propre authentification, un répertoire temporaire, lecture seule et outils shell/web désactivés. Vérifier ces restrictions et les versions avant d’activer le timer.
- Une référence Telegram expire au bout de 20 min. Une décision enregistrée se relit sur le même message en cas de perte d’accusé. La reprise d’une prise avant lancement a trois tentatives au plus, avec un bail de 90 s prolongé pendant le traitement. Une approbation autorise un lancement dans les 24 h. Le runner limite Codex à 110 s et journalise l’usage réel du modèle dans le registre. Il renvoie le même résultat en cas d’accusé incertain. Un arrêt après lancement échoue sans relancer le modèle. Une retouche demande une révision liée et conserve l’ancienne version. Toute nouvelle exécution coûteuse doit être couverte par une version nouvellement approuvée.
- La preuve de bout en bout consiste à obtenir un clic authentifié sur la proposition, une tâche interne, un rapport Codex relié à son empreinte et une acceptation finale sans nouvelle tâche. Comparer les compteurs d’envoi, décisions, tâches, rapports et coûts du registre. Les sources enregistrées sont contrôlées indépendamment du jugement de Codex et la vérification d’empreinte est mécanique. Les lectures web utiles à la qualification sont effectuées avant la signature.

### Retour arrière

1. Désactiver `OS_GEK003_TELEGRAM_ENABLED` et définir `OS_GEK003_GATEWAY_ENABLED=false` si l’accès à la configuration le permet. Faire expirer les lignes actives de `os_pilot_capabilities` pour couper immédiatement les nouveaux jetons. Dépublier uniquement le workflow pilote. Arrêter et désactiver son timer et son service Oracle, puis révoquer les quatre capacités si nécessaire.
2. En cas de régression membre, restaurer le bundle `bot-reply` v45 (snapshot opérateur local `~/.local/state/totehm/gek003-rollback/bot-reply-v45.json`) au même endpoint, avec sa configuration JWT précédente. Vérifier `getWebhookInfo` via la sonde de santé existante, sans reconfigurer le webhook Telegram. `os-commercial` v2 maintient la séparation des lectures historiques. Son bundle v1 est conservé pour comparaison et ne doit être restauré qu’avec protection équivalente des dossiers pilotes.
3. Conserver les migrations et toutes les preuves. Corriger la base par migration additive. Maintenir le verrou historique `sales_send` et vérifier que les workflows non pilotes gardent leur état.

## Demandes artistiques V2

`workflows/n8n_creation_dispatch.js` traite les dossiers V2 Streetwear, Luxury et Artwork chaque minute. La fonction de service `creation_dispatch` lit les décisions commises, qualifie les dossiers recevables et journalise leur orientation avec l’identifiant d’exécution n8n. Les exécutions concurrentes et répétées ne dupliquent pas une décision. Conquer affiche la prochaine action. Aucun original ni texte de box ne sort de la base pendant ce traitement.

La qualification est le contrôle d’entrée. L’accord de l’artiste, les conditions du devis et sa validation suivent les étapes métier existantes. A–F, L et M servent les commandes historiques. La file V2 prépare la suite après règlement confirmé. Aucun dispatch vers Printful ni vers un artiste par ce workflow.

Recette avec `node tests/fn/totehmization-sql.mjs`, `node tests/n8n/streetwear/offline.mjs` et les exécutions de Creation dispatch V2. Pour suspendre l’automatisation V2, dépublier le workflow. Les décisions en attente restent dans le journal et reprennent à la réactivation. Le routeur hors ligne `n8n_creation_review.json` sert de référence pour les anciennes tâches de revue.

## Galeries

`workflows/n8n_gallery_offers.js` porte le passage du jour des lettres aux galeries : rappel, délai, galerie suivante, nouvel essai après une panne. Il appelle la fonction `gallery` avec la clé de service, puis contrôle son reçu : `locked` (secret Supabase fermé), `off`, `review` ou `auto`, avec ce qui est écrit, parti, en attente et en échec. L’exécution échoue si aucune lettre ne peut partir. Le reste du temps, la base réveille la fonction elle-même à chaque geste, sans n8n.

Recette avec `node tests/n8n/gallery-offers.mjs`. La source est dans le dépôt, le flux n’est pas créé dans n8n : voir [Galeries](../../TOTEHM_OS/GALERIES.md#ouvrir).
