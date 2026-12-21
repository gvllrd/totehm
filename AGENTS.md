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
- Les opérations qui exigent la machine de Wah sont des consignes dans Totehm OS ; elles attendent sa signature.

- Deux terminaux codent et poussent sur `main` : Claude Code (`terminal-claude`) et Codex (`terminal-codex`), son relais quand Claude atteint sa limite. Ils prennent leurs consignes uniquement par `os_job_claim` dans Totehm OS (`ilwiulbsgbjftmkiemjd`), sous leur nom, et les rendent par `os_job_finish` avec le SHA poussé et les preuves.
- Les conversations (Claude, GPT en relais, Gemini) ne codent pas : elles écrivent dossiers et consignes dans Totehm OS selon [la commande H](TOTEHM_OS/H.md) et peuvent réécrire les MD sur `main`.

## Terminer le lot

- Exécute les tests pertinents, vérifie le diff et mets le README du domaine à jour au présent. Sélectionne les fichiers Git par chemin.
- Le commit raconte le lot. Avant chaque push : `git pull --ff-only` ; si `main` a bougé, relance les tests. Un seul push par lot, jamais d'historique réécrit ; vérifie le quota Vercel avant toute publication, selon [La vision](LA_VISION.md).

## /h — Codex

Procédure de `.claude/skills/h/SKILL.md`, sous le nom `terminal-codex`.

1. **Se repérer.** `git pull --ff-only` sur `main`. Lire `CLAUDE.md` et ce fichier, puis régénérer la carte Graphify du dépôt pour voir ce qui dépend de quoi avant de couper.
2. **Prendre une consigne.** Via le connecteur Supabase, projet `ilwiulbsgbjftmkiemjd` : `select public.os_job_claim('terminal', 'terminal-codex');`. Si le résultat est vide : rien n'est signé, le dire en une ligne et s'arrêter.
3. **L'exécuter** exactement : `objectif`, `fichiers`, `md`. Ne rien faire hors de la consigne. Une ambiguïté qui change le résultat → `os_job_finish(..., 'blocked', ..., '{"question": …}')` et passer à la suivante.
4. **Prouver** ce que dit `fini_quand` : tests du dépôt (`tests/browser`, `tests/sql` en transaction annulée), page vérifiée en production après le déploiement.
5. **Rendre.** `select public.os_job_finish('<id>', 'terminal-codex', 'done' | 'failed', '<SHA poussé>', '{"preuves": …, "fichiers": …}');`
6. Recommencer à l'étape 2 jusqu'à ce que la file soit vide, puis `git pull --ff-only`, les tests relancés si `main` a bougé, et **un seul push** pour le lot ; MD touchés réécrits au présent dans le même lot.
7. **Rapport à Wah** : un tableau de valeurs mesurées — consigne, statut, SHA, preuve.

Jamais sans le « oui » de Wah : prix live, remboursement, endpoint webhook Stripe, envoi d'email, redémarrage de Supabase, réécriture de l'historique. Base des sites (`abujjbkbbiumxrokozph`) : plan gratuit — une requête légère à la fois, aucun automatisme en boucle.
