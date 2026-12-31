// Harnais de test navigateur : sert un dossier du dépôt sous son vrai domaine,
// remplace esm.sh par un bundle local et Supabase par un mock en mémoire.
// Zéro réseau, zéro compte, zéro donnée de production.
//
// PRÉPARER (une fois, dans tests/browser/) :
//   npm i --no-save @supabase/supabase-js@2 esbuild
//   echo 'export * from "@supabase/supabase-js";' > entry.js
//   npx esbuild entry.js --bundle --format=esm --platform=browser --outfile=supabase.mjs
// LANCER : node space.mjs /tmp   (captures d'écran dans le dossier donné)
// Playwright : `npm i playwright` ; ou PLAYWRIGHT_MODULE=/chemin/index.mjs.
// PLAYWRIGHT_CHROMIUM peut désigner le navigateur de l'environnement.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
import fs from 'node:fs'; import path from 'node:path';
const ROOT = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const SB = 'https://abujjbkbbiumxrokozph.supabase.co';
const BUNDLE = fs.readFileSync(new URL('./supabase.mjs', import.meta.url));
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp', '.css':'text/css', '.mp4':'video/mp4', '.jpg':'image/jpeg', '.jpeg':'image/jpeg' };
export const USER = { id:'11111111-1111-4111-8111-111111111111', email:'wah@example.test', aud:'authenticated', role:'authenticated' };
export async function launch({videoFile}={}){
  const args = ['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required'];
  if(videoFile) args.push('--use-file-for-fake-video-capture='+videoFile);
  if(process.env.CHROMIUM_PROVIDER){
    const { default: provider } = await import(process.env.CHROMIUM_PROVIDER);
    return chromium.launch({ executablePath:process.env.PLAYWRIGHT_CHROMIUM || await provider.executablePath(), args:[...provider.args,...args] });
  }
  return chromium.launch({ executablePath:process.env.PLAYWRIGHT_CHROMIUM || undefined, args });
}
const HOSTS = { 'www.totehm.space':'space', 'www.figher.club':'club', 'www.higher.boutique':'boutique', 'www.totehm.com':'com' };
function externe(dir, f){
  let rw = []; try{ rw = JSON.parse(fs.readFileSync(path.join(ROOT, dir, 'vercel.json'), 'utf8')).rewrites || []; }catch(_){ return null; }
  for(const r of rw){
    if(!/^https:\/\//.test(r.destination)) continue;
    const m = /^(.*?)(:\w+\*)?$/.exec(r.source), fixe = m[1], etoile = !!m[2];
    if(etoile ? !f.startsWith(fixe) : f !== fixe) continue;
    const u = new URL(r.destination.replace(/:\w+\*$/, etoile ? f.slice(fixe.length) : ''));
    return HOSTS[u.host] ? { dir: HOSTS[u.host], path: u.pathname } : null;
  }
  return null;
}
/* 21/10 — les réécritures INTERNES (destination relative), comme Vercel : seulement quand aucun fichier ne
   répond (le système de fichiers passe d'abord). Ex. boutique `/get_higher` → `/art-bridge`, COM `/@nom` → `/creator`. */
function interne(dir, f){
  let rw = []; try{ rw = JSON.parse(fs.readFileSync(path.join(ROOT, dir, 'vercel.json'), 'utf8')).rewrites || []; }catch(_){ return null; }
  for(const r of rw){
    if(!r.destination.startsWith('/')) continue;
    if(r.has) continue;   /* 20/12 : une réécriture conditionnelle (ex. les robots d'aperçu, par user-agent) ne vise jamais le navigateur des tests */
    /* `/:name(motif)` : le motif de Vercel est déjà une expression ; le reste de l'adresse se lit tel quel. */
    const motifs = [], source = r.source.replace(/:\w+\(((?:[^()]|\([^()]*\))*)\)/g, (_, x) => '\0' + (motifs.push(x) - 1) + '\0');
    const motif = new RegExp('^' + source.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/:\w+\*/g, '.*').replace(/:\w+/g, '[^/]+').replace(/\0(\d+)\0/g, (_, i) => '(?:' + motifs[i] + ')') + '$');
    if(motif.test(f)) return r.destination.split('?')[0];
  }
  return null;
}
/* Les redirections CONDITIONNELLES par la requête (`has` de type `query`), comme Vercel : l'arrivée de higher.boutique rend
   ses anciennes adresses (`/?mode=…`, `/?decode=…`) à l'atelier et aux Cloths, la requête intacte. */
function redirection(dir, url){
  let rd = []; try{ rd = JSON.parse(fs.readFileSync(path.join(ROOT, dir, 'vercel.json'), 'utf8')).redirects || []; }catch(_){ return null; }
  const vise = s => { const m = /^\/:page\((.*)\)$/.exec(s); return m ? new RegExp('^/(?:' + m[1] + ')$').test(url.pathname) : s === url.pathname; };
  const r = rd.find(r => vise(r.source) && (r.has?.length || /artwork|luxury/.test(r.source)) && (r.has || []).every(h => h.type === 'query' && url.searchParams.has(h.key) &&
    (!h.value || new RegExp('^(?:' + h.value + ')$').test(url.searchParams.get(h.key)))));
  return r ? r.destination + url.search : null;
}
export async function page(browser, { dir, origin, rpc = {}, tables = {}, functions = {}, network = null, session = true, totehmPaper = false, viewport = { width:390, height:844 }, geo = { latitude:38.7223, longitude:-9.1393 }, hasTouch = false, deviceScaleFactor = 1, ecosystem = false, sessionOrigins = null, recordVideo }){
  const ctx = await browser.newContext({ viewport, deviceScaleFactor, permissions:['geolocation','camera','microphone'], geolocation: geo, hasTouch, recordVideo });
  const log = { rpc:[], upload:[], functions:[], network:[], tiles:0, other:[], errors:[] };
  if(session) await ctx.addInitScript(([u,origins]) => {
    if(origins&&!origins.includes(location.origin))return;
    localStorage.setItem('sb-abujjbkbbiumxrokozph-auth-token', JSON.stringify({ access_token:'test-at', refresh_token:'test-rt', token_type:'bearer',
      expires_in:3600, expires_at: Math.floor(Date.now()/1000) + 3600, user:u }));
  }, [USER,sessionOrigins]);
  await ctx.route('**/*', async route => {
    const url = new URL(route.request().url()), req = route.request();
    if(network){const result=await network(url,req,log);if(result) return route.fulfill(result);}
    if(url.host === 'esm.sh') return route.fulfill({ status:200, contentType:'text/javascript', body:BUNDLE });
    if(url.host.includes('openstreetmap')){ log.tiles++; return route.fulfill({ status:404, body:'' }); }
    if(url.origin === SB){
      const p = url.pathname;
      if(p.startsWith('/rest/v1/rpc/')){
        const name = p.slice(13); let body = {}; try{ body = JSON.parse(req.postData() || '{}'); }catch(_){}
        log.rpc.push({ name, body });
        const fixtureOwned = session && (totehmPaper || functions['stoner-gate']?.access === true);
        const h = Object.hasOwn(rpc,name) ? rpc[name] :
          dir==='space'&&name==='my_landing'&&totehmPaper ? {signed_in:session,thp:session} :
          dir==='space'&&name==='paper_status' ? {owned:fixtureOwned,stoner:fixtureOwned,totehmize:fixtureOwned,art_experiences:fixtureOwned} : undefined;
        const data = typeof h === 'function' ? await h(body, log) : h;
        if(h === undefined){ log.other.push('rpc:' + name); return route.fulfill({ status:200, contentType:'application/json', body:'null' }); }
        return route.fulfill({ status:200, contentType:'application/json', body: JSON.stringify(data ?? null) });
      }
      if(p.startsWith('/rest/v1/')){
        const t = p.slice(9); const d = tables[t];
        const one = (req.headers()['accept'] || '').includes('vnd.pgrst.object');
        const v = typeof d === 'function' ? d(url, req) : (d ?? []);
        return route.fulfill({ status:200, contentType:'application/json', body: JSON.stringify(one ? (Array.isArray(v) ? v[0] ?? null : v) : v) });
      }
      if(p.startsWith('/storage/v1/object/sign/')){
        log.signed = (log.signed || 0) + 1;
        return route.fulfill({ status:200, contentType:'application/json', body: JSON.stringify({ signedURL: '/object/sign/' + p.slice(24) + '?token=t' }) });
      }
      if(p.startsWith('/storage/v1/object/')){
        log.upload.push({ path: p.slice(19), method: req.method(), size: (req.postDataBuffer() || []).length });
        return route.fulfill({ status:200, contentType:'application/json', body: JSON.stringify({ Key: p.slice(19), Id:'x' }) });
      }
      if(p.startsWith('/auth/v1/user')) return route.fulfill({ status:200, contentType:'application/json', body: JSON.stringify(USER) });
      if(p.startsWith('/auth/v1/')) return route.fulfill({ status:200, contentType:'application/json', body:'{}' });
      if(p.startsWith('/functions/v1/')){const name=p.slice(14);let body={};try{body=JSON.parse(req.postData()||'{}');}catch{}log.functions.push({name,body});const handler=functions[name];const result=typeof handler==='function'?await handler(body,log):handler;return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result||{})});}
      return route.fulfill({ status:404, body:'' });
    }
    const site=ecosystem?HOSTS[url.hostname]:url.origin===origin?dir:null;
    if(site){
      if(site==='space'&&url.pathname==='/api/_origin-world.mjs')return route.fulfill({status:404,body:''});
      if(site==='space'&&url.pathname==='/api/origin-world'){
        if(req.method()!=='POST')return route.fulfill({status:405,body:''});
        if(!session||req.headers().authorization!=='Bearer test-at')return route.fulfill({status:401,body:''});
        if(!totehmPaper)return route.fulfill({status:403,body:''});
        return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(ROOT,'space/api/_origin-world.mjs'))});
      }
      const vers = redirection(site, url); if(vers) return route.fulfill({ status:200, contentType:'text/html', body:'<script>location.replace('+JSON.stringify(vers)+'+location.hash)</script>' });   /* une vraie 307 sortirait du harnais */
      let f = decodeURIComponent(url.pathname), d = site;
      /* 12/10 — les réécritures EXTERNES du vercel.json du domaine (totehm.com sert SPACE et le Club
         sous /x/…) : on sert le fichier du domaine visé, comme Vercel. */
      const ext = externe(site, f); if(ext){ d = ext.dir; f = ext.path; }
      if(f.endsWith('/')) f += 'index.html';
      let fp = path.join(ROOT, d, f); if(!path.extname(fp) && fs.existsSync(fp + '.html')) fp += '.html';
      if(!fs.existsSync(fp)){ const r = interne(d, f); if(r){ fp = path.join(ROOT, d, r.endsWith('/') ? r+'index.html' : r); if(!path.extname(fp)) fp += '.html'; } }
      if(!fs.existsSync(fp)) return route.fulfill({ status:404, body:'nf' });
      return route.fulfill({ status:200, contentType: TYPES[path.extname(fp)] || 'application/octet-stream', body: fs.readFileSync(fp) });
    }
    return route.fulfill({ status:204, body:'' });
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => log.errors.push('pageerror: ' + e.message));
  pg.on('console', m => { if(m.type() === 'error') log.errors.push('console: ' + m.text()); });
  return { pg, ctx, log };
}
export const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if(!c) process.exitCode = 1; };

/* figher.club s'ouvre sur les Shorts : un test qui part du Radar les referme d'abord, comme le membre. */
export async function auRadar(pg){
  await pg.waitForFunction(()=>window.__totehm_club?.().accueil,null,{timeout:12000});
  await pg.locator('#detail [data-close]').click();
  await pg.locator('#detail').waitFor({state:'hidden'});
}
