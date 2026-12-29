// LE SON D'UN SPOT (figher.club) : son auteur seul l'écrit, en un mot ; chacun le lit avec le spot.
// LANCER : PGLITE_MODULE=… node spot-sound-sql.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const read=f=>readFile(new URL('../../backend/supabase/migrations/'+f,import.meta.url),'utf8');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222',S='33333333-3333-4333-8333-333333333333';
const db=new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
  grant usage on schema auth,public to anon,authenticated;
  create table public.spot_plans(spot_id uuid primary key,user_id uuid not null,comment text);
  create function public._spot_view(p public.spot_plans,p_viewer uuid) returns jsonb language sql stable security definer set search_path to '' as $function$
    select jsonb_build_object('id', p.spot_id,
    'comment', p.comment,
    'mine', p.user_id = p_viewer);
  $function$;
  insert into public.spot_plans values ('${S}','${A}','at the bar');`);
await db.exec(await read('20261230110000_spot_sound.sql'));
const as=async(uid,role='authenticated')=>{await db.exec('reset role');await db.query("select set_config('test.uid',$1,false)",[uid||'']);await db.exec('set role '+role);};
const set=async v=>(await db.query('select spot_sound_set($1,$2) r',[S,v])).rows[0].r;
const lu=async()=>{await db.exec('reset role');return (await db.query('select _spot_view(p,$1) v from spot_plans p',[B])).rows[0].v;};
await as('','anon');await assert.rejects(set('Jazz'),/permission denied/);
await as(null);assert.equal((await set('Jazz')).why,'signin');
await as(B);assert.equal((await set('Jazz')).why,'not_mine');assert.equal((await lu()).sound,null);
await as(A);assert.deepEqual(await set('  Afro \n  house '),{ok:true,sound:'Afro house'});
assert.deepEqual(await lu(),{id:S,comment:'at the bar',sound:'Afro house',mine:false});
await as(A);for(const v of ['x','y'.repeat(41)])assert.equal((await set(v)).why,'sound');assert.equal((await lu()).sound,'Afro house');
await as(A);assert.deepEqual(await set(' '),{ok:true,sound:null});assert.equal((await lu()).sound,null);
await db.close();console.log('PASS Spot sound: written by its author, read with the spot, cleared at will');
