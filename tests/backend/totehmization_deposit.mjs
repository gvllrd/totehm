// totehm.space : l'acompte, le solde et le remboursement, à travers les vrais gestionnaires, sans réseau ni compte Stripe.
// LANCER : node tests/backend/totehmization_deposit.mjs   (esbuild requis, ou ESBUILD_MODULE)
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const {transform}=await import(process.env.ESBUILD_MODULE||'esbuild');
const root=new URL('../../backend/supabase/functions/',import.meta.url),id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const code=async name=>(await transform(fs.readFileSync(new URL(name,root),'utf8').replace(/^import [\s\S]*?;\n/gm,''),{loader:'ts',format:'cjs'})).code;
const origins={exports:{}};vm.runInNewContext(await code('_shared/origins.ts'),{module:origins,exports:origins.exports});
const checkout=await code('totehmization-checkout/index.ts'),soon=Math.floor(Date.now()/1000)+3000;
async function call(body,{mode='live',rpc={},refund,session}={}){
  let handler;const rpcs=[],stripe=[];
  const env={SUPABASE_URL:'https://abujjbkbbiumxrokozph.supabase.co',TOTEHMIZATION_CHECKOUT_MODE:mode,STRIPE_SECRET_KEY:'sk_live_x'};
  const admin={auth:{getUser:async()=>({data:{user:{id:'member',email:'a@example.test',email_confirmed_at:'2026-01-01'}}})},
    rpc:async(name,args)=>{rpcs.push([name,args]);const out=rpc[name];return out instanceof Error?{error:out}:{data:out===undefined?null:out,error:null};}};
  const make=async(kind,args,key)=>{stripe.push([kind,args,key?.idempotencyKey]);};
  class Stripe{checkout={sessions:{create:async(a,k)=>{await make('session',a,k);return {id:'cs_1',livemode:true,payment_status:'unpaid',url:'https://checkout.stripe.com/c/x'};},retrieve:async s=>({id:s,...session})}};
    refunds={create:async(a,k)=>{await make('refund',a,k);if(refund instanceof Error)throw refund;return refund||{status:'succeeded'};}};}
  vm.runInNewContext(checkout,{...origins.exports,Stripe,createClient:()=>admin,Deno:{env:{get:k=>env[k]},serve:h=>{handler=h;}},Response,URL,Date,Math,console:{error(){},warn(){}}});
  const r=await handler(new Request('https://x.test',{method:'POST',headers:{authorization:'Bearer t',origin:'https://www.totehm.space'},body:JSON.stringify(body)}));
  return {status:r.status,body:await r.json(),rpcs,stripe,names:rpcs.map(c=>c[0])};
}
{ // Fermé : rien ne part, ni acompte ni remboursement.
  for(const action of ['deposit','refund',undefined]){const r=await call({action,request_id:id},{mode:''});assert.deepEqual([r.status,r.body.error,r.names.length,r.stripe.length],[503,'checkout_closed',0,0]);}
}
{
  const quote={attempt:'try',session:null,expires_at:soon,amount:15000,kind:'artwork'};
  const r=await call({action:'deposit',request_id:id},{rpc:{totehmization_deposit_begin:quote,totehmization_deposit_bind:true}});
  const [,made,key]=r.stripe[0];
  assert.deepEqual([r.status,r.body.url,r.names.join()],[200,'https://checkout.stripe.com/c/x','totehmization_deposit_begin,totehmization_deposit_bind']);
  assert.equal(made.line_items[0].price_data.unit_amount,15000);assert.equal(made.line_items[0].price_data.product_data.name,'Artwork Totehmization, deposit');
  assert.equal(made.metadata.stage,'deposit');assert.equal(made.payment_intent_data.metadata.request_id,id);assert.equal(key,'totehmization-deposit:try');
  assert.equal(made.success_url,'https://www.totehm.space/materialize?request_payment=complete');
  const rest=await call({request_id:id},{rpc:{totehmization_checkout_begin:{...quote,kind:'luxury',amount:170000},totehmization_checkout_bind:true}});
  assert.equal(rest.stripe[0][1].line_items[0].price_data.product_data.name,'Luxury Totehmization');assert.equal(rest.stripe[0][1].metadata.stage,undefined);assert.equal(rest.stripe[0][2],'totehmization:try');
  const old=await call({action:'deposit',request_id:id},{rpc:{totehmization_deposit_begin:{...quote,session:'cs_0'},totehmization_deposit_expire:true},session:{status:'expired'}});
  assert.deepEqual([old.body.error,old.names[1]],['checkout_expired','totehmization_deposit_expire']);
  const refused=await call({action:'deposit',request_id:id},{rpc:{totehmization_deposit_begin:{error:'request_not_payable'}}});assert.deepEqual([refused.status,refused.stripe.length],[409,0]);
}
{ // Le remboursement : le montant vient de la base, une clé par demande, un refus de la base n'atteint pas Stripe.
  const due={totehmization_refund_begin:{intent:'pi_1',amount:15000}};
  const r=await call({action:'refund',request_id:id,amount:999999},{rpc:due});
  assert.deepEqual([r.status,r.body,r.stripe[0][1].payment_intent,r.stripe[0][1].amount,r.stripe[0][2]],[200,{refunded:true},'pi_1',15000,'totehmization-refund:'+id]);
  assert.equal(r.rpcs[0][1].p_actor,'member');
  const no=await call({action:'refund',request_id:id},{rpc:{totehmization_refund_begin:{error:'not_refundable'}}});assert.deepEqual([no.status,no.body.error,no.stripe.length],[409,'not_refundable',0]);
  assert.deepEqual((await call({action:'refund',request_id:id},{rpc:{totehmization_refund_begin:{refunded:true}}})).stripe,[]);
  assert.equal((await call({action:'refund',request_id:id},{rpc:due,refund:Object.assign(new Error('x'),{code:'charge_already_refunded'})})).body.refunded,true);
  assert.equal((await call({action:'refund',request_id:id},{rpc:due,refund:new Error('down')})).status,503);assert.equal((await call({action:'refund',request_id:id},{rpc:due,refund:{status:'failed'}})).status,503);
}
{ // Le webhook : la porte de l'acompte est distincte de celle du solde, et une base muette fait réessayer Stripe.
  const hook=fs.readFileSync(new URL('stripe-webhook/index.ts',root),'utf8');
  const from=hook.indexOf("if (event.type.startsWith('checkout.session.') && requestSession.metadata?.product === 'totehmization')"),to=hook.indexOf('// ⚠️ UN ÉVÉNEMENT DE TEST',from);
  assert(from>0&&to>from);
  const js=(await transform('globalThis.run=async function(event,admin,Deno,Stripe){const requestSession=event.data.object;'+hook.slice(from,to)+"return new Response('next');}",{loader:'ts'})).code;
  const box={Response,URL,console:{warn(){}}};box.globalThis=box;vm.runInNewContext(js,box);
  const go=async(event,answers={})=>{const seen=[];const admin={rpc:async(name,args)=>{seen.push(name);const out=answers[name];return out instanceof Error?{error:out}:{data:out??null,error:null};}};
    const r=await box.run({id:'evt',livemode:true,...event},admin,{env:{get:k=>k==='SUPABASE_URL'?'https://abujjbkbbiumxrokozph.supabase.co':undefined}},class{});return [r.status,await r.text(),seen.join()];};
  const session=(stage,type='completed')=>({type:'checkout.session.'+type,data:{object:{id:'cs_1',livemode:true,mode:'payment',payment_status:'paid',payment_intent:'pi_1',amount_total:15000,currency:'eur',metadata:{product:'totehmization',request_id:id,...(stage?{stage}:{})}}}});
  assert.deepEqual(await go(session('deposit'),{totehmization_deposit_settle:{status:'requested'}}),[200,'ok','totehmization_deposit_settle']);
  assert.deepEqual(await go(session('deposit'),{totehmization_deposit_settle:{error:'payment_mismatch'}}),[503,'retry','totehmization_deposit_settle']);
  assert.deepEqual(await go(session('deposit','expired')),[200,'ok','totehmization_deposit_expire']);assert.deepEqual(await go(session('','expired')),[200,'ok','totehmization_checkout_expire']);
  assert.deepEqual(await go(session('')),[503,'retry',''],'le solde relit son paiement chez Stripe');
  const charge=refunded=>({type:'charge.refunded',data:{object:{payment_intent:'pi_1',refunded}}});
  assert.deepEqual(await go(charge(true),{totehmization_deposit_event:true}),[200,'ok','totehmization_payment_review,totehmization_deposit_event']);
  assert.deepEqual(await go(charge(false)),[200,'next','totehmization_payment_review'],'un remboursement partiel ne ferme pas l’acompte');
  assert.deepEqual(await go(charge(true),{totehmization_payment_review:true}),[200,'ok','totehmization_payment_review']);
}
console.log('PASS Deposit, balance and refund: closed by default, exact amounts, one key each, separate webhook doors');
