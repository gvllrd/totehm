-- [COM] ══ LE NOMBRE DE PLACES D'UN CRÉATEUR ══════════════════════════════════════════
-- Wah : « My Monetisation dans une bulle avec son nombre de places et son prix ». Le créateur choisit combien de
-- personnes peuvent s'abonner à son TOTEHM ; `null` = sans limite (l'état de tous aujourd'hui). Complet, la vente
-- se ferme d'elle-même (`why: full`) et se rouvre quand une place se libère. Baisser le nombre n'exclut personne.
-- Aucun prix, aucun abonnement, aucun droit de lecture ne change. Appliquer AVANT de publier la page.
-- Limite connue : en mode `legacy` et pour une offre à 0 €, aucune réservation n'existe avant le paiement ; deux
-- personnes déjà sur la page de Stripe peuvent prendre la même dernière place. En mode `connect`, elle est réservée.
--
-- Remplacement EXACT, vérifié : si une de ces fonctions a changé en base, tout s'annule.
do $mig$
declare r record;
begin
  for r in select * from (values
    ('public.creator_page(text)', '837499c5c16d618ebf13008dcbe7c806'),
    ('public.my_landing()', 'dac111e229ee8a3f199f5b9efbf11f31'),
    ('public.creator_dashboard()', 'ada9c26e96b77eb35b81f5a2340d56b9'),
    ('public.creator_offer(text,uuid)', '9b3fa9e2e595ff6467cbfffa8b424835'),
    ('public.creator_connect_checkout(text,uuid,text)', '2850501f22781f692fe5eadc9beb16aa')
  ) as f(signature, attendu) loop
    if (select md5(regexp_replace(btrim(prosrc, E' \n\t\r'), '\s+', ' ', 'g')) from pg_proc
         where oid = r.signature::regprocedure) is distinct from r.attendu then
      raise exception '% a changé : relire avant de la remplacer', r.signature;
    end if;
  end loop;
end $mig$;

alter table public.creator_profiles add column seats integer
  constraint creator_profiles_seats_check check (seats between 1 and 1000000);
comment on column public.creator_profiles.seats is '[COM] Places à vendre ; null = sans limite.';

-- Les places libres : ni un abonné vivant, ni un paiement ouvert par quelqu'un d'autre. `null` = sans limite.
create function public._seats_left(p_creator uuid, p_except uuid default null)
returns integer language sql stable security definer set search_path to ''
as $$
  select greatest(0, cp.seats - (select count(*) from (
      select s.fan_id from public.creator_subscriptions s
       where s.creator_id = p_creator and s.status in ('active', 'trialing')
      union
      select c.fan_id from public.creator_connect_checkouts c
       where c.creator_id = p_creator and c.state = 'pending' and c.expires_at > now()
         and c.fan_id is distinct from p_except) pris)::integer)
    from public.creator_profiles cp where cp.user_id = p_creator and cp.seats is not null
$$;
revoke all on function public._seats_left(uuid, uuid) from public, anon, authenticated;
grant execute on function public._seats_left(uuid, uuid) to service_role;

create function public.creator_seats_set(p_seats integer default null)
returns jsonb language plpgsql security definer set search_path to ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if p_seats < 1 or p_seats > 1000000 then return jsonb_build_object('ok', false, 'why', 'seats'); end if;
  insert into public.creator_profiles as cp (user_id, seats) values (v_uid, p_seats)
    on conflict (user_id) do update set seats = excluded.seats;
  return jsonb_build_object('ok', true, 'seats', p_seats, 'seats_left', public._seats_left(v_uid));
end $$;
revoke all on function public.creator_seats_set(integer) from public, anon;
grant execute on function public.creator_seats_set(integer) to authenticated, service_role;

create or replace function public.creator_page(p_pseudo text)
returns jsonb
language plpgsql stable security definer set search_path to 'public'
as $f$
declare v_me uuid := auth.uid(); v_uid uuid; v_t public.totehms%rowtype;
        v_cp public.creator_profiles%rowtype; v_open boolean; v_left int;
        v_st text; v_until timestamptz; v_ending boolean; v_pal text[];
begin
  select id into v_uid from public.profiles
   where lower(pseudo) = lower(btrim(coalesce(p_pseudo, ''))) limit 1;
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'nobody'); end if;

  select * into v_t from public.totehms where user_id = v_uid limit 1;
  select * into v_cp from public.creator_profiles where user_id = v_uid;
  v_open := public._offer_open(v_uid);
  v_left := public._seats_left(v_uid);

  -- 13/10 : /@nom = l'univers du membre. Un Totehm privé ne ferme plus la page (ses spaces publics s'y
  -- montrent) ; il ne rend alors ni ses intentions ni son offre.
  v_pal := case when v_uid is not distinct from v_me or coalesce(v_t.audience, 'private') <> 'private' then array(select x from (
             select distinct x from jsonb_array_elements(coalesce(v_t.habits, '[]'::jsonb)) s,
                    unnest(public._habit_intentions(s)) x
              where btrim(coalesce(s->>'t', '')) <> '') u
           order by array_position(array['fight','flow','enrich','love','express','focus','celebrate'], x)) else '{}'::text[] end;

  if v_me is not null then
    select status, current_period_end, ending into v_st, v_until, v_ending
      from public.creator_subscriptions where creator_id = v_uid and fan_id = v_me;
  end if;

  return jsonb_build_object(
    'ok', true,
    'pseudo', (select pseudo from public.profiles where id = v_uid),
    'palette', to_jsonb(v_pal),
    'audience', case when v_uid is not distinct from v_me then coalesce(v_t.audience, 'private') end,
    'sale', jsonb_build_object(
      'open', v_open,
      'sold_out', v_open and v_left = 0,
      'seats', case when v_open then v_cp.seats end,
      'seats_left', case when v_open then v_left end,
      'price_cents', case when v_open then v_cp.custom_sub_price end,
      'currency', coalesce(v_cp.currency, 'eur'),
      'period', 'year'),
    'viewer', jsonb_build_object(
      'signed_in',  v_me is not null,
      'me',         v_uid = v_me,
      'subscribed', coalesce(v_st in ('active','trialing'), false),
      'until',      v_until,
      'ending',     coalesce(v_ending, false),
      'can_read',   v_me is not null and public._shared_with_me(v_uid)));
end $f$;

create or replace function public.my_landing()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); v_bot jsonb; v_vis text; v_cp record; v_r jsonb := public._sm_rules();
begin
  v_bot := public.totehmbot_access();
  if v_uid is null then
    return jsonb_build_object('signed_in', false, 'thp', false,
      'higher', jsonb_build_object('active', false, 'price_cents', v_bot->'price_cents',
                                   'currency', coalesce(v_bot->>'currency', 'eur'), 'period', v_bot->'period'),
      'sm', jsonb_build_object('ready', false, 'free_total', (v_r->>'free')::int, 'free_days', (v_r->>'free_days')::int));
  end if;
  select t.audience into v_vis from public.totehms t where t.user_id = v_uid limit 1;
  select cp.monetized, cp.custom_sub_price, cp.currency, cp.seats into v_cp from public.creator_profiles cp where cp.user_id = v_uid;
  return jsonb_build_object(
    'signed_in', true,
    'pseudo', (select p.pseudo from public.profiles p where p.id = v_uid),
    'avatar', (select a.data from public.member_avatars a where a.user_id = v_uid),
    'visibility', coalesce(v_vis, 'private'),
    'offer', jsonb_build_object('enabled', coalesce(v_cp.monetized, false), 'open', public._offer_open(v_uid),
      'price_cents', v_cp.custom_sub_price, 'currency', coalesce(v_cp.currency, 'eur'),
      'seats', v_cp.seats, 'seats_left', public._seats_left(v_uid)),
    'higher', jsonb_build_object(
      'active', coalesce((v_bot->>'active')::boolean, false), 'comp', coalesce((v_bot->>'comp')::boolean, false),
      'status', v_bot->'status', 'until', v_bot->'until', 'ending', coalesce((v_bot->>'ending')::boolean, false),
      'price_cents', v_bot->'price_cents', 'currency', coalesce(v_bot->>'currency', 'eur'), 'period', v_bot->'period'),
    'telegram', coalesce((v_bot->>'linked')::boolean, false),
    'thp', public._art_owns_thp(v_uid),
    'subscriptions', (select count(*) from public.creator_subscriptions cs
                       where cs.fan_id = v_uid and cs.status in ('active', 'trialing')),
    'subscribers', (select count(*) from public.creator_subscriptions cs
                     where cs.creator_id = v_uid and cs.status in ('active', 'trialing')),
    'sm', public._sm_state(v_uid));
end $function$;

create or replace function public.creator_dashboard()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); v_r jsonb; v_next date; v_cp public.creator_profiles%rowtype; v_cur text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  v_r := public.payout_rules();
  select * into v_cp from public.creator_profiles where user_id = v_uid;
  v_cur := coalesce(v_cp.currency, 'eur');
  v_next := make_date(extract(year from now())::int, extract(month from now())::int, (v_r->>'day')::int);
  if v_next <= current_date then v_next := (v_next + interval '1 month')::date; end if;
  return jsonb_build_object('ok', true,
    'subscribers', (select count(*) from public.creator_subscriptions cs where cs.creator_id = v_uid and cs.status in ('active','trialing')),
    'month_cents', (select coalesce(sum(l.amount_cents), 0) from public.member_ledger l
                     where l.user_id = v_uid and l.kind = 'earning' and l.currency = v_cur and l.created_at >= date_trunc('month', now())),
    'pending_cents', coalesce((select (b->>'pending_cents')::int from jsonb_array_elements(public._balances(v_uid)) b where b->>'currency' = v_cur), 0),
    'currency', v_cur, 'next_payout', v_next, 'threshold_cents', (v_r->>'threshold_cents')::int,
    'part', (v_r->>'member_part')::int, 'period', 'year',
    'price_cents', v_cp.custom_sub_price, 'seats', v_cp.seats, 'seats_left', public._seats_left(v_uid), 'min_cents', 0, 'max_cents', 99999999,
    'enabled', coalesce(v_cp.monetized, false), 'open', public._offer_open(v_uid));
end $function$;

create or replace function public.creator_offer(p_pseudo text, p_fan uuid)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare v_uid uuid; v_cp public.creator_profiles%rowtype;
begin
  if p_fan is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  select id into v_uid from public.profiles where lower(pseudo) = lower(btrim(p_pseudo)) limit 1;
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'nobody'); end if;
  if v_uid = p_fan then return jsonb_build_object('ok', false, 'why', 'self'); end if;
  -- 18/11 : coupé par ce créateur, jamais réabonné (`creator_bans`)
  if exists (select 1 from public.creator_bans b where b.creator_id = v_uid and b.fan_id = p_fan) then
    return jsonb_build_object('ok', false, 'why', 'banned'); end if;
  if not public._offer_open(v_uid) then return jsonb_build_object('ok', false, 'why', 'closed'); end if;
  if public._subscriber_of(v_uid, p_fan) then return jsonb_build_object('ok', false, 'why', 'already'); end if;
  -- Complet : la réservation en cours de CETTE personne ne compte pas contre elle.
  if public._seats_left(v_uid, p_fan) = 0 then return jsonb_build_object('ok', false, 'why', 'full'); end if;
  select * into v_cp from public.creator_profiles where user_id = v_uid;
  return jsonb_build_object('ok', true, 'creator_id', v_uid, 'period', 'year',
    'price_cents', v_cp.custom_sub_price, 'currency', coalesce(v_cp.currency, 'eur'));
end $function$;

create or replace function public.creator_connect_checkout(p_pseudo text, p_fan uuid, p_origin text)
returns jsonb language plpgsql set search_path to ''
as $$
declare offer jsonb; creator uuid; account_id text; reservation public.creator_connect_checkouts%rowtype;
        sales_mode text; current_pseudo text;
begin
  select mode into strict sales_mode from public.creator_connect_settings where singleton for share;
  offer := public.creator_offer(p_pseudo, p_fan);
  if offer->>'ok' is distinct from 'true' then return offer; end if;
  creator := (offer->>'creator_id')::uuid;
  select pseudo into strict current_pseudo from public.profiles where id = creator;
  perform pg_advisory_xact_lock(hashtextextended(creator::text || ':' || p_fan::text, 0));
  -- A paid or pending Stripe subscription can still renew, even with no current entitlement.
  if exists (select 1 from public.creator_subscriptions
       where creator_id = creator and fan_id = p_fan and status not in ('canceled','incomplete_expired')) then
    return jsonb_build_object('ok', false, 'why', 'existing_subscription');
  end if;
  select * into reservation from public.creator_connect_checkouts
    where creator_id = creator and fan_id = p_fan and state = 'pending';
  if found then
    if sales_mode <> 'connect' or offer->>'price_cents' = '0' then
      return jsonb_build_object('ok', false, 'why', 'checkout_pending');
    end if;
    return offer || jsonb_build_object('reservation', to_jsonb(reservation));
  end if;
  if offer->>'price_cents' = '0' or sales_mode = 'legacy' then return offer; end if;
  if sales_mode <> 'connect' or offer->>'currency' <> 'eur' then
    return jsonb_build_object('ok', false, 'why', 'closed');
  end if;
  select stripe_account into account_id from public.creator_connect_accounts where creator_id = creator and ready;
  if account_id is null then return jsonb_build_object('ok', false, 'why', 'connect_first'); end if;
  -- La dernière place ne se réserve qu'une fois : un créateur, un verrou, puis on recompte.
  perform pg_advisory_xact_lock(hashtextextended('seats:' || creator::text, 0));
  if public._seats_left(creator, p_fan) = 0 then return jsonb_build_object('ok', false, 'why', 'full'); end if;
  insert into public.creator_connect_checkouts (creator_id, fan_id, stripe_account, pseudo, origin, price_cents)
    values (creator, p_fan, account_id, current_pseudo, p_origin, (offer->>'price_cents')::integer)
    returning * into reservation;
  return offer || jsonb_build_object('reservation', to_jsonb(reservation));
end
$$;
