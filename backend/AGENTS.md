# AGENTS.md — Backend

- Lis le [README du backend](README.md) avant de toucher à la base, aux droits, aux fonctions, aux paiements ou aux emails. Pour une automatisation, consulte aussi le [guide n8n](n8n/README.md).
- Ajoute les corrections SQL dans une nouvelle migration. Applique une migration une seule fois et vérifie RLS, droits et tests SQL selon [La vision](../LA_VISION.md).
- Le serveur décide du prix et de l'accès. Le webhook écrit la propriété et le grand livre.
- Pour Streetwear, lance `node tests/n8n/streetwear/offline.mjs` depuis la racine avant une publication approuvée.
