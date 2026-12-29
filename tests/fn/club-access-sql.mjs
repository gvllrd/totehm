// UN TOTEHM SUFFIT (figher.club) : qui entre, ce qui manque, et les Visions du Club refermées sans toucher aux médias.
// La migration se joue sur les fonctions de production (empreintes vérifiées). LANCER : PGLITE_MODULE=… node club-access-sql.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const sql=f=>readFile(new URL('../../backend/supabase/migrations/'+f,import.meta.url),'utf8');
const id=n=>String(n).repeat(8)+'-'+String(n).repeat(4)+'-4'+String(n).repeat(3)+'-8'+String(n).repeat(3)+'-'+String(n).repeat(12);
const [A,B,VIDE,BLANC,GRIND]=[1,2,3,4,5].map(id), V1='aaaaaaaa-0000-4000-8000-000000000001';
let n=0; const eq=(a,b,m)=>{ assert.deepEqual(a,b,m); n++; };
const AVANT_AUD=`
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  return jsonb_build_object('ok', true,
    'h', coalesce((select jsonb_object_agg(habit_text, audience) from public.habit_audience where user_id = v_uid), '{}'::jsonb),
    't', coalesce((select jsonb_object_agg(id::text, audience) from public.objectives where user_id = v_uid), '{}'::jsonb),
    'r', coalesce((select jsonb_object_agg(id::text, audience) from public.repulsions where user_id = v_uid), '{}'::jsonb),
    'w', coalesce((select jsonb_object_agg(id::text, audience) from public.stories     where user_id = v_uid), '{}'::jsonb),
    'v', coalesce((select jsonb_object_agg(id::text, audience) from public.visions    where user_id = v_uid), '{}'::jsonb));
end `;
const AVANT_LIRE=`
  select exists (
    select 1 from public.element_media m
     where m.removed_at is null
       and (m.path = p_name or m.path || '.jpg' = p_name)
       and (m.user_id = auth.uid()
            or public._box_shared(m.user_id,
                 public._box_audience(m.user_id, case m.kind when 'o' then 't' else m.kind end, m.ref))));
`;
const AVANT_FIGHER=`
declare
  v_pass jsonb; v_email text; v_num int; v_thp boolean; v_st text; v_comp boolean := false;
  v_h boolean; v_o boolean; v_r boolean;
begin
  if p_user is null then
    return jsonb_build_object('signed_in', false, 'complete', false, 'remplies', 0, 'habit', false,
      'thp', false, 'number', null, 'annual', false, 'trial', false, 'comp', false, 'member', false);
  end if;
  v_pass := public._totehm_complete(p_user);
  v_h := coalesce((v_pass->>'habits')::boolean, false);
  v_o := coalesce((v_pass->>'objectives')::boolean, false);
  v_r := coalesce((v_pass->>'repulsions')::boolean, false);
  select lower(u.email) into v_email from auth.users u where u.id = p_user;
  v_num := public._thp_number(p_user);
  v_thp := public._art_owns_thp(p_user);
  if v_email is not null then
    select exists(select 1 from public.figher_comps c where c.email = v_email
                   and (c.expires_at is null or c.expires_at > now())) into v_comp;
  end if;
  select s.status into v_st from public.subscriptions s where s.user_id = p_user;
  return jsonb_build_object(
    'signed_in', true, 'complete', coalesce((v_pass->>'complete')::boolean, false),
    'remplies', coalesce((v_pass->>'remplies')::int, 0),
    'habit', v_h,
    'views', jsonb_build_object('habits', v_h, 'objectives', v_o, 'repulsions', v_r,
      'wisdom', coalesce((v_pass->>'wisdom')::boolean, false),
      'visions', coalesce((v_pass->>'visions')::boolean, false)),
    -- Ce qui MANQUE pour entrer, pour que la page le dise sans recomposer la règle.
    'needs', (case when v_h then '[]'::jsonb else '["habit"]'::jsonb end)
          || (case when v_o then '[]'::jsonb else '["why"]'::jsonb end),
    -- Métadonnées conservées pour les consommateurs anciens : aucune de ces clés n'est une
    -- condition Club ; le numéro reste celui du THP possédé.
    'thp', v_thp, 'number', v_num, 'annual', coalesce(v_st in ('active','trialing'), false),
    'trial', coalesce(v_st = 'trialing', false), 'comp', v_comp,
    -- ⚠️ LA RÈGLE, ICI ET NULLE PART AILLEURS : une Habit et un objectif DATÉ (l'échelle, 30/11).
    'member', v_h and v_o);
end `;
async function base(){
  const db=new PGlite();
  await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; grant usage on schema auth to anon,authenticated,service_role;
  create table auth.users(id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  create table profiles(id uuid primary key, pseudo text); create table totehms(user_id uuid primary key, habits jsonb);
  create table figher_comps(email text, expires_at timestamptz); create table subscriptions(user_id uuid, status text);
  create table habit_audience(user_id uuid, habit_text text, audience text);
  create table repulsions(id bigint, user_id uuid, repulsion text, active boolean, audience text); create table stories(id uuid, user_id uuid, text text, audience text);
  create table objectives(id uuid primary key default gen_random_uuid(), user_id uuid, text text, "is" text[] default '{}', audience text default 'private', target_at timestamptz, status text default 'active');
  create view visions with (security_invoker=true) as select id,user_id,text,"is",audience from objectives where target_at is null and coalesce(status,'active')='active';
  create table element_media(id uuid primary key default gen_random_uuid(), user_id uuid, kind text, ref text, path text, mime text, created_at timestamptz default now(), removed_at timestamptz);
  create table creator_bans(creator_id uuid, fan_id uuid); create table subs(creator uuid, fan uuid);
  create function _thp_number(p uuid) returns int language sql stable as $$ select null::int $$;
  create function _art_owns_thp(p uuid) returns boolean language sql stable as $$ select false $$;
  create function _totehm_audience_recalc(p_user uuid) returns text language sql as $$ select 'subscribers'::text $$;
  create function _box_audience(p_owner uuid,p_kind text,p_ref text) returns text language sql stable as $$ select coalesce((select audience from public.visions where user_id=p_owner and id::text=p_ref),'private') $$;
  create function _box_shared(p_owner uuid,p_audience text) returns boolean language sql stable as $$ select p_audience='subscribers' and exists(select 1 from public.subs where creator=p_owner and fan=auth.uid()) $$;
  create function _totehm_complete(p_user uuid) returns jsonb language sql stable as $$
    with v as (select exists(select 1 from public.totehms t, jsonb_array_elements(coalesce(t.habits,'[]')) s where t.user_id=p_user and btrim(coalesce(s->>'t',''))<>'') h,
      exists(select 1 from public.objectives o where o.user_id=p_user and btrim(coalesce(o.text,''))<>'' and o.target_at is not null) o,
      exists(select 1 from public.repulsions r where r.user_id=p_user and r.active and btrim(coalesce(r.repulsion,''))<>'') r,
      exists(select 1 from public.stories w where w.user_id=p_user and btrim(coalesce(w.text,''))<>'') w,
      exists(select 1 from public.visions x where x.user_id=p_user and btrim(coalesce(x.text,''))<>'') v)
    select jsonb_build_object('signed_in',true,'habits',h,'objectives',o,'repulsions',r,'wisdom',w,'visions',v,'complete',h and o and r and w and v,'any',h or o or r or w or v,'remplies',h::int+o::int+r::int+w::int+v::int) from v $$;
  create function _figher(p_user uuid) returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$${AVANT_FIGHER}$f$;
  create function _is_figher(p_user uuid) returns boolean language sql stable security definer set search_path to 'public' as $f$ select coalesce((public._figher(p_user)->>'member')::boolean, false) $f$;
  create function my_box_audiences() returns jsonb language plpgsql stable security definer set search_path to '' as $f$${AVANT_AUD}$f$;
  create function _element_media_readable(p_name text) returns boolean language sql stable security definer set search_path to '' as $f$${AVANT_LIRE}$f$;
  insert into auth.users select x::uuid, x||'@example.test' from unnest(array['${A}','${B}','${VIDE}','${BLANC}','${GRIND}']) x;
  insert into profiles values('${A}','nia'),('${B}','kai');
  insert into totehms values('${BLANC}','[{"t":"   "}]'),('${GRIND}','[{"t":"Run"}]'),('${B}','[]');
  insert into objectives(user_id,text,target_at) values('${GRIND}','Marathon',now()+interval '9 day');
  insert into objectives(id,user_id,text) values('${V1}','${A}','The studio by the sea');
  insert into stories values(gen_random_uuid(),'${B}','The day I started','private');
  insert into element_media(user_id,kind,ref,path,mime) values('${A}','v','${V1}','a/1.jpg','image/jpeg');`);
  await db.exec(await sql('20261229120000_club_visions.sql'));
  const one=async(q,a=[])=>Object.values((await db.query(q,a)).rows[0])[0];
  return {db,one,suis:i=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[i||''])};
}
const MIG=await sql('20261229140000_club_un_totehm_suffit.sql');
{ const {db,one,suis}=await base();
  const membre=i=>one('select public._is_figher($1)',[i]), manque=async i=>(await one('select public._figher($1)',[i])).needs;
  eq([await membre(A),await membre(B),await membre(GRIND)],[false,false,true],'avant : une Habit et un objectif daté');
  const avant=await one('select public._figher($1)',[GRIND]);
  await db.exec(MIG); n++;                                    // les trois empreintes de production sont reconnues
  eq([await membre(A),await membre(B),await membre(GRIND)],[true,true,true],'une Vision, une Story ou le grind : un TOTEHM suffit');
  eq([await membre(VIDE),await membre(BLANC),await membre(null)],[false,false,false],'sans box écrite, pas de TOTEHM');
  eq([await manque(VIDE),await manque(BLANC),await manque(B)],[['totehm'],['totehm'],[]],'ce qui manque se dit d’un mot');
  eq(await one('select public._figher($1)',[GRIND]),avant,'rien d’autre ne change pour un membre');
  await suis(A); eq(Object.keys(await one('select public.my_box_audiences()')).sort(),['h','ok','r','t','v','w'],'les niveaux des boxes, sans le Club');
  eq(await one("select public._element_media_readable('a/1.jpg')"),true,'mon média');
  await suis(B); eq(await one("select public._element_media_readable('a/1.jpg')"),false,'une Vision privée reste fermée aux membres');
  await db.query("update visions set audience='subscribers' where id=$1",[V1]); await db.query('insert into subs values($1,$2)',[A,B]);
  eq(await one("select public._element_media_readable('a/1.jpg')"),true,'l’abonné lit toujours ce qui lui est ouvert');
  eq(await one("select count(*)::int from pg_proc where proname in ('club_visions','vision_club_set','_vision_in_club','_vision_club_guard')"),0);
  eq(await one("select count(*)::int from information_schema.columns where table_name='objectives' and column_name='club_at'"),0);
  await assert.rejects(db.exec(MIG),/a changé/,'elle ne se rejoue pas'); n++; }
{ const {db,one,suis}=await base(); await suis(GRIND);
  await db.query('update objectives set target_at=null where user_id=$1',[GRIND]); await db.query("update objectives set club_at=now(),audience='subscribers' where user_id=$1",[GRIND]);
  await assert.rejects(db.exec(MIG),/une Vision est ouverte/,'une Vision ouverte arrête tout'); await db.exec('rollback').catch(()=>{});
  eq(await one("select count(*)::int from pg_proc where proname='club_visions'"),1,'et rien n’a bougé'); }
console.log('Club access SQL: '+n+' checks passed');
