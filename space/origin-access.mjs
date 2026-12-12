import {clientFor} from './lisbon-street-access.mjs';
import {readPaperStatus} from './paper-offer.mjs';

export function originEntitlement(paper){
 if(typeof paper?.art_experiences!=='boolean')return 'error';
 return paper.art_experiences?'owned':'missing';
}

export async function checkOriginsAccess(){
 try{
  const {state,paper}=await readPaperStatus(await clientFor());
  return paper?originEntitlement(paper):state;
 }catch{return 'error';}
}
