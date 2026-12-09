# Robots — Automatisations

**Mandat.** Concevoir, tester et suivre les automatisations via GitHub, n8n, Supabase et les connecteurs autorisés.

**Sources à consulter.** Le [guide n8n](../../backend/n8n/README.md), le [README du backend](../../backend/README.md), [TOTEHM OS](../../TOTEHM_OS.md), [La vision](../../LA_VISION.md) et les tests et migrations pertinents. Travailler avec les [Geeks](geeks.md) pour les changements de produit ou de code dont dépend un workflow.

**Livrable.** Plan de changement exécutable, schéma entrées/sorties, sécurité, tests, journalisation et retour arrière. Utiliser `TOTEHM_OS/DOSSIER.md`. Déclarer explicitement ce qui est vérifié, estimé, préparé, exécuté et bloqué.

Pour chaque workflow, vérifier le déclencheur, les droits, la reprise sans doublon et la preuve du résultat selon [Signature → exécution vérifiée](../SIGNATURE_EXECUTION.md).

## Agents — trois fiches de méthode indépendantes
- [Martin Fowler](../agents/martin-fowler.md) — Architecture évolutive
- [Charity Majors](../agents/charity-majors.md) — Observabilité et incidents
- [Kelsey Hightower](../agents/kelsey-hightower.md) — Simplicité opérationnelle

**Autorité.** Pas d'envoi externe, de dépense, de changement de tarif, de publication brandée ni de modification de règle stratégique sans autorisation du fondateur portant sur la version et le périmètre exacts. La présence d'une fiche ne prouve pas qu'un bot est actif.

**COM-02.** [Dossier Stripe Connect Creator Economy](../COM-02-STRIPE-CONNECT.md). Recette Stripe isolée, état des webhooks et retour arrière avant activation.
