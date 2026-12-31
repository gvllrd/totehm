// LA MUSIQUE D'UN MEMBRE : l'abonné entend celles des intentions qu'il peut lire, jamais les autres ; une voix dit sa durée,
// le nom d'un autre fichier reste chez son auteur.   LANCER : PGLITE_MODULE=… node member-sounds-sql.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',id=n=>'33333333-3333-4333-8333-33333333333'+n;
const db=new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
  grant usage on schema auth,public to anon,authenticated;
  create table public.profiles(id uuid primary key,pseudo text);
  create table public.stories(id uuid primary key,user_id uuid,text text,"is" text[] not null default '{}',audience text);
  create table public.visions(id uuid primary key,user_id uuid,text text,"is" text[] not null default '{}',audience text);
  create table public.totehms(user_id uuid,habits jsonb);
  create table public.habit_audience(user_id uuid,habit_text text,audience text);
  create table public.intention_music(user_id uuid,intention text,url text,title text,active boolean default true);
  create table public.element_media(id uuid primary key,user_id uuid,kind text,ref text,path text,mime text,name text,created_at timestamptz default now(),removed_at timestamptz);
  create function public._element_ok(uuid,text,text) returns boolean language sql as $$ select true $$;
  create function public._box_shared(uuid,text) returns boolean language sql as $$ select $2='subscribers' $$;
  create function public._box_audience(o uuid,k text,r text) returns text language sql as $$ select coalesce(case k
    when 'h' then (select audience from public.habit_audience where user_id=o and habit_text=r) when 'w' then (select audience from public.stories where id=r::uuid)
    when 'v' then (select audience from public.visions where id=r::uuid) end,'private') $$;
  insert into public.profiles values ('${A}','neo'),('${B}','ana');
  insert into public.stories values ('${id(1)}','${A}','Voice · 0:42','{love}','subscribers'),('${id(2)}','${A}','secret','{fight}','private');
  insert into public.visions values ('${id(3)}','${A}','a house','{enrich,flow}','subscribers');
  insert into public.totehms values ('${A}','[{"t":"run","is":["focus"]},{"t":"read","i":"express"},{"t":"hide","is":["celebrate"]},{"t":"none","is":[]}]');
  insert into public.habit_audience values ('${A}','run','subscribers'),('${A}','read','subscribers');
  insert into public.intention_music select '${A}',i,case when i='flow' then null else 'https://youtu.be/'||i end,i||' sound',true from unnest(array['love','fight','enrich','flow','focus','express','celebrate']) i;
  insert into public.intention_music values ('${A}','love','https://youtu.be/old','old',false),('${B}','love','https://youtu.be/ana','ana',true);
  insert into public.element_media values ('${id(4)}','${A}','w','${id(1)}','a/m-1.m4a','audio/mp4','Voice · 0:42'),('${id(5)}','${A}','w','${id(1)}','a/m-2.mp3','audio/mpeg','call with my lawyer.mp3'),
    ('${id(6)}','${A}','w','${id(2)}','a/m-3.m4a','audio/mp4','Voice · 0:07'),('${id(7)}','${A}','v','${id(3)}','a/m-4.jpg','image/jpeg','Voice · 0:07');`);
await db.exec(await readFile(new URL('../../backend/supabase/migrations/20261231100000_member_sounds.sql',import.meta.url),'utf8'));
const lu=async(uid,nom='neo')=>{await db.query("select set_config('test.uid',$1,false)",[uid||'']);return (await db.query('select member_media($1) r',[nom])).rows[0].r;};
const cles=r=>Object.keys(r.sounds).sort().join();
assert.equal((await lu('')).why,'signin');assert.equal((await lu(B,'nobody')).why,'nobody');
const r=await lu(B,' NEO ');
assert.equal(cles(r),'enrich,express,focus,love');assert.deepEqual(r.sounds.love,{kind:'love sound',url:'https://youtu.be/love'});
assert.equal(r.items.length,3);assert.deepEqual(r.items.map(m=>m.name).filter(Boolean),['Voice · 0:42']);
assert.equal(cles(await lu(A)),'celebrate,enrich,express,fight,focus,love');assert.equal((await lu(A)).items.length,4);
assert.deepEqual(await lu(A,'ana'),{ok:true,items:[],sounds:{}});
await db.close();console.log('PASS Member sounds: the music of the boxes I can read, a voice says its length, no other file name leaves');
