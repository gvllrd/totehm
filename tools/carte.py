#!/usr/bin/env python3
"""LA CARTE TOTEHM — une source, deux sites : `space/card.js` et `space/card.css` sont recopiés tels quels dans `boutique/`.
    python3 tools/carte.py            écrit
    python3 tools/carte.py --check    vérifie, sans écrire"""
import sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
ecarts = [f for f in ('card.js', 'card.css') if not (R / 'boutique' / f).exists()
          or (R / 'boutique' / f).read_bytes() != (R / 'space' / f).read_bytes()]
if '--check' in sys.argv:
    print(f'{len(ecarts)} écart(s) ' + ' '.join(ecarts)); sys.exit(1 if ecarts else 0)
for f in ecarts: (R / 'boutique' / f).write_bytes((R / 'space' / f).read_bytes())
print(f'{len(ecarts)} fichier(s) écrit(s)')
