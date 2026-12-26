import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { galleryHandler } from '../../backend/supabase/functions/_shared/gallery.ts';

/* La base des galeries, en mémoire : les vraies migrations, les demandes que totehm.space envoie vraiment
   (tests/fixtures/space_requests.json), et les gestes de chacun. Sert aux épreuves SQL, de la fonction et des pages.
   `net` tient la place de pg_net : il garde les appels que la base fait après un geste, `woken` les porte à la fonction. */
export const read=name=>readFile(new URL('../../'+name,import.meta.url),'utf8');
export const id=n=>`10000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
export async function openGalleries(){
  const db=new PGlite();
  const sql=async(q,args=[])=>(await db.query(q,args)).rows;
  const val=async(q,args)=>Object.values((await sql(q,args))[0])[0];
  const [ana,bo,cy,founder]=[1,2,3,9].map(id);
  const as=async(who,role='authenticated')=>{
    await db.exec('reset role');
    await sql("select set_config('request.jwt.claim.sub',$1,false)",[who||'']);
    await db.exec('set role '+role);
  };
  const root=async(q,args)=>{await as(null,'postgres');return sql(q,args);};

  await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema auth;
  create table auth.users(id uuid primary key,email text);
  create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $f$;
  grant usage on schema auth to anon,authenticated,service_role;
  create schema storage;
  create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  create table storage.objects(bucket_id text,name text,metadata jsonb);
  alter table storage.objects enable row level security;
  create table totehm_cloth_support(id uuid primary key,title text,active boolean,max_pieces integer,claimed integer,image_url text,storage_folder text,printful_variant_map jsonb,position integer);
  create table totehm_clothes(name text,status text,user_id uuid);
  create table luxury_quotes(name text,status text);
  create table art_editions(id uuid primary key,owner_id uuid,paper_state text);
  create table boutique_admins(user_id uuid primary key);
  create table profiles(id uuid primary key,pseudo text);
  create table artistic_styles(id uuid primary key,name text,remaining_capacity integer,active boolean,status text,scope text,position integer);
  create function _paper_member_lock(uuid) returns void language sql volatile as $f$ select pg_advisory_xact_lock(hashtext($1::text)) $f$;
  create function _paper_can_totehmize(uuid) returns boolean language sql stable as $f$ select exists(select 1 from public.art_editions where owner_id=$1 and paper_state='confirmed') $f$;
  create function _paper_status(uuid) returns jsonb language sql as $f$ select jsonb_build_object('edition_id',id) from public.art_editions where owner_id=$1 and paper_state='confirmed' $f$;
  create function _box_matter(uuid,text,text) returns jsonb language sql stable as $f$ select '{"text":"I walk through Paris at dusk","is":["love","focus"]}'::jsonb $f$;
  create function _box_shots(uuid,text,text) returns jsonb language sql as $f$ select '[]'::jsonb $f$;
  create function _boutique_admin(uuid) returns boolean language sql stable as $f$ select exists(select 1 from public.boutique_admins where user_id=$1) $f$;
  create schema net;
  create table net.calls(id bigserial primary key,url text,headers jsonb,body jsonb);
  create function net.http_post(url text,body jsonb default '{}',params jsonb default '{}',headers jsonb default '{}',timeout_milliseconds integer default 5000)
    returns bigint language sql as $f$ insert into net.calls(url,headers,body) values($1,$4,$2) returning id $f$;
  `);
  /* Les clés à usage unique, telles que la base les tient déjà. */
  await db.exec(/create table if not exists public\.edge_tokens[\s\S]+?grant execute on function public\.edge_token_consume\(text, text\) to service_role;/
    .exec(await read('backend/supabase/migrations/20260904093833_local_agendas.sql'))[0]);
  for(const name of ['20261112090000_conquer_les_prospects','20261212120010_totehmization_requests','20261213151322_totehmization_founder_research','20261215120000_creation_v2',
    '20261215121000_creation_decode','20261216114427_totehmization_diamond','20261217124500_creation_choices','20261217164000_creation_dispatch','20261219180000_conquer_les_createurs',
    '20261226210000_gallery_offers'])await db.exec(await read('backend/supabase/migrations/'+name+'.sql'));
  await sql('insert into boutique_admins values($1)',[founder]);
  await sql("insert into auth.users values($1,'founder@example.test'),($2,'ana@example.test'),($3,'bo@example.test'),($4,'cy@example.test')",[founder,ana,bo,cy]);

  const dossiers=JSON.parse(await read('tests/fixtures/space_requests.json'));
  let names=0;
  /* Une demande réelle, telle que la base la reçoit : rien ne la qualifie d'office (le tri automatique est en pause). */
  const request=async(member,kind,change={})=>{
    await root("insert into profiles values($1,'Secret Name') on conflict do nothing",[member]);
    if(!(await sql('select 1 from art_editions where owner_id=$1',[member])).length)await sql("insert into art_editions values(gen_random_uuid(),$1,'confirmed')",[member]);
    const d=structuredClone(dossiers[kind]),photo=slot=>`${member}/${slot}/${id(50)}.jpg`;
    Object.assign(d.p_brief,change.brief);
    for(const slot of ['support','reference'])if(d.p_brief[slot]){
      d.p_brief[slot].path=photo(slot);
      await sql(`insert into storage.objects values('creation-originals',$1,'{"size":2000,"mimetype":"image/jpeg"}')`,[photo(slot)]);
    }
    await as(member);
    const sent=await val('select totehmization_submit_v2(p_kind=>$1,p_box_kind=>$2,p_box_ref=>$3,p_artist=>$4,p_budget_cents=>$5,p_creation_name=>$6,p_brief=>$7)',
      [d.p_kind,d.p_box_kind,d.p_box_ref,d.p_artist,change.budget||d.p_budget_cents,'n'+(++names),JSON.stringify(d.p_brief)]);
    assert.equal(sent.status,'requested',JSON.stringify(sent));
    return sent.id;
  };
  const gallery=async(name,city,country,{rank=1,on=true,email=name.toLowerCase().replace(/\W/g,'')+'@example.test',status='to_contact'}={})=>{
    await root("insert into outreach_prospects(segment,name,city,country,rank,email,status) values('gallery',$1,$2,$3,$4,$5,$6)",[name,city,country,rank,email,status]);
    const g=await val('select id from outreach_prospects where name=$1',[name]);
    if(on){await as(founder);const said=await act('gallery',g,'on');assert.equal(said.ok,email&&status==='to_contact'?true:undefined,name);}
    return g;
  };
  const act=(action,on=null,value=null)=>val('select gallery_act($1,$2,$3)',[action,on,value]);
  const desk=async()=>{await as(founder);return val('select gallery_desk()');};
  const tick=async(limit=20)=>{await as(null,'service_role');return val('select gallery_tick($1)',[limit]);};
  const news=async()=>{await as(null,'service_role');return val('select gallery_news()');};
  const receipt=async(letter,result='sent',error=null)=>{await as(null,'service_role');return val('select gallery_sent($1,$2,$3,$4)',[letter,result,result==='sent'?'re_1':null,error]);};
  const reads=async token=>{await as(null,'service_role');return val('select gallery_read($1)',[token]);};
  const answers=async(token,a)=>{await as(null,'service_role');return val('select gallery_answer($1,$2)',[token,JSON.stringify(a)]);};
  const mine=async(member,request)=>{await as(member);return (await val('select totehmization_mine()')).find(r=>r.id===request);};
  const share=async(member,request,on=true)=>{await as(member);return val('select gallery_share($1,$2)',[request,on]);};
  const choose=async(member,offer)=>{await as(member);return val('select gallery_choose($1)',[offer]);};
  const offers=request=>root(`select o.*,g.name as gallery from gallery_offers o join outreach_prospects g on g.id=o.gallery_id where request_id=$1 order by o.created_at`,[request]);
  const letters=offer=>root('select * from gallery_letters where offer_id=$1 order by kind',[offer]);
  const byGallery=async(request,name)=>(await offers(request)).find(o=>o.gallery===name);
  /* La fonction `gallery` telle qu'elle est déployée, branchée sur cette base : seuls le fournisseur d'emails et le stockage sont imités. */
  const door=(change={})=>galleryHandler({
    headers:()=>({'Content-Type':'application/json'}),service:async req=>req.headers.get('apikey')==='service',approved:()=>true,wait:async()=>{},
    rpc:async(name,args)=>{await as(null,'service_role');const keys=Object.keys(args);
      return val(`select ${name}(${keys.map((k,i)=>k+'=>$'+(i+1))})`,keys.map(k=>args[k]&&typeof args[k]==='object'?JSON.stringify(args[k]):args[k]));},
    photo:async path=>new Blob([path],{type:'image/jpeg'}),mail:async()=>({result:'sent',provider:'re_1'}),...change});
  /* Ce que la base a demandé depuis la dernière fois, puis la même chose portée à la vraie porte. */
  const calls=()=>root('with c as (delete from net.calls returning *) select url,headers,body from c order by id');
  const woken=async handler=>{const said=[];for(const c of await calls()){const r=await handler(new Request(c.url,{method:'POST',headers:c.headers,body:JSON.stringify(c.body)}));said.push({status:r.status,...await r.json()});}return said;};
  return {db,sql,val,as,root,ana,bo,cy,founder,request,gallery,act,desk,tick,news,receipt,reads,answers,mine,share,choose,offers,letters,byGallery,door,calls,woken};
}
