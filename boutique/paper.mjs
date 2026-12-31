import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
import {SB_URL, SB_ANON} from './lisbon-street-access.mjs';
import {PAPER_PRICE, formatPaperPrice, readPaperQuote, readPaperStatus, stripeCheckoutUrl} from './paper-offer.mjs';

const SSO_FN = SB_URL + '/functions/v1/';
const PAY_FN = SSO_FN + 'higher-checkout';
const CONSENT_VERSION = 'paper-immediate-access-2026-12-12';
const sb = createClient(SB_URL, SB_ANON);

// Central PKCE and logout epoch from tools/sso_snippet.js.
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
    const { token_hash } = await r.json();
    if(!token_hash) return false;
    /* `verifyOtp` ouvre une session NORMALE dans ce `localStorage`.
       ⚠️ 02/10 : `token_hash` + `type` SEULS — avec `email`, Supabase Auth
       répond 400 « Only the token_hash and type should be provided ». */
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

const $ = id => document.getElementById(id);
const form = $('paper-checkout');
const action = $('paper-action');
const consent = $('paper-consent');
const waiver = consent.querySelector('input');
const consentText = $('paper-consent-text').textContent.trim();
const feedback = $('paper-feedback');
const checkoutErrors = {
  already_owns_paper:'You already hold a Paper. Check My collection for its status.',
  sold_out:'Every Paper in this edition has been assigned.',
  verified_email_required:'Verify your TOTEHM email before continuing to checkout.',
  paper_purchase_pending:'A Paper checkout is already in progress. Try again once it has expired.',
  paper_rate_limited:'Too many checkout attempts. Try again later.',
  paper_primary_closed:'Paper checkout is currently closed.',
};
const returnUrl = new URL(location.href);
let payment = returnUrl.searchParams.get('payment');
let poll = payment === 'success';
let busy = false;
let revision = 0;
let state = 'loading';
let paper;
let quote;

/* D'où vient le membre : Artworks, Luxury et Object sur totehm.space, Streetwear ici. La liste est fermée : aucune adresse n'est
   lue dans l'URL. Le serveur fixe le retour de Stripe (`/paper?payment=…`) : l'onglet garde le mot le temps du paiement, puis le
   rend à l'adresse. */
const REQUESTS = new Map([['artwork', 'https://www.totehm.space/artwork-totehmisation'], ['luxury', 'https://www.totehm.space/luxury-totehmisation'],
  ['object', 'https://www.totehm.space/object'], ['streetwear', 'https://www.higher.boutique/streetwear']]);
const CAME = 'totehm_paper_for';   // sessionStorage : la demande en attente pendant le paiement
const came = [returnUrl.searchParams.get('for'), payment && ssoRead(sessionStorage, CAME)].find(kind => REQUESTS.has(kind)) || null;
ssoStore(sessionStorage, CAME, null);
if (came) {
  returnUrl.searchParams.set('for', came);
  history.replaceState(history.state, '', returnUrl.pathname + returnUrl.search + location.hash);
  $('paper-request').href = REQUESTS.get(came);
  $('paper-request').hidden = false;
  if (came === 'object') $('paper-request').textContent = 'Back to my object';
  $('back').href += '?for=' + came;
}

function clearReturn() {
  returnUrl.searchParams.delete('payment');
  history.replaceState(history.state, '', returnUrl.pathname + returnUrl.search + location.hash);
}

function hasCurrentConsent() {
  return quote?.consent_version === CONSENT_VERSION && quote.consent_text === consentText;
}

function paint() {
  const productPrice = quote ? formatPaperPrice(quote.amount, quote.currency) : PAPER_PRICE;
  const owned = state === 'owned';
  $('sale').dataset.state = state;
  $('paper-price').textContent = productPrice;
  $('paper-price').hidden = owned;
  $('paper-edition').textContent = owned && Number.isSafeInteger(paper.edition_no)
    ? 'Your Paper № ' + new Intl.NumberFormat('en').format(paper.edition_no)
    : 'One of 777, numbered. Paid once.';
  $('paper-stoner').hidden = paper?.stoner !== true;
  $('paper-collection').hidden = !owned;
  /* Une seule touche principale. À soi, le Paper ouvre d'abord la demande qui l'attendait. */
  for (const [id, first] of [['paper-request', owned], ['paper-stoner', owned && !came]]) {
    $(id).classList.toggle('cta', first);
    $(id).classList.toggle('quiet', !first);
  }
  const checkoutOpen = paper?.primary_open === true && quote?.primary_open === true && quote.left > 0;
  const termsUnavailable = checkoutOpen && !hasCurrentConsent();
  const canBuy = state === 'missing' && checkoutOpen && !termsUnavailable;
  const waiting = payment === 'success' && !owned;
  form.hidden = owned || (waiting && poll && state !== 'guest') || (state === 'missing' && !canBuy && !waiting && !!quote && !termsUnavailable);
  consent.hidden = !canBuy || waiting;
  waiver.disabled = consent.hidden;
  action.textContent = state === 'guest' ? 'Connect with my TOTEHM'
    : waiting || state === 'error' || !quote || termsUnavailable ? 'Check again' : 'Continue to checkout';
  action.disabled = busy;
  if (owned) {
    feedback.textContent = came ? 'Go back to your request to send it.' : 'Your Paper is available in My collection.';
    if (payment) { payment = null; clearReturn(); }
  } else if (waiting) {
    feedback.textContent = state === 'guest' ? 'Connect to check your payment.'
      : poll ? 'Checking your Paper…' : 'Payment confirmation is pending. Check again in a moment.';
  } else if (payment === 'cancelled') {
    feedback.textContent = 'You returned from checkout. You can try again when ready.';
  } else if (state === 'error') {
    feedback.textContent = 'Your Paper could not be checked. Try again.';
  } else if (!owned && !quote) {
    feedback.textContent = 'Paper availability could not be checked. Try again.';
  } else if (!owned && (quote?.primary_open !== true || (paper && paper.primary_open !== true))) {
    feedback.textContent = 'Paper checkout is currently closed.';
  } else if (termsUnavailable && !owned) {
    feedback.textContent = 'Checkout terms could not be verified. Try again.';
  } else if (!owned && quote.left <= 0) {
    feedback.textContent = checkoutErrors.sold_out;
  } else {
    feedback.textContent = '';
  }
}

async function refresh({readQuote = true} = {}) {
  const current = ++revision;
  const [rights, updatedQuote] = await Promise.all([
    readPaperStatus(sb),
    readQuote ? readPaperQuote(PAY_FN, SB_ANON) : quote,
  ]);
  if (current !== revision) return;
  ({state, paper} = rights);
  quote = updatedQuote;
  paint();
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  if (state === 'guest') {
    await ssoLogin(false);
    return;
  }
  if (state === 'error' || !hasCurrentConsent() || payment === 'success') {
    await refresh();
    return;
  }
  if (waiver.disabled || !waiver.checked) return;
  payment = null;
  clearReturn();
  busy = true;
  action.disabled = true;
  feedback.textContent = 'Opening secure checkout…';
  try {
    const {data:{session}} = await sb.auth.getSession();
    if (!session) { await refresh(); return; }
    const response = await fetch(PAY_FN, {
      method:'POST', cache:'no-store', signal:AbortSignal.timeout(15000),
      headers:{authorization:'Bearer ' + session.access_token, apikey:SB_ANON, 'content-type':'application/json'},
      body:JSON.stringify({from:'paper', waiver:true, waiver_ts:new Date().toISOString(), consent_version:CONSENT_VERSION}),
    });
    const result = await response.json();
    if (response.status === 401) { await ssoLogin(false); return; }
    const href = response.ok && stripeCheckoutUrl(result.url);
    if (href) { ssoStore(sessionStorage, CAME, came); location.assign(href); return; }
    if (result.error === 'already_owns_paper') {
      await refresh();
      if (state !== 'owned') feedback.textContent = checkoutErrors.already_owns_paper;
      return;
    }
    feedback.textContent = checkoutErrors[result.error] || 'Checkout could not be opened. Try again.';
  } catch {
    feedback.textContent = 'Checkout could not be opened. Try again.';
  } finally {
    busy = false;
    action.disabled = false;
  }
});

sb.auth.onAuthStateChange(event => {
  if (['SIGNED_IN','SIGNED_OUT','TOKEN_REFRESHED'].includes(event)) setTimeout(() => refresh(), 0);
});
document.addEventListener('visibilitychange', async () => {
  if (!document.hidden && !await ssoVerifierSortie(sb)) await refresh();
});
addEventListener('pageshow', event => { if (event.persisted) refresh(); });
await ssoVerifierSortie(sb);
await refresh();
if (payment === 'cancelled') clearReturn();
if (poll && state !== 'guest') {
  for (const delay of [850, 1700, 3000]) {
    if (state === 'owned') break;
    await new Promise(resolve => setTimeout(resolve, delay));
    await refresh({readQuote:false});
  }
  poll = false;
  if (payment === 'success') paint();
}
