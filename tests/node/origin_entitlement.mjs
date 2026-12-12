import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import handler from '../../space/api/origin-world.mjs';
import {originEntitlement} from '../../space/origin-access.mjs';
import {NEW_YORK_FLIGHT,newYorkDeparture,reverseIslandFlight} from '../../space/origin-return-journey.mjs';

function request(method,authorization){
 const result={headers:{}};
 const res={
  setHeader(name,value){result.headers[name]=value;},
  status(code){result.status=code;return this;},
  json(body){result.body=body;},
  send(body){result.body=body;},
 };
 return handler({method,headers:{authorization}},res).then(()=>result);
}

const realFetch=globalThis.fetch;
let calls=0,response;
globalThis.fetch=async (url,options)=>{
 calls++;
 assert.equal(new URL(url).pathname,'/rest/v1/rpc/paper_status');
 assert.equal(options.headers.authorization,'Bearer fixture');
 assert.equal(options.body,'{}');
 return response;
};
try{
 assert.equal(originEntitlement({owned:true,art_experiences:'true'}),'error');
 assert.equal(originEntitlement({owned:false,legacy_stoner:true,stoner:true,art_experiences:false}),'missing');
 assert.equal((await request('GET')).status,405);
 assert.equal((await request('POST')).status,401);
 assert.equal(calls,0,'Anonymous requests never fetch or receive the world');
 for(const [fixture,status] of [
  [new Response('',{status:401}),401],
  [Response.json({owned:false,stoner:true,legacy_stoner:true,art_experiences:false}),403],
  [Response.json({owned:true}),503],
  [new Response('',{status:503}),503],
  [Response.json({owned:true,art_experiences:true}),200],
 ]){
  response=fixture;
  const result=await request('POST','Bearer fixture');
  assert.equal(result.status,status);
  assert.equal(result.headers['Cache-Control'],'private, no-store');
  if(status===200){
   assert.equal(result.headers['Content-Type'],'text/javascript; charset=utf-8');
   assert.equal(result.body,await fs.readFile(new URL('../../space/api/_origin-world.mjs',import.meta.url),'utf8'));
  }else assert.equal(typeof result.body,'object','Denied responses must not contain the world module');
 }
 await assert.rejects(fs.stat(new URL('../../space/origin-scene.mjs',import.meta.url)),{code:'ENOENT'});
 const departure=[[0,1.65,13],[0,21.65,-4.2],[0,30,-8],[0,61,-35],[0,94,-65],[0,118,-89.7]];
 const route=newYorkDeparture({outbound:departure});
 assert.equal(NEW_YORK_FLIGHT.href,'/new-york?arrival=city');
 assert.deepEqual(route.slice(0,3),departure.slice(0,3));
 assert.notDeepEqual(route.at(-1),departure.at(-1));
 assert.deepEqual(reverseIslandFlight({outbound:route}).at(-1),departure[0]);
 console.log('PASS guest, non-owner, owner, verification outage, private world delivery and free New York route');
}finally{globalThis.fetch=realFetch;}
