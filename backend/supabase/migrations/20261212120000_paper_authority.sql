-- Paper ownership remains in art_editions. Flags stage the new terms without
-- opening payment. Historical access and immutable transaction rows stay intact.
alter table public.artworks
  add column paper_primary_open boolean not null default false,
  add column paper_resale_open boolean not null default false;

alter table public.art_editions add column paper_state text
  check (paper_state in ('confirmed', 'historical_review', 'disputed', 'revoked'));
alter table public.stoner_access add column independent_paper_access boolean;
alter table public.art_transfers
  add column paper_consent_version text,
  add column paper_consent_at timestamptz;

alter table public.art_reservations
  add column paper_checkout_expires_at bigint,
  add column paper_seller uuid,
  add column paper_buyer_email text,
  add column paper_royalty_bps integer check (paper_royalty_bps between 0 and 5000),
  add column paper_payment_intent text,
  add column paper_livemode boolean,
  add column paper_consent_version text;
create unique index art_reservations_one_paper_per_buyer
  on public.art_reservations (buyer_id) where paper_checkout_expires_at is not null;
create unique index art_reservations_paper_intent
  on public.art_reservations (paper_payment_intent) where paper_payment_intent is not null;
create index art_transfers_payment_intent_idx
  on public.art_transfers (stripe_payment_intent) where stripe_payment_intent is not null;
create index art_editions_ownerless_email_exact
  on public.art_editions (lower(btrim(owner_email))) where owner_id is null;

alter table public.market_incidents add column paper_event_id text;
create unique index market_incidents_paper_event
  on public.market_incidents (paper_event_id);
create index market_incidents_paper_intent
  on public.market_incidents ((detail->>'pi'))
  where kind like 'paper_%';
create index market_incidents_paper_attempts
  on public.market_incidents ((detail->>'buyer'), at)
  where kind = 'paper_checkout_attempt';

-- A backfill inherits proof only when it matches the original access row and
-- a live checkout recorded as paid. Test checkouts, grants and unclear rows keep their
-- historical record but cannot be listed or used to submit new requests.
update public.art_editions e
   set paper_state = case when exists (
     select 1
       from public.art_transfers t
       left join public.stoner_access s
         on lower(btrim(s.email)) = lower(btrim(t.to_email))
        and s.granted_at = t.created_at
        and s.source = 'stripe'
        and s.stripe_session_id ~ '^cs_live_'
      where t.edition_id = e.id and (
        (t.kind in ('primary','resale') and t.stripe_session ~ '^cs_live_' and t.price_cents > 0) or
        (t.kind = 'backfill' and s.email is not null)
      )
   ) then 'confirmed' else 'historical_review' end
  from public.artworks a
 where a.id = e.artwork_id and a.slug = 'totehmpaper';

update public.stoner_access s
   set independent_paper_access = (
     s.source in ('grant','nft') or
     (s.source = 'stripe' and not exists (
       select 1 from public.art_transfers t
       join public.art_editions e on e.id = t.edition_id and e.paper_state is not null
       where t.stripe_session = s.stripe_session_id or
         (t.kind = 'backfill' and lower(btrim(t.to_email)) = lower(btrim(s.email))
          and t.created_at = s.granted_at and e.paper_state = 'confirmed')
     ))
   );

-- Keep occupied numbers and the existing high-water mark, including unexplained
-- gaps. A higher counter consumes numbers until accounting confirms otherwise.
do $reconcile$
declare a public.artworks%rowtype; v_count integer; v_number integer;
begin
  select * into strict a from public.artworks where slug = 'totehmpaper' for update;
  select count(*), coalesce(max(edition_no), 0) into v_count, v_number
    from public.art_editions where artwork_id = a.id;
  if greatest(a.edition_sold, v_number) > 777000 then
    raise exception 'Paper reconciliation exceeds 777000';
  end if;
  if a.edition_sold <> v_count or a.edition_sold <> v_number then
    insert into public.market_incidents(kind, detail)
    values ('paper_inventory_reconciliation', jsonb_build_object(
      'counter_before', a.edition_sold, 'edition_rows', v_count, 'highest_number', v_number,
      'counter_after', greatest(a.edition_sold, v_number)));
  end if;
  update public.artworks
     set price_cents = 30000, currency = 'eur', edition_total = 777000,
         edition_sold = greatest(a.edition_sold, v_number)
   where id = a.id;
end
$reconcile$;

create function public._paper_member_lock(p_member uuid)
returns void language sql set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtextextended('paper-member:' || p_member::text, 0));
$$;

create function public._paper_member_edition(p_member uuid, p_states text[])
returns public.art_editions language sql stable security definer set search_path = ''
as $$
  select e.*
    from public.art_editions e
    join public.artworks a on a.id = e.artwork_id and a.slug = 'totehmpaper'
    join auth.users u on u.id = p_member
   where e.paper_state = any(p_states) and
         (e.owner_id = p_member or (e.owner_id is null and u.email_confirmed_at is not null
          and lower(btrim(e.owner_email)) = lower(btrim(u.email))))
   order by e.edition_no
   limit 1;
$$;

create function public._paper_can_totehmize(p_member uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select (public._paper_member_edition(p_member, array['confirmed'])).id is not null;
$$;

create function public._paper_status(p_member uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'owned', e.id is not null, 'edition_id', e.id, 'edition_no', e.edition_no,
    'stoner', e.id is not null or l.access, 'legacy_stoner', l.access,
    'art_experiences', e.id is not null or l.access, 'totehmize', e.id is not null,
    'primary_open', a.paper_primary_open, 'resale_open', a.paper_resale_open,
    'price_cents', a.price_cents, 'currency', a.currency, 'edition_total', a.edition_total
  )
    from public.artworks a
    left join lateral public._paper_member_edition(p_member, array['confirmed']) e on true
    cross join lateral (select exists (
      select 1 from public.stoner_access s
      join auth.users u on lower(btrim(s.email)) = lower(btrim(u.email))
      where u.id = p_member and u.email_confirmed_at is not null
        and coalesce(s.independent_paper_access, s.source in ('grant','nft')
          or (s.source = 'stripe' and s.stripe_session_id is not null))
    ) or (public._paper_member_edition(p_member, array['historical_review'])).id is not null as access) l
   where a.slug = 'totehmpaper';
$$;

create function public.paper_status()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select public._paper_status(auth.uid());
$$;

create or replace function public._art_owns_thp(p_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce((public._paper_status(p_user)->>'art_experiences')::boolean, false);
$$;

create or replace function public._thp_number(p_user uuid)
returns int language sql stable security definer set search_path = ''
as $$
  select (public._paper_member_edition(p_user, array['confirmed', 'historical_review'])).edition_no;
$$;

do $$
declare v text; v_old text := $old$v_thp := v_num is not null or (v_email is not null and exists (
    select 1 from public.stoner_access s where lower(s.email) = v_email));$old$;
begin
  v := pg_get_functiondef('public._figher(uuid)'::regprocedure);
  if position(v_old in v) = 0 then
    raise exception 'Review current Figher entitlement metadata before applying Paper migration';
  end if;
  execute replace(v, v_old, 'v_thp := public._art_owns_thp(p_user);');
end
$$;

-- My Collection may bind an existing unclaimed edition only after verification.
-- Its display continues to include the historical holdings already recorded.
do $$
declare v text;
begin
  v := pg_get_functiondef('public.my_collection()'::regprocedure);
  if position('where id = v_uid' in v) = 0 then
    raise exception 'Review verified historical email claim in my_collection';
  end if;
  v := replace(v, 'from auth.users where id = v_uid;',
                'from auth.users where id = v_uid and email_confirmed_at is not null;');
  if position('email_confirmed_at is not null' in v) = 0 then
    raise exception 'Review verified historical email claim in my_collection';
  end if;
  execute v;
end
$$;

-- Courtesy Stoner access is independent. A payment from the old Stripe endpoint
-- still in flight is preserved in stoner_access and sent to reconciliation.
create or replace function public._thp_mint_on_access()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.source = 'stripe' and new.stripe_session_id is not null then
    insert into public.market_incidents(stripe_session, kind, detail)
    values (new.stripe_session_id, 'paper_legacy_checkout', jsonb_build_object('note', new.note))
    on conflict do nothing;
  end if;
  return new;
end
$$;

create function public.paper_quote()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'amount', a.price_cents, 'currency', a.currency, 'edition_total', a.edition_total,
    'primary_open', a.paper_primary_open, 'resale_open', a.paper_resale_open,
    'consent_version', 'paper-immediate-access-2026-12-12',
    'consent_text', 'I request immediate access to the digital content and acknowledge that I lose my right of withdrawal once access begins.',
    'left', greatest(0, a.edition_total - a.edition_sold - (
      select count(*) from public.art_reservations r where r.artwork_id = a.id
        and r.kind = 'primary' and (r.stripe_session is not null or r.until > now())
    ))
  ) from public.artworks a where a.slug = 'totehmpaper';
$$;

create function public.paper_reserve(
  p_buyer uuid, p_edition uuid default null, p_live boolean default true, p_consent_version text default null
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  a public.artworks%rowtype;
  e public.art_editions%rowtype;
  r public.art_reservations%rowtype;
  c public.art_collections%rowtype;
  v_email text;
begin
  select lower(btrim(u.email)) into v_email
    from auth.users u where u.id = p_buyer and u.email_confirmed_at is not null;
  if nullif(v_email, '') is null then
    return jsonb_build_object('ok', false, 'why', 'verified_email_required');
  end if;

  perform public._paper_member_lock(p_buyer);
  select * into strict a from public.artworks where slug = 'totehmpaper' for update;
  if p_edition is null and not a.paper_primary_open then
    return jsonb_build_object('ok', false, 'why', 'paper_primary_closed');
  end if;
  if p_edition is not null and not a.paper_resale_open then
    return jsonb_build_object('ok', false, 'why', 'paper_resale_closed');
  end if;
  if p_edition is null and p_consent_version is distinct from (public.paper_quote()->>'consent_version') then
    return jsonb_build_object('ok', false, 'why', 'consent_version_required');
  end if;
  if (public._paper_member_edition(p_buyer, array['confirmed', 'disputed'])).id is not null then
    return jsonb_build_object('ok', false, 'why', 'already_owns_paper');
  end if;

  -- Unbound reservations were never made available to buyers. Bound sessions
  -- remain held until Stripe confirms expiry, failure or settlement.
  delete from public.art_reservations
   where artwork_id = a.id and stripe_session is null and until <= now();
  select * into r from public.art_reservations
    where artwork_id = a.id and buyer_id = p_buyer
    order by created_at desc limit 1;
  if r.id is not null then
    if r.paper_checkout_expires_at is null or r.edition_id is distinct from p_edition
        or r.paper_livemode is distinct from p_live
        or (p_edition is null and r.paper_consent_version is distinct from p_consent_version) then
      return jsonb_build_object('ok', false, 'why', 'paper_purchase_pending',
        'reservation', r.id, 'session', r.stripe_session);
    end if;
    return jsonb_build_object('ok', true, 'paper', true, 'kind', r.kind, 'reservation', r.id,
      'session', r.stripe_session, 'expires_at', r.paper_checkout_expires_at, 'email', r.paper_buyer_email,
      'currency', r.currency, 'price_cents', r.price_cents, 'title', a.title, 'slug', a.slug,
      'consent_version', r.paper_consent_version, 'consent_at', r.created_at);
  end if;

  if p_edition is null then
    if a.edition_sold + (select count(*) from public.art_reservations
                           where artwork_id = a.id and kind = 'primary') >= a.edition_total then
      return jsonb_build_object('ok', false, 'why', 'sold_out');
    end if;
  else
    select * into e from public.art_editions where id = p_edition and artwork_id = a.id for update;
    if e.id is null or e.paper_state is distinct from 'confirmed' or e.owner_id is null
                 or e.list_price_cents is null or e.list_currency is distinct from 'eur' then
      return jsonb_build_object('ok', false, 'why', 'not_listed');
    end if;
    select * into c from public.art_collections where slug = a.collection;
    if not coalesce(c.resale_allowed, false) or c.royalty_bps is distinct from 900 or
       e.list_price_cents not between greatest(100, coalesce(c.resale_min_cents, 100))
                                 and least(99999999, coalesce(c.resale_max_cents, 99999999)) then
      return jsonb_build_object('ok', false, 'why', 'listing_terms_changed');
    end if;
    if exists (select 1 from public.art_reservations where edition_id = p_edition) then
      return jsonb_build_object('ok', false, 'why', 'reserved');
    end if;
  end if;

  -- Count successful reservations rather than attempts to reload an existing
  -- Checkout. The verified account is the only rate-limit identity.
  if (select count(*) from public.market_incidents
       where kind = 'paper_checkout_attempt' and detail->>'buyer' = p_buyer::text
         and at > now() - interval '24 hours') >= 8 then
    return jsonb_build_object('ok', false, 'why', 'paper_rate_limited');
  end if;

  insert into public.art_reservations(
    kind, artwork_id, edition_id, buyer_id, price_cents, currency, until,
    paper_checkout_expires_at, paper_seller, paper_buyer_email, paper_royalty_bps, paper_livemode,
    paper_consent_version
  ) values (
    case when p_edition is null then 'primary' else 'resale' end,
    a.id, e.id, p_buyer, coalesce(e.list_price_cents, a.price_cents), a.currency,
    now() + interval '35 minutes',
    floor(extract(epoch from now() + interval '33 minutes'))::bigint,
    e.owner_id, v_email, c.royalty_bps, p_live, p_consent_version
  ) returning * into r;
  insert into public.market_incidents(kind, detail, resolved_at)
  values ('paper_checkout_attempt', jsonb_build_object('buyer', p_buyer, 'reservation', r.id), now());
  return jsonb_build_object('ok', true, 'paper', true, 'kind', r.kind, 'reservation', r.id,
    'session', r.stripe_session, 'expires_at', r.paper_checkout_expires_at, 'email', r.paper_buyer_email,
    'currency', r.currency, 'price_cents', r.price_cents, 'title', a.title, 'slug', a.slug,
    'consent_version', r.paper_consent_version, 'consent_at', r.created_at);
end
$$;

create function public.paper_bind_checkout(p_reservation uuid, p_session text)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  update public.art_reservations set stripe_session = p_session
   where id = p_reservation and paper_checkout_expires_at is not null and p_session is not null
     and until > now() and (stripe_session is null or stripe_session = p_session);
  return found;
end
$$;

create function public.paper_release_checkout(p_reservation uuid, p_session text)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.art_reservations
   where id = p_reservation and paper_checkout_expires_at is not null and stripe_session = p_session;
  return found;
end
$$;

alter function public.art_resale_reserve(uuid, uuid) rename to _paper_previous_art_resale_reserve;
alter function public.art_list(uuid, int) rename to _paper_previous_art_list;
alter function public.art_unlist(uuid) rename to _paper_previous_art_unlist;

create function public.art_resale_reserve(p_edition uuid, p_buyer uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.art_editions e join public.artworks a on a.id = e.artwork_id
               where e.id = p_edition and a.slug = 'totehmpaper') then
    return public.paper_reserve(p_buyer, p_edition);
  end if;
  return public._paper_previous_art_resale_reserve(p_edition, p_buyer);
end
$$;

create function public.art_list(p_edition uuid, p_price_cents integer)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  a public.artworks%rowtype;
  e public.art_editions%rowtype;
  c public.art_collections%rowtype;
  v_min integer;
  v_max integer;
begin
  select x.* into a from public.art_editions t join public.artworks x on x.id = t.artwork_id
   where t.id = p_edition and x.slug = 'totehmpaper' for update of x;
  if a.id is not null then
    select * into e from public.art_editions where id = p_edition for update;
    if auth.uid() is null or e.owner_id is distinct from auth.uid() then
      return jsonb_build_object('ok', false, 'why', 'not_owner');
    end if;
    if not a.paper_resale_open then
      return jsonb_build_object('ok', false, 'why', 'paper_resale_closed');
    end if;
    if e.paper_state is distinct from 'confirmed' then
      return jsonb_build_object('ok', false, 'why', 'paper_review_required');
    end if;
    if exists (select 1 from public.art_reservations
                where edition_id = p_edition and (stripe_session is not null or until > now())) then
      return jsonb_build_object('ok', false, 'why', 'reserved');
    end if;
    select * into c from public.art_collections where slug = a.collection;
    if not coalesce(c.resale_allowed, false) or c.royalty_bps is distinct from 900 then
      return jsonb_build_object('ok', false, 'why', 'paper_resale_closed');
    end if;
    -- The existing catalog limit applies when configured. PaymentIntents in
    -- EUR accept up to eight digits in minor units.
    v_min := greatest(100, coalesce(c.resale_min_cents, 100));
    v_max := least(99999999, coalesce(c.resale_max_cents, 99999999));
    if p_price_cents is null or p_price_cents not between v_min and v_max then
      return jsonb_build_object('ok', false, 'why', 'price', 'min', v_min, 'max', v_max);
    end if;
    if not exists (select 1 from public.creator_profiles where user_id = auth.uid() and payout_method is not null) then
      return jsonb_build_object('ok', false, 'why', 'payout_first');
    end if;
    update public.art_editions
       set list_price_cents = p_price_cents, list_currency = 'eur', listed_at = now()
     where id = p_edition;
    return jsonb_build_object('ok', true, 'price_cents', p_price_cents, 'currency', 'eur');
  end if;
  return public._paper_previous_art_list(p_edition, p_price_cents);
end
$$;

create function public.art_unlist(p_edition uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare v_artwork uuid;
begin
  select a.id into v_artwork from public.art_editions e join public.artworks a on a.id = e.artwork_id
   where e.id = p_edition and a.slug = 'totehmpaper' for update of a;
  if v_artwork is not null and exists (
    select 1 from public.art_reservations where edition_id = p_edition and stripe_session is not null
  ) then
    return jsonb_build_object('ok', false, 'why', 'reserved');
  end if;
  return public._paper_previous_art_unlist(p_edition);
end
$$;

create function public._paper_lock_parties(p_buyer uuid, p_seller uuid)
returns void language plpgsql set search_path = ''
as $$
begin
  perform public._paper_member_lock(least(p_buyer, p_seller));
  if p_seller is not null and p_buyer is distinct from p_seller then
    perform public._paper_member_lock(greatest(p_buyer, p_seller));
  end if;
end
$$;

create function public._paper_payment_incident(p_event text, p_session text, p_kind text, p_detail jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.market_incidents(paper_event_id, stripe_session, kind, detail)
  values (p_event, p_session, p_kind, p_detail)
  on conflict (paper_event_id) do nothing;
  return jsonb_build_object('ok', false, 'why', p_kind, 'incident', true);
end
$$;

create function public.paper_payment_confirm(
  p_event text, p_session text, p_intent text, p_reservation uuid, p_buyer uuid,
  p_kind text, p_amount bigint, p_currency text, p_live boolean
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  a public.artworks%rowtype;
  e public.art_editions%rowtype;
  r public.art_reservations%rowtype;
  v_num int;
  v_seller_cents bigint := 0;
  v_fee bigint := 0;
  v_detail jsonb := jsonb_build_object(
    'reservation', p_reservation, 'buyer', p_buyer, 'pi', p_intent,
    'amount', p_amount, 'currency', p_currency, 'live', p_live);
begin
  if p_event is null or p_session is null or p_intent is null or p_buyer is null then
    raise exception 'Missing Paper payment identifiers';
  end if;
  select * into r from public.art_reservations where id = p_reservation;
  perform public._paper_lock_parties(p_buyer, r.paper_seller);
  select * into strict a from public.artworks where slug = 'totehmpaper' for update;

  if exists (select 1 from public.art_transfers where stripe_session = p_session
              and stripe_payment_intent = p_intent and to_user = p_buyer) then
    return jsonb_build_object('ok', true, 'new', false);
  end if;
  if exists (select 1 from public.art_transfers where stripe_payment_intent = p_intent or stripe_session = p_session) then
    return public._paper_payment_incident(p_event, p_session, 'paper_payment_reused', v_detail);
  end if;

  select * into r from public.art_reservations where id = p_reservation for update;
  if r.id is null or r.artwork_id <> a.id or r.paper_checkout_expires_at is null or
     r.stripe_session is distinct from p_session or r.buyer_id is distinct from p_buyer or
     r.kind is distinct from p_kind or r.price_cents is distinct from p_amount or
     r.currency is distinct from p_currency or r.paper_livemode is distinct from p_live or
     (p_kind = 'primary' and r.paper_consent_version is null) then
    return public._paper_payment_incident(p_event, p_session, 'paper_payment_mismatch', v_detail);
  end if;

  update public.art_reservations set paper_payment_intent = p_intent where id = r.id;
  if exists (
    select 1 from public.market_incidents where detail->>'pi' = p_intent
     and kind in ('paper_refund','paper_dispute_lost','paper_dispute_open')
     and resolved_at is null
  ) then
    return public._paper_payment_incident(p_event, p_session, 'paper_payment_under_review', v_detail);
  end if;
  if (public._paper_member_edition(p_buyer, array['confirmed', 'disputed'])).id is not null then
    return public._paper_payment_incident(p_event, p_session, 'paper_buyer_already_holds', v_detail);
  end if;

  if r.kind = 'primary' then
    v_num := greatest(a.edition_sold, (
      select coalesce(max(edition_no), 0) from public.art_editions where artwork_id = a.id
    )) + 1;
    if v_num > a.edition_total then
      return public._paper_payment_incident(p_event, p_session, 'paper_tirage_exhausted', v_detail);
    end if;
    insert into public.art_editions(artwork_id, edition_no, owner_id, owner_email, paper_state)
    values (a.id, v_num, p_buyer, r.paper_buyer_email, 'confirmed') returning * into e;
    update public.artworks
       set edition_sold = v_num, status = case when v_num = edition_total then 'sold' else 'available' end
     where id = a.id;
  else
    select * into e from public.art_editions where id = r.edition_id and artwork_id = a.id for update;
    if e.id is null or e.paper_state is distinct from 'confirmed' or
       e.owner_id is distinct from r.paper_seller or e.owner_id = p_buyer or
       e.list_price_cents is distinct from r.price_cents or e.list_currency is distinct from r.currency or
       r.paper_royalty_bps is distinct from 900 then
      return public._paper_payment_incident(p_event, p_session, 'paper_listing_changed', v_detail);
    end if;
    v_seller_cents := (p_amount * (10000 - r.paper_royalty_bps)) / 10000;
    v_fee := p_amount - v_seller_cents;
    update public.art_editions
       set owner_id = p_buyer, owner_email = r.paper_buyer_email, acquired_at = now(),
           list_price_cents = null, list_currency = null, listed_at = null where id = e.id;
    insert into public.member_ledger(user_id, kind, amount_cents, gross_cents, platform_cents,
                                     currency, source, fan_id, note)
    values (r.paper_seller, 'earning', v_seller_cents, p_amount, v_fee,
            p_currency, 'stripe:' || p_session, p_buyer, 'Paper resale #' || e.edition_no);
  end if;

  insert into public.art_transfers(edition_id, kind, from_user, to_user, to_email,
                                   price_cents, currency, royalty_cents, seller_cents,
                                   stripe_session, stripe_payment_intent, paper_consent_version, paper_consent_at)
  values (e.id, r.kind, r.paper_seller, p_buyer, r.paper_buyer_email,
          p_amount, p_currency, v_fee, v_seller_cents, p_session, p_intent, r.paper_consent_version,
          case when r.paper_consent_version is not null then r.created_at end);
  delete from public.art_reservations where id = r.id;
  return jsonb_build_object('ok', true, 'new', true, 'kind', r.kind, 'edition', e.edition_no,
                            'edition_id', e.id, 'seller_cents', v_seller_cents, 'royalty_cents', v_fee);
end
$$;

create function public.paper_payment_risk(
  p_event text, p_created bigint, p_intent text, p_reservation uuid, p_refunded bigint,
  p_reason text, p_live boolean
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  a public.artworks%rowtype;
  e public.art_editions%rowtype;
  r public.art_reservations%rowtype;
  t public.art_transfers%rowtype;
  v_expected bigint;
  v_clawback bigint;
  v_already bigint;
  v_state text;
  v_refund bigint;
  v_dispute text;
begin
  if p_event is null or p_created is null or p_intent is null or p_reason is null or
     p_reason not in ('paper_refund','paper_dispute_open','paper_dispute_lost','paper_dispute_won','paper_radar_warning') then
    raise exception 'Invalid Paper payment risk';
  end if;

  select * into strict a from public.artworks where slug = 'totehmpaper';
  select t1.* into t from public.art_transfers t1 join public.art_editions e1 on e1.id = t1.edition_id
   where t1.stripe_payment_intent = p_intent and e1.artwork_id = a.id;
  if t.id is null then
    select * into r from public.art_reservations where id = p_reservation and artwork_id = a.id
      and paper_checkout_expires_at is not null and paper_livemode = p_live;
    if r.id is null then return jsonb_build_object('ok', true, 'paper', false); end if;
  end if;
  perform public._paper_lock_parties(coalesce(t.to_user, r.buyer_id), coalesce(t.from_user, r.paper_seller));
  perform 1 from public.artworks where id = a.id for update;

  -- Settlement can commit while this delivery waits for the member lock.
  select t1.* into t from public.art_transfers t1 join public.art_editions e1 on e1.id = t1.edition_id
   where t1.stripe_payment_intent = p_intent and e1.artwork_id = a.id;
  if t.id is null then
    select * into r from public.art_reservations where id = p_reservation and artwork_id = a.id
      and paper_checkout_expires_at is not null and paper_livemode = p_live for update;
    if r.id is null then return jsonb_build_object('ok', true, 'paper', false); end if;
    update public.art_reservations set paper_payment_intent = p_intent where id = r.id;
  end if;
  v_expected := coalesce(t.price_cents, r.price_cents);
  perform public._paper_payment_incident(p_event, coalesce(t.stripe_session, r.stripe_session), p_reason,
    jsonb_build_object('pi', p_intent, 'edition_id', t.edition_id, 'reservation', p_reservation,
      'stripe_created', p_created, 'refund_cents', greatest(0, least(coalesce(p_refunded, 0), v_expected)),
      'live', p_live));
  if p_reason = 'paper_radar_warning' then
    return jsonb_build_object('ok', true, 'paper', true, 'review', true);
  end if;

  select coalesce(max((detail->>'refund_cents')::bigint), 0)
    into v_refund from public.market_incidents where detail->>'pi' = p_intent and kind = 'paper_refund';
  select kind into v_dispute from public.market_incidents
   where detail->>'pi' = p_intent and kind in ('paper_dispute_open','paper_dispute_lost','paper_dispute_won')
   order by (detail->>'stripe_created')::bigint desc,
            (kind in ('paper_dispute_lost','paper_dispute_won')) desc, id desc limit 1;

  if v_dispute = 'paper_dispute_won' then
    update public.market_incidents set resolved_at = coalesce(resolved_at, now())
     where detail->>'pi' = p_intent and kind = 'paper_dispute_open';
  end if;
  if t.id is null then
    if v_refund = v_expected or v_dispute = 'paper_dispute_lost' then
      delete from public.art_reservations where id = r.id;
    end if;
    return jsonb_build_object('ok', true, 'paper', true, 'pending', true);
  end if;

  select * into e from public.art_editions where id = t.edition_id for update;
  v_state := case when v_refund = v_expected or v_dispute = 'paper_dispute_lost' then 'revoked'
                  when v_refund > 0 or v_dispute = 'paper_dispute_open' then 'disputed'
                  else 'confirmed' end;
  -- A different downstream buyer keeps their confirmed purchase. The earlier
  -- reversal remains in Market Incidents for financial and contractual review.
  if t.id = (select max(id) from public.art_transfers where edition_id = e.id)
     and e.owner_id = t.to_user and e.paper_state in ('confirmed','disputed') then
    update public.art_editions
       set paper_state = v_state,
           list_price_cents = case when v_state = 'confirmed' then list_price_cents end,
           list_currency = case when v_state = 'confirmed' then list_currency end,
           listed_at = case when v_state = 'confirmed' then listed_at end
     where id = e.id;
  end if;

  if t.kind = 'resale' and t.seller_cents > 0 then
    v_clawback := case when v_dispute in ('paper_dispute_open','paper_dispute_lost') then t.seller_cents
                       else t.seller_cents * v_refund / v_expected end;
    select coalesce(sum(amount_cents), 0) into v_already from public.member_ledger
     where user_id = t.from_user and kind = 'adjustment' and note = 'Paper payment ' || p_intent;
    if -v_clawback <> v_already then
      insert into public.member_ledger(user_id, kind, amount_cents, currency, source, fan_id, note)
      values (t.from_user, 'adjustment', -v_clawback - v_already, t.currency,
              'paper-risk:' || p_event, t.to_user, 'Paper payment ' || p_intent)
      on conflict (source, kind) do nothing;
    end if;
  end if;

  return jsonb_build_object('ok', true, 'paper', true, 'state', v_state);
end
$$;

create or replace function public.art_reservation_session(p_reservation uuid, p_session text)
returns void language sql security definer set search_path = ''
as $$
  update public.art_reservations set stripe_session = p_session
   where id = p_reservation and paper_checkout_expires_at is null;
$$;

create or replace function public.art_release(p_reservation uuid)
returns void language sql security definer set search_path = ''
as $$
  delete from public.art_reservations where id = p_reservation and paper_checkout_expires_at is null;
$$;

-- Legacy checkout and other artwork retain the payment path they were
-- promised. A new Paper reservation can only settle through the strict path.
alter function public.art_settle(text, text, uuid, uuid, text, bigint, text)
  rename to _paper_previous_art_settle;
create function public.art_settle(
  p_session text, p_payment_intent text, p_reservation uuid, p_buyer uuid,
  p_email text, p_amount bigint, p_currency text
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.art_reservations r where r.paper_checkout_expires_at is not null
              and (r.id = p_reservation or r.stripe_session = p_session)) then
    return jsonb_build_object('ok', false, 'why', 'paper_payment_handler_required');
  end if;
  return public._paper_previous_art_settle(
    p_session, p_payment_intent, p_reservation, p_buyer, p_email, p_amount, p_currency);
end
$$;

revoke all on function public._paper_previous_art_resale_reserve(uuid, uuid),
  public._paper_previous_art_list(uuid, int), public._paper_previous_art_unlist(uuid),
  public._paper_previous_art_settle(text, text, uuid, uuid, text, bigint, text)
from public, anon, authenticated, service_role;
revoke all on function public.art_primary_reserve(text, uuid)
from public, anon, authenticated, service_role;
revoke all on function public.art_reservation_session(uuid, text), public.art_release(uuid)
from public, anon, authenticated;
grant execute on function public.art_reservation_session(uuid, text), public.art_release(uuid) to service_role;
revoke all on function public._paper_member_lock(uuid), public._paper_member_edition(uuid, text[]),
  public._paper_can_totehmize(uuid), public._paper_status(uuid), public._paper_lock_parties(uuid, uuid),
  public._paper_payment_incident(text, text, text, jsonb),
  public.paper_quote(), public.paper_reserve(uuid, uuid, boolean, text), public.paper_bind_checkout(uuid, text),
  public.paper_release_checkout(uuid, text), public.art_resale_reserve(uuid, uuid),
  public.art_settle(text, text, uuid, uuid, text, bigint, text),
  public.paper_payment_confirm(text, text, text, uuid, uuid, text, bigint, text, boolean),
  public.paper_payment_risk(text, bigint, text, uuid, bigint, text, boolean),
  public.art_list(uuid, int), public.art_unlist(uuid), public.paper_status()
from public, anon, authenticated;
grant execute on function public._paper_member_lock(uuid), public._paper_can_totehmize(uuid),
  public._paper_status(uuid), public.paper_quote(), public.paper_reserve(uuid, uuid, boolean, text),
  public.paper_bind_checkout(uuid, text), public.paper_release_checkout(uuid, text),
  public.art_resale_reserve(uuid, uuid), public.art_settle(text, text, uuid, uuid, text, bigint, text),
  public.paper_payment_confirm(text, text, text, uuid, uuid, text, bigint, text, boolean),
  public.paper_payment_risk(text, bigint, text, uuid, bigint, text, boolean)
to service_role;
grant execute on function public.paper_status(), public.art_list(uuid, int), public.art_unlist(uuid)
to authenticated, service_role;

notify pgrst, 'reload schema';
