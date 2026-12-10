# TOTEHM OS — Recherche transversale dans les MD

> Règle commune à toutes les équipes et à toute IA connectée. Le périmètre de recherche est l'ensemble des Markdown du dépôt accessibles et autorisés, pas seulement le dossier du département.

## Principe

Chaque équipe peut rechercher, lire et réutiliser toute information pertinente dans les MD directionnels, produit, techniques, commerciaux, juridiques, créatifs et opérationnels de TOTEHM. Le département indique sa mission, mais ne cloisonne pas sa connaissance. Une équipe peut découvrir une règle utile dans le MD d'une autre équipe et doit la prendre en compte.

## Méthode de recherche

1. Commencer par l'index et les règles communes : `README.md`, `LA_VISION.md`, `MARQUE.md`, `TOTEHM_OS.md`, `TOTEHM_OS/README.md` et ce protocole. Respecter `AGENTS.md`, `GEMINI.md` ou le point d'entrée natif de l'IA utilisée.
2. Formuler la question de travail, puis rechercher dans **tout le dépôt MD** les mots-clés, concepts, noms de produit, règles, décisions et dépendances utiles. Ne pas s'arrêter au seul département propriétaire de la mission.
3. Lire les passages pertinents et, si nécessaire, les fichiers complets. Suivre les liens vers les MD directionnels et les MD des produits concernés. Consulter les équipes voisines lorsqu'une décision a des effets croisés.
4. Vérifier la fraîcheur : branche, commit SHA, date/version disponible et éventuelles décisions plus récentes. Tant que la PR #59 n'est pas fusionnée, la gouvernance est sur `totehm-os/foundation-20261207`; le produit actuel reste décrit par `main`. Ne pas confondre ces deux sources.
5. Extraire uniquement les éléments utiles à la mission. Conserver pour chaque élément le chemin du fichier, le passage ou la règle, le SHA/commit et la conséquence pour le travail en cours.
6. Confronter les informations : une règle de marque relève de `MARQUE.md`; les invariants de construction relèvent de `LA_VISION.md` et des MD du produit; la gouvernance relève de `TOTEHM_OS.md`; les états réels (paiement, envoi, déploiement, consentement) exigent une preuve issue d'une source opérationnelle autorisée.
7. Si des MD se contredisent, ne pas choisir silencieusement. Présenter les deux chemins, leurs versions, l'impact et l'arbitrage nécessaire. Proposer une correction versionnée si le conflit est confirmé.

## Réutilisation et économie de tokens

- Ne jamais relire systématiquement tous les fichiers à chaque cycle. Rechercher d'abord dans l'index, puis dans les noms/contenus des MD, et lire les seuls passages nécessaires.
- Réutiliser les résultats de recherche, les extraits vérifiés et les SHA déjà enregistrés tant que le commit concerné n'a pas changé.
- Au premier accès ou après un changement de SHA, reconstruire le contexte pertinent; ensuite, traiter les deltas.
- Éviter les recherches web si la réponse est déjà établie par un MD actuel; utiliser le web pour vérifier les faits externes, les prospects, les lois ou les données qui évoluent.
- Une recherche transversale n'autorise pas l'accès aux secrets, aux fichiers exclus, aux données personnelles ou aux espaces privés. Respecter les permissions techniques et les règles de confidentialité du dépôt.

## Sortie obligatoire

Pour chaque dossier, inclure une courte section « MD consultés » : chemins, SHA/commit, éléments retenus et conflits éventuels. Ne jamais prétendre avoir consulté un fichier non lu. Le dossier final respecte WHY → HOW → WHAT : le WHY explique l'enjeu, le HOW décrit la synthèse des expertises et le travail accompli, le WHAT présente le résultat exact soumis à la signature du fondateur.

## Règle d'équipe

Les profils individuels sont des méthodes de travail, pas des agents autonomes par eux-mêmes. Quel que soit le modèle utilisé, l'IA active applique ce protocole à la mission et mobilise les MD pertinents de toutes les équipes. L'orchestrateur ne doit pas limiter une équipe à son propre répertoire.
