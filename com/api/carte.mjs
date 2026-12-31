// LA CARTE D'UN CRÉATEUR — l'aperçu du lien totehm.com/@nom (20/12/2026).
// Wah : « comment tu vois l'ensemble, de l'email à la publication de leur TOTEHM sur leurs réseaux ». Le lien /@nom
// posté sur WhatsApp, X, Telegram ou en DM Instagram s'affichait SANS image : c'est là que son audience décide.
//   GET /api/carte?n=<pseudo>          → l'image 1200 × 630 : son nom sur le Paper, à droite la promesse de /@nom.
//   GET /api/carte?n=<pseudo>&html=1   → la page que lisent les robots d'aperçu (vercel.json les y envoie par
//                                        leur user-agent) : og:title, og:image… Un humain ne la voit jamais.
// RÈGLES
//   · Le nom vient de la BASE (`creator_page`, lisible par anon), jamais de l'adresse : /@n'importe-quoi rend la
//     carte générique, sans nom. Le prix ne s'affiche que si l'offre est ouverte.
//   · Le nom se pose comme partout : la NOMENCLATURE de `tools/totehm_name.js` (1–5 lettres : une ligne ; 6–25 : un
//     bloc carré sur une grille, cases vides = points ; 26+ : 25 lettres, la dernière en ·). Quantico n'a pas de
//     chasse fixe : les largeurs viennent de la police elle-même (table LARGEUR, mesurée sur le fichier embarqué).
//   · Polices embarquées (`_fonts/`, licence OFL) : aucune requête vers un service tiers pour dessiner.
import fs from 'node:fs';
import { ImageResponse } from '@vercel/og';

const SB_URL = 'https://abujjbkbbiumxrokozph.supabase.co';
/* la clé PUBLIQUE (anon) — la même que dans creator.html ; `creator_page` est ouvert à anon */
const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFidWpqYmtiYml1bXhyb2tvenBoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5NTUyODIsImV4cCI6MjA5MDUzMTI4Mn0.1baPwPzAeT91Re9xj6afBrNso-Ri46fvIIwvATZL2us';

const POLICE = f => fs.readFileSync(new URL('./_fonts/' + f, import.meta.url));
const QUANTICO = POLICE('quantico-latin-400-normal.woff');
const MONO_400 = POLICE('space-mono-latin-400-normal.woff');
const MONO_700 = POLICE('space-mono-latin-700-normal.woff');

const CORAL = '#fbd5ca', MID = '#b0b0b0', TROU = '#626286';
const PAPIER = 'data:image/svg+xml;base64,' + Buffer.from("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 224.88 224.08' preserveAspectRatio='none'><defs><mask id='m'><rect x='-40' y='-40' width='310' height='310' fill='#fff'/><circle cx='56.421' cy='0' r='13.86' fill='#000'/><circle cx='56.421' cy='224.078' r='13.86' fill='#000'/><circle cx='112.440' cy='0' r='13.86' fill='#000'/><circle cx='112.440' cy='224.078' r='13.86' fill='#000'/><circle cx='168.459' cy='0' r='13.86' fill='#000'/><circle cx='168.459' cy='224.078' r='13.86' fill='#000'/><circle cx='0.402' cy='56.020' r='13.86' fill='#000'/><circle cx='224.478' cy='56.020' r='13.86' fill='#000'/><circle cx='0.402' cy='112.039' r='13.86' fill='#000'/><circle cx='224.478' cy='112.039' r='13.86' fill='#000'/><circle cx='0.402' cy='168.059' r='13.86' fill='#000'/><circle cx='224.478' cy='168.059' r='13.86' fill='#000'/></mask></defs><rect x='0.402' y='0' width='224.076' height='224.078' fill='#333366' mask='url(#m)'/></svg>").toString('base64');

/* ── LA NOMENCLATURE (portée de tools/totehm_name.js, mêmes constantes) ── */
const MAX = 25, LIGNE = 5, BLOC = .58, CAP = .20, CASE_W = 1.12, CASE_H = 1.18, ESPACE = .04;
/* avance de chaque glyphe de Quantico 400, en em (mesurée sur quantico-latin-400-normal.woff, 20/12) */
const LARGEUR = {"0":.665,"1":.57,"2":.63,"3":.651,"4":.624,"5":.645,"6":.635,"7":.615,"8":.645,"9":.635,"A":.664,"B":.655,"C":.665,"D":.705,"E":.539,"F":.529,"G":.675,"H":.715,"I":.28,"J":.535,"K":.663,"L":.479,"M":.885,"N":.735,"O":.705,"P":.625,"Q":.705,"R":.655,"S":.645,"T":.558,"U":.705,"V":.664,"W":.956,"X":.651,"Y":.611,"Z":.585,"a":.535,"b":.595,"c":.515,"d":.595,"e":.555,"f":.389,"g":.575,"h":.595,"i":.257,"j":.257,"k":.531,"l":.317,"m":.833,"n":.585,"o":.585,"p":.595,"q":.595,"r":.389,"s":.536,"t":.409,"u":.585,"v":.527,"w":.757,"x":.5,"y":.519,"z":.466,".":.35,"_":.612,"-":.438,"·":.35};
const em = c => (LARGEUR[c] ?? .62) + ESPACE;        /* comme l'étalon du site : la lettre + son letter-spacing */

function colonnes(N, lw){
  let meilleur = 1, score = Infinity;
  for (let C = 2; C <= N; C++){
    const R = Math.ceil(N / C), W = C * lw * CASE_W, H = R * CASE_H, vides = C * R - N;
    const sc = Math.abs(Math.log(W / H)) + .12 * vides / (C * R);
    if (sc < score - 1e-9){ score = sc; meilleur = C; }
  }
  return meilleur;
}

/* rend les lettres (x, y, taille en px) et les points, dans un carré de S px */
function nomenclature(nom, S){
  const tout = Array.from(nom.trim());
  const L = tout.slice(0, MAX); if (tout.length > MAX) L[MAX - 1] = '·';
  const N = L.length, lw = Math.max(...L.map(em)), cap = S * CAP, T = S * BLOC;
  const lettres = [], points = [];
  if (N <= LIGNE){
    const w = L.reduce((s, c) => s + em(c), 0), px = Math.min(cap, T / w);
    let x = (S - w * px) / 2;
    for (const c of L){ lettres.push({ c, x, y:S / 2 - px * .36, px }); x += em(c) * px; }
    return { lettres, points };
  }
  const C = colonnes(N, lw), R = Math.ceil(N / C), W = C * lw * CASE_W, H = R * CASE_H;
  const px = Math.min(cap, T / W, T / H), B = Math.max(W, H) * px;
  const cw = B / C, ch = B / R, x0 = (S - B) / 2, y0 = (S - B) / 2;
  L.forEach((c, i) => lettres.push({ c, x:x0 + (i % C + .5) * cw - em(c) * px / 2, y:y0 + (Math.floor(i / C) + .5) * ch - px * .36, px }));
  for (let k = N; k < C * R; k++) points.push({ x:x0 + (k % C + .5) * cw, y:y0 + (Math.floor(k / C) + .5) * ch });
  return { lettres, points };
}

/* ── LA BASE : le pseudo tel qu'il est écrit, et le prix si l'offre est ouverte ── */
async function lire(n){
  if (!/^[A-Za-z0-9._-]{1,40}$/.test(n || '')) return null;
  try {
    const r = await fetch(SB_URL + '/rest/v1/rpc/creator_page', {
      method:'POST', signal:AbortSignal.timeout(3000),
      headers:{ apikey:SB_ANON, Authorization:'Bearer ' + SB_ANON, 'Content-Type':'application/json' },
      body:JSON.stringify({ p_pseudo:n }) });
    if (!r.ok) return null;
    const d = await r.json();
    if (!d || !d.ok || !d.pseudo) return null;
    const s = d.sale || {}, cents = Number(s.price_cents);
    const prix = s.open && cents > 0
      ? ((s.currency || 'eur').toLowerCase() === 'eur' ? '€' : String(s.currency).toUpperCase() + ' ')
        + (cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100)) + ' / YEAR'
      : '';
    return { pseudo:String(d.pseudo), prix };
  } catch (_) { return null; }
}

const h = (type, style, children) => ({ type, props:{ style, children } });

function image(c){
  const S = 470, nom = c ? c.pseudo : 'TOTEHM', { lettres, points } = nomenclature(nom, S), r = S / 232;
  const papier = h('div', { position:'absolute', left:80, top:80, width:S, height:S, display:'flex' }, [
    { type:'img', props:{ src:PAPIER, width:S, height:S, style:{ position:'absolute', left:0, top:0 } } },
    ...points.map(p => h('div', { position:'absolute', left:p.x - 2 * r, top:p.y - 2 * r, width:4 * r, height:4 * r,
      borderRadius:'50%', background:TROU, opacity:.5, display:'flex' }, undefined)),
    ...lettres.map(l => h('div', { position:'absolute', left:l.x, top:l.y, fontFamily:'Quantico', fontSize:l.px,
      lineHeight:1, letterSpacing:'.04em', color:CORAL, display:'flex' }, l.c)),
  ]);
  const mono = (size, weight, color, extra) => ({ fontFamily:'Space Mono', fontSize:size, fontWeight:weight, color,
    letterSpacing:'.16em', textTransform:'uppercase', display:'flex', ...extra });
  const droite = h('div', { position:'absolute', left:610, top:80, width:520, height:470, display:'flex',
    flexDirection:'column', justifyContent:'space-between' }, [
    h('div', mono(22, 700, MID, { letterSpacing:'.3em' }), 'TOTEHM'),
    h('div', { display:'flex', flexDirection:'column' }, [
      h('div', mono(36, 700, '#fff', { lineHeight:1.45 }), 'Inside the Strategic Action, the Vision and the Story.'),
      h('div', mono(20, 400, CORAL, { marginTop:28, whiteSpace:'nowrap' }), c && c.prix ? 'One subscription · ' + c.prix : 'Enter the ecosystem'),
    ]),
    h('div', mono(20, 400, MID, { textTransform:'none', letterSpacing:'.04em' }), 'totehm.com' + (c ? '/@' + c.pseudo : '')),
  ]);
  return h('div', { width:1200, height:630, display:'flex', position:'relative', background:'#000' }, [papier, droite]);
}

const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);

export default async function handler(req, res){
  const n = typeof req.query?.n === 'string' ? req.query.n : '';
  const c = await lire(n);
  if (req.query?.html === '1'){
    const url = 'https://www.totehm.com' + (c ? '/@' + encodeURIComponent(c.pseudo) : '');
    const img = 'https://www.totehm.com/api/carte' + (c ? '?n=' + encodeURIComponent(c.pseudo) : '');
    const titre = c ? 'Enter ' + c.pseudo + '\u2019s ecosystem · TOTEHM' : 'TOTEHM';
    const desc = 'Inside the Strategic Action, the Vision and the Story.' + (c && c.prix ? ' One subscription · ' + c.prix.toLowerCase() + '.' : '');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=86400');
    res.end('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(titre) + '</title>'
      + '<meta name="description" content="' + esc(desc) + '">'
      + '<link rel="canonical" href="' + esc(url) + '">'
      + '<meta property="og:type" content="profile"><meta property="og:site_name" content="TOTEHM">'
      + '<meta property="og:title" content="' + esc(titre) + '"><meta property="og:description" content="' + esc(desc) + '">'
      + '<meta property="og:url" content="' + esc(url) + '"><meta property="og:image" content="' + esc(img) + '">'
      + '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
      + '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="' + esc(img) + '">'
      + '</head><body><a href="' + esc(url) + '">' + esc(titre) + '</a></body></html>');
    return;
  }
  const png = Buffer.from(await new ImageResponse(image(c), { width:1200, height:630, fonts:[
    { name:'Quantico', data:QUANTICO, weight:400, style:'normal' },
    { name:'Space Mono', data:MONO_400, weight:400, style:'normal' },
    { name:'Space Mono', data:MONO_700, weight:700, style:'normal' },
  ] }).arrayBuffer());
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.end(png);
}

export { nomenclature, image, lire };
