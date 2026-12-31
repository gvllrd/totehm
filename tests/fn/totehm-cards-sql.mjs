// LES TOTEHM CARDS (20261231130000) : créer, montrer, certifier avec le Paper, relire par son nom, retirer ; ce qui reste chez son auteur.
// LANCER : PGLITE_MODULE=… node totehm-cards-sql.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',F=n=>'33333333-3333-4333-8333-3333333333'+String(n).padStart(2,'0');
const db=new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; create schema storage;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
  grant usage on schema auth,public,storage to anon,authenticated;
  create table auth.users(id uuid primary key);
  create table public.profiles(id uuid primary key,pseudo text);
  create table public.totehm_clothes(name text,status text,user_id uuid);
  create table public.luxury_quotes(name text,status text);
  create table public.papers(member uuid,no integer);
  create table public.totehmization_requests(id uuid primary key default gen_random_uuid(),member_id uuid,kind text,creation_name text,status text,deposit_paid_at timestamptz);
  create function public._paper_member_lock(uuid) returns void language sql as $$ select $$;
  create function public._paper_can_totehmize(uuid) returns boolean language sql stable as $$ select exists(select from public.papers where member=$1) $$;
  create function public._paper_status(uuid) returns jsonb language sql stable as $$ select jsonb_build_object('edition_no',(select no from public.papers where member=$1)) $$;
  create function public._cloth_name_free(p_name text,p_user uuid) returns boolean language sql as $$ select true $$;
  create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
  create table storage.objects(bucket_id text,name text,metadata jsonb);
  alter table storage.objects enable row level security; grant select,insert,delete on storage.objects to anon,authenticated;
  create function storage.foldername(text) returns text[] language sql immutable as $$ select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
  insert into auth.users values ('${A}'),('${B}'); insert into public.profiles values ('${A}','wahigher'),('${B}',' ');`);
await db.exec(await readFile(new URL('../../backend/supabase/migrations/20261231130000_totehm_cards.sql',import.meta.url),'utf8'));
const val=async(q,args=[])=>Object.values((await db.query(q,args)).rows[0]||{r:null})[0];
const as=async(uid,role='authenticated')=>{await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[uid||'']);await db.exec('set role '+role);};
const owner=async()=>{await db.exec('reset role');};
const file=async(who,n,mime,size=90000)=>{await owner();const name=who+'/'+F(n)+'.'+({image:'webp',video:'mp4',audio:'m4a'})[mime.split('/')[0]];
  await db.query("insert into storage.objects values ('totehm-cards',$1,$2)",[name,JSON.stringify({mimetype:mime,size})]);return name;};
const save=card=>val('select totehm_card_save($1)',[JSON.stringify(card)]);
const [p1,p2,p3,p4]=await Promise.all([1,2,3,4].map(n=>file(A,n,'image/webp'))),film=await file(A,5,'video/mp4'),voice=await file(A,6,'audio/mp4'),theirs=await file(B,7,'image/webp'),heavy=await file(A,8,'video/mp4',99999999);
const watch={name:'Speed',title:'  My father’s   watch ',intention:'focus',view:'story',box_ref:'s1',words:'He gave it to me the day I left.',media:[{path:p1}],
  music:{url:'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',title:'A song',artist:'Someone'},facts:{maker:'Omega',year:'1969',number:'ST105.012-24536517',day:'2 June 1987',secret:'no',size:' '}};

// Ce qui n'entre pas.
await as(null,'anon');await assert.rejects(save(watch),/permission denied/);await assert.rejects(db.query('select * from totehm_cards'),/permission denied/);
await as(A);
for(const [change,error] of [[{title:'x'},'title_required'],[{intention:'hope'},'intention_required'],[{view:'habit'},'box_required'],[{words:' '},'box_required'],[{words:'x'.repeat(2001)},'words_long'],
  [{media:[]},'photo_required'],[{media:[{path:theirs}]},'invalid_media'],[{media:[{path:film}]},'invalid_media'],[{media:[{path:p1},{path:film}]},'paper_required'],[{media:[p1,p2,p3,p4].map(path=>({path}))},'paper_required'],
  [{music:{url:'https://evil.test/open.spotify.com/x'}},'invalid_music'],[{voice:{path:p1,seconds:4}},'invalid_media'],[{name:'a'},'bad_name'],[{name:'0.speed'},'bad_name'],[{id:F(9)},'not_found'],[{request:F(9)},'not_found']])
  assert.equal((await save({...watch,...change})).error,error,JSON.stringify(change).slice(0,80));

// Sans Paper : la Card existe, privée, à son nom.
const one=await save(watch);
assert.match(one.name,/^\d+\.speed$/);assert.deepEqual([one.title,one.shown,one.paper,one.owner,one.certified],['My father’s watch',false,false,'wahigher',undefined]);
assert.deepEqual(one.facts,{maker:'Omega',year:'1969',number:'ST105.012-24536517',day:'2 June 1987'});assert.deepEqual(one.media,[{path:p1,type:'image'}]);
assert.equal((await save({...watch,title:'Another'})).error,'name_taken');
await owner();assert.equal(await val('select _cloth_name_free($1,null)',[one.name]),false);
await as(B);assert.equal(await val('select totehm_card($1)',[one.name]),null,'privée');assert.equal((await val('select totehm_card_show($1,true)',[one.id])).error,'not_found');
await as(null,'anon');assert.equal(Number(await val("select count(*) from storage.objects")),0);

// Montrée : par son nom, avec ou sans « 0. » ; le numéro de série reste chez son propriétaire, ses autres fichiers aussi.
await as(A);assert.equal((await val('select totehm_card_show($1,true)',[one.id])).shown,true);
await as(null,'anon');
const seen=await val('select totehm_card($1)',[' SPEED ']);
assert.equal(seen.name,one.name);assert.equal(seen.facts.number,'···517');assert.equal(seen.id,undefined);assert.equal(seen.box_ref,undefined);assert.equal((await val('select totehm_card($1)',[one.name])).words,watch.words);
assert.deepEqual((await db.query('select name from storage.objects')).rows.map(r=>r.name),[p1]);
await owner();await db.query('update totehm_cards set hidden_at=now()');await as(null,'anon');assert.equal(await val('select totehm_card($1)',[one.name]),null,'retirée par TOTEHM');
assert.equal(Number(await val("select count(*) from storage.objects")),0);
await as(A);assert.equal((await val('select totehm_card_mine()')).cards[0].hidden,true);await owner();await db.query('update totehm_cards set hidden_at=null');

// Trois Cards sans Paper, pas une de plus. Changer la sienne reste possible, son nom aussi.
await as(A);
for(const n of ['two','three'])assert.equal((await save({...watch,name:n})).error,undefined);
assert.equal((await save({...watch,name:'four'})).error,'full');
const moved=await save({...watch,id:one.id,name:'speedy',words:null,voice:{path:voice,seconds:'42.4'},shown:true});
assert.match(moved.name,/\.speedy$/);assert.deepEqual([moved.words,moved.voice],[undefined,{path:voice,seconds:42}]);
assert.equal((await val('select totehm_card_certify($1,true)',[one.id])).error,'paper_required');

// Avec le Paper : la certification date, numérote et scelle ; les films entrent.
await owner();await db.query('insert into papers values ($1,7)',[A]);await as(A);
assert.equal((await val('select totehm_card_certify($1,false)',[one.id])).error,'declaration_required');
const certified=await val('select totehm_card_certify($1,true)',[one.id]);
assert.equal(certified.certified.paper_no,7);assert.match(certified.certified.seal,/^[0-9a-f]{64}$/);
assert.deepEqual((await val('select totehm_card_certify($1,true)',[one.id])).certified,certified.certified,'une seule fois');
const edit={...watch,id:one.id,name:'speedy',words:null,voice:{path:voice,seconds:42},shown:true};
assert.equal((await save({...edit,music:{url:'https://youtu.be/dQw4w9WgXcQ'}})).certified.seal,certified.certified.seal,'la musique ne touche pas au sceau');
const again=await save({...edit,media:[{path:p1},{path:film,text:'The day it came back'}]});
assert.equal(again.certified.at,certified.certified.at);assert.notEqual(again.certified.seal,certified.certified.seal);assert(again.certified.sealed_at>certified.certified.sealed_at);
assert.deepEqual(again.media[1],{path:film,type:'video',text:'The day it came back'});
assert.equal((await save({...edit,name:'other'})).error,'name_sealed');assert.equal((await save({...edit,media:[{path:p1},{path:heavy}]})).error,'invalid_media');
await as(null,'anon');assert.deepEqual((await db.query('select name from storage.objects order by 1')).rows.map(r=>r.name),[p1,film,voice].sort());
const open=await val('select totehm_card($1)',['speedy']);assert.equal(open.certified.paper_no,7);

// Une pièce faite ici a sa Card, au nom gravé ; celle d'un autre jamais. Un nom de pièce reste pris.
await owner();await db.query("insert into totehmization_requests values ($1,$2,'artwork','0.road','delivered'),($3,$4,'luxury','0.bag','delivered'),($5,$2,'luxury','0.soon','requested')",[F(20),A,F(21),B,F(22)]);
await as(A);
const art=await save({...watch,request:F(20),name:'ignored'});assert.deepEqual([art.name,art.kind,art.request_id],['0.road','artwork',F(20)]);
assert.equal((await save({...watch,request:F(20)})).error,'already');assert.equal((await save({...watch,request:F(21)})).error,'not_found');assert.equal((await save({...watch,request:F(22)})).error,'not_found');
assert.equal((await save({...watch,name:'soon'})).error,'name_taken');

// Retirée : ses fichiers sont rendus, son nom aussi.
await as(B);assert.equal((await val('select totehm_card_remove($1)',[one.id])).error,'not_found');
await as(A);assert.deepEqual((await val('select totehm_card_remove($1)',[one.id])).files.sort(),[p1,film,voice].sort());
assert.equal((await val('select totehm_card_mine()')).cards.length,3);
await db.close();console.log('PASS TOTEHM Cards: anyone makes one, the Paper certifies it, a name opens it, private stays private');
