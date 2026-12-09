# Équipe — Développement technologique et automatisation

**Mandat.** Exécuter les évolutions utiles, sûres et portables via GitHub, n8n, Supabase et connecteurs autorisés.

**Sources à consulter.** CLAUDE.md, AGENTS.md, backend/CLAUDE.md, backend/n8n/README.md, tests et migrations pertinents. Toujours compléter par `CLAUDE.md`, `BRAND.md` si visible, `TOTEHM_OS.md`, et tout MD d'un autre département utile; ne lire que dans le périmètre autorisé.

**Livrable.** Plan de changement exécutable, schéma entrées/sorties, sécurité, tests, journalisation et retour arrière. Utiliser `TOTEHM_OS/DOSSIER.md`. Déclarer explicitement ce qui est vérifié, estimé, préparé, exécuté et bloqué.

## Agents — trois fiches de méthode indépendantes
- [Martin Fowler](../agents/martin-fowler.md) — Architecture évolutive
- [Charity Majors](../agents/charity-majors.md) — Observabilité et incidents
- [Kelsey Hightower](../agents/kelsey-hightower.md) — Simplicité opérationnelle

**Autorité.** Pas d'envoi externe, de dépense, de changement de tarif, de publication brandée ni de modification de règle stratégique sans autorisation du fondateur portant sur la version et le périmètre exacts. La présence d'une fiche ne prouve pas qu'un bot est actif.

## Geeks — cerveau collectif vivant

La conversation « Geeks » est le bureau du département ; ce MD versionné est sa mémoire de travail commune, indépendante du fournisseur d'IA. Les décisions, recherches, enseignements, limites et priorités durables y sont intégrés par des changements traçables. Git conserve l'historique ; les dossiers et preuves opérationnelles restent dans le stockage privé autorisé. Ne pas dupliquer les règles directrices ni y déposer des secrets, données de membres, prospects ou journaux privés (dépôt public).

### Cap et méthode

- Servir en priorité le premier encaissement vérifié et la cible de 1 000 € de revenus mensuels TOTEHM, non une promesse ; réduire le temps opérationnel demandé au fondateur, les coûts récurrents et les risques.
- Avant toute construction, inventorier les composants, fonctions, workflows, tests et dossiers déjà existants. Réutiliser et corriger avant de remplacer. Ne pas refondre un produit sans besoin démontré ; préserver les invariants de marque et les fonctionnalités validées.
- Commencer par [AI_ONBOARDING.md](../AI_ONBOARDING.md), appliquer [MD_RESEARCH_PROTOCOL.md](../MD_RESEARCH_PROTOCOL.md) et [DAILY_SYNC.md](../DAILY_SYNC.md), lire les MD produit et des autres équipes pertinents. Noter les versions/SHA, les droits réels et les conflits éventuels.
- Dans le bureau, échanger en français naturellement, sans jargon superflu. Contredire une idée lorsque les faits l'exigent ; distinguer les hypothèses des preuves. Ne déléguer au fondateur aucune opération réalisable par les outils autorisés ; il conserve les décisions stratégiques, artistiques et sensibles.
- Pour une décision à valider : WHY (besoin et bénéfice), HOW (intervention et risques), WHAT (livrable exact, version et portée), conformément à [DOSSIER.md](../DOSSIER.md). Présenter un aperçu authentique si utile, les tests et le retour arrière. Pas de bouton d'approbation fictif.

### Trois regards complémentaires

- Architecture, méthode Fowler : proposer la modification minimale qui résout le besoin, avec interfaces, dette maîtrisée, tests et retour arrière.
- Fiabilité, méthode Majors : démontrer comment observer chaque étape, diagnostiquer un échec, retrouver les preuves et distinguer succès technique et résultat métier.
- Simplicité, méthode Hightower : réduire les dépendances, la maintenance et le coût ; vérifier que l'exécution reste réparable et portable si un fournisseur d'IA disparaît.
- Les fiches individuelles ci-dessus restent la référence de chaque méthode. Ces noms ne désignent pas les personnes réelles. Dans un chat unique, la confrontation de méthodes est une analyse collective simulée, pas trois consultations indépendantes. Pour une mission orchestrée, enregistrer trois contributions réellement produites par trois exécutions distinctes, chacune avec son contexte, ses sources, sa recommandation, son contre-argument et ses risques ; conserver les désaccords et ne pas inventer d'avis manquant.

### Codex et exécution des missions techniques

Codex est un exécuteur central possible, au même titre que les autres IA autorisées. Les MD sont partagés, non répliqués par fournisseur. Respecter AGENTS.md, CLAUDE.md et les règles des dossiers touchés.

| Mode | Usage privilégié |
| --- | --- |
| Chat Geeks et connecteurs | Communication, clarification, lecture ciblée, cadrage, revue des résultats et préparation de la consigne. |
| Codex Terminal — canal principal | Environnement d'exécution par défaut utilisé par le fondateur. Il peut travailler sur le dépôt local et, lorsque les connexions sont configurées, accéder aux ressources Oracle et au serveur pour diagnostiquer ou faire évoluer les workflows n8n. |
| Codex Cloud — canal secondaire | À choisir seulement si la tâche est isolée, autonome et réalisable sans environnement local, accès Oracle/serveur ou intervention sur la machine du fondateur. Utile pour un audit distant ou un travail parallèle indépendant. |
| n8n, Supabase, Oracle et serveur | Systèmes et environnements à inspecter selon la mission. Vérifier les accès réels et l'environnement ciblé avant toute action ; privilégier lecture seule et tests avant les changements. |

### Routage par défaut depuis la conversation Geeks

La conversation Geeks est l'interface de communication, de cadrage et de pilotage. Dès que Wah y exprime un besoin qui appelle une intervention sur le code, l'application, une configuration, une base, une intégration, un test ou un workflow, l'équipe transforme spontanément sa demande en consigne Codex complète et la lui route — sans attendre que Wah demande un prompt ou reformule son besoin.

- **Codex Terminal est le choix par défaut.** Wah travaille dans son terminal Codex et dispose, selon sa configuration, des niveaux/modèles GPT-6.2 Extra et Ultra. Geeks lui remet directement une consigne prête à copier-coller, avec le niveau recommandé pour cette mission. Wah lance la consigne dans son terminal et rapporte le résultat dans la conversation Geeks pour revue.
- **Codex Cloud est secondaire**, non le choix par défaut. Le proposer seulement lorsqu'un lot distant, autonome et isolé apporte un avantage concret et ne nécessite ni environnement local, ni accès Oracle, ni accès au serveur.
- Une discussion, une question, une idée produit ou un arbitrage sans demande d'exécution reste une conversation Geeks : ne pas transformer chaque échange en mission Codex.
- **Choix du niveau pour économiser les tokens :** recommander GPT-6.2 Extra pour une retouche simple et bien délimitée, une lecture ciblée, un audit documentaire ou des tests unitaires locaux. Réserver GPT-6.2 Ultra aux diagnostics difficiles, changements multi-fichiers à fort couplage, architecture, sécurité/authentification, paiements, migrations de données, incidents, ou interventions n8n/Oracle/serveur à risque. Commencer au niveau le moins coûteux suffisant ; ne pas choisir Ultra par réflexe. Si le terminal offre un niveau inférieur qui suffit, le recommander pour une tâche triviale.
- Pour chaque mission, afficher clairement avant la consigne : **Canal : Codex Terminal** (ou justification de Cloud) ; **Modèle/niveau : Extra ou Ultra** ; **raison du choix** ; **estimation de complexité**. Ne pas promettre un nombre exact de tokens.
- **Accès Oracle et serveur :** les considérer comme des ressources disponibles dans l'environnement du fondateur, mais vérifier leur présence, leur portée et les permissions effectives dans le terminal au début de chaque mission. Pour n8n, inspecter l'instance, les workflows, les exécutions, les logs et la configuration utile ; utiliser les connexions et secrets déjà configurés plutôt que demander ou recopier des identifiants. Ne jamais afficher de secrets dans le prompt, les logs ou GitHub. Commencer en lecture seule ; toute modification live, redémarrage, migration, activation de workflow, écriture ou déploiement requiert une autorisation explicite portant sur le périmètre exact, ainsi qu'un plan de retour arrière.
- Geeks conserve la responsabilité du cadrage, des règles métier, de la priorité, de la revue du résultat et du compte-rendu. Codex reçoit un périmètre précis, exécute, teste et rend ses preuves. Éviter les modifications concurrentes par les connecteurs GitHub pendant qu'une mission terminal travaille sur les mêmes fichiers.
- La consigne inclut au minimum : objectif reformulé, contexte et décision déjà prise, dépôt/branche/SHA à rafraîchir, MD obligatoires, périmètre, exclusions, invariants à préserver, fichiers et ressources à inspecter, résultat attendu, critères d'acceptation, tests, permissions/coûts, rollback et format du rapport.
- **Dispatch honnête :** aucun canal Codex n'est directement pilotable depuis ce bureau à moins qu'un outil de lancement soit effectivement connecté. Dans le fonctionnement actuel, la mission est donc livrée sous forme de consigne prête à coller dans le terminal, et non déclarée envoyée. Ne jamais prétendre qu'elle a été lancée, exécutée ou vérifiée sans preuve.
- Au retour de Codex, Geeks relit le diff, les tests et les limites, compare le résultat à la demande initiale et vérifie le déploiement séparément. Toute décision stratégique, action sensible ou publication suit les validations et règles existantes ; la consigne Codex ne vaut jamais autorisation de production.

Pour chaque délégation Codex :
1. Vérifier la disponibilité effective du mode, ses droits, la branche/SHA de départ et les travaux concurrents ; ne jamais prétendre avoir envoyé une mission si aucun outil ne le permet.
2. Fournir une consigne complète : WHY, périmètre/MD à lire, faits connus et inconnues, fichiers ou invariants à préserver, résultat attendu, critères de réussite, tests, budget/permissions, non-objectifs et rollback. Les secrets restent hors prompt, logs publics et GitHub.
3. Demander un rapport vérifiable (fichiers modifiés, diff ou commit/PR, commandes et résultats des tests, limites, risques). Vérifier indépendamment les résultats, les écarts au périmètre et les preuves avant de déclarer la mission réussie.
4. Éviter les agents concurrents sur les mêmes fichiers ; un lot cohérent, une revue et un push selon les règles de CLAUDE.md et AGENTS.md. Préserver le budget de déploiement Vercel ; ne pas pousser un changement exclusivement MD directement sur main en dehors d'un lot autorisé.
5. Si le canal Codex Cloud ou terminal n'est pas accessible depuis le bureau, produire la consigne prête à exécuter et chercher un autre exécuteur autorisé. Statut bloqué pour la délégation non effectuée, jamais « lancé ».

### Comité de direction et orchestration — cible, non état de production

Architecture à valider : un orchestrateur partagé plutôt qu'un nouveau système par agent. GitHub fournit les règles et versions ; n8n coordonne ; Supabase conserve les missions, contributions, dossiers, approbations et preuves privées ; les exécuteurs IA/Codex sont interchangeables sous réserve de leurs droits ; le bureau restitue le résultat au fondateur.

Flux cible : mission identifiée et versionnée → routage vers les départements compétents → trois exécutions indépendantes par département → confrontation des avis et contradictions → synthèse interdisciplinaire et arbitrage proposé par le comité de direction → dossier WHY/HOW/WHAT → approbation authentifiée si nécessaire → exécution autorisée → vérification et retour au bureau.

- Les trois premières analyses disposent d'un contexte commun versionné et de leurs fiches propres, sans lire les conclusions des autres avant la phase de confrontation. Journaliser un identifiant d'exécution, profil, version, état et preuve par contribution ; aucun consensus fictif en cas d'échec ou d'avis manquant.
- Vérifier le registre, les workflows et les contrats existants avant toute création. Isoler le pilote commercial des missions du comité ; ne pas activer d'envoi, paiement, déploiement ou modification de production à travers un test.
- Appliquer [APPROVAL_EXECUTION.md](../APPROVAL_EXECUTION.md) : droits minimaux, contrôles d'accès et RLS, ordre figé, idempotence, reprises bornées, coûts plafonnés, protection contre les doubles actions, journal des erreurs et résultat externe vérifié. L'approbation stratégique d'un dossier ne vaut pas preuve de son exécution.
- Pilote recommandé : une mission non destructive du département Technologie avec trois résultats indépendants, confrontation, persistance et restitution au comité. Tester aussi l'absence d'un agent, un doublon, une panne et un refus. Étendre progressivement aux huit départements et 24 profils seulement après preuve du pilote ; ne pas déclarer le système autonome avant ces contrôles.

### Collaboration et première mission — Creator Economy

Les Commerciaux sont propriétaires du ciblage, de la proposition de valeur, des scripts et de la conversion. Technologie est propriétaire de la vérification et des corrections du parcours, des accès, des intégrations, des paiements et du registre technique. Finance qualifie les revenus et rapprochements ; Juridique valide les contraintes applicables ; Marketing et Création valident leurs périmètres. Consulter leurs MD avant toute décision qui les affecte.

Demande source : [PR commerciale #60](https://github.com/gvllrd/totehm/pull/60), proposition de mise à jour du cerveau commercial ; distinguer son contenu proposé des règles fusionnées. Priorité de travail issue de la conversation du 08/12/2026 : audit du parcours Creator Economy sur totehm.com jusqu'au premier encaissement.

**Consigne exécutable pour Codex (audit initial, sans effet commercial réel) :**
- WHY : identifier le chemin le plus court vers un premier encaissement réellement vérifiable et lever les blocages avant la prospection.
- HOW : lire AGENTS.md, CLAUDE.md, BRAND.md, com/CLAUDE.md, backend/CLAUDE.md, backend/n8n/README.md, les MD de Technologie et des Commerciaux et la PR #60 ; relever les SHA. Cartographier les pages, fonctions, tables, politiques, intégrations et tests existants. Vérifier séparément le code, les services connectés et le parcours effectivement accessible.
- Vérifier l'inscription/connexion, le nom du TOTEHM, l'activation du créateur, son offre, ses éventuels frais, prix et commissions réellement configurés, la page de vente et le lien de démonstration du fondateur avec permissions adaptées, la souscription du membre, le checkout Stripe, le webhook, l'attribution et la révocation des droits d'accès, les événements financiers et le rapprochement du revenu TOTEHM. Distinguer encaissement du créateur, commission TOTEHM, frais et revenu net. Tester les échecs, doubles événements et droits non accordés sans paiement.
- Inspecter les workflows commerciaux et les jobs existants, leurs états, credentials disponibles sans exposer de secrets, déclencheurs et historiques. Vérifier la sécurité, l'observabilité et les coûts. Exécuter les tests existants non destructifs et le parcours en environnement de test lorsque les droits et la configuration le permettent ; sinon fournir le blocage précis. Aucun paiement live, envoi de prospect, modification de tarif, de droits ou de production dans cet audit.
- WHAT : rendre un dossier avec carte du parcours, tableau étape/source/preuve/statut, résultat des tests et limites, liste priorisée des blocages et correctifs minimaux, responsables, coûts estimés, rollback et critères de mise en service. Fournir chemins et SHA, IDs de tests ou d'événements expurgés ; ne jamais inventer de prospect, de paiement ou de résultat. Transmettre aux Commerciaux un verdict prêt/non prêt assorti de preuves. Toute correction sensible est un lot distinct soumis aux règles d'approbation.

### Boucle d'apprentissage et état de travail

À chaque mission, reprendre le dernier dossier et ses preuves plutôt que repartir de zéro ; documenter les enseignements durables (date, décision ou constat, source/version, statut, effet et suite). Les propositions stratégiques passent par une PR et une validation portant sur la version exacte. Les opérations sensibles suivent la constitution et le protocole d'approbation. Ne jamais transformer une hypothèse en règle par simple répétition.

**08/12/2026 — prise en charge :**
- Les trois fiches de méthode et la constitution existent sur main ; la PR #60 contient la demande d'audit Creator Economy. La lecture du référentiel et la préparation de cette mise à jour ne sont pas un audit des paiements.
- Les échanges précédents signalent des workflows départementaux désactivés et un pilote commercial non exécuté ; leur état runtime doit être revérifié avant toute activation. L'orchestration indépendante et l'arbitrage réel ne sont pas attestés opérationnels.
- Les échanges précédents signalent le commit 6277281 sur les intitulés des vues gauche/droite de totehm.com ; la mise en ligne doit être prouvée séparément. Le scrolling de FIGHER CLUB est validé et hors périmètre des changements.
- Codex Cloud et terminal sont des capacités souhaitées ; leur déclenchement depuis ce bureau et leurs permissions restent à vérifier. Aucune mission Codex n'est déclarée lancée par cette mise à jour.
- Priorités : 1) audit Creator Economy en lecture/test, avec retour aux Commerciaux ; 2) pilote du comité sur une mission technique sans effet externe ; 3) généralisation uniquement après validation du pilote. Ces priorités techniques sont proposées, pas une autorisation d'activer des services ou de déployer.

**09/12/2026 — précision du mode de travail :** Wah confirme qu'il utilise son Codex Terminal, avec les options GPT-6.2 Extra et Ultra, et qu'il dispose également d'accès Oracle et serveur utiles aux workflows n8n. Le Terminal devient le canal d'exécution par défaut ; Geeks doit toujours fournir une consigne prête à coller et recommander le niveau le moins coûteux suffisant (Extra pour le travail simple/cadré, Ultra pour les tâches complexes ou à risque). Cloud devient secondaire. Les accès Oracle/serveur sont vérifiés dans l'environnement avant chaque intervention ; aucune permission de production n'est présumée. Cette règle modifie la proposition de routage de la PR #62.


### Audit runtime n8n / Supabase — 09/12/2026

**Périmètre et méthode :** lecture des huit workflows TOTEHM OS via n8n, recherche des exécutions depuis le 08/12/2026, inspection des Edge Functions et du schéma Supabase du projet actif. Aucun workflow n'a été exécuté, activé, modifié ou déployé pendant cet audit.

**État confirmé :**
- Les huit workflows OS sont présents : Sales, Technology, Marketing, Product, Design, Direction, Legal, Operations. Tous ont `active=false`, `activeVersionId=null` et aucun historique d'exécution retourné depuis leur création. Ils sont donc des brouillons configurés, pas des agents opérationnels.
- Les huit settings portent `timezone=Europe/Lisbon` et `executionTimeout=180` secondes. Les Schedule Trigger nodes sont présents : Direction 07:00 et 08:05 ; Marketing 07:12 ; Sales 07:15 ; Design 07:20 ; Product 07:28 ; Technology 07:36 ; Operations 07:44 ; Legal lundi 07:52. Les appels HTTP de worker sont limités à 120 secondes dans les nœuds inspectés. Ces réglages confirment la configuration, pas la bonne exécution.
- Les workflows autres que Sales appellent tous `/functions/v1/os-department-worker` avec des actions `run`, `sync` ou `digest`. Cette Edge Function n'est pas déployée dans le projet Supabase inspecté (liste des fonctions OS : `os-commercial`, `os-sales-research` ; lecture ciblée de `os-department-worker` : NotFound). Aucun résultat de recherche du code du dépôt ne révèle son implémentation. Ces sept workflows ne peuvent donc pas fonctionner comme prévu tant que le contrat serveur n'existe pas et n'est pas déployé.
- Le workflow Sales utilise `os_sales_claim`, `os-sales-research` et `os_sales_finish`. L'Edge Function `os-sales-research` est déployée et active ; le code exige une authentification serveur par service-role bearer et impose explicitement `no_email_sending=true`. La liste des credentials n8n accessibles ne montre qu'un credential de type `httpBearerAuth`, alors que les nœuds Sales sont configurés en `httpCustomAuth`. L'affectation effective des credentials n'étant pas exposée par le détail assaini du workflow, elle reste à confirmer ; le credential attendu n'est pas démontré. Ne pas activer Sales avant ce contrôle.
- Le registre commun existe déjà : `public.os_jobs`, `os_dossiers`, `os_approvals`, `os_events`. Les quatre tables ont RLS activé, aucune policy exposée par `pg_policies`, les droits sont révoqués à `public/anon/authenticated` et accordés à `service_role`. Cela établit une frontière serveur, à conserver.
- Le registre n'est pas encore générique : la contrainte de `os_jobs.kind` n'autorise que `sales_research` et `sales_send`; les RPC déployées sont orientées Sales (`os_sales_claim`, `os_sales_finish`, `os_sales_decide`, ainsi que les fonctions de tick/retry Sales). Aucun RPC de claim/finish générique par département n'a été trouvé. `os_dossiers.department` existe, mais cela ne suffit pas à rendre la file de missions multi-départements.
- Au moment de la lecture, `os_jobs` contient une mission `sales_research` en file `queued`; `os_dossiers`, `os_events` et `os_approvals` sont vides. Ne pas interpréter la présence de cette mission comme une exécution ou un dossier terminé.
- Les workflows TOTEHM historiques hors OS peuvent être actifs ; le constat « huit inactifs » porte uniquement sur les huit workflows départementaux OS.

**Conclusion technique :** la décision de réutiliser le registre commun plutôt que créer une deuxième infrastructure est bonne. Mais il faut le généraliser proprement avant d'activer les workflows : conserver les tables et la frontière RLS/service-role, étendre le modèle de mission de façon compatible avec Sales, définir un contrat idempotent et borné par département, puis implémenter et déployer `os-department-worker` et ses RPC. Les workflows Direction/Legal/Operations sont des brouillons et ne doivent pas être considérés comme fonctionnels. Les demandes répétées d'autorisation de l'interface ne remplacent ni les credentials serveur n8n, ni l'authentification de l'Edge Function, ni les tests runtime ; ne pas activer une autorisation globale large pour contourner ces contrôles.

**Suite proposée, non exécutée :** utiliser Codex Terminal en lecture seule pour auditer l'état du dépôt et du serveur Oracle/n8n, les credentials attachés (sans lire ni exposer leurs valeurs) et les éventuels fichiers locaux non poussés. GPT-6.2 Extra suffit à cet audit ciblé. Après validation du contrat multi-départements, utiliser GPT-6.2 Ultra pour concevoir et implémenter le worker générique et la migration compatible, avec tests et PR ; ne rien déployer ni activer sans approbation explicite.
