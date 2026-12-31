# TOTEHM

Tout le code de TOTEHM : quatre sites et leur serveur. **GitHub est la référence** ; ce qui arrive sur `main` est en
ligne une minute plus tard (Vercel).

| site | dossier | ce que c'est |
|---|---|---|
| **totehm.com** | `com/` | la creator economy : s'abonner au TOTEHM d'un membre qui inspire, ouvrir le sien (places, prix par an, abonnés) ; ses cinq vues, Higher my ChatGPT |
| **figher.club** | `club/` | Strategic and Intentional Action, Time, Place, People. « Don’t stay in your place. » : un autre lieu chaque jour, et sa musique que l’on joue sur place ; les Shorts, Radar, Grid et la publication d’un spot ; gratuit, il suffit d’avoir un TOTEHM |
| **higher.boutique** | `boutique/` | Higher : choisis ton intention, mets ta musique, prends le Paper signé (500 €). Il ouvre Stoner, Play the Lisbon Street, New York et Origins, où wahigher raconte la naissance du logo. Le Streetwear totehmisé vit sur `/streetwear` |
| **totehm.space** | `space/` | la Totehmisation haut de gamme, en collaboration avec un artiste : Artworks dès 1 500 €, Luxury dès 500 €, et Object pour un objet que l’on possède. Huit étapes, simples ou détaillées ; 10 % d’avance, rendus en cas de refus. Chaque pièce a sa TOTEHM Card, plein écran, en musique. **C'est la référence de marque des quatre sites** ([La marque](MARQUE.md#totehmspace-la-référence)) |
| — | `backend/` | le serveur : la base Supabase des sites (+ `supabase/os/` pour Totehm OS), les fonctions, l'argent (Stripe), le bot, les automatisations n8n |

```
                 ↑ MY SPOTS (la carte)
  ← MY STORY     ● MON TOTEHM   → WHAT I WANT    (← ● → ↑ = l'écosystème d'un membre, ouvert par l'abonnement)
                 ↓ CE QUE LE PAPER OUVRE (Get Higher, boutique, Luxury, Artworks, Digital Gallery, revente)
```

Un tap sur **●** déploie le TOTEHM : HABITS · OBJECTIVES · REPULSIONS · VISIONS · MY STORY. Chaque box est une PHRASE
(why · trigger · instead of · how · vision…) ; on la touche, elle se décolle et vient au premier plan pour s'écrire ; une Story ou une Vision peut se dire à voix haute et porte sa musique. Le verso, c'est le
compte : **Go Higher** (ma pratique sur 7 ou 28 jours, TotehmBot) et **Monetize my TOTEHM** (mon prix, ce que je gagne).
Sur ordinateur, recto et verso ont le même format et se retournent l'un sur l'autre.
Higher GPT et TotehmBot lisent les mêmes Habits, MY STORY et liens why que l'app : la date distingue l'objectif de la
vision. Le connecteur et le bot utilisent les noms natifs et les anciens ponts de la base restent en place jusqu'à leur lot de retrait.

À l’écran on dit **Action** et **Strategic Action** ; dans le code, Habit et Grind. Une Habit Box représente une action répétée. Une Grind Box montre cette action, son WHY (Objectives et Visions) et ses Repulsions. Un Spot situe cette stratégie dans le temps et l’espace.

**Ce qui se vend.** Un seul abonnement : celui d'un membre à un autre membre, à l'année, au prix choisi par le créateur,
80 % pour lui (versés le 1er dès 25 €). Higher my ChatGPT et TotehmBot sont gratuits. Les vêtements, le Luxe et les
œuvres sont des achats séparés. L'accueil reste minimal ; **[Discover]** explique tout, un écran par idée, quand on le
demande (totehm.com et figher.club, le même moteur).

**La confidentialité.** Une box est private ou visible to my subscribers (deux mots, dans la box) ; ses médias suivent.
Un spot a ses trois niveaux (private · my subscribers · figher club) et ne monte jamais au-dessus de sa box.

## Les fichiers

| où | quoi |
|---|---|
| `com/totehm.html` | l'app : l'accueil et ses cinq vues, le TOTEHM déployé, le verso (Go Higher, Monetize), le Discover |
| `com/creator.html` | `/@nom` (la page d'abonnement d'un membre, en Discover) ; `/search` n'y fait plus que renvoyer au verso du TOTEHM, où vit la recherche de [Members] |
| `com/chatgpt.html` · `monetize.html` · `auth.html` · `paper.html` | la connexion ChatGPT · la vente aux créateurs · la connexion des quatre sites · la découverte du TOTEHM Paper |
| `com/console.html` · `map.html` · `spot.html` · `terms.html` | les retours de paiement · les liens de TotehmBot · les conditions |
| `club/index.html` · `club/create.html` | le Club · l'ancien moteur, encore ouvert par TotehmBot |
| `boutique/*.html` · `space/*.html` | Higher, le Paper, Stoner et les mondes · la Totehmisation haut de gamme |
| `backend/supabase/migrations/` · `functions/` | les changements de la base, dans l'ordre · les fonctions serveur (dont `health`) |
| `backend/n8n/` | les automatisations du vêtement |
| `tools/` | les blocs communs, COPIÉS dans les pages (`python3 tools/recopier.py` recopie et vérifie ; `tools/hover.py` le survol) |
| `tests/` | navigateur avec une base simulée, SQL, logique ; `tests/prod/sonde_anonyme.sh` sonde la production sans compte |

## Les documents

- [La vision](LA_VISION.md) pour les règles de construction et [La marque](MARQUE.md) pour les boxes, le rendu et les mots.
- [TOTEHM OS](TOTEHM_OS.md) pour l'accueil des IA, les huit équipes et les décisions. [La commande H](TOTEHM_OS/H.md) : ce que font les départements (H) et les terminaux (`/h`), avec la mémoire commune dans le projet Supabase Totehm OS.
- [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md) et [GEMINI.md](GEMINI.md) pour démarrer avec Codex, Claude Code et Gemini CLI. L'état de chaque domaine est dans son README. [TOTEHM](com/README.md), [Figher Club](club/README.md), [Higher Boutique](boutique/README.md), [TOTEHM Space](space/README.md) et [Backend](backend/README.md).
- L'historique du projet se lit avec `git log`.

## Sur ta machine seulement (exprès : le dépôt est public)

`oracle/` (clés de la VM) · `TOTEHM_MASTER.md` (ta stratégie, tes prix) · les `.env` (clés). `.gitignore` les bloque.
Aucun secret n'est jamais passé sur GitHub.
