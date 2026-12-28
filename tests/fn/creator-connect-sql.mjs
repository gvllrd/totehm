import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite();
const creator='11111111-1111-4111-8111-111111111111';
const fan='22222222-2222-4222-8222-222222222222';
const oldFan='33333333-3333-4333-8333-333333333333';
const nextYear = new Date(Date.now() + 365 * 86400000).toISOString();
const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString();
const path = file => new URL('../../backend/supabase/migrations/' + file, import.meta.url);
const one = async (sql, args=[]) => Object.values((await db.query(sql, args)).rows[0])[0];
const rpc = (name, ...args) => one(`select public.${name}(${args.map((_, i) => '$' + (i + 1)).join(',')})`,args);
const mode = value => db.query('update creator_connect_settings set mode=$1',[value]);
let checks = 0;
const eq = (actual, expected) => { assert.equal(actual, expected); checks++; };
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; grant usage on schema auth to anon,authenticated,service_role;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table profiles(id uuid primary key, pseudo text);
    create table totehms(user_id uuid primary key, totehm_visibility text);
    create table creator_profiles(user_id uuid primary key, custom_sub_price int, currency text default 'eur',
      monetized boolean default false, payout_method text, payout_handle text, benefits text[]);
    create table creator_subscriptions(id uuid primary key default gen_random_uuid(), creator_id uuid,
      fan_id uuid, stripe_subscription_id text unique, status text, ending bool default false,
      amount_cents int, currency text default 'eur', current_period_end timestamptz, unique (creator_id, fan_id));
    grant select on profiles, creator_subscriptions to service_role;
    create table market_incidents(kind text, detail jsonb);
    create function public._vis_shared() returns text language sql as $$select 'subscribers'::text$$;
    create function public._balances(uuid) returns jsonb language sql as $$select '[]'::jsonb$$;
    create function public.creator_subscribers() returns jsonb language sql as $$select '{}'::jsonb$$;
    create function public._subscriber_of(p_creator uuid,p_fan uuid) returns boolean language sql stable as $$select false$$;
    create function public._offer_open(p_creator uuid) returns boolean language sql stable as $$select false$$;
    insert into auth.users values ('${creator}'), ('${fan}'), ('${oldFan}');
    insert into profiles values ('${creator}','Creator'), ('${fan}','Fan'), ('${oldFan}','OldFan');
    insert into totehms values ('${creator}','subscribers'), ('${fan}','private');
    insert into creator_profiles(user_id,monetized,custom_sub_price,payout_method) values ('${creator}',true,2400,'iban');
    insert into creator_subscriptions(creator_id,fan_id,stripe_subscription_id,status,amount_cents)
      values ('${creator}','${oldFan}','sub_legacy','active',2400);
  `);
  const cutoff = await readFile(path('20261118170000_creator_cut_off.sql'), 'utf8');
  await db.exec(cutoff.slice(cutoff.indexOf('create table if not exists public.creator_bans'), cutoff.indexOf('-- ── 2'))
    .replace(/create table if not exists public.creator_bans/, 'create table public.creator_bans'));
  await db.exec(cutoff.slice(cutoff.indexOf('create or replace function public._creator_ban_guard'), cutoff.indexOf('-- ── les droits')));
  await db.exec('revoke all on function public.creator_offer(text,uuid) from public; grant execute on function public.creator_offer(text,uuid) to service_role');
  await db.exec(await readFile(path('20261209123252_creator_stripe_connect.sql'),'utf8'));
  eq((await rpc('creator_connect_checkout','Creator',fan,'page')).price_cents,2400);
  eq(await rpc('_subscriber_of',creator,oldFan),true);
  await mode('connect');
  eq((await rpc('creator_connect_checkout','Creator',fan,'page')).why,'closed');
  await one("select set_config('request.jwt.claim.sub',$1,false)",[creator]);
  eq((await rpc('monetization_set',true,2400,null)).why,'connect_first');
  eq((await rpc('monetization_set',true,0,null)).open,true);
  eq((await rpc('creator_connect_checkout','Creator',fan,'verso')).price_cents,0);
  await db.query("insert into creator_connect_accounts(creator_id,country,stripe_account,ready) values ($1,'PT','acct_creator',true)",[creator]);
  eq((await rpc('monetization_set',true,2400,null)).open,true);
  eq((await rpc('creator_payment_status','Creator')).verified,true);
  const a = (await rpc('creator_connect_checkout','creator',fan,'page')).reservation;
  const b = (await rpc('creator_connect_checkout','Creator',fan,'verso')).reservation;
  eq(a.id,b.id); eq(b.origin,'page');
  eq(await rpc('creator_connect_apply',a.id,'acct_wrong','sub_direct','in_1',nextMonth,false,false,false),'unknown');
  eq(await rpc('creator_connect_apply',a.id,'acct_creator','sub_direct',null,null,false,false,false),'pending');
  eq(await rpc('_subscriber_of',creator,fan),false);
  eq(await rpc('creator_connect_apply',a.id,'acct_creator','sub_direct','in_1',nextMonth,false,false,false),'applied');
  eq(await rpc('_subscriber_of',creator,fan),true);
  eq(await rpc('creator_connect_apply',a.id,'acct_creator','sub_direct','in_2',nextYear,false,false,false),'applied');
  eq(await rpc('creator_connect_apply',a.id,'acct_creator','sub_direct','in_1',null,true,false,false),'applied');
  eq(await rpc('_subscriber_of',creator,fan),true);
  eq(await rpc('creator_connect_apply',a.id,'acct_creator','sub_direct','in_2',null,true,false,false),'applied');
  eq(await rpc('creator_connect_apply',a.id,'acct_creator','sub_direct','in_2',nextYear,false,false,false),'applied');
  eq(await rpc('_subscriber_of',creator,fan),false);
  eq(await one('select count(*)::int from creator_connect_invoices'),2);
  eq((await rpc('creator_connect_checkout','Creator',fan,'page')).why,'existing_subscription');
  eq((await rpc('creator_cut_off',creator,'Fan')).stripe_connect_account,'acct_creator');
  eq(await rpc('creator_connect_apply',a.id,'acct_creator','sub_direct','in_3',nextYear,false,false,false),'banned');
  await mode('paused');
  eq(await rpc('_subscriber_of',creator,oldFan),true);
  eq((await rpc('monetization_set',true,2400,null)).why,'payments_paused');
  await db.exec("update creator_connect_accounts set ready=false");
  eq((await rpc('creator_payment_status','Creator')).verified,false);
  eq(await one("select has_table_privilege('authenticated','creator_connect_accounts','select')"),false);
  eq(await one("select has_function_privilege('authenticated','creator_connect_checkout(text,uuid,text)','execute')"),false);
  await db.exec('set role service_role');
  eq((await rpc('creator_connect_checkout','Creator',fan,'page')).why,'banned');
  await db.exec('reset role');
  /* LES PLACES : `creator_seats` sur les fonctions exactes des migrations précédentes. */
  await db.exec(`set check_function_bodies = off;
    alter table totehms add habits jsonb, add audience text default 'subscribers';
    create table creator_payouts(id int); create table member_avatars(user_id uuid, data text);
    create table member_ledger(user_id uuid, kind text, amount_cents int, currency text, created_at timestamptz);
    create function _habit_intentions(jsonb) returns text[] language sql as $$select '{}'::text[]$$;
    create function _shared_with_me(uuid) returns boolean language sql as $$select false$$;
    create function payout_rules() returns jsonb language sql as $$select '{"day":5,"threshold_cents":100,"member_part":80}'::jsonb$$;
    create function _sm_rules() returns jsonb language sql as $$select '{"free":1,"free_days":1}'::jsonb$$;
    create function _sm_state(uuid) returns jsonb language sql as $$select '{}'::jsonb$$;
    create function totehmbot_access() returns jsonb language sql as $$select '{}'::jsonb$$;
    create function _art_owns_thp(uuid) returns boolean language sql as $$select false$$;`);
  const corps = async (file, name) => { const s = await readFile(path(file), 'utf8'), i = s.lastIndexOf('create or replace function public.' + name + '(');
    const q = /as\s+(\$\w*\$)/.exec(s.slice(i)), j = s.indexOf(q[1], i + q.index + q[0].length); return s.slice(i, j) + q[1]; };
  /* `steps` s'appelle `habits` en base depuis le renommage. */
  await db.exec((await corps('20261013090000_audience_four_levels.sql', 'creator_page')).replace('v_t.steps', 'v_t.habits').replace('_step_intentions', '_habit_intentions'));
  await db.exec(await corps('20261013090000_audience_four_levels.sql', 'my_landing'));
  await db.exec(await corps('20261123120000_creator_prix_libre_0_a_999999.sql', 'creator_dashboard'));
  await db.exec(await readFile(path('20261228120000_creator_seats.sql'), 'utf8'));
  const fanB = '44444444-4444-4444-8444-444444444444', fanC = '55555555-5555-4555-8555-555555555555';
  await db.query("insert into profiles values ($1,'FanB'),($2,'FanC')", [fanB, fanC]);
  await mode('connect'); await db.exec("update creator_connect_accounts set ready=true");
  eq((await rpc('monetization_set', true, 2400, null)).open, true);
  const page = async () => (await rpc('creator_page', 'Creator')).sale;
  eq((await page()).seats, null); eq((await page()).sold_out, null);
  eq((await rpc('creator_seats_set', 0)).why, 'seats');
  eq((await rpc('creator_seats_set', 2)).seats_left, 1);                      /* un ancien abonné vit encore */
  eq((await rpc('my_landing')).offer.seats_left, 1); eq((await rpc('my_landing')).offer.price_cents, 2400);
  eq((await rpc('creator_dashboard')).seats, 2);
  const place = (await rpc('creator_connect_checkout', 'Creator', fanB, 'page')).reservation;
  eq((await page()).sold_out, true); eq((await page()).open, true);
  eq((await rpc('creator_connect_checkout', 'Creator', fanC, 'page')).why, 'full');
  eq((await rpc('creator_connect_checkout', 'Creator', fanB, 'page')).reservation.id, place.id);  /* la sienne reste à lui */
  await db.query("update creator_connect_checkouts set state='expired' where id=$1", [place.id]);
  eq((await rpc('creator_connect_checkout', 'Creator', fanC, 'page')).ok, true);
  eq((await rpc('creator_seats_set', 1)).seats_left, 0);                       /* baisser n'exclut personne */
  eq(await rpc('_subscriber_of', creator, oldFan), true);
  eq((await rpc('creator_seats_set', null)).seats, null); eq((await page()).seats_left, null);
  eq((await rpc('creator_connect_checkout', 'Creator', fanB, 'page')).ok, true);
  eq(await one("select has_function_privilege('anon','creator_seats_set(integer)','execute')"), false);
  eq(await one("select has_function_privilege('authenticated','_seats_left(uuid,uuid)','execute')"), false);
  eq(await one("select has_function_privilege('authenticated','creator_offer(text,uuid)','execute')"), false);
  console.log(`Stripe Connect SQL: ${checks} checks passed`);
} catch (error) { console.error(error.message, error.code, error.where); process.exitCode = 1; } finally { await db.close(); }
