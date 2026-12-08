// compose-artwork v2 — totehm streetwear
// why : la signature du totehm cloth doit reproduire l'adn visuel du front — box navy perforée, texte quantico coral, coins pleins
// how : deno + imagescript ; mesure du texte pour largeur dynamique, cercles noirs tracés mathématiquement sur les bords, epoch calculée depuis le 1er juin 2026
// what : png 300dpi prêt pour impression dtg, uploadé dans streetwear-generations, renvoie les urls signées
// démo : `{ demo:true, demo_id, name, box_kind, support_id, source_b64 }` compose HORS commande, même dessin (08/12)
import { Image, TextLayout } from 'jsr:@matmen/imagescript@1.3.1';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { streetwearServiceRequest } from '../_shared/streetwear-auth.ts';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const QUANTICO_URL = 'https://raw.githubusercontent.com/google/fonts/main/ofl/quantico/Quantico-Regular.ttf';

// palette de marque — rgba 32 bits
const NAVY = 0x333366ff;
const CORAL = 0xfbd5caff;
const BLACK = 0x000000ff;
// 09/11 (Wah) : « les bordures de l'oeuvre generee doivent prendre les couleurs de
// la box ». Le CADRE suit donc la vue de la box — exactement les teintes de la card
// du Cloth et du TOTEHM. La SIGNATURE, elle, reste navy : c'est la piece Higher,
// et elle ne change jamais (BRAND.md).
const CADRES: Record<string, number> = {
  habit: 0x333366ff, objective: 0x333366ff, repulsion: 0x333366ff,
  vision: 0x36498cff, story: 0x743169ff,
};

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });

// why : epoch 0 = 1er juin 2026 -> 31 mai 2027, +1 chaque 1er juin
function epochPrefix(): string {
  const d = new Date();
  const y = d.getUTCFullYear();
  const ey = d.getUTCMonth() >= 5 ? y : y - 1; // juin = mois 5
  return Math.max(ey - 2026, 0) + '.';
}

// why : imagescript n'a pas de cercle rempli fiable — tracé pixel par pixel avec clipping aux bords
function punchCircle(img: Image, cx: number, cy: number, r: number, color: number) {
  const r2 = r * r;
  for (let dy = -r; dy <= r; dy++) {
    const y = cy + dy;
    if (y < 1 || y > img.height) continue;
    for (let dx = -r; dx <= r; dx++) {
      const x = cx + dx;
      if (x < 1 || x > img.width) continue;
      if (dx * dx + dy * dy <= r2) img.setPixelAt(x, y, color);
    }
  }
}

// 04/11 (Wah) : « la boite perforee ne correspond pas a la vraie ». Les mesures viennent
// du masque du front (`#hmask`, 600x200, DIX-HUIT trous de rayon 14) : sept cercles en
// haut, sept en bas, deux sur chaque cote. Elles etaient codees en pixels absolus
// (step 140, rayon 20), calibres pour un canvas deux fois plus grand : en reduisant le
// canvas a la zone reelle de l'imprimeur, les trous sont devenus enormes et clairsemes.
// On les pose en PROPORTION, pour que la box garde le MEME dessin a toute taille.
const TROUS_X = [60, 140, 220, 300, 380, 460, 540].map(x => x / 600);
const TROUS_Y = [70, 130].map(y => y / 200);
const RAYON_RELATIF = 14 / 200;
// 04/11 (Wah) : « les ratios ne sont pas les bons ». Le front ne dessine pas ce masque
// sur n'importe quelle boite : `#hmask` fait 600 x 200 et `#hb-bg` lui impose
// `height = width / 3`. Poser les dix-huit trous en proportion ne suffit donc pas — il
// faut AUSSI le rapport, sinon l'espacement horizontal et le rayon ne s'accordent plus.
const RATIO_BOX = 600 / 200;
function perforate(box: Image) {
  const w = box.width, h = box.height;
  const r = Math.max(2, Math.round(h * RAYON_RELATIF));
  for (const t of TROUS_X) {
    const x = Math.round(t * w);
    punchCircle(box, x, 1, r, BLACK);                   // bord haut
    punchCircle(box, x, h, r, BLACK);                   // bord bas
  }
  for (const t of TROUS_Y) {
    const y = Math.round(t * h);
    punchCircle(box, 1, y, r, BLACK);                   // bord gauche
    punchCircle(box, w, y, r, BLACK);                   // bord droit
  }
}

/** Le DESSIN du dos : l'œuvre dans son cadre (couleur de la box), la signature dessous.
 *  Une vraie pièce et une démo passent par ICI — un seul rendu (Règle n° 1). */
type Zone = { width_in?: number; height_in?: number; width_px?: number; height_px?: number };
async function composer(art: Image, area: Zone, fullName: string, boxKind: string): Promise<{ canvas: Image; scaled: Image }> {
  // 2. canvas print 12x16" @300dpi — l'artwork tient entièrement dedans (fit, pas de débord)
  // 04/11 : la zone d'impression REELLE vient de Printful (`width_px`/`height_px`, mesures
  // relevees par n8n F — 1800x2400 a 150 dpi pour le Champion). On recalculait 12x300,
  // soit un fichier QUATRE fois plus lourd que ce que l'imprimeur exploite ; la fonction
  // n'avait plus assez de memoire pour le composer. On suit l'imprimeur.
  const W = Math.round(Math.max(600,Math.min(6000,Number(area.width_px)||Number(area.width_in||12)*300)));
  const H = Math.round(Math.max(600,Math.min(6000,Number(area.height_px)||Number(area.height_in||16)*300)));
  // 04/11 : la fonction a rendu `not having enough compute resources`. On met l'artwork
  // a sa taille finale AVANT d'allouer le canvas, et on lache la source decodee : trois
  // images pleine taille en memoire en meme temps ne passent pas.
  // 05/11 (Wah) : « l'oeuvre est tres haute, pas possible de l'abaisser quitte a la
  // reduire ». On la reduit (0,86 / 0,76 au lieu de 0,92 / 0,90) et on ne la centre plus
  // seule : l'oeuvre, son cadre et la signature forment UN BLOC, pose un peu sous le
  // milieu de la zone — c'est la hauteur ou un dos se regarde.
  const scale = Math.min((W * 0.86) / art.width, (H * 0.76) / art.height);
  const scaled = art.resize(Math.round(art.width * scale), Math.round(art.height * scale));
  const canvas = new Image(W, H);

  // 3. la box signature — largeur dynamique mesurée sur {epoch}.{name}
  const fontBuf = new Uint8Array(await (await fetch(QUANTICO_URL)).arrayBuffer());
  // 05/11 : la marge HAUTE de la box se calculait sur la hauteur de la zone, pas sur le
  // texte — c'est elle, et non la police, qui faisait une etiquette de 30 % du dos.
  // Liee a la police, la box suit enfin ce qu'elle contient.
  const corps = Math.round(Math.min(90, H * .025));
  const padX = Math.round(Math.min(84,W*.025)), padY = Math.round(corps * .35);
  // 03/11 (Wah) : la signature se LIT. Elle porte le nom du cloth dans le format EXACT
  // du streetwear — Quantico coral sur la box navy perforee, le `0.` pose par le serveur.
  // 05/11 (Wah) : « trop gros, ca doit etre discret comme une signature ». Mesure sur la
  // zone du Champion : la box passe de 30 % a 17 % de la largeur du dos.
  const text = await Image.renderText(fontBuf, corps, fullName, CORAL, new TextLayout({ maxWidth: W-2*padX-192 }));
  // la box suit le rapport 3 du front ; le texte s'y centre.
  let bw = text.width + padX * 2;
  let bh = text.height + padY * 2;
  if (bw / bh < RATIO_BOX) bw = Math.round(bh * RATIO_BOX);
  bw = Math.min(bw, Math.round(W * 0.94));
  bh = Math.max(Math.round(bw / RATIO_BOX), bh);
  const box = new Image(bw, bh);
  box.fill(NAVY);
  perforate(box);
  box.composite(text, Math.round((bw - text.width) / 2), Math.round((bh - text.height) / 2));

  // 4. compositing : l'oeuvre dans son CADRE, la signature dessous. Rien d'autre
  //    (03/11, Wah : « juste le nom du TOTEHM cloth sous son fond perfore bleu navy »).
  //    05/11 (Wah) : « une bordure, comme si c'etait un tableau ». Un cadre
  //    1,2 % de la largeur de l'oeuvre (05/11, Wah : « elargir encore un tout petit peu »,
  //    apres un premier essai a 0,8 %) : 15 px, soit 2,5 mm a 150 dpi. On ne va pas plus
  //    loin sans raison — en impression directe, un aplat large craquelle au lavage, et
  //    le cadre serait le premier endroit a vieillir.
  //    09/11 (Wah) : ce cadre prend la COULEUR DE LA BOX, et la card du Cloth reprend
  //    exactement la meme proportion : le dos du vetement et la card se correspondent.
  const trait = Math.max(3, Math.round(scaled.width * 0.012));
  const cadreW = scaled.width + trait * 2, cadreH = scaled.height + trait * 2;
  const ecart = Math.round(H * 0.025);
  const blocH = cadreH + ecart + box.height;
  const marge = Math.round(H * 0.03);
  // Le bloc descend d'un vingtieme de la zone sous le milieu, sans jamais deborder.
  let haut = Math.round((H - blocH) / 2 + H * 0.05);
  haut = Math.max(marge, Math.min(haut, H - blocH - marge));
  const cadreX = Math.round((W - cadreW) / 2);

  const cadre = new Image(cadreW, cadreH);
  cadre.fill(CADRES[boxKind] ?? NAVY);
  canvas.composite(cadre, cadreX, haut);
  canvas.composite(scaled, cadreX + trait, haut + trait);
  canvas.composite(box, Math.round((W - box.width) / 2), haut + cadreH + ecart);
  return { canvas, scaled };
}

/** Le DÉPÔT : l'œuvre nue (card), le fichier d'impression et son aperçu, dans `<dossier>/`. */
async function deposer(dossier: string, canvas: Image, scaled: Image, fullName: string): Promise<{ status: number; body: Record<string, unknown> }> {
  // 09/11 (Wah) : « les proportions doivent etre parfaitement correlees entre ce qu'il
  // y a sur le dos du vetement et le recto de la card comme le verso ». La CARD dessine
  // SON cadre, au meme 1,2 % de la largeur de l'oeuvre : il lui faut donc l'oeuvre NUE,
  // sans cadre ni signature. On l'ecrit a cote du fichier d'impression, une seule fois.
  try {
    const nue = await scaled.encode();
    const { error: cErr } = await sb.storage.from('streetwear-generations')
      .upload(`${dossier}/card.png`, nue, { contentType: 'image/png', upsert: true });
    if (cErr) console.error('[compose-artwork] card', cErr.message);
  } catch (e) { console.error('[compose-artwork] card', String((e as Error)?.message ?? e).slice(0, 120)); }

  // 5. upload + urls signées (30j pour printful, 7j pour consultation)
  const png = await canvas.encode();
  const path = `${dossier}/final.png`;
  const { error: upErr } = await sb.storage.from('streetwear-generations').upload(path, png, { contentType: 'image/png', upsert: true });
  if (upErr) return { status: 500, body: { error: 'upload failed' } };

  // 03/11 (Wah) : « a quel moment je peux verifier la composition reelle ? ». Le PNG
  // d'impression pese trop lourd pour une messagerie ; on ecrit un APERCU leger a cote,
  // seul moyen de VOIR l'oeuvre signee avant l'expedition — et le seul, pour un essai.
  let previewUrl: string | null = null;
  try {
    // Pas de `clone()` : le canvas a deja ete encode et televerse, on peut le reduire
    // en place. Le cloner doublait la plus grosse image en memoire, pour rien.
    const preview = canvas.resize(1400, Image.RESIZE_AUTO);
    const jpg = await preview.encodeJPEG(85);
    const previewPath = `${dossier}/preview.jpg`;
    const { error: prevErr } = await sb.storage.from('streetwear-generations')
      .upload(previewPath, jpg, { contentType: 'image/jpeg', upsert: true });
    if (!prevErr) {
      const { data: prevSig } = await sb.storage.from('streetwear-generations').createSignedUrl(previewPath, 60 * 60 * 24 * 7);
      previewUrl = prevSig?.signedUrl ?? null;
    }
  } catch (_) { /* l'apercu est un confort : la piece reste valide sans */ }

  const { data: printSig } = await sb.storage.from('streetwear-generations').createSignedUrl(path, 60 * 60 * 24 * 30);
  const { data: finalSig } = await sb.storage.from('streetwear-generations').createSignedUrl(path, 60 * 60 * 24 * 7);
  if(!printSig?.signedUrl||!finalSig?.signedUrl)return { status: 503, body: { error: 'signing' } };
  return { status: 200, body: { print_url: printSig?.signedUrl, final_url: finalSig?.signedUrl, preview_url: previewUrl, storage_path: path, name: fullName } };
}

// 08/12 (Wah) : « il faut montrer pour streetwear le recto et le verso du vêtement ». Une
// DÉMO compose une œuvre HORS commande (la vidéo, un aperçu) avec EXACTEMENT le dessin d'une
// vraie pièce : aucune pièce, aucun paiement, seulement `demo/<demo_id>/` dans le seau privé.
// Seul le service l'appelle (n8n M) : la porte du haut vaut pour elle aussi.
async function demo(body: Record<string, unknown>) {
  const id = String(body.demo_id || '');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) return json({ error: 'demo_id' }, 400);
  const nom = String(body.name || '').trim();
  if (!/^(\d+\.)?[a-z0-9][a-z0-9_-]{0,23}$/i.test(nom)) return json({ error: 'name' }, 400);
  const kind = String(body.box_kind || '');
  if (!(kind in CADRES)) return json({ error: 'box_kind' }, 400);
  const { data: support } = await sb.from('totehm_cloth_support').select('print_area').eq('id', String(body.support_id || '')).maybeSingle();
  if (!support) return json({ error: 'support' }, 404);
  // La source arrive en base64 : un nœud Code n8n ne sait pas envoyer d'octets bruts (03/11).
  // `atob` est natif et la boucle ne fait que copier : la composition garde son budget de calcul
  // (2 s par fonction ; deux compositions EN MÊME TEMPS l'ont dépassé le 08/12, « CPU Time exceeded »).
  const b64 = String(body.source_b64 || '');
  if (!b64 || b64.length > 30 * 1024 * 1024) return json({ error: 'source' }, 400);
  let bin: string;
  try { bin = atob(b64); } catch { return json({ error: 'source' }, 400); }
  const octets = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) octets[i] = bin.charCodeAt(i);
  const fullName = /^\d+\./.test(nom) ? nom : epochPrefix() + nom;
  const { canvas, scaled } = await composer(await Image.decode(octets), (support.print_area || {}) as Zone, fullName, kind);
  const r = await deposer('demo/' + id, canvas, scaled, fullName);
  return json(r.body, r.status);
}

Deno.serve(async (req) => {
  // gate : seul n8n (service key) peut appeler
  if(req.method !== 'POST')return json({error:'method'},405);
  if (!await streetwearServiceRequest(req)) return json({ error: 'unauthorized' }, 401);

  let body:Record<string,unknown>;
  try { body = await req.json(); } catch { return json({error:'json'},400); }
  if (body.demo === true) return demo(body);
  const { cloth_id, source_url } = body;
  if (!cloth_id || !source_url) return json({ error: 'missing fields' }, 400);

  const { data: cloth } = await sb.from('totehm_clothes').select('name,test,status,selected_concept_id,box_kind,totehm_cloth_support(print_area)').eq('id', cloth_id).single();
  if (!cloth) return json({ error: 'cloth not found' }, 404);
  // 03/11 : une piece d'essai va JUSQU'A l'oeuvre composee — c'est tout l'objet de
  // l'essai visuel. Refuser ici rendait la curation d'un essai impossible, juste apres
  // l'upscale. Printful et le suivi restent barres en base par `streetwear_claim`.
  if(cloth.status !== 'curation' || !cloth.selected_concept_id)return json({error:'not_selected'},409);
  let source:URL;
  try{source=new URL(String(source_url));}catch{return json({error:'source'},400);}
  if(source.protocol!=='https:' || !(source.hostname==='replicate.delivery'||source.hostname.endsWith('.replicate.delivery')))
    return json({error:'source'},400);

  // nom complet : si le préfixe d'epoch manque, on le calcule
  const fullName = /^\d+\./.test(cloth.name) ? cloth.name : epochPrefix() + cloth.name;

  // 1. artwork sélectionné (upscalé)
  const sourceResponse=await fetch(source.href,{signal:AbortSignal.timeout(30000)});
  if(!sourceResponse.ok)return json({error:'source_download'},502);
  const srcBuf = new Uint8Array(await sourceResponse.arrayBuffer());
  // 04/11 : un upscale x4 d'un concept 1024x1536 rend un PNG de plusieurs dizaines de
  // Mo — 32 Mo refusait l'oeuvre juste avant la composition. La borne protege la memoire
  // de la fonction, pas le format : elle dit desormais le poids qu'elle a vu.
  if(srcBuf.length>80*1024*1024)return json({error:'source_size',octets:srcBuf.length},413);
  const art = await Image.decode(srcBuf);

  const support = cloth.totehm_cloth_support as unknown as { print_area?: Zone };
  const { canvas, scaled } = await composer(art, support?.print_area || {}, fullName, String((cloth as { box_kind?: string }).box_kind || ''));
  const r = await deposer(String(cloth_id), canvas, scaled, fullName);
  return json(r.body, r.status);
});
