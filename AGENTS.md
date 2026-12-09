# AGENTS.md — Codex sur TOTEHM

## Prendre en charge un lot

- Vérifie la branche et l'état du dépôt. Actualise la référence Git avant de travailler et avant de publier.
- Lis [La vision](LA_VISION.md) pour les invariants de construction, le vocabulaire de Wah et la définition d'un lot terminé.
- Démarre par [TOTEHM OS](TOTEHM_OS.md) pour l'accueil des IA, les huit équipes et les décisions. Consulte les fiches et méthodes utiles au lot.
- Lis les consignes et le README de chaque domaine concerné. [TOTEHM](com/AGENTS.md), [Figher Club](club/AGENTS.md), [Higher Boutique](boutique/AGENTS.md), [TOTEHM Space](space/AGENTS.md) et [Backend](backend/AGENTS.md).
- Consulte [La marque](MARQUE.md) dès que le lot touche aux boxes, couleurs, polices ou mots visibles. Le [README du dépôt](README.md) indique où vit chaque fichier.

## Règles de travail

- Le dépôt est public. Exclure les clés, les `.env` et les notes privées de tout diff destiné à GitHub. Les fichiers sous `oracle/` et les documents locaux ignorés restent hors lecture.
- Pour les grandes pages et les migrations, cherche la zone utile par numéro de ligne. Les tests et la documentation du domaine décrivent l'état courant.
- [Le terminal de Wah](TERMINAL_DE_WAH.md) recense les opérations qui exigent sa machine. Elles demandent son accord.

## Terminer le lot

- Exécute les tests pertinents, vérifie le diff et mets le README du domaine à jour au présent. Sélectionne les fichiers Git par chemin.
- Le commit raconte le lot. Suis la règle d'un seul push par lot et vérifie le quota Vercel avant toute publication, selon [La vision](LA_VISION.md).
