// TOTEHM · spot-video — RETIRÉE le 06/12/2026 (410). Aucun secret, aucun import, aucun réseau.
// Elle rendait au navigateur le lien de téléchargement Telegram, qui PORTE le jeton du bot
// (`api.telegram.org/file/bot<jeton>/…`) : quiconque lisait une vidéo de spot l'aurait eu. Mesuré avant le
// retrait : aucune page ne l'appelait, aucun spot n'avait de vidéo Telegram, aucun lien n'était en cache.
// Une vidéo de spot passe par Bunny (`bunny-video`, `create-bunny-upload`), jamais par Telegram.
Deno.serve(() => new Response("retired", { status: 410, headers: { "Cache-Control": "no-store" } }));
