# TOTEHM OS — Synchronisation quotidienne et économique du contexte

> Procédure pour la revue des projets par les huit départements. Un **cycle commun** réduit le coût en tokens et les notifications; il n'affirme pas que huit agents indépendants sont connectés.

## 1. Lire l'état récent, pas tout le projet
- À chaque cycle quotidien, vérifier l'identifiant du dernier commit de `gvllrd/totehm:main` et la dernière version de la branche de gouvernance `totehm-os/foundation-20261207` (PR #59 tant qu'elle n'est pas fusionnée).
- Comparer ces identifiants au dernier point de contrôle disponible dans le registre opérationnel partagé. Si aucun point de contrôle n'existe, établir un **premier état initial** en le signalant.
- Demander la liste des fichiers réellement modifiés depuis ce point. Lire `LA_VISION.md`, `AGENTS.md`, `MARQUE.md`, `README.md` s'ils ont changé ou si une règle est nécessaire, puis seulement les `<produit>/README.md` et documents touchés pertinents.
- Consulter la version complète d'un MD si l'agent découvre une contradiction ou une règle ambiguë; ne pas prétendre connaître un document qu'il n'a pas consulté.
- Conserver le point de contrôle (SHA, horodatage, domaines modifiés, sources, lacunes, conclusion) dans une mémoire **persistante et autorisée** telle que le registre de travail, pas dans une simple réponse éphémère. Si l'écriture n'est pas possible, intégrer les SHA au compte-rendu et signaler l'absence de sauvegarde.

## 2. Vérifier la réalité des sites concernés
- Le code sur GitHub n'est **pas** une preuve de production. Pour toute fonctionnalité ou offre déterminante modifiée, inspecter la page publique pertinente de `totehm.com`, `figher.club`, `higher.boutique` ou `totehm.space`, et, lorsque disponibles, les tests ou informations de déploiement. Noter URL, heure, ce qui est vérifié et ce qui ne l'est pas.
- Ne pas télécharger ni relire les quatre sites entiers chaque jour. Priorité aux parcours qui peuvent bloquer achat, abonnement, découverte ou prospect.
- Ne jamais tester un paiement réel, changer un prix, accéder à des comptes privés, envoyer un email, modifier la production ou extraire des données utilisateurs sans autorisation et moyen approprié.

## 3. Distribution du delta aux départements
| Équipe | Ce qu'elle doit vérifier au quotidien | Recherche approfondie |
|---|---|---|
| [Directeurs](departments/directeurs.md) | Risques, opportunités et temps du fondateur | Quand un arbitrage est nécessaire |
| [Créatifs](departments/creatifs.md) | Changements de marque et textes approuvés | Quand un document doit être produit |
| [Persuasifs](departments/persuasifs.md) | Public, bénéfice, messages et acquisition | Quand un test est justifié |
| [Vendeurs](departments/vendeurs.md) | Offres, tarifs, prospects et réponses | Recherche ciblée selon le registre commercial |
| [Geeks](departments/geeks.md) | Parcours client, code, dépendances et corrections de sécurité | Quand un changement ou une friction est vérifié |
| [Financiers](departments/financiers.md) | Encaissements, coûts et rapprochements autorisés | En cas de nouvel événement, d'alerte ou d'écart |
| [Avocats](departments/avocats.md) | Offres, CGV, confidentialité, canaux et pays | Veille ciblée ou changement critique |
| [Robots](departments/robots.md) | Workflows, intégrations, erreurs et preuves d'exécution | Quand un workflow change ou échoue |

Chaque équipe peut consulter les MD des autres départements qui l'aident. Elle indique **changement / inchangé / non vérifié**; « inchangé » n'est acceptable que si la vérification correspondante a été réellement faite.

## 4. Production concrète
- À la commande isolée `H`, appliquer immédiatement la règle de `TOTEHM_OS.md`, section Cadence de travail : consignes coordonnées et vérifiables pour chaque département, en plus de l'arbitrage unique. Ne pas attendre le prochain digest. La distribution effective dépend des outils et des droits vérifiés.
- En parallèle du relevé, choisir une seule priorité vers un encaissement réel et achever **au moins un travail substantiel**, à présenter sous forme de dossier de décision conforme à `TOTEHM_OS/DOSSIER.md` : prospection réellement recherchée et argumentaire complet, version intégrale de texte de vente, correction documentée, ou dossier légal complet et sourcé. Aucun simple plan ni feuille de tâches.
- Les équipes confrontent leurs avis; le comité arbitre et assemble **un seul dossier de synthèse pour le fondateur**, dont le recto est obligatoirement **WHY (pourquoi) → HOW (comment les équipes exécutent) → WHAT (livrable exact + signature)**. Une illustration utile et vérifiée accompagne le dossier si elle améliore la compréhension; le contenu complet reste ouvert avant toute approbation. La décision artistique et toute validation externe appartiennent au fondateur.
- La réponse quotidienne inclut la situation financière seulement depuis des sources vérifiées, les SHA, ce qui a changé, les dossiers prêts, les blocages et, si nécessaire, **une seule décision à signer**.
- Sans nouveau dossier ni événement utile, ne pas envoyer de notification « rien à signaler » si la plateforme permet une suppression réelle. Une instruction de prompt seule ne garantit pas la désactivation des notifications des tâches.
- Limiter l'investigation initiale à l'indispensable, réutiliser résultats et sources déjà vérifiés, éviter toute veille juridique ou recherche web exhaustive sans raison commerciale. En cas de tâche complexe, conserver les étapes et reprendre au cycle suivant sans déclarer un résultat non fini comme terminé.

## 5. Indépendance
- À terme, n8n collecte les changements GitHub et orchestre les agents; une base Supabase privée stocke le dernier commit lu, le relevé, les dossiers et leurs états; Telegram n'affiche qu'une sélection quotidienne et les signatures nécessaires.
- Tant que ce workflow n'est pas déployé et testé, la revue est exécutée par la **seule automatisation ChatGPT active**; les 24 profils sont des méthodes IA, pas 24 collaborateurs autonomes. Aucun message Telegram n'est présumé envoyé.
