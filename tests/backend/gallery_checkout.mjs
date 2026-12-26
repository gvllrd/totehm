// Gallery migration: execute the real Edge handlers with synthetic services.
// No network, Stripe account, credentials, or production data are used.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const { transform } = await import(process.env.ESBUILD_MODULE || 'esbuild');
const root = new URL('../../backend/supabase/functions/', import.meta.url);
const shared = { exports:{} };
const originsCode = (await transform(fs.readFileSync(new URL('_shared/origins.ts', root), 'utf8'), {loader:'ts', format:'cjs'})).code;
vm.runInNewContext(originsCode, {module:shared, exports:shared.exports});
const origins = shared.exports, SPACE = origins.SITE_SPACE;
// The real return address, read from the module the handlers import.
const paper = { exports:{} };
const paperCode = (await transform(fs.readFileSync(new URL('_shared/paper-checkout.ts', root), 'utf8').replace(/^import .*\n/gm, ''),
  {loader:'ts', format:'cjs'})).code;
vm.runInNewContext(paperCode, {...origins, module:paper, exports:paper.exports});
const edition = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
let passed = 0;

async function call(name, body, options = {}) {
  let handler;
  const sessions = [], calls = [];
  const reservation = {ok:true, reservation:'synthetic-reservation', collection:'lisbon', title:'Synthetic work',
    slug:'test/work & sky', currency:'eur', price_cents:2345, edition_total:77, edition_next:3, edition:2};
  const admin = {
    auth:{getUser:async()=>({data:{user:options.noUser ? null : {
      id:'synthetic-user', email:'viewer@example.test',
      email_confirmed_at:options.unverified ? null : '2026-12-12T12:00:00Z',
    }}, error:null})},
    from(table) {
      const query = {select(){return query;}, eq(){return query;}, async maybeSingle(){
        if(table === 'art_editions') return {data:{artworks:{slug:options.paper ? 'totehmpaper' : 'test/work & sky'}}};
        throw Error('Unexpected table: ' + table);
      }};
      return query;
    },
    async rpc(name, args) {
      calls.push({name,args});
      if(name === 'paper_quote') return {data:{amount:30000,currency:'eur',left:776992,primary_open:false}};
      if(name === '_paper_status') return {data:{stoner:!!options.owned,owned:false}};
      if(options.denied && name.endsWith('_reserve')) return {data:{ok:false,why:'thp_required'}};
      return {data:reservation};
    },
    storage:{from:()=>({createSignedUrl:async file=>({data:{signedUrl:'https://synthetic.invalid/'+file}})})},
  };
  async function paperCheckout(_, buyer, editionId, consentVersion, returnSite) {
    calls.push({name:'paperCheckout', args:{buyer, editionId, consentVersion, returnSite}});
    return {body:{url:'https://checkout.synthetic.invalid/paper',amount:30000,currency:'eur'},status:200};
  }
  class Stripe {
    checkout = {sessions:{create:async data=>{
      sessions.push(data);
      if(options.stripeFailure) throw Error('synthetic Stripe failure');
      return {id:'synthetic-session',url:'https://checkout.synthetic.invalid/session'};
    }}};
  }
  const source = fs.readFileSync(new URL(name + '/index.ts', root), 'utf8').replace(/^import .*\n/gm, '');
  const code = (await transform(source,{loader:'ts',target:'es2022'})).code;
  vm.runInNewContext(code, {
    ...origins, Stripe, createClient:()=>admin, paperCheckout, paperReturnSite:paper.exports.paperReturnSite,
    UUID_PATTERN:/^[0-9a-f-]{36}$/i,
    Deno:{env:{get:()=> 'synthetic-only'},serve:f=>handler=f},
    fetch:()=>{throw Error('Network forbidden in this test');},
    Request, Response, Date, console:{error(){}},
  });
  const headers = {'content-type':'application/json',origin:options.origin || SPACE};
  if(!options.noAuth) headers.authorization = 'Bearer synthetic-session';
  const response = await handler(new Request('https://synthetic.invalid/'+name,{method:options.method || 'POST',headers,
    body:options.method === 'OPTIONS' ? undefined : JSON.stringify(body)}));
  const text = await response.text();
  return {status:response.status,headers:response.headers,body:text === 'ok' ? text : JSON.parse(text),sessions,calls};
}

const verify = (condition, message) => { assert.ok(condition,message); passed++; };
let r = await call('higher-checkout',{quote:true},{noAuth:true});
verify(r.body.amount === 30000 && r.body.currency === 'eur' && r.body.left === 776992 &&
  r.body.primary_open === false && r.sessions.length === 0,'anonymous quote is server-priced and reports staged checkout');
r = await call('higher-checkout',{waiver:true,consent_version:'paper-immediate-access-2026-12-12',price_cents:1});
verify(r.status === 200 && r.body.amount === 30000 && r.calls[0].name === 'paperCheckout' &&
  r.calls[0].args.buyer === 'synthetic-user' && r.calls[0].args.editionId === null && r.calls[0].args.consentVersion === 'paper-immediate-access-2026-12-12',
  'primary Paper uses the authenticated member and the shared checkout');
for(const [from, back] of [[origins.SITE_BOUT, origins.SITE_BOUT], ['https://higher.boutique', origins.SITE_BOUT], [SPACE, SPACE], ['https://elsewhere.invalid', SPACE]]) {
  r = await call('higher-checkout',{waiver:true,consent_version:'paper-immediate-access-2026-12-12'},{origin:from});
  verify(r.calls[0].args.returnSite === back,'a purchase started on ' + from + ' returns to ' + back);
}
r = await call('higher-checkout',{});
verify(r.status === 400 && !r.calls.length,'waiver remains required');
r = await call('higher-checkout',{waiver:true});
verify(r.status === 400 && r.body.error === 'consent_version_required' && !r.calls.length, 'versioned consent remains required');
r = await call('higher-checkout',{waiver:true},{noAuth:true});
verify(r.status === 401 && !r.calls.length,'checkout requires authentication');
r = await call('higher-checkout',{waiver:true},{unverified:true});
verify(r.status === 403 && !r.calls.length,'unverified email cannot reserve a Paper');
r = await call('artwork-checkout',{slug:'test/work & sky'});
verify(r.status === 410 && !r.sessions.length && !r.calls.length,'artwork primary sale is retired without touching historic sessions');
r = await call('artwork-checkout',undefined,{method:'OPTIONS',noAuth:true});
verify(r.status === 200 && r.headers.get('access-control-allow-origin') === SPACE,
  'retired endpoint still returns the Space CORS preflight');

r = await call('market-checkout',{edition_id:edition},{paper:true});
verify(r.status === 200 && r.calls[0].name === 'paperCheckout' && r.calls[0].args.editionId === edition,
  'Paper resale uses the same canonical checkout path');

r = await call('market-checkout',{edition_id:edition});
const s = r.sessions[0];
verify(r.status === 200 && s.success_url === SPACE+'/market?owned=test%2Fwork%20%26%20sky' &&
  s.cancel_url === SPACE+'/market?art=test%2Fwork%20%26%20sky','historical resale return paths preserve encoded identity');
verify(s.line_items[0].price_data.unit_amount === 2345 && s.metadata.product === 'resale' &&
  s.payment_intent_data.metadata === s.metadata,'legacy resale price and settlement metadata remain server-owned');
verify(r.calls[0].name === 'art_resale_reserve' && r.calls[0].args.p_buyer === 'synthetic-user' &&
  r.calls[1].name === 'art_reservation_session','legacy resale keeps reservation and session linking');
r = await call('market-checkout',{edition_id:edition},{denied:true});
verify(r.status === 402 && !r.sessions.length,'art acquisition gate is independent of Club membership');
r = await call('market-checkout',{edition_id:edition},{stripeFailure:true});
verify(r.status === 502 && r.calls.at(-1).name === 'art_release','failed legacy resale releases reservation');
r = await call('stoner-gate',{}, {owned:false});
verify(r.body.access === false && r.body.reason === 'locked','Club status cannot unlock the paid Stoner experience');
r = await call('stoner-gate',{}, {owned:true});
verify(r.body.access === true && Object.keys(r.body.urls).length === 11,'historic Stoner grants retain all eleven signed steps');
verify(r.headers.get('access-control-allow-origin') === SPACE,'SPACE is accepted by the existing origin policy');
console.log(`${passed} gallery checkout and acquired-rights checks passed`);
