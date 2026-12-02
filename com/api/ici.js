// LA VILLE DE LA CONNEXION — le plan B de la carte des spots (02/12/2026).
// Wah : « il faut s'assurer que ça marche sur n'importe quel navigateur et hardware ». Un ordinateur sans position
// (site bloqué dans le navigateur, pas de Wi-Fi utilisable) n'avait que « location unavailable » : la carte va
// maintenant sur SA ville. Vercel la lit sur l'adresse de la requête (en-têtes x-vercel-ip-*) : aucun service tiers,
// rien n'est gardé, rien n'est mis en cache. Une ville approchée, à celui qui la demande — jamais un point exact.
module.exports = (req, res) => {
  const lire = n => { const v = req.headers[n]; return typeof v === 'string' ? v : ''; };
  const lat = parseFloat(lire('x-vercel-ip-latitude')), lng = parseFloat(lire('x-vercel-ip-longitude'));
  let city = '';
  try { city = decodeURIComponent(lire('x-vercel-ip-city')); } catch (_) { city = ''; }
  res.setHeader('Cache-Control', 'private, no-store');
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    res.statusCode = 204; res.end(); return;
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ lat, lng, city: city.slice(0, 80) }));
};
