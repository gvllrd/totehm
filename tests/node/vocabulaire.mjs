// LE VOCABULAIRE — Wah, 19/11/2026 : « Il faut simplement que les mots que j'utilise (le frontend actuel)
// reflètent le backend… le code et le backend. » UN MOT = UNE CHOSE, à l'écran, dans le code, dans la base :
//
//     habit · objective · repulsion · vision · story      (et TOTEHM, media, spot, deadline)
//
// À l'écran, « habit » se lit Action et le tronc se lit Strategy (Wah, 29/12) ; le code et la base gardent habit.
//
// Les anciens noms partent lot par lot : `wisdom`/`teaching` (→ story), `trip` (→ objective), `steps`
// (→ habits), `reps` (→ repulsions). Ce test est un CLIQUET : pour chaque fichier, le nombre d'anciens
// mots ne peut que BAISSER. Un lot qui en retire abaisse son plafond ici ; un lot qui en ajoute ÉCHOUE —
// on écrit le mot de Wah, jamais l'ancien. Un PONT (l'ancien nom gardé le temps qu'un lecteur suive, marqué
// « pont » dans le code) compte aussi : il disparaît avec le pont, et le plafond descend.
// LANCER : node tests/node/vocabulaire.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ANCIENS = {
  story:     /\b(wisdom\w*|teach|teaching|teachings|TEACH|teachOf\w*|repsOfTeach|vueTeaching|repulsion_teaching\w*|teaching_\w+)\b/g,
  objective: /\b(trip|trips|TRIPS|tripOf|tripsLoaded|loadTrips|tripsOfHab|habsOfTrip|my_trips)\b/g,
  habit:     /\bsteps\b/g,
  repulsion: /\b(REPS|reps)\b/g,
};
const DOSSIERS = ['com', 'club', 'boutique', 'tools', 'backend/supabase/functions'];
const CODE = /\.(html|mjs|js|ts|css)$/;

// Les plafonds du 19/11, après les lots STORY, OBJECTIVE, HABITS de com/ et le lot de la boutique (le reste attend son
// lot : fonctions d'argent, connecteur, bot). Ils ne remontent JAMAIS.
const PLAFONDS = {
  'com/console.html': { habit: 1 },
  'com/totehm-link.mjs': { story: 2 },                       // pont : les liens `wisdom` déjà envoyés
  'com/totehm.html': { story: 11 },                           // objective, repulsion, habit : 0 depuis le 19/11
  // 03/12 — une seule page : les ponts de streetwear.html et luxury.html (12 au total) ont fondu en 4.
  'boutique/streetwear.html': { story: 4 },              // ponts : la base dit encore `wisdom` · « your next steps » est le texte d'un film
  // 22/12 — étape A du transfert Space → boutique : copies exactes de space/ (dossier pas encore compté). Boucles physiques
  // `steps`, texte visible (« Ten steps », « four steps », « our wisdom ») et pont `wisdom` des box de Stoner. Ces plafonds
  // descendent avec le lot vocabulaire de ces pages.
  'boutique/api/_origin-world.mjs': { habit: 4 },
  'boutique/discover_lisbon.html': { story: 1 },
  'boutique/gallery-fireplace.mjs': { habit: 3 },
  'boutique/gallery-lisbon-controller.mjs': { habit: 3 },
  'boutique/gallery-modern-navigation.mjs': { habit: 5 },
  'boutique/gallery-ocean-foam.mjs': { habit: 5 },
  'boutique/gallery-origins-vessel.mjs': { habit: 4 },
  'boutique/gallery-outdoor-campfire.mjs': { habit: 3 },
  'boutique/gallery-play-installation.mjs': { habit: 5 },
  'boutique/gallery-spatial.mjs': { habit: 5 },
  'boutique/gallery-temple-landscape.mjs': { habit: 1 },
  'boutique/origin.html': { habit: 1 },
  'boutique/stoner-preview.html': { story: 1, habit: 7 },
  'boutique/stoner.html': { story: 1 },                 // pont : la fonction rend encore `wisdom`
  'boutique/stoner-method.mjs': { habit: 1 },            // « your next steps » : le texte de l'auteur, au caractère près
  'backend/supabase/functions/_shared/chatgpt-server.ts': { story: 1 }, // pont d’entrée uniquement
  'backend/supabase/functions/bot-reply/index.ts': { story: 1 }, // pont d’entrée uniquement
  'backend/supabase/functions/_shared/boutique-project.ts': { story: 1 }, // pont commun des deux paiements
  'backend/supabase/functions/higher-checkout/index.ts': { habit: 1 },
  'backend/supabase/functions/higher-map/index.ts': { habit: 4 },
  'backend/supabase/functions/stoner-gate/index.ts': { habit: 1 },
  'backend/supabase/functions/stripe-webhook/index.ts': { habit: 1 },
};

const trop = [], plusBas = [];
let fichiers = 0;
for (const dossier of DOSSIERS) {
  for (const f of fs.readdirSync(path.join(ROOT, dossier), { recursive: true })) {
    const rel = path.join(dossier, String(f)).split(path.sep).join('/');
    if (!CODE.test(rel) || rel.includes('/vendor/') || rel.includes('node_modules')) continue;
    fichiers++;
    const texte = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const [mot, re] of Object.entries(ANCIENS)) {
      const n = (texte.match(re) || []).length, max = PLAFONDS[rel]?.[mot] ?? 0;
      if (n > max) trop.push(`${rel} : ${n} ancien(s) nom(s) de « ${mot} » (plafond ${max}) → ${[...new Set(texte.match(re))].join(', ')}`);
      else if (n < max) plusBas.push(`${rel} · ${mot} : ${n} (plafond ${max}) — abaisser le plafond dans tests/node/vocabulaire.mjs`);
    }
  }
}
for (const l of plusBas) console.log('PLUS BAS ' + l);
for (const l of trop) console.log('FAIL ' + l);
console.log(`VOCABULAIRE · ${fichiers} fichiers · FAIL=${trop.length ? '{' + trop.length + '}' : '{}'}`);
process.exitCode = trop.length ? 1 : 0;
