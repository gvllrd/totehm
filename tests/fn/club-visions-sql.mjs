// What we want (figher.club) : l'accord par Vision, qui lit, ce qui se referme. LANCER : PGLITE_MODULE=… node club-visions-sql.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite();
const [A,B,C,D]=['1','2','3','4'].map(n=>n.repeat(8)+'-'+n.repeat(4)+'-4'+n.repeat(3)+'-8'+n.repeat(3)+'-'+n.repeat(12));   // auteur, membre, hors Club, coupé
const V1='aaaaaaaa-0000-4000-8000-000000000001', V2='aaaaaaaa-0000-4000-8000-000000000002', M=n=>'bbbbbbbb-0000-4000-8000-00000000000'+n;
const one=async(q,a=[])=>Object.values((await db.query(q,a)).rows[0])[0];
const suis=id=>db.query("select set_config('request.jwt.claim.sub',$1,false)",[id||'']);
let n=0; const eq=(a,b,m)=>{ assert.deepEqual(a,b,m); n++; };
const vues=async()=>{ const r=await one('select public.club_visions()'); return r.ok?r.items.map(x=>x.id):r.why; };
const lit=p=>one('select public._element_media_readable($1)',[p]);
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
await db.exec(`
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth; grant usage on schema auth to anon,authenticated,service_role;
  create table auth.users(id uuid primary key); create table boutique_admins(user_id uuid);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  create table profiles(id uuid primary key, pseudo text);
  create table habit_audience(user_id uuid, habit_text text, audience text);
  create table repulsions(id bigint, user_id uuid, audience text); create table stories(id uuid, user_id uuid, audience text);
  create table objectives(id uuid primary key, user_id uuid, text text, "is" text[] default '{}', audience text default 'private', target_at timestamptz, status text default 'active');
  create view visions with (security_invoker=true) as select id,user_id,text,"is",audience from objectives where target_at is null and coalesce(status,'active')='active';
  create table element_media(id uuid primary key, user_id uuid, kind text, ref text, path text, mime text, created_at timestamptz default now(), removed_at timestamptz);
  create table creator_bans(creator_id uuid, fan_id uuid);
  create table subs(creator uuid, fan uuid); create table recalc(user_id uuid);
  create function _is_figher(p_user uuid) returns boolean language sql stable as $$ select p_user <> '${C}'::uuid $$;
  create function _totehm_audience_recalc(p_user uuid) returns text language sql as $$ insert into public.recalc values(p_user) returning 'subscribers'::text $$;
  create function _box_audience(p_owner uuid,p_kind text,p_ref text) returns text language sql stable as $$ select coalesce((select audience from public.visions where user_id=p_owner and id::text=p_ref),'private') $$;
  create function _box_shared(p_owner uuid,p_audience text) returns boolean language sql stable as $$ select p_audience='subscribers' and exists(select 1 from public.subs where creator=p_owner and fan=auth.uid()) $$;
  create function my_box_audiences() returns jsonb language plpgsql stable security definer set search_path to '' as $f$${AVANT_AUD}$f$;
  create function _element_media_readable(p_name text) returns boolean language sql stable security definer set search_path to '' as $f$${AVANT_LIRE}$f$;
  insert into profiles values('${A}','nia'),('${B}','kai'),('${C}','out'),('${D}','cut');
  insert into creator_bans values('${A}','${D}');
  insert into objectives(id,user_id,text) values('${V1}','${A}','The studio by the sea'),('${V2}','${A}','A quiet house');
  insert into element_media(id,user_id,kind,ref,path,mime,created_at) values
    ('${M(1)}','${A}','v','${V1}','a/1.jpg','image/jpeg',now()-interval '3 day'),('${M(2)}','${A}','v','${V1}','a/2.mp4','video/mp4',now()+interval '1 day'),
    ('${M(3)}','${A}','v','${V1}','a/3.pdf','application/pdf',now()),('${M(4)}','${A}','v','${V2}','a/4.jpg','image/jpeg',now());`);
await db.exec(await readFile(new URL('../../backend/supabase/migrations/20261229120000_club_visions.sql',import.meta.url),'utf8'));
n++;                                                                     // la garde a reconnu les deux fonctions de production
await suis(B); eq(await vues(),[],'rien au Club sans accord'); eq(await lit('a/1.jpg'),false);
eq((await one('select public.vision_club_set($1,true)',[V1])).why,'not_mine');
await suis(''); eq(await vues(),'signin'); eq((await one('select public.vision_club_set($1,true)',[V1])).why,'signin');
await suis(C); eq(await vues(),'figher'); eq((await one('select public.vision_club_set($1,true)',[V1])).why,'figher');
await suis(A); eq(await one('select public.vision_club_set($1,true)',[V1]),{ok:true,club:true});
eq(await one('select audience from objectives where id=$1',[V1]),'subscribers','la box s’ouvre aussi aux abonnés');
eq((await one('select public.my_box_audiences()')).club,[V1]); eq((await vues()).length,2);
await suis(B); eq(await vues(),[M(2),M(1)],'photo et vidéo, la plus récente d’abord, jamais un fichier');
eq([await lit('a/1.jpg'),await lit('a/1.jpg.jpg'),await lit('a/4.jpg')],[true,true,false],'l’autre Vision reste fermée');
const p=await one('select public.club_visions(null,null,1)'); eq([p.items.length,p.more,p.items[0].pseudo,p.items[0].mine],[1,true,'nia',false]);
eq((await one('select public.club_visions($1,$2,1)',[p.items[0].at,p.items[0].id])).items.map(x=>x.id),[M(1)],'la page suivante');
eq(Object.keys(p.items[0]).includes('user_id'),false,'aucun identifiant de compte');
await suis(D); eq(await vues(),[],'un membre coupé ne voit rien'); eq(await lit('a/1.jpg'),false);
await suis(C); eq(await lit('a/1.jpg'),false); await suis(''); eq(await lit('a/1.jpg'),false);
await suis(A); await db.query("update visions set audience='private' where id=$1",[V1]);
eq(await one('select club_at from objectives where id=$1',[V1]),null,'privée → hors du Club'); await suis(B); eq(await lit('a/1.jpg'),false);
await suis(A); await one('select public.vision_club_set($1,true)',[V1]); await db.query('update objectives set target_at=now() where id=$1',[V1]);
eq(await one('select club_at from objectives where id=$1',[V1]),null,'datée → hors du Club');
await db.query('update objectives set target_at=null where id=$1',[V1]); eq(await vues(),[],'et n’y revient pas seule');
await one('select public.vision_club_set($1,true)',[V1]); eq(await one('select public.vision_club_set($1,false)',[V1]),{ok:true,club:false});
eq(await one('select audience from objectives where id=$1',[V1]),'subscribers','refermer laisse la box aux abonnés'); eq(await vues(),[]);
for(const [r,f,v] of [['anon','club_visions(timestamptz,uuid,integer)',false],['anon','vision_club_set(uuid,boolean)',false],['authenticated','club_visions(timestamptz,uuid,integer)',true],['authenticated','_vision_in_club(uuid,text,uuid)',false]])
  eq(await one('select has_function_privilege($1,$2,$3)',[r,'public.'+f,'execute']),v,r+' '+f);
// ══ SIGNALER ══
const E='5'.repeat(8)+'-5555-4555-8555-'+'5'.repeat(12);
await db.exec(`create function _boutique_admin(p_user uuid) returns boolean language sql stable security definer set search_path to '' as $$ select exists(select 1 from public.boutique_admins where user_id=p_user) $$;
  insert into auth.users values('${A}'),('${B}'),('${C}'),('${D}'),('${E}'); insert into boutique_admins values('${D}');`);
await db.exec(await readFile(new URL('../../backend/supabase/migrations/20261229130000_club_reports.sql',import.meta.url),'utf8')); n++;
const rep=(m,r)=>one('select public.club_vision_report($1,$2)',[m,r]).then(x=>x.ok||x.why), dec=(v,x)=>one('select public.club_report_decide($1,$2)',[v,x]).then(x=>x.ok||x.why), signalees=async()=>(await one('select public.club_visions()')).reports;
await suis(B); eq(await rep(M(1),'nudity'),'not_found','une Vision fermée ne se signale pas');
await suis(A); await one('select public.vision_club_set($1,true)',[V1]); eq(await rep(M(1),'nudity'),'not_found','ni la mienne'); await suis(''); eq(await rep(M(1),'nudity'),'signin'); await suis(C); eq(await rep(M(1),'nudity'),'not_found');
await suis(B); eq(await rep(M(1),'spam'),'reason'); eq(await rep(M(1),'nudity'),true); eq(await rep(M(1),'other'),true,'deux fois : rien de plus'); eq(await one('select count(*)::int from club_reports'),1);
eq(await vues(),[M(2)],'elle disparaît pour qui signale'); eq(await signalees(),undefined,'un membre ne reçoit aucun signalement'); eq(await dec(V1,true),'admin');
await suis(E); eq((await vues()).length,2,'et reste pour les autres'); eq(await rep(M(1),'consent'),true);
await suis(D); const q=await signalees(); eq([q.length,q[0].id,q[0].n,q[0].reasons.sort()],[1,M(1),2,['consent','nudity']],'l’administrateur les reçoit, même coupé par l’auteur'); eq(JSON.stringify(q).includes(B),false,'sans le nom de qui signale'); eq(await lit('a/1.jpg'),true);
eq(await dec(V1,false),true); eq(await signalees(),[]); eq(await dec(V1,true),'not_found'); await suis(A); eq((await vues()).length,2,'gardée');
await db.query("insert into auth.users values(gen_random_uuid()) "); await suis(B); eq(await rep(M(2),'violence'),true); await suis(D); eq(await dec(V1,true),true);
await suis(E); eq(await vues(),[],'retirée pour tous'); eq(await lit('a/2.mp4'),false);
await suis(A); eq((await one('select public.vision_club_set($1,true)',[V1])).why,'removed','elle ne revient pas'); await db.query('update objectives set club_at=now() where id=$1',[V1]); eq(await one('select club_at from objectives where id=$1',[V1]),null,'même écrite directement');
await db.query('delete from auth.users where id=$1',[B]); eq(await one('select public._vision_removed($1)',[V1]),true,'même si le compte qui a signalé part');
eq(await one("select has_table_privilege('authenticated','public.club_reports','select') or has_table_privilege('anon','public.club_reports','insert')"),false);
for(const f of ['club_vision_report(uuid,text)','club_report_decide(uuid,boolean)']) eq(await one("select has_function_privilege('anon',$1,'execute')",['public.'+f]),false);
await suis(A); await one('select public.vision_club_set($1,true)',[V2]); await suis(E); await db.exec(`insert into club_reports(vision,media,reporter,reason) select '${V2}','${M(3)}',null,'other' from generate_series(1,2); insert into club_reports(vision,media,reporter,reason) select '${V1}',x,'${E}','other' from (select id x from element_media where id not in('${M(1)}','${M(4)}')) q`);
await db.exec(`insert into element_media(id,user_id,kind,ref,path) select gen_random_uuid(),'${A}','v','${V1}','z/'||g from generate_series(1,20) g; insert into club_reports(vision,media,reporter,reason) select '${V1}',id,'${E}','other' from element_media where path like 'z/%'`); eq(await rep(M(4),'other'),'limit','vingt par jour');
console.log('Club visions SQL: '+n+' checks passed');
