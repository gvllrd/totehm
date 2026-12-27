# AGENTS.md — TOTEHM Space

- Lis le [README de TOTEHM Space](README.md) pour l'arrivée, les deux questionnaires, la TOTEHM Card, My requests et les pages des galeries.
- totehm.space est [la référence de marque](../MARQUE.md#totehmspace-la-référence) des quatre plateformes. Un changement de matière, de touche ou de trait se fait dans `tools/charte.css`, ou dans `tools/matiere.css` pour les surfaces des trois autres sites, puis `python3 tools/recopier.py`, et la règle se réécrit dans La marque.
- `card.js` et `card.css` sont communs avec la Boutique (`python3 tools/carte.py --check`) : ce qui est propre à Space vit dans `materialize.html`. Les scènes immersives se modifient dans `boutique/`.
- Vérifie Artworks et Luxury jusqu'à My requests, aux six largeurs, avec `tests/browser/space_request.mjs`.
