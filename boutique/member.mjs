/* LE MEMBRE sur higher.boutique : la connexion centrale de totehm.com (`tools/sso_snippet.js`), et le client Supabase de la page. */
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
export const sb=createClient('https://abujjbkbbiumxrokozph.supabase.co','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFidWpqYmtiYml1bXhyb2tvenBoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5NTUyODIsImV4cCI6MjA5MDUzMTI4Mn0.1baPwPzAeT91Re9xj6afBrNso-Ri46fvIIwvATZL2us');
const SSO_FN = 'https://abujjbkbbiumxrokozph.supabase.co/functions/v1/';

const SB_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFidWpqYmtiYml1bXhyb2tvenBoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5NTUyODIsImV4cCI6MjA5MDUzMTI4Mn0.1baPwPzAeT91Re9xj6afBrNso-Ri46fvIIwvATZL2us';

const SSO_CLIENT = 'boutique';
const SSO_AUTH = 'https://www.totehm.com/auth';
const SSO_KNOWN = 'totehm_sso_known';   // localStorage : ce navigateur s'est déjà connecté ici
const SSO_TRIED = 'totehm_sso_tried';   // sessionStorage : l'aller-retour silencieux a eu lieu
const SSO_PKCE  = 'totehm_sso_pkce';    // sessionStorage : { verifier, state } le temps du voyage
const SSO_EPOCH = 'totehm_sso_epoch';  // localStorage : le numero de sortie vu en entrant

const ssoB64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ssoStore = (s, k, v) => { try{ v === null ? s.removeItem(k) : s.setItem(k, v); }catch(_){} };
const ssoRead = (s, k) => { try{ return s.getItem(k); }catch(_){ return null; } };


async function ssoArrivee(sb){
  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const q = new URLSearchParams(location.search);
  const code = h.get('sso') || q.get('sso'), st = h.get('state'), err = h.get('sso_error');
  if(!code && !err) return false;
  ['sso','state','sso_error'].forEach(k => { h.delete(k); q.delete(k); });
  const reste = [...h.keys()].length ? '#' + h.toString().replace(/=(&|$)/g, '$1') : '';
  history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + reste);
  const pk = (() => { try{ return JSON.parse(ssoRead(sessionStorage, SSO_PKCE) || 'null'); }catch(_){ return null; } })();
  ssoStore(sessionStorage, SSO_PKCE, null);
  if(err || !/^[a-f0-9]{64}$/.test(code || '')) return false;
  let verifier;
  if(st){
    if(!pk || pk.state !== st){ console.error('[sso] state'); return false; }
    verifier = pk.verifier;
  }
  try{
    const r = await fetch(SSO_FN + 'sso-redeem', {
      method:'POST',
      headers:{'content-type':'application/json', 'apikey':SB_ANON, 'authorization':'Bearer '+SB_ANON},
      body: JSON.stringify(verifier ? { code, verifier } : { code })
    });
    if(!r.ok){ console.error('[sso] redeem', r.status); return false; }
    const { token_hash, email } = await r.json();
    if(!token_hash) return false;
    
    const { error } = await sb.auth.verifyOtp({ type:'email', token_hash });
    if(error){ console.error('[sso] verify', error.message); return false; }
    return true;
  }catch(e){ console.error('[sso]', e && e.message || e); return false; }
}


async function ssoLogin(silent, retour){
  const v = ssoB64(crypto.getRandomValues(new Uint8Array(32)));
  const c = ssoB64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))));
  const st = ssoB64(crypto.getRandomValues(new Uint8Array(16)));
  ssoStore(sessionStorage, SSO_PKCE, JSON.stringify({ verifier: v, state: st }));
  const ret = retour || (location.pathname + location.search);
  location.href = SSO_AUTH + '?client=' + SSO_CLIENT + '&challenge=' + c + '&state=' + st +
                  '&return=' + encodeURIComponent(ret) + (silent ? '&prompt=none' : '');
}


async function ssoVersDomaine(sb, cible, url){
  try{
    const { data:{ session } } = await sb.auth.getSession();
    if(session){
      const r = await fetch(SSO_FN + 'sso-mint', {
        method:'POST',
        headers:{ 'authorization':'Bearer '+session.access_token, 'apikey':SB_ANON, 'content-type':'application/json' },
        body: JSON.stringify({ target: cible })
      });
      if(r.ok){
        const { code } = await r.json();
        if(code){ location.href = url + (url.includes('#') ? '&' : '#') + 'sso=' + code; return; }
      } else console.error('[sso] mint', r.status);
    }
  }catch(e){ console.error('[sso]', e && e.message || e); }
  location.href = url;
}


await Promise.race([ ssoArrivee(sb), new Promise(r => setTimeout(() => r(false), 2500)) ]);
sb.auth.onAuthStateChange(ev => {
  if(ev === 'SIGNED_IN') ssoStore(localStorage, SSO_KNOWN, '1');
  if(ev === 'SIGNED_OUT') ssoStore(localStorage, SSO_KNOWN, null);
});
{
  const { data:{ session } } = await sb.auth.getSession();
  if(session) ssoStore(localStorage, SSO_KNOWN, '1');
  else if(ssoRead(localStorage, SSO_KNOWN) && !ssoRead(sessionStorage, SSO_TRIED)){
    ssoStore(sessionStorage, SSO_TRIED, '1');
    await ssoLogin(true);
    await new Promise(() => {});
  }
}
/* ── SORTIR DE TOTEHM.COM SORT D'ICI AUSSI · 08/11/2026 ─────────────
   Wah : « je ne peux pas me deconnecter d'un compte sur un domaine quand je
   me deconnecte de totehm.com ». Mesure : com sortait en `scope:'global'`
   (les jetons de rafraichissement sont revoques, mais CE site garde un jeton
   d'ACCES valide jusqu'a une heure) et quatre pages de com sortaient en
   `scope:'local'`, qui ne revoque RIEN — on restait connecte ici, sans fin.
   La console centrale pose un NUMERO DE SORTIE en base. Ce site retient
   celui qu'il a vu, le relit au demarrage et a chaque retour d'onglet :
   plus grand = la console a ferme, on sort. Une lecture SQL, zero centime,
   et la decision vit sur le SERVEUR, pas dans un navigateur. Une erreur de
   reseau ne deconnecte JAMAIS : sans numero lisible, on ne touche a rien.
   Le repere s'efface AVANT le rechargement, sinon l'aller-retour silencieux
   nous reconnecte au chargement suivant. */
async function ssoVerifierSortie(sb){
  try{
    const { data:{ session } } = await sb.auth.getSession();
    if(!session){ ssoStore(localStorage, SSO_EPOCH, null); return false; }
    const { data, error } = await sb.rpc('sso_epoch');
    if(error){ console.error('[sso_epoch]', error.message); return false; }
    if(typeof data !== 'number' || data <= 0) return false;
    const vu = Number(ssoRead(localStorage, SSO_EPOCH) || 0);
    if(!vu || data <= vu){ ssoStore(localStorage, SSO_EPOCH, String(data)); return false; }
    ssoStore(localStorage, SSO_KNOWN, null);
    ssoStore(localStorage, SSO_EPOCH, null);
    ssoStore(sessionStorage, SSO_TRIED, '1');
    try{ await sb.auth.signOut({ scope:'local' }); }catch(_){}
    location.reload();
    return true;
  }catch(_){ return false; }
}
ssoVerifierSortie(sb);
document.addEventListener('visibilitychange', () => { if(!document.hidden) ssoVerifierSortie(sb); });


/* SORTIR — la seule façon de quitter un satellite. Le repère s'efface ICI,
   avant tout rechargement : `SIGNED_OUT` arrive trop tard (le callback est
   asynchrone, `location.reload` gagne la course) et un repère resté en place
   relance l'aller-retour silencieux vers totehm.com, qui redonne un code —
   on revient connecté, le bouton ne tient pas. `SSO_TRIED` barre la route au
   chargement suivant de cet onglet ; `scope:'local'` ne ferme QUE ce site,
   jamais les sessions des autres appareils. Une page appelle CECI, jamais
   `sb.auth.signOut()` directement. */
async function ssoLogout(sb){
  ssoStore(localStorage, SSO_KNOWN, null);
  ssoStore(sessionStorage, SSO_TRIED, '1');
  ssoStore(sessionStorage, SSO_PKCE, null);
  ssoStore(localStorage, SSO_EPOCH, null);
  try{ await sb.auth.signOut({ scope:'local' }); }catch(_){}
}

export const anon=SB_ANON,login=ssoLogin,logout=()=>ssoLogout(sb),toDomain=(site,url)=>ssoVersDomaine(sb,site,url);
