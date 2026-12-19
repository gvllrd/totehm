# CLAUDE.md — point d'entrée Claude Code pour TOTEHM

> Point d'entrée Claude Code vers le référentiel commun de TOTEHM. Il n'ajoute aucune règle : en cas d'écart, les documents cités font foi.

1. Lire [TOTEHM OS](TOTEHM_OS.md) et appliquer le contrôle de prise en charge pour le périmètre, les sources, les droits et les SHA. `main` est la seule référence.
2. Suivre [La vision](LA_VISION.md) pour le partage des rôles, les règles absolues et la règle d'un push par lot, [AGENTS.md](AGENTS.md) pour les règles de travail du dépôt et le [README](README.md) pour se repérer. Lire [La marque](MARQUE.md) pour toute intervention sur une communication, un visuel, un nom ou un texte visible.
3. Avant d'agir, lire `git log` depuis le dernier SHA vérifié ainsi que les branches et PR ouvertes des autres IA. Ne jamais défaire une correction sans avoir lu son commit.
4. Sélectionner l'équipe depuis [TOTEHM OS](TOTEHM_OS.md#les-huit-équipes) et confronter ses méthodes sans unanimité de façade. Le fondateur garde l'arbitrage artistique et stratégique.
5. Commande `H` : [cadence de travail](TOTEHM_OS.md#cadence-de-travail), [synchronisation quotidienne](TOTEHM_OS/SYNCHRONISATION_QUOTIDIENNE.md), registre Supabase `os_events` en lecture si le connecteur répond, livrable au format du [Dossier](TOTEHM_OS/DOSSIER.md).
6. Contradiction entre MD : citer les deux chemins et leurs SHA, puis soumettre l'arbitrage selon la [recherche dans les MD](TOTEHM_OS/RECHERCHE_MD.md). Après chaque lot, réécrire au présent les MD touchés. Les opérations qui exigent la machine de Wah vont dans [Le terminal de Wah](TERMINAL_DE_WAH.md).
7. Ne pas supposer qu'un accès web, un MCP, un bot, n8n, Supabase, Stripe ou Telegram est connecté : le vérifier. Ne rien envoyer, publier, dépenser ni modifier un prix sans l'autorisation prévue par le [mandat du fondateur](TOTEHM_OS.md#mandat-du-fondateur). Aucune affirmation sans preuve. Les secrets, `oracle/` et les `.env` restent hors lecture ; les permissions de Claude Code sont dans `.claude/settings.json`.

Objectif : produire un travail exact, complet, vérifié et utile au cash-flow, en laissant au fondateur le seul arbitrage artistique et stratégique nécessaire.
