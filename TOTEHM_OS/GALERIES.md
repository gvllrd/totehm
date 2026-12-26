# GALERIES : la demande d'un membre, la réponse d'une galerie

> **Prêt et éteint.** La migration n'est pas appliquée, la fonction n'est pas déployée, le flux n8n n'existe que dans le dépôt. Aucune galerie n'est contactée. Chaque étape d'ouverture demande le oui de Wah.

TOTEHM grave les Visions et les Stories dans le web. **La galerie et son artiste font l'œuvre.**

## Le parcours

1. **Le membre ouvre ses mots.** Dans My requests (`totehm.space/materialize?requests=1`), « Open my words to galleries ». Elles lisent ses mots, ses intentions, son brief, sa ville, son budget et ses photos, jamais son nom ni la valeur d'assurance. Il referme quand il veut : la page et les photos se ferment aussitôt.
2. **La machine choisit.** Elle dort, et se réveille quand un membre, une galerie ou Wah agit. Elle prend les galeries allumées les plus proches : la ville, le pays, puis ailleurs. Une demande d'artiste local reste dans sa ville ou son pays. Trois galeries par demande, trois demandes à la fois par galerie, jamais deux fois la même demande.
3. **Wah lit la lettre entière**, avec son adresse exacte et son rappel, sur `totehm.space/galleries`, puis l'envoie ou l'écarte. Une lettre approuvée part dans la minute.
4. **La galerie répond** depuis son lien privé, sans compte. Elle accepte telle quelle, ou contre-propose un artiste, un prix, une taille, un délai. Elle peut décliner et ne plus rien recevoir. Sept jours, un seul rappel deux ou trois jours avant la fin.
5. **Wah montre la réponse au membre** ou l'écarte.
6. **Le membre choisit.** La demande passe à `accepted` avec l'artiste et le prix retenus, les autres propositions se ferment, l'atelier écrit le devis comme pour toute demande. Le membre ne paie qu'un devis accepté.

## Les trois modes

| Mode | Ce qui part | Ce que lit le membre |
|---|---|---|
| **Off** (valeur de départ) | Rien. Rien ne s'écrit. | My requests ne change pas |
| **With my approval** | Chaque lettre après l'accord de Wah | Chaque réponse après l'accord de Wah |
| **Automatic** | Les lettres seules, au même rythme | Chaque réponse, tout de suite |

« Automatic » n'est pas compatible avec la règle « Le fondateur voit l'email entier avant tout envoi » de [TOTEHM OS](../TOTEHM_OS.md#dossier-et-signature) : il demande une décision de Wah.

## Ce qui protège

- **Deux verrous.** Le mode, sur le bureau. Le secret Supabase `TOTEHM_OUTREACH_APPROVED`, partagé avec la prospection des [créateurs](VENTE-CREATEURS.md) : l'ouvrir ouvre les deux.
- **Rien sans conditions ni pied de mail.** Tant que `gallery_terms` ou `sender_footer` est vide, ou qu'une lettre contient un champ inconnu, tout reste bloqué et le bureau dit quoi écrire. `sender_footer` sert aussi aux emails des créateurs.
- **Ce qui est lu est ce qui part.** La lettre se fige à son écriture, conditions comprises. Une correction ne touche que les lettres suivantes.
- **Une lettre, une fois.** Elle est réservée avant l'envoi et garde sa clé chez Resend. Une panne ne perd aucune galerie. Un envoi sans reçu se réessaie pendant 23 heures, puis passe dans « Letters that did not leave ».
- **Une panne se dit.** Le bureau montre ce qui attend, les mots de Resend et la touche « Send them now ». Le passage n8n échoue si aucune lettre ne peut partir.
- **Aucune boucle.** La base appelle la fonction une fois par geste (`_gallery_wake`), avec une clé qui sert une fois. Un seul passage par jour, par n8n, porte ce qui dépend d'une date : rappel, délai, galerie suivante, nouvel essai après une panne. Rien ne dépend du flux « Dispatch V2 », en pause.
- **Les données restent au serveur.** Tables fermées par RLS, sans droit direct. Le lien privé est la clé de la page, le jeton reste dans le fragment de l'adresse, la page n'est pas indexée et ses données ne restent pas en cache.
- **Wah reçoit une note** quand une lettre ou une réponse l'attend : tout de suite pour du nouveau, puis au passage du lendemain matin si rien n'a bougé.

## Où c'est

| Pièce | Rôle |
|---|---|
| `backend/supabase/migrations/20261226210000_gallery_offers.sql` | Tables, règles, rythme, textes. Son retour arrière est dans `backend/supabase/rollback/` |
| `backend/supabase/functions/gallery/` et `_shared/gallery.ts` | La porte de la galerie et l'envoi (à déployer sans vérification JWT) |
| `backend/n8n/workflows/n8n_gallery_offers.js` | Le passage du jour, avec contrôle du reçu |
| `space/invitation.html` · `space/galleries.html` | La page de la galerie · le bureau de Wah |
| `space/materialize.html` | L'accord du membre et les propositions, dans My requests |

Réglages dans `outreach_settings` : `gallery_count` (3), `gallery_days` (7), `gallery_terms`, `sender_footer`. Textes dans `outreach_templates` : `invitation`, `invitation_reminder`, `invitation_answer`, `invitation_chosen`, `invitation_closed`.

## Avant d'ouvrir

**Wah décide**
- [ ] Les conditions des galeries : commission et son assiette, qui vend, qui encaisse et facture, TVA, quand chacun est payé. La cible de 30 % de [La vision](../LA_VISION.md) attend cette décision.
- [ ] Le pied de mail : raison sociale et adresse postale.
- [ ] Les galeries à inviter. La base n'en contient aucune. Elles s'ajoutent dans `higher.boutique/conquer`, avec l'adresse professionnelle qu'elles publient, puis s'allument sur le bureau. Conquer ne demande pas le pays : sans `country`, une galerie est proche par sa ville seulement.
- [ ] Les cinq textes. Les lettres sont en anglais.
- [ ] Le passage n8n, un appel par jour. Les automatismes en boucle sont arrêtés ([La vision](../LA_VISION.md), « Coût »). Sans lui, chaque geste réveille toujours la machine, et les rappels attendent le geste suivant.

**À vérifier**
- [ ] Un avocat relit la prospection professionnelle dans chaque pays visé, la conservation des adresses et le partage des mots d'un membre avec une galerie.
- [ ] `atelier@higher.boutique` reçoit bien les réponses (alias ImprovMX, voir [backend](../backend/README.md)).
- [ ] `gallery_first` et `gallery_followup`, les anciennes lettres de Conquer, annoncent d'autres conditions (acompte, parts, exclusivité). Ne pas les envoyer avant de les accorder avec celles-ci.

## Ouvrir

1. Sauvegarder, puis appliquer la migration. Rejouer `select value from outreach_settings where key = 'gallery_mode'` : `off`.
2. Déployer la fonction `gallery` sans vérification JWT.
3. Créer le flux n8n (un passage par jour, à l'heure réglée dans n8n) et l'exécuter une fois : son reçu dit `locked`.
4. Écrire les conditions et le pied de mail sur le bureau. Ajouter une galerie de test avec une adresse à soi, l'allumer, passer en « With my approval ».
5. Passer `TOTEHM_OUTREACH_APPROVED` à `enabled`, puis dérouler une demande de test jusqu'au choix.
6. Éteindre la galerie de test, allumer les vraies.

**Arrêter** : « Off » sur le bureau. Plus rien ne s'écrit ni ne part. Les pages déjà ouvertes se lisent jusqu'à leur date et les réponses s'enregistrent.

## Vérifier

```bash
node tests/fn/gallery-sql.mjs
node tests/fn/gallery-function.mjs
node tests/n8n/gallery-offers.mjs
cd tests/browser && node space_galleries.mjs
```

Le dernier joue les trois personnes dans trois vraies pages, sur une base en mémoire : accord, lettre approuvée, contre-proposition, choix, fermeture. Aucun email, aucun compte réel.
