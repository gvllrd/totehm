// L'acompte de totehm.space (20261230100000) : écrire une demande, payer 10 %, le retrouver sur le prix final, le rendre en cas de refus.
// Appelé par totehmization-sql.mjs, sur la même base que les demandes V2.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const read=name=>readFile(new URL('../../'+name,import.meta.url),'utf8');
export async function testDeposit({db,as,sql,val,member,founder,other,edition,action,mine}){
  await as(null,'postgres');
  await sql("update totehmization_requests set status='cancelled' where status not in ('delivered','declined','cancelled')");
  await sql("update art_editions set paper_state='confirmed',owner_id=$1 where id=$2",[member,edition]);
  await db.exec(await read('backend/supabase/migrations/20261230100000_totehmize_deposit.sql'));
  await sql(`insert into fixture_boxes values ($1,'story','s1','{"text":"Élan: the winter I learned to wait","is":["love"],"matter":{"habits":[{"text":"private"}]}}'),
    ($1,'vision','v1','{"text":"A house by the sea","is":["express"]}'),($2,'vision','theirs','{"text":"Not yours","is":[]}') on conflict do nothing`,[member,other]);
  const file=(role,who=member)=>({path:who+'/'+role+'/'+edition+'.jpg',width:400,height:300});
  for(const role of ['support','reference'])await sql(`insert into storage.objects select 'creation-originals',$1,'{"size":2000,"mimetype":"image/jpeg"}' where not exists(select 1 from storage.objects where name=$1)`,[file(role).path]);
  const both={support:file('support'),reference:file('reference')};
  const send=(kind,cents,brief=both,box=['story','s1'])=>val('select totehmization_submit_v3($1,$2,$3,$4,$5)',[kind,...box,cents,JSON.stringify(brief)]);
  const service=async(q,args)=>{await as(null,'service_role');return val(q,args);};
  const begin=(id,live=false)=>service('select totehmization_deposit_begin($1,$2,$3)',[member,id,live]);
  const bind=(id,attempt,session)=>service('select totehmization_deposit_bind($1,$2,$3,$4)',[member,id,attempt,session]);
  const settle=(id,session,intent,amount,live=false)=>service("select totehmization_deposit_settle($1,$2,$3,$4,'eur',$5)",[id,session,intent,amount,live]);
  const refund=(actor,id,live=false)=>service('select totehmization_refund_begin($1,$2,$3)',[actor,id,live]);
  const event=(intent,reason,id='evt')=>service('select totehmization_deposit_event($1,false,$2,$3)',[intent,reason,id]);

  // Les minimums affichés sont ceux de la base ; l'ancienne porte ne sert plus qu'au streetwear.
  const limits=vm.runInNewContext(await read('tools/creation_budget.js')+'\nCREATION_BUDGET',{document:{querySelectorAll:()=>[]}});
  for(const kind of ['streetwear','luxury','artwork'])assert.equal(Number(await val('select totehmization_minimum($1)',[kind])),limits.minimum[kind]);
  await as(null,'postgres');await sql('grant execute on function totehmization_submit_v2(text,text,text,text,bigint,text,uuid,bigint,jsonb,jsonb) to authenticated');await as(member);   // le retour arrière joué par creation-v2.mjs l'a fermée
  for(const kind of ['luxury','artwork'])assert.equal((await val("select totehmization_submit_v2($1,'story','s1','Artist',200000,null,null,null,'[]','{}')",[kind])).error,'bad_kind');
  // Ce qui n'entre pas.
  await as(null,'anon');await assert.rejects(send('luxury',50000),/permission denied/);
  await as(other);assert.equal((await send('luxury',50000)).error,'paper_required');
  await as(member);
  assert.equal((await send('luxury',49999)).error,'budget_too_low');assert.equal((await send('artwork',149999)).error,'budget_too_low');
  assert.equal((await send('streetwear',50000)).error,'bad_kind');
  assert.equal((await send('luxury',50000,both,['habit','mine'])).error,'box_unavailable');
  assert.equal((await send('luxury',50000,both,['vision','theirs'])).error,'box_unavailable','la box d’un autre reste chez lui');
  assert.equal((await send('luxury',50000,{reference:file('reference')})).error,'invalid_media','une pièce de luxe se montre');
  assert.equal((await send('artwork',150000,{support:file('support')})).error,'invalid_media','le style se montre');
  assert.equal((await send('artwork',150000,{reference:{...file('reference'),path:other+'/reference/'+edition+'.jpg'}})).error,'invalid_media');
  await assert.rejects(val('select totehmization_deposit_begin($1,$1,false)',[member]),/permission denied/);

  // Écrite, pas encore payée : ni l'atelier ni la répartition ne la voient ; une nouvelle la remplace.
  const first=await send('luxury',50000);
  assert.deepEqual([first.status,first.deposit_cents],['deposit',5000]);assert.match(first.name,/^\d+\.elan-the$/);
  const one=(await mine()).find(r=>r.id===first.id);
  assert.deepEqual([one.status,one.deposit_cents,one.deposit_paid_at,one.box.matter],['deposit',5000,null,[]],'seule la box part, pas ce qui lui est lié');
  const second=await send('artwork',155555,{reference:file('reference'),artist:'  Someone  '},['vision','v1']);
  assert.deepEqual([second.deposit_cents,second.name.replace(/^\d+\./,'')],[15556,'a-house-by-the']);
  assert.equal((await mine()).find(r=>r.id===first.id).status,'cancelled');
  assert.equal((await mine()).find(r=>r.id===second.id).artist,'Someone');
  await as(founder);assert(!(await val('select totehmization_queue()')).some(r=>r.id===second.id));
  assert.equal((await service("select creation_dispatch('exec-1',100)")).busy,false);
  await as(member);assert.equal((await mine()).find(r=>r.id===second.id).status,'deposit');

  // Le paiement : une seule tentative, un montant exact, rejouable.
  const open=await begin(second.id);assert.deepEqual([open.amount,open.kind,open.session],[15556,'artwork',null]);
  assert.equal((await begin(second.id)).attempt,open.attempt);assert.equal((await begin(second.id,true)).error,'mode_mismatch');
  assert.equal(await bind(second.id,open.attempt,'cs_1'),true);assert.equal(await bind(second.id,other,'cs_9'),false);
  assert.equal((await settle(second.id,'cs_1','pi_1',15555)).error,'payment_mismatch');assert.equal((await settle(second.id,'cs_1','pi_1',15556,true)).error,'payment_mismatch');
  assert.equal((await settle(second.id,'cs_1','pi_1',15556)).status,'requested');assert.equal((await settle(second.id,'cs_1','pi_1',15556)).replayed,true);
  assert.equal((await settle(second.id,'cs_1','pi_2',15556)).error,'payment_mismatch');assert.equal((await begin(second.id)).error,'request_not_payable');
  await as(member);assert.equal((await send('luxury',50000)).error,'active_request');
  assert.equal((await refund(member,second.id)).error,'not_refundable','rien ne se rend tant que la demande vit');
  await as(founder);assert((await val('select totehmization_queue()')).some(r=>r.id===second.id));

  // Le devis : l'acompte en est déduit, au paiement comme au règlement.
  for(const step of [['qualify'],['accept'],['artist_agreement',{note:'Agreed in writing'}],['quote',{artistic_cents:150000,support_cents:0,delivery_cents:5000,fees_cents:0,intermediary_cents:0,vat_cents:31000,terms:'Terms of the work, signed.'}]])
    assert(!(await action(second.id,...step)).error,step[0]);
  await as(member);const quoted=(await mine()).find(r=>r.id===second.id);
  assert.deepEqual([quoted.quote.total_cents,quoted.due_cents],[186000,186000-15556]);
  assert.equal((await action(second.id,'accept_quote',{quote:quoted.quote})).status,'customer_accepted');
  const last=await service('select totehmization_checkout_begin($1,$2,false)',[member,second.id]);assert.equal(last.amount,186000-15556);
  await service('select totehmization_checkout_bind($1,$2,$3,$4)',[member,second.id,last.attempt,'cs_2']);
  const pay=amount=>service("select totehmization_payment_settle($1,'cs_2','pi_3',$2,'eur',false,true)",[second.id,amount]);
  assert.equal((await pay(186000)).error,'payment_mismatch');assert.equal((await pay(186000-15556)).status,'paid');
  assert.equal((await refund(founder,second.id)).error,'not_refundable');
  await as(null,'postgres');await sql("update totehmization_requests set status='delivered' where id=$1",[second.id]);

  // Le refus : le membre ou le fondateur rend l'acompte, une fois ; payé après l'abandon, il se rend aussi.
  await as(member);const third=await send('luxury',60000);let step=await begin(third.id);await bind(third.id,step.attempt,'cs_3');
  await as(member);assert.equal((await action(third.id,'cancel')).status,'cancelled');
  assert.equal((await settle(third.id,'cs_3','pi_4',6000)).status,'cancelled','l’argent reçu trop tard est noté');
  assert.equal((await refund(other,third.id)).error,'not_found');
  assert.deepEqual(await refund(member,third.id),{intent:'pi_4',amount:6000});assert.deepEqual(await refund(founder,third.id),{intent:'pi_4',amount:6000});
  await as(founder);assert((await val('select totehmization_queue()')).some(r=>r.id===third.id),'l’atelier voit l’acompte à rendre');
  assert.equal(await event('pi_4','charge.refunded'),true);assert.deepEqual(await refund(member,third.id),{refunded:true});
  await as(founder);assert(!(await val('select totehmization_queue()')).some(r=>r.id===third.id));
  await as(member);assert((await mine()).find(r=>r.id===third.id).deposit_refunded_at);assert.equal(await event('pi_unknown','charge.refunded'),false);

  // Une session expirée rouvre la demande ; un Paper cédé la suspend ; un litige attend le fondateur.
  await as(member);const fourth=await send('luxury',50000);step=await begin(fourth.id);await bind(fourth.id,step.attempt,'cs_5');
  assert.equal(await service("select totehmization_deposit_expire($1,'cs_5',false)",[fourth.id]),true);
  const again=await begin(fourth.id);assert.notEqual(again.attempt,step.attempt);await bind(fourth.id,again.attempt,'cs_6');
  await as(null,'postgres');await sql("update art_editions set paper_state='historical_review' where id=$1",[edition]);
  await as(member);assert.equal((await mine()).find(r=>r.id===fourth.id).status,'suspended');
  assert.equal((await settle(fourth.id,'cs_6','pi_6',5000)).status,'suspended');
  await as(null,'postgres');await sql("update art_editions set paper_state='confirmed' where id=$1",[edition]);
  await as(member);assert.equal((await action(fourth.id,'resume')).status,'requested');
  assert.equal(await event('pi_6','charge.dispute.created'),true);await as(member);assert.equal((await mine()).find(r=>r.id===fourth.id).status,'payment_review');
  console.log('PASS Deposit: 10%, exact, replayable, off the final price, given back once');

  // Simple ou Detailed (20261231120000) : la même porte garde tout ce qui est dit, et ne demande que le nécessaire.
  await as(null,'postgres');await sql("update totehmization_requests set status='cancelled' where id=$1",[fourth.id]);
  await db.exec(await read('backend/supabase/migrations/20261231120000_totehmize_every_answer.sql'));
  await as(member);
  const {support}=both,last_=async()=>(await mine())[0];
  assert.equal((await send('artwork',150000,{})).status,'deposit','sans image, l’artiste reste libre');
  assert.deepEqual([(await last_()).brief,(await last_()).artist],[{artist_choice:'studio'},null]);
  assert.equal((await send('luxury',50000,{})).error,'invalid_media','une pièce de luxe se montre toujours');
  assert.equal((await send('luxury',50000,both)).status,'deposit','la page en ligne garde sa porte');
  for(const [brief,error] of [[{brand:'Other',support},'invalid_brief'],[{item:'x',support},'invalid_brief'],[{artist_choice:'other',support},'invalid_brief'],[{artist_choice:'known',support},'artist_required'],
    [{artist_choice:'local',support},'locality_required'],[{name:'no spaces',support},'bad_name'],[{name:'x',support},'bad_name'],[{preferences:'x'.repeat(1801),support},'invalid_brief'],[{support,reference:{path:'x'}},'invalid_media']])
    assert.equal((await send('luxury',50000,brief)).error,error,JSON.stringify(brief).slice(0,80));
  assert.equal((await send('artwork',150000,{format:'Fresco'})).error,'invalid_brief');assert.equal((await send('artwork',150000,{way:'Stolen for me'})).error,'invalid_brief');
  // Les dossiers que totehm.space envoie vraiment (tests/browser/space_request.mjs les compare aux siens) : gardés mot pour mot, refusés sans dégât.
  const dossiers=JSON.parse(await read('tests/fixtures/space_requests.json'));
  await as(null,'postgres');
  for(const d of Object.values(dossiers))await sql(`insert into fixture_boxes values ($1,$2,$3,'{"text":"Walk through Paris at dusk","is":["love"],"matter":{"habits":[{"text":"Run before sunrise","is":["flow"]},{"text":"private"}]}}') on conflict do nothing`,[member,d.p_box_kind,d.p_box_ref]);
  for(const [label,d] of Object.entries(dossiers)){
    const sent=JSON.parse(JSON.stringify(d.p_brief).replace(/\{(support|reference)\}/g,(_,role)=>file(role).path));
    await as(member);const post=()=>send(d.p_kind,d.p_budget_cents,sent,[d.p_box_kind,d.p_box_ref]);
    const kept=await post();assert.equal(kept.status,'deposit',label+' '+JSON.stringify(kept));
    assert.equal(kept.deposit_cents,Math.ceil(d.p_budget_cents/10));assert.match(kept.name,new RegExp('^\\d+\\.'+sent.name+'$'),label);
    const own=(await mine()).find(r=>r.id===kept.id);assert.equal(own.artist,sent.artist??null,label);
    for(const [key,value] of Object.entries(sent)){
      if(['shots','pick','name','artist'].includes(key))continue;
      const back=own.brief[key];assert.deepEqual(value.path?{path:back.path,width:Number(back.width),height:Number(back.height)}:back,value,label+' '+key);
    }
    assert.deepEqual(own.box.matter.map(m=>m.text),sent.pick.map(p=>p.text),label+' : seuls les mots touchés partent');
    // Le même nom, tant que rien n'est payé, se réécrit ; payé, il est pris et la demande est unique.
    const again=await post();assert.equal(again.status,'deposit',label);assert.equal(again.name,kept.name);
    const open=await begin(again.id);await bind(again.id,open.attempt,'cs_'+label);assert.equal((await settle(again.id,'cs_'+label,'pi_'+label,again.deposit_cents)).status,'requested');
    await as(member);assert.equal((await post()).error,'active_request',label);
    const receipt=await service('select creation_dispatch($1,100)',['space-'+label.replace(/_/g,'-')]);assert(receipt.processed>=1,label);
    await as(founder);assert.equal((await val('select totehmization_queue()')).find(x=>x.id===again.id).status,'qualified',label);
    await as(member);await action(again.id,'cancel');
  }
  console.log('PASS Space dossiers, simple and detailed: kept word for word, written again before payment, unique after it');
}
