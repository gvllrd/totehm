export const PAPER = 'totehmpaper';
/* Le prix annoncé dès l'arrivée : celui de la base, que `readPaperQuote` vérifie. */
export const PAPER_PRICE = '€500';
export const LEGACY_LISBON_PAPER = 'totehmpaper-lisbon';

export function formatPaperPrice(cents, currency) {
  return new Intl.NumberFormat('en', {
    style:'currency', currency, minimumFractionDigits:cents % 100 ? 2 : 0,
  }).format(cents / 100);
}

export async function readPaperQuote(endpoint, publicKey) {
  try {
    const response = await fetch(endpoint, {
      method:'POST', cache:'no-store', signal:AbortSignal.timeout(6000),
      headers:{'content-type':'application/json', apikey:publicKey, authorization:'Bearer ' + publicKey},
      body:JSON.stringify({quote:true}),
    });
    if (!response.ok) return null;
    const quote = await response.json();
    if (quote.amount !== 50000 || quote.currency !== 'eur' || !Number.isSafeInteger(quote.left) ||
        typeof quote.primary_open !== 'boolean' || typeof quote.resale_open !== 'boolean') return null;
    return quote;
  } catch { return null; }
}

export async function readPaperStatus(sb, {signal = AbortSignal.timeout(6000)} = {}) {
  try {
    const {data:sessionData, error:sessionError} = await sb.auth.getSession();
    if (sessionError) return {state:'error'};
    if (!sessionData?.session) return {state:'guest'};
    const {data, error} = await sb.rpc('paper_status').abortSignal(signal);
    if (error || typeof data?.owned !== 'boolean' || typeof data?.stoner !== 'boolean' ||
        typeof data?.art_experiences !== 'boolean' || typeof data?.totehmize !== 'boolean') return {state:'error'};
    return {state:data.owned ? 'owned' : 'missing', paper:data};
  } catch { return {state:'error'}; }
}

export function stripeCheckoutUrl(href) {
  try {
    const url = new URL(href);
    return url.origin === 'https://checkout.stripe.com' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
