import {readFile} from 'node:fs/promises';
import {SB_URL,SB_ANON} from '../lisbon-street-access.mjs';
import {originEntitlement} from '../origin-access.mjs';

const world=new URL('./_origin-world.mjs',import.meta.url);

export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Vercel-CDN-Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST'){
  res.setHeader('Allow','POST');
  return res.status(405).json({state:'error'});
 }
 const authorization=req.headers.authorization;
 if(typeof authorization!=='string'||!/^Bearer [^\s]+$/i.test(authorization))return res.status(401).json({state:'guest'});
 try{
  const response=await fetch(SB_URL+'/rest/v1/rpc/paper_status',{
   method:'POST',headers:{authorization,apikey:SB_ANON,'Content-Type':'application/json'},
   body:'{}',signal:AbortSignal.timeout(6000),
  });
  if([401,403].includes(response.status))return res.status(401).json({state:'guest'});
  if(!response.ok)return res.status(503).json({state:'error'});
  const state=originEntitlement(await response.json());
  if(state!=='owned')return res.status(state==='missing'?403:503).json({state});
  const source=await readFile(world,'utf8');
  res.setHeader('Content-Type','text/javascript; charset=utf-8');
  return res.status(200).send(source);
 }catch{return res.status(503).json({state:'error'});}
}
