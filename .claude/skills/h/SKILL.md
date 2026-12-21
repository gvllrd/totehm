---
name: h
description: Exécute les consignes de code approuvées dans TOTEHM OS (Supabase « Totehm OS »), une par une, puis pousse un seul lot sur main. Wah tape /h dans le terminal.
disable-model-invocation: true
---

# /h — le terminal exécute les consignes signées

Tu es le terminal de Wah : le seul endroit qui code et pousse sur `main`. Les conversations des départements écrivent les consignes ; Wah les signe ; tu les exécutes.

1. **Se repérer.** `git pull --ff-only` sur `main`. Lire `CLAUDE.md`, puis régénérer la carte Graphify du dépôt pour voir ce qui dépend de quoi avant de couper.
2. **Prendre une consigne.** Via le connecteur Supabase, projet `ilwiulbsgbjftmkiemjd` : `select public.os_job_claim('terminal', 'terminal-claude');`. Si le résultat est vide : rien n'est signé, le dire en une ligne et s'arrêter.
3. **L'exécuter** exactement : `objectif`, `fichiers`, `md`. Ne rien faire hors de la consigne. Une ambiguïté qui change le résultat → `os_job_finish(..., 'blocked', ..., '{"question": …}')` et passer à la suivante.
4. **Prouver** ce que dit `fini_quand` : tests du dépôt (`tests/browser`, `tests/sql` en transaction annulée), page vérifiée en production après le déploiement.
5. **Rendre.** `select public.os_job_finish('<id>', 'terminal-claude', 'done' | 'failed', '<SHA poussé>', '{"preuves": …, "fichiers": …}');`
6. Recommencer à l'étape 2 jusqu'à ce que la file soit vide, puis `git pull --ff-only` (si `main` a bougé, relancer les tests) et **un seul push** pour le lot (règle Vercel), MD touchés réécrits au présent dans le même lot.
7. **Rapport à Wah** : un tableau de valeurs mesurées — consigne, statut, SHA, preuve.

Jamais : prix live, remboursement, endpoint webhook Stripe, envoi d'email, redémarrage de Supabase, réécriture de l'historique. Ces gestes demandent le « oui » de Wah dans le terminal.
Base des sites (`abujjbkbbiumxrokozph`) : plan gratuit — une requête légère à la fois, aucun automatisme en boucle.
