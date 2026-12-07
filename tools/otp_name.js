/* ══ ENTRER AVEC SON TOTEHM — copié de tools/otp_name.js dans chaque page (jamais importé) ══
   Wah (07/12) : « deux types de connexion, sur les quatre sites : avec son email, ou CONNECT WITH MY TOTEHM ».
   WITH MY TOTEHM = on tape le NOM de son TOTEHM. La fonction `sso-name` (serveur) trouve le compte, envoie le code
   à SON email — que la page ne voit jamais —, puis vérifie le code et rend la session. Les bornes (envois, codes
   faux) sont au serveur. Le code par le nom ouvre la MÊME session qu'un code par l'email (`setSession`) : la suite
   de la page ne change pas.

   Ce bloc ne connaît ni la page ni son balisage : il rend un verdict, la page écrit les mots (`MOTS`).
     TOTEHM_OTP_NOM.envoyer(sb, nom)        → {ok} · {why:'name'|'unknown'|'no_email'|'later'|'unavailable'}
     TOTEHM_OTP_NOM.verifier(sb, nom, code) → {ok} · {ok, deja} · {why:'short'|'busy'|'name'|'wrong'|'later'|'unavailable'}
     TOTEHM_OTP_NOM.attendu()               → le nom d'un code en vol (30 min), ou '' — pour reprendre l'étape du code
     TOTEHM_OTP_NOM.oublier()               → on repart du nom
   Comme pour l'email : un seul essai à la fois (le remplissage automatique d'un code lève plusieurs `input`), et le
   code qui a MARCHÉ rejoué rend `{ok, deja}`. `localStorage` peut lever : tout est en try/catch. */
window.TOTEHM_OTP_NOM = (() => {
  const CLE = 'totehm_otp_name_v1', VIE = 30 * 60e3;
  const MOTS = {
    name: 'your TOTEHM name, 3 to 24 characters',
    unknown: 'no TOTEHM by this name — new here? use your email',
    no_email: 'this TOTEHM has no email yet — use your email',
    later: 'too many tries — wait a few minutes',
    wrong: 'wrong code — or ask for a new one',
    unavailable: 'connection unavailable — try again',
  };
  let enCours = false, reussi = '';
  function retenir(n){ try{ localStorage.setItem(CLE, JSON.stringify({ n:String(n || ''), t:Date.now() })); }catch(_){} }
  function attendu(){
    try{
      const o = JSON.parse(localStorage.getItem(CLE) || 'null');
      if(o && o.n && Date.now() - (+o.t || 0) < VIE) return String(o.n);
    }catch(_){}
    return '';
  }
  function oublier(){ try{ localStorage.removeItem(CLE); }catch(_){} }
  /* Un refus du serveur arrive en erreur HTTP : son corps dit pourquoi ; sans corps lisible, c'est le réseau. */
  async function appel(sb, corps){
    try{
      const { data, error } = await sb.functions.invoke('sso-name', { body: corps });
      if(!error) return data || {};
      let j = null;
      try{ j = await error.context.json(); }catch(_){}
      if(j && j.error) return j;
      console.error('[sso-name]', error.message || error);
    }catch(e){ console.error('[sso-name]', e && e.message || e); }
    return { error:'unavailable' };
  }
  async function envoyer(sb, nom){
    const n = String(nom || '').trim();
    if(n.length < 3 || n.length > 24) return { why:'name' };
    const r = await appel(sb, { action:'send', name:n });
    if(r.ok){ reussi = ''; retenir(n); return { ok:true }; }
    return { why: MOTS[r.error] ? r.error : 'unavailable' };
  }
  async function verifier(sb, nom, code){
    const t = String(code == null ? '' : code).replace(/\D/g, '').slice(0, 6);
    if(t.length !== 6) return { why:'short' };
    if(t === reussi) return { ok:true, deja:true };          /* le même code rejoué par un second `input` */
    if(enCours) return { why:'busy' };
    const n = String(nom || '').trim() || attendu();
    if(!n) return { why:'name' };
    enCours = true;
    try{
      const r = await appel(sb, { action:'verify', name:n, code:t });
      if(!(r.access_token && r.refresh_token)) return { why: r.error === 'later' || r.error === 'unavailable' ? r.error : 'wrong' };
      const { error } = await sb.auth.setSession({ access_token:r.access_token, refresh_token:r.refresh_token });
      if(error){ console.error('[sso-name] session', error.message); return { why:'unavailable' }; }
      reussi = t; oublier();
      return { ok:true };
    }finally{ enCours = false; }
  }
  return { envoyer, verifier, attendu, oublier, MOTS, occupe:() => enCours };
})();
/* ══ fin ENTRER AVEC SON TOTEHM ══ */
