export const LISBON_PAPER = 'totehmpaper-lisbon';

export async function readLisbonPaperQuote(endpoint,publicKey){
 try{
  const response=await fetch(endpoint,{
   method:'POST',
   headers:{'content-type':'application/json',apikey:publicKey,authorization:'Bearer '+publicKey},
   body:JSON.stringify({quote:true,slug:LISBON_PAPER})
  });
  if(!response.ok)return null;
  const quote=await response.json();
  if(quote.slug!==LISBON_PAPER||!Number.isSafeInteger(quote.amount)||quote.amount<50||!(/^[a-z]{3}$/.test(quote.currency)))return null;
  return quote;
 }catch{return null;}
}

export function formatPaperPrice(cents,currency){
 return new Intl.NumberFormat('en',{style:'currency',currency,minimumFractionDigits:cents%100?2:0}).format(cents/100);
}
