# APPELS D'OFFRES : la demande d'un membre part aux maisons de sa ville

> **En place et éteint.** La base et les pages sont en ligne, le mode est `off`. La fonction `gallery` n'est pas déployée, le flux n8n n'existe que dans le dépôt. Aucune galerie, aucun salon n'est contacté. Chaque étape d'ouverture demande le oui de Wah.

Une demande **Artworks** part aux galeries de la ville du membre : elles créent l'œuvre, ou proposent une pièce qu'elles ont déjà et qui dit ses mots. Une demande **Luxury** part aux salons de tatouage de la ville. TOTEHM tient l'interface et grave ; **la galerie, le salon et leur artiste font l'œuvre.**

## Le parcours

1. **Le membre envoie sa demande.** Le récapitulatif de totehm.space dit à qui elle part (« Sent to the galleries of Lisbon ») et ce qui s'y lit : ses mots, ses photos, sa ville, son budget. Jamais son nom, ni la valeur d'assurance. Une touche la retient (« Not now »). Son acompte payé ouvre l'appel. Il peut aussi l'ouvrir ou le refermer depuis sa TOTEHM Card (`/cards`).
2. **La machine lit la ville**, une fois tous les quatre-vingt-dix jours, dans Overture Maps, un annuaire ouvert des lieux : les galeries ou les salons situés dans ses vraies limites, avec l'adresse email qu'ils publient. Ni maison fermée, ni maison douteuse. À Lisbonne, 256 galeries dont 187 avec une adresse ; à Paris, 1 870 dont 1 053 (version 2026-12-16.0). Aucun site n'est ouvert, aucune adresse n'est devinée. Les maisons sans adresse attendent sur le bureau, avec leur site.
3. **Elle écrit aux maisons de la ville** : d'abord celles que Wah a ajoutées, puis les plus sûres de l'annuaire, cent au plus par demande (`gallery_most`, jusqu'à cinq cents). Le bureau le dit quand la ville en compte davantage. Le pays ne complète que si la ville a moins de trois maisons, jamais plus loin. Trois demandes à la fois par maison, une adresse jamais deux fois, un refus vaut partout.
4. **Wah lit l'appel entier** sur `totehm.space/galleries` : les mots, la lettre, chaque adresse et sa lettre. Il en retire, en ajoute, puis donne un seul accord. Seules les lettres qu'il a lues partent.
5. **La maison répond** depuis son lien privé, sans compte, ou par retour d'email à `atelier@higher.boutique` : Wah retrouve sa référence sur le bureau et écrit la réponse à sa place (« Write their answer »). Elle dit l'artiste, le prix, la taille, le délai ; pour une pièce existante, le titre, la taille et une photo sont obligatoires. Sept jours, un seul rappel.
6. **Wah montre la réponse au membre** ou l'écarte.
7. **Le membre choisit** dans sa Card. La demande passe à `accepted` avec l'artiste et le prix retenus, les autres propositions se ferment, l'atelier écrit le devis. Le membre ne paie qu'un devis accepté.

## Les trois modes

| Mode | Ce qui part | Ce que lit le membre |
|---|---|---|
| **Off** (valeur de départ) | Rien. Aucune ville n'est lue | Le récapitulatif et la Card n'en disent rien |
| **With my approval** | Chaque appel après l'accord de Wah | Chaque réponse après l'accord de Wah |
| **Automatic** | Les appels seuls | Chaque réponse, tout de suite |

« Automatic » est ce que demande Wah à terme (31/12/2026 : « transmettre automatiquement la demande à toutes les galeries de la ville »). Il contredit la règle « Le fondateur voit l'email entier avant tout envoi » de [TOTEHM OS](../TOTEHM_OS.md#dossier-et-signature) : l'allumer demande sa décision écrite.

## Ce qui protège

- **Deux verrous.** Le mode, sur le bureau. Le secret Supabase `TOTEHM_OUTREACH_APPROVED`, partagé avec la prospection des [créateurs](VENTE-CREATEURS.md) : l'ouvrir ouvre les deux.
- **Rien sans conditions ni pied de mail.** Tant que `gallery_terms` ou `sender_footer` est vide, ou qu'une lettre contient un champ inconnu, tout reste bloqué et le bureau dit quoi écrire.
- **Ce qui est lu est ce qui part.** La lettre se fige à son écriture. L'accord nomme chaque lettre lue : une maison arrivée entre-temps attend le suivant.
- **Les adresses de la carte ne servent qu'aux appels.** Leur statut `listed` les tient hors de la file de prospection de Conquer.
- **Une lettre, une fois.** Elle est réservée avant l'envoi et garde sa clé chez Resend. Un envoi sans reçu se réessaie pendant 23 heures, puis passe dans « Letters that did not leave ».
- **Aucune boucle.** La base appelle la fonction une fois par geste (`_gallery_wake`), avec une clé qui sert une fois ; la fonction répond aussitôt et travaille derrière. Un seul passage par jour, par n8n, porte ce qui dépend d'une date.
- **Aucun secret chez Vercel.** La page qui lit les villes n'a que la clé publique. La base lui nomme une ville contre une clé tirée à chaque lecture, qui vit dix minutes : sans elle, rien n'est lu.
- **Les données restent au serveur.** Tables fermées par RLS. Le lien privé est la clé de la page, son jeton reste dans le fragment. La photo d'une réponse se range hors du dossier du membre, qui ne la lit qu'une fois la proposition montrée. Refermer l'appel ferme les pages et les photos. Les lettres closes perdent leur texte après quatre-vingt-dix jours.
- **Wah reçoit une note** quand un appel, une lettre ou une réponse l'attend.

## Où c'est

| Pièce | Rôle |
|---|---|
| `backend/supabase/migrations/20261231120000_totehmize_every_answer.sql` | Le dossier complet du membre, et son accord (`call`) |
| `backend/supabase/migrations/20261231140000_gallery_offers.sql` | Tables, règles, rythme, textes. Retours arrière dans `backend/supabase/rollback/` |
| `backend/supabase/functions/gallery/`, `_shared/gallery.ts` | La porte de la maison, l'envoi (à déployer sans vérification JWT) |
| `space/api/houses.mjs` | La lecture d'une ville : les maisons dans Overture Maps, ses limites dans OpenStreetMap. Chez Vercel, parce qu'une fonction Supabase calcule deux secondes au plus et qu'une grande ville en demande cinq |
| `backend/n8n/workflows/n8n_gallery_offers.js` | Le passage du jour, avec contrôle du reçu |
| `space/invitation.html` · `space/galleries.html` | La page de la maison · le bureau de Wah |
| `tools/creation.js` · `space/materialize.html` | L'accord dans le récapitulatif · les propositions dans la Card |

Réglages dans `outreach_settings` : `gallery_least` (3), `gallery_most` (100), `gallery_days` (7), `gallery_terms`, `sender_footer`. Textes dans `outreach_templates` : `invitation` (galeries), `invitation_studio` (salons), `invitation_reminder`, `invitation_answer`, `invitation_chosen`, `invitation_closed`.

## Avant d'ouvrir

**Wah décide**
- [ ] Les conditions : commission et son assiette, qui vend, qui encaisse et facture, TVA, quand chacun est payé. La cible de 30 % de [La vision](../LA_VISION.md) attend cette décision.
- [ ] Le pied de mail : raison sociale et adresse postale.
- [ ] Les six textes. Les lettres sont en anglais.
- [ ] Le passage n8n, un appel par jour. Sans lui, chaque geste réveille toujours la machine, et les rappels attendent le geste suivant.

**À vérifier**
- [ ] Un avocat relit, pays par pays : la prospection professionnelle, l'adresse d'un tatoueur indépendant (donnée personnelle), sa conservation, le partage des mots et des photos du membre, la politique de confidentialité qui doit le nommer.
- [ ] `atelier@higher.boutique` reçoit bien les réponses (alias ImprovMX, voir [backend](../backend/README.md)).
- [ ] Le plafond d'emails du compte Resend : une seule demande peut écrire cent lettres, plus leurs rappels.
- [ ] La réputation de `higher.boutique`, qui porte aussi les emails des membres : un sous-domaine réservé aux appels, et `gallery_most` bas au début, relevé peu à peu.
- [ ] Les salons de tatouage travaillent-ils le cuir ? Leur lettre parle d'une pièce que le membre possède ; les premières réponses le diront.
- [ ] `gallery_first` et `gallery_followup`, les anciennes lettres de Conquer, annoncent d'autres conditions (acompte, parts, exclusivité). Ne pas les envoyer avant de les accorder avec celles-ci.

## Ouvrir

La base et les pages sont en ligne. Contrôle avant de commencer : `select value from outreach_settings where key = 'gallery_mode'` rend `off`, et `POST https://www.totehm.space/api/houses` sans clé répond 404 `not_found`.

1. Déployer la fonction `gallery` sans vérification JWT.
2. Créer le flux n8n (un passage par jour) et l'exécuter une fois : son reçu dit `locked`.
3. Écrire les conditions et le pied de mail sur le bureau. Passer en « With my approval ».
4. Passer `TOTEHM_OUTREACH_APPROVED` à `enabled`. Dérouler une demande de test dans une ville où la seule adresse est à soi : ajouter cette adresse sur le bureau, retirer toutes les autres de l'appel, aller jusqu'au choix.

**Arrêter** : « Off » sur le bureau. Plus rien ne s'écrit ni ne part. Les pages déjà ouvertes se lisent jusqu'à leur date et les réponses s'enregistrent.

## Après l'ouverture

**Les expositions** (Wah, 31/12/2026) : les maisons qui répondent forment un réseau où totehm.space expose les objets racontés, les pièces Luxury reprises par un artiste, puis les œuvres. Le propriétaire d'un objet peut déjà dire sur sa Card qu'il l'ouvre aux expositions (« Open to exhibitions », `totehm_cards.exhibitions`) : TOTEHM peut le lui demander, rien ne sort sans son oui. Le reste n'est pas construit, et une exposition ne s'annonce que lorsqu'une maison a dit oui.

## Vérifier

```bash
node tests/fn/gallery-sql.mjs
node tests/fn/gallery-function.mjs
node tests/n8n/gallery-offers.mjs
npm install && node tests/node/houses.mjs
cd tests/browser && node space_galleries.mjs && node space_request.mjs - Q
```

`space_galleries.mjs` joue les trois personnes dans trois vraies pages, sur une base en mémoire : ville lue, un accord, une œuvre trouvée, une contre-proposition, le choix, la fermeture. Aucun email, aucune carte réelle.
