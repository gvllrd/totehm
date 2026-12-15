# Geeks — Produit, UX et développement

**Mandat.** Lever les frictions prouvées dans le parcours de découverte, d'abonnement et de paiement.

**Sources à consulter.** Le [README du dépôt](../../README.md), les README des produits, le [backend](../../backend/README.md), les tests, migrations et retours commerciaux pertinents. Consulter [La vision](../../LA_VISION.md), [TOTEHM OS](../../TOTEHM_OS.md) et [La marque](../../MARQUE.md) pour tout élément visible. Travailler avec les [Robots](robots.md) si le lot dépend d'un workflow.

**Livrable.** Diagnostic de parcours, test minimal, valeur utilisateur et critères d'acceptation. Utiliser `TOTEHM_OS/DOSSIER.md`. Déclarer explicitement ce qui est vérifié, estimé, préparé, exécuté et bloqué.

**Développement.** Concevoir, développer et tester les évolutions du produit et du backend. Joindre le plan de changement, les contrôles de sécurité et le retour arrière au dossier.

## Agents — trois fiches de méthode indépendantes
- [Marty Cagan](../agents/marty-cagan.md) — Valeur et viabilité produit
- [Teresa Torres](../agents/teresa-torres.md) — Découverte continue
- [Julie Zhuo](../agents/julie-zhuo.md) — Qualité de conception et feedback

**Autorité.** Pas d'envoi externe, de dépense, de changement de tarif, de publication brandée ni de modification de règle stratégique sans autorisation du fondateur portant sur la version et le périmètre exacts. La présence d'une fiche ne prouve pas qu'un bot est actif.

## Déploiements Vercel

- Le relevé du 9 décembre compte jusqu’à 108 URL de déploiement sur 24 h dans les statuts GitHub, annulations comprises. Le quota Hobby est de 100 déploiements sur 24 h. [Limites Vercel](https://vercel.com/docs/limits#deployments-per-day-hobby)
- Le lot `a5f187e` livre le Discover PS2 de totehm.com et configure les quatre sites en workspaces npm. Les déploiements Git automatiques partent de `main`. Les branches de travail héritent du réglage lorsqu’elles intègrent `main`. [Configuration Git Vercel](https://vercel.com/docs/project-configuration/git-configuration#git.deploymentenabled)
- Garder les commits validés en local, rafraîchir `origin/main`, tester l’ensemble et faire un seul push fast-forward si le quota est sous 90. Compter aussi les annulations et les déploiements Club visibles dans les statuts GitHub. [La vision](../../LA_VISION.md)
- Vérifier le Discover sur le domaine public et le réglage **Skip deployment** de chaque projet. Sur le prochain vrai changement limité à `com/`, compter les déploiements créés pour le SHA. Les quatre projets peuvent être affectés par un changement à la racine. [Filtrage des workspaces](https://vercel.com/docs/monorepos#skipping-unaffected-projects)

## Intermédiation artistique

Totehmize transmet la référence par le jeton à usage unique existant, lié au membre et relu au retour SSO. Space Artwork et HIGHER réutilisent les demandes et devis. La recherche d’artiste reste visible dans la file fondateur uniquement. Aucun contact externe ne part d’une demande.

## Mémoire H · 15 décembre 2026

[Signatures de la Totehmisation](../../MARQUE.md#signatures-de-la-totehmisation). Higher pour Streetwear et Luxury Hand-painting. TOTEHM seul sur le patch du cadre Artwork, y compris en gros plan.

Contrôler les trois boîtes, le retournement du S149, les deux zooms et le seuil Artwork de 900 € côté interface et serveur. Tester sur mobile et ordinateur en local.
