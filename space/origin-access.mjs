import {clientFor} from './lisbon-street-access.mjs';

export function originEntitlement(landing){
 if(landing?.signed_in!==true)return 'guest';
 return landing.thp===true?'owned':'missing';
}

export async function checkOriginsAccess(){
 try{
  const sb=await clientFor();
  const {data,error}=await sb.rpc('my_landing');
  return error?'error':originEntitlement(data);
 }catch{return 'error';}
}
