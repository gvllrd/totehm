import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const read=name=>readFile(new URL('../../'+name,import.meta.url),'utf8');

export async function testV2({db,as,sql,val,member,founder,other,edition,cloth,action,decode,mine,submit}){
  await as(null,'postgres');
  await db.exec(`
    create schema storage;
    create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text,metadata jsonb);
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon,authenticated;
    grant select,insert on storage.objects to anon,authenticated;
    create table profiles(id uuid,pseudo text);
    create function _paper_status(uuid) returns jsonb language sql as $f$
      select jsonb_build_object('edition_id',id) from public.art_editions where owner_id=$1 and paper_state='confirmed'
    $f$;
    create function _box_shots(uuid,text,text) returns jsonb language sql as $f$ select '[{"id":"ok"}]'::jsonb $f$;
    update totehmization_requests set status='cancelled' where status not in ('delivered','declined','cancelled');
    update art_editions set paper_state='confirmed',owner_id='${member}';
    update totehm_cloth_support set claimed=0,active=true;
    insert into profiles values ('${member}','Fixture');
  `);
  for(const name of ['20261215120000_creation_v2','20261215121000_creation_decode']){
    await db.exec(await read('backend/supabase/migrations/'+name+'.sql'));
  }
  // An Artwork received before the new floor keeps its €700 budget rules.
  await as(member);
  const old=await val("select totehmization_submit_v2('artwork','habit','mine','Artist',70000,'prior-road')");
  assert.equal(old.status,'requested');
  await as(null,'postgres');
  await db.exec(await read('backend/supabase/migrations/20261216114427_totehmization_diamond.sql'));
  await db.exec(`
    create table artistic_styles(id uuid primary key,name text,remaining_capacity integer,active boolean,status text,scope text,position integer);
    insert into artistic_styles values ('${edition}','Test style',3,true,'active','streetwear',1),
      ('${other}','Sold out',0,true,'active','streetwear',2),('${founder}','Wrong scope',5,true,'active','luxury',3);
  `);
  await db.exec(await read('backend/supabase/migrations/20261217124500_creation_choices.sql'));
  await as(founder);
  assert.equal((await action(old.id,'qualify')).status,'qualified');
  assert.equal((await action(old.id,'propose',{budget_cents:70000})).status,'alternative');
  await as(member);
  assert.equal((await action(old.id,'accept_proposal')).budget_cents,70000);
  await action(old.id,'cancel');
  await as(null,'postgres');
  await db.exec(await read('backend/supabase/migrations/20261217164000_creation_dispatch.sql'));
  const dispatch=id=>val('select creation_dispatch($1,100)',[id]);
  const limits=vm.runInNewContext(await read('tools/creation_budget.js')+'\nCREATION_BUDGET',{document:{querySelectorAll:()=>[]}});
  await as(founder);
  await val("select totehmization_verify_support($1,'Fixture verification')",[cloth]);
  await as(member);
  await assert.rejects(submit('artwork','mine'),/permission denied/);
  const photo=slot=>({path:member+'/'+slot+'/'+edition+'.jpg',height:300,width:400});
  const country='Portugal', city='Lisbon';
  const brief={title:'Fixture',reference_artist:'Reference author',reference:photo('reference'),shots:['ok','wrong']};
  const item={artist_choice:'local',brand:'Louis Vuitton',city,country,support:photo('support'),shots:['ok','wrong']};
  const ready={streetwear:brief,luxury:item,artwork:{city,country,artist_choice:'local',format:'Sculpture'}};
  for(const slot of ['reference','support']) await sql(`insert into storage.objects values('creation-originals',$1,'{"size":2000,"mimetype":"image/jpeg"}')`,[photo(slot).path]);
  const send=(kind,cents,b=ready[kind],artist=b.artist_choice==='local'?null:'Artist')=>val(
    "select totehmization_submit_v2($1,'habit','mine',$5,$2,$1,$3,1234,'[]',$4)",[kind,cents,cloth,JSON.stringify(b),artist]);
  await as(other);
  assert.equal(await val('select count(*)::int from storage.objects'),0);
  assert.equal((await send('luxury',70000)).error,'paper_required');
  await as(member);
  assert.equal((await send('luxury',70000,{...item,support:brief.reference})).error,'invalid_media');
  assert.equal((await send('luxury',70000,{...item,brand:'Other'})).error,'invalid_brief');
  assert.equal((await send('luxury',70000,{...item,item:''})).error,'invalid_brief');
  assert.equal((await send('artwork',90000,{artist_choice:'local',country})).error,'locality_required');
  assert.equal((await send('streetwear',30000,{artist_choice:'local'})).error,'locality_required');
  assert.equal((await send('streetwear',30000,{...brief,reference:null})).error,'invalid_media');
  const styled={style_id:edition,style_name:'forged',artist_choice:'studio'};
  for(const invalid of [other,founder,member,null]){
    assert.equal((await send('streetwear',30000,{...styled,style_id:invalid},null)).error,'style_unavailable');
  }
  const first=await send('streetwear',32123,styled,null);
  assert.equal(first.status,'requested');
  const stored=(await mine()).find(r=>r.id===first.id);
  assert.equal(stored.artist,null);
  assert.equal(stored.brief.style_name,'Test style');
  assert.equal(stored.brief.reference,undefined);
  await action(first.id,'cancel');
  assert.equal((await send('artwork',90000,{format:'Poster'})).error,'invalid_brief');
  assert.equal((await send('artwork',90000,{format:'Sculpture',artist_choice:'studio'})).error,'invalid_brief');
  assert.equal((await send('artwork',90000,{format:'Sculpture',support:{...photo('support'),path:other+'/support/'+edition+'.jpg'}})).error,'invalid_media');
  for(const format of ['Small painting','Medium painting','Large painting','Sculpture','Fine-art photography','Drawing or work on paper','Street-art mural']){
    const art=await send('artwork',90000,{format,reference:photo('reference'),support:photo('support'),dimensions:'50 cm'});
    assert.equal(art.status,'requested',JSON.stringify(art));
    const visible=(await mine()).find(r=>r.id===art.id).brief;
    assert.equal(visible.format,format);
    assert.equal(visible.reference.path,photo('reference').path);
    assert.equal(visible.support.path,photo('support').path);
    assert.equal(visible.city,undefined);
    await action(art.id,'cancel');
  }
  const luxe={brand:'Gucci',item:'Bag',artist_choice:'studio',title:'Night',preferences:'Blue'};
  assert.equal((await send('luxury',70000,luxe,null)).error,'invalid_media');
  const bag=await send('luxury',70000,{...luxe,support:photo('support'),reference:photo('reference')},null);
  assert.equal(bag.status,'requested');
  assert.equal((await mine()).find(r=>r.id===bag.id).brief.preferences,'Blue');
  await action(bag.id,'cancel');
  /* Les dossiers que totehm.space envoie vraiment (tests/browser/space_request.mjs les compare aux siens) : chacun est
     enregistré, relu intact par My requests, refusé en double, puis qualifié pour l'atelier. */
  const dossiers=JSON.parse(await read('tests/fixtures/space_requests.json'));
  await as(null,'postgres');
  for(const d of Object.values(dossiers))await sql(`insert into fixture_boxes values ($1,$2,$3,'{"text":"Walk through Paris at dusk","is":["love"]}') on conflict do nothing`,[member,d.p_box_kind,d.p_box_ref]);
  for(const [name,d] of Object.entries(dossiers)){
    const sent=JSON.parse(JSON.stringify(d.p_brief).replace(/\{(support|reference)\}/g,(_,slot)=>photo(slot).path));
    const post=()=>val('select totehmization_submit_v2(p_kind=>$1,p_box_kind=>$2,p_box_ref=>$3,p_artist=>$4,p_budget_cents=>$5,p_creation_name=>$6,p_pick=>$7,p_brief=>$8,p_support_id=>null,p_variant_id=>null)',
      [d.p_kind,d.p_box_kind,d.p_box_ref,d.p_artist,d.p_budget_cents,d.p_creation_name,JSON.stringify(d.p_pick),JSON.stringify(sent)]);
    await as(member);
    const kept=await post();
    assert.equal(kept.status,'requested',name+' '+JSON.stringify(kept));
    assert.equal((await post()).error,'active_request',name);
    const own=(await mine()).find(r=>r.id===kept.id);
    assert.equal(own.kind,d.p_kind);assert.equal(own.artist,d.p_artist);assert.equal(own.budget_cents,d.p_budget_cents);
    assert.match(own.creation_name,new RegExp('^\\d+\\.'+d.p_creation_name+'$'));assert.equal(own.box.text,'Walk through Paris at dusk');
    for(const [key,value] of Object.entries(sent)){
      if(key==='shots')continue;
      const back=own.brief[key];
      assert.deepEqual(value.path?{path:back.path,width:Number(back.width),height:Number(back.height)}:back,value,name+' '+key);
    }
    await as(null,'service_role');
    const receipt=await dispatch('space-'+name.replace('_','-'));
    assert(receipt.processed>=1,name+' '+JSON.stringify(receipt));
    await as(founder);
    assert.equal((await val('select totehmization_queue()')).find(x=>x.id===kept.id).status,'qualified',name);
    await as(member);await action(kept.id,'cancel');
  }
  console.log('PASS Space dossiers, complete and minimal: recorded, read back unchanged, refused twice and qualified for the atelier');
  for(const kind of ['streetwear','artwork','luxury']){
    const min=Number(await val('select totehmization_minimum($1)',[kind]));
    // Les minimums des œuvres et du luxe montent avec l'acompte : totehmize-deposit.mjs les compare à la page.
    if(kind==='streetwear'){assert.equal(min,limits.minimum[kind]);assert.equal(limits.parse(kind,String((min-1)/100)),null);}
    assert.equal((await send(kind,min-1)).error,'budget_too_low');
    const req=await send(kind,min);
    assert.equal(req.status,'requested',JSON.stringify(req));
    assert.equal((await send(kind,min)).error,'active_request');
    const own=(await mine()).find(r=>r.id===req.id);
    assert.equal(own.minimum_budget_cents,min);
    if(kind==='streetwear')assert.equal(own.brief.reference_artist,'Reference author');
    else{
      assert.equal(own.artist,null);
      assert.equal(own.brief.city,city);
      assert.equal(own.brief.reference,undefined);
      assert.equal((await action(req.id,'share_with_artist')).error,'invalid_transition');
    }
    await assert.rejects(dispatch('member-fixture'),/permission denied/);
    await as(null,'service_role');
    const receipt=await dispatch('first-fixture');
    const route={streetwear:'streetwear_style',luxury:'luxury_piece',artwork:'artwork_artist'}[kind];
    assert(receipt.routes.includes(route),JSON.stringify(receipt));
    assert(!JSON.stringify(receipt).includes(req.id));
    await dispatch('drain-qualification');
    assert.equal((await dispatch('replay-fixture')).processed,0);
    await as(founder);
    let queued=(await val('select totehmization_queue()')).find(x=>x.id===req.id);
    assert.equal(queued.status,'qualified');
    assert.equal(queued.automation.route,route);
    await as(member);
    if(kind!=='luxury'){await action(req.id,'cancel');continue;}
    const id=req.id, name=(await mine()).find(r=>r.id===id).creation_name;
    assert.equal((await action(id,'qualify')).error,'invalid_transition');
    await assert.rejects(sql('select * from creation_tasks()'),/permission denied/);
    await as(null,'service_role');
    const tasks=await sql('select * from creation_tasks()');
    assert(tasks.rows.some(x=>x.action==='submit'&&x.request_id===id));
    assert(!JSON.stringify(tasks.rows).includes('Artist'));
    await as(founder);
    assert.equal((await action(id,'propose',{budget_cents:69999})).error,'invalid_proposal');
    await as(null,'postgres');
    assert.equal(await val('select paper_id from totehmization_requests where id=$1',[id]),edition);
    assert.deepEqual(await val("select box_snapshot->'shots' from totehmization_requests where id=$1",[id]),[{id:'ok'}]);
    await as(founder);
    assert.equal((await action(id,'propose',{budget_cents:80000})).error,'invalid_proposal');
    assert.equal((await action(id,'accept')).status,'accepted');
    assert.equal((await action(id,'artist_agreement',{note:'Manual agreement reference'})).error,'artist_required');
    assert.equal((await action(id,'propose',{artist:'Local painter',budget_cents:80000})).status,'alternative');
    await as(member);
    assert.equal((await action(id,'accept_proposal')).status,'accepted');
    await as(founder);
    assert.equal((await action(id,'artist_agreement',{note:'Manual agreement reference'})).status,'artist_agreed');
    const offer={artistic_cents:80000,support_cents:0,delivery_cents:0,fees_cents:0,intermediary_cents:0,vat_cents:0,terms:'Approved scope and return'};
    assert.equal((await action(id,'quote',{...offer,artistic_cents:69999,support_cents:10000})).error,'invalid_quote');
    const {quote}=await action(id,'quote',offer);
    await as(member);
    assert.equal((await action(id,'accept_quote',{quote})).status,'customer_accepted');
    await as(null,'service_role');
    const ticket=await val('select totehmization_checkout_begin($1,$2,true)',[member,id]);
    assert.equal(ticket.amount,80000);
    assert.equal(await val("select totehmization_checkout_bind($1,$2,$3,'cs_local')",[member,id,ticket.attempt]),true);
    assert.equal((await val("select totehmization_payment_settle($1,'cs_local','pi_local',80000,'eur',true)",[id])).status,'paid');
    assert((await dispatch('paid-fixture')).routes.includes('luxury_collection'));
    await as(founder);
    assert.equal((await action(id,'begin_work')).error,'invalid_transition');
    for(const a of ['arrange_collection','receive_piece','begin_work','complete','return_piece','deliver']){
      assert.equal((await action(id,a,{note:'Human decision'})).error,undefined,a);
    }
    await as(member);await action(id,'consent_decode');
    await as(founder);await action(id,'publish_decode');
    await as(null,'anon');
    const pub=await decode(name);
    assert(pub.found&&!pub.exhibits&&!pub.owner&&!pub.artist&&!pub.matter&&!pub.budget_cents&&!pub.brief);
    await as(member);
    assert.equal((await val('select creation_dope($1)',[name])).count,1);
    const path=pub.public_id+'/approved.jpg';
    const release=()=>val("select creation_exhibit($1,'final',$2,'Fixture license',$3)",
      [id,path,JSON.stringify({reference_artist:'Approved credit',contact:'PRIVATE'})]);
    assert.equal(await release(),false);
    await as(null,'postgres');
    await sql(`insert into storage.objects values('creation-gallery',$1,'{"size":2000,"mimetype":"image/jpeg"}')`,[path]);
    await as(founder);
    assert.equal(await val("select count(*)::int from storage.objects where bucket_id='creation-originals'"),2);
    assert.equal(await release(),true);
    assert.equal((await decode(name)).found,false);
    await action(id,'publish_decode');
    await as(null,'anon');
    const released=await decode(name);
    assert.equal(released.exhibits.final,path);
    assert.equal(released.reference_artist,'Approved credit');
    assert(!JSON.stringify(released).includes('PRIVATE'));
    assert.equal(await val("select count(*)::int from storage.objects"),1);
    await as(member);
    await action(id,'withdraw_decode_consent');
    await as(null,'anon');
    assert.equal(await val("select count(*)::int from storage.objects"),0);
    await as(member);
    assert.equal((await decode(name)).found,false);
    assert.equal((await val('select creation_dope($1)',[name])).ok,false);
  }
  await as(null,'postgres');
  await db.exec(await read('backend/supabase/rollback/20261215120000_creation_v2.sql'));
  await as(member);
  await assert.rejects(send('artwork',70000,{}),/permission denied/);
  assert((await mine()).some(r=>r.kind==='luxury'&&r.status==='delivered'));
  console.log('PASS Automatic intake for all branches, durable deduplication, paid Luxury routing and role restrictions');
  console.log('PASS Artistic floors, grandfathered Artwork, local artists, vetted Luxury items, Paper, Decode and Dope');
}
