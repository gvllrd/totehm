# AGENTS.md — Codex sur TOTEHM

> Un RENVOI, pas un règlement : les règles vivent dans `CLAUDE.md` et valent pour toi. Ce fichier ne les recopie jamais.
> Là où ces documents disent « Claude » ou « la session », lis « l'agent qui travaille » : toi aussi.

À CHAQUE tâche, dans cet ordre :

1. `git pull` — Claude pousse aussi sur `main`.
2. `CLAUDE.md` (racine), en entier : la vision, les règles absolues, le vocabulaire, quand un lot est fini.
2 bis. `TOTEHM_OS/AI_ONBOARDING.md` puis `TOTEHM_OS.md` et le MD de l'équipe/du profil lié au travail : même référentiel pour Claude, Gemini, ChatGPT et Codex; accès croisé aux MD utiles.
3. Le `CLAUDE.md` de CHAQUE dossier que tu touches : `com/` · `club/` · `boutique/` · `space/` · `backend/`
   (n8n : `backend/n8n/README.md`).
4. `BRAND.md` dès que la tâche touche à ce qui SE VOIT (boxes, couleurs, polices, mots à l'écran).
5. `README.md` si tu cherches où vit un fichier.

Jamais lu : `oracle/`. Jamais lu en entier : `com/totehm.html`, `club/*.html`, les migrations — `grep -n`, puis une plage.
`CLAUDE_CODE.md` = ce qui exige la machine de Wah (VM, n8n) : ne le fais que s'il te le demande.

Avant de pousser : les tests du dossier passent ; le `CLAUDE.md` du dossier dit le nouvel état (au PRÉSENT, sous son
plafond de lignes) ; le commit raconte le lot ; UN SEUL push pour tout le lot (plan Vercel gratuit : chaque push coûte
une mise en ligne par site).
