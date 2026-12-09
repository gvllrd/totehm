-- Additive rollout. Mode is controlled by Ops after the founder signs.
create table public.creator_connect_settings (
  singleton boolean primary key default true check (singleton),
  mode text not null default 'legacy' check (mode in ('legacy', 'connect', 'paused'))
);
comment on table public.creator_connect_settings is '[COM] Creator subscription sales rollout state.';
insert into public.creator_connect_settings default values;

create table public.creator_connect_accounts (
  creator_id uuid primary key,
  request_id uuid not null default gen_random_uuid(),
  requested_at timestamptz not null default now(),
  country text not null,
  stripe_account text unique,
  ready boolean not null default false,
  checked_at timestamptz
);
comment on table public.creator_connect_accounts is '[COM] Connected Stripe account references and capability status.';
alter table public.creator_subscriptions add column stripe_connect_account text;

create table public.creator_connect_checkouts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null,
  fan_id uuid not null,
  stripe_account text not null,
  pseudo text not null,
  origin text not null check (origin in ('page', 'console', 'verso')),
  price_cents integer not null check (price_cents > 0),
  expires_at timestamptz not null default date_trunc('second', now()) + interval '1 hour',
  stripe_session text unique,
  stripe_subscription text unique,
  state text not null default 'pending' check (state in ('pending', 'expired', 'settled'))
);
comment on table public.creator_connect_checkouts is '[COM] Stripe Direct Charge checkout reservations and subscription origins.';
create unique index creator_connect_one_pending on public.creator_connect_checkouts (creator_id, fan_id)
  where state = 'pending';

create table public.creator_connect_invoices (
  stripe_invoice text primary key,
  checkout_id uuid not null references public.creator_connect_checkouts(id) on delete cascade,
  paid_until timestamptz,
  reversed boolean not null default false
);
comment on table public.creator_connect_invoices is '[COM] Paid periods and reversals for Direct Charges; no manual payout liability.';
create index creator_connect_invoice_checkout on public.creator_connect_invoices(checkout_id);

alter table public.creator_connect_settings enable row level security;
alter table public.creator_connect_accounts enable row level security;
alter table public.creator_connect_checkouts enable row level security;
alter table public.creator_connect_invoices enable row level security;
revoke all on public.creator_connect_settings, public.creator_connect_accounts,
  public.creator_connect_checkouts, public.creator_connect_invoices from public, anon, authenticated;
grant select, insert, update on public.creator_connect_settings, public.creator_connect_accounts,
  public.creator_connect_checkouts, public.creator_connect_invoices to service_role;

create or replace function public._creator_payment_ready(p_creator uuid, p_price integer, p_legacy_method text)
returns boolean language sql stable set search_path to ''
as $$
  select case
    when p_price is null then false
    when p_price = 0 then true
    when s.mode = 'legacy' then p_legacy_method is not null
    when s.mode = 'connect' then p_price >= 50 and exists (
      select 1 from public.creator_connect_accounts a where a.creator_id = p_creator and a.ready
    )
    else false
  end
  from public.creator_connect_settings s where s.singleton
$$;

create or replace function public._offer_open(p_creator uuid)
returns boolean language sql stable security definer set search_path to ''
as $$
  select exists (select 1 from public.creator_profiles cp
                  where cp.user_id = p_creator and cp.monetized
                    and public._creator_payment_ready(p_creator, cp.custom_sub_price, cp.payout_method))
     and exists (select 1 from public.totehms t
                  where t.user_id = p_creator and t.totehm_visibility in ('subscribers','members'));
$$;

create or replace function public._subscriber_of(p_creator uuid, p_fan uuid)
returns boolean language sql stable security definer set search_path to ''
as $$
  select p_creator is not null and p_fan is not null and p_creator <> p_fan
     and exists (select 1 from public.creator_subscriptions s
      where s.creator_id = p_creator and s.fan_id = p_fan and s.status in ('active','trialing')
        and (s.stripe_connect_account is null or s.current_period_end > now()));
$$;

create function public.creator_payment_status(p_pseudo text default null)
returns jsonb language sql stable security definer set search_path to ''
as $$
  select case
    when p_pseudo is null and auth.uid() is not null then jsonb_build_object(
      'mode', s.mode, 'verified', coalesce(a.ready, false), 'started', a.creator_id is not null,
      'legacy_payout', exists (select 1 from public.creator_profiles cp
          where cp.user_id = auth.uid() and cp.payout_method is not null) or exists (
        select 1 from public.creator_subscriptions cs
          where cs.creator_id = auth.uid() and cs.stripe_connect_account is null and cs.amount_cents > 0
      ) or exists (
        select 1 from jsonb_array_elements(public._balances(auth.uid())) b
          where (b->>'pending_cents')::bigint > 0
      ))
    when p_pseudo is not null then jsonb_build_object('verified', exists (
      select 1 from public.profiles p
      join public.totehms t on t.user_id = p.id
      join public.creator_connect_accounts a on a.creator_id = p.id
      where lower(p.pseudo) = lower(btrim(p_pseudo)) and a.ready
        and (t.totehm_visibility in ('members', 'subscribers') or p.id = auth.uid())
    ))
    else '{}'::jsonb end
  from public.creator_connect_settings s
  left join public.creator_connect_accounts a on a.creator_id = auth.uid()
  where s.singleton
$$;

create function public.creator_connect_checkout(p_pseudo text, p_fan uuid, p_origin text)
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
  insert into public.creator_connect_checkouts (creator_id, fan_id, stripe_account, pseudo, origin, price_cents)
    values (creator, p_fan, account_id, current_pseudo, p_origin, (offer->>'price_cents')::integer)
    returning * into reservation;
  return offer || jsonb_build_object('reservation', to_jsonb(reservation));
end
$$;

create function public.creator_connect_apply(
  p_checkout uuid, p_account text, p_subscription text, p_invoice text,
  p_paid_until timestamptz, p_reversed boolean, p_ending boolean, p_terminal boolean
)
returns text language plpgsql set search_path to ''
as $$
declare a public.creator_connect_checkouts%rowtype; current_sub public.creator_subscriptions%rowtype;
        paid_until timestamptz;
begin
  select * into a from public.creator_connect_checkouts where id = p_checkout and stripe_account = p_account;
  if not found or a.state = 'expired' then return 'unknown'; end if;
  perform pg_advisory_xact_lock(hashtextextended(a.creator_id::text || ':' || a.fan_id::text, 0));
  select * into a from public.creator_connect_checkouts where id = p_checkout for update;
  if a.state = 'expired' then return 'unknown'; end if;
  if a.stripe_subscription is not null and a.stripe_subscription <> p_subscription then return 'duplicate'; end if;
  if exists (select 1 from public.creator_bans where creator_id = a.creator_id and fan_id = a.fan_id) then return 'banned'; end if;
  select * into current_sub from public.creator_subscriptions
    where creator_id = a.creator_id and fan_id = a.fan_id for update;
  if current_sub.stripe_subscription_id is distinct from p_subscription and
     (current_sub.status not in ('canceled', 'incomplete_expired') or a.state = 'settled') then
    return case when a.state = 'settled' then 'superseded' else 'duplicate' end;
  end if;
  if p_invoice is not null then
    insert into public.creator_connect_invoices as i (stripe_invoice, checkout_id, paid_until, reversed)
    values (p_invoice, a.id, p_paid_until, p_reversed)
    on conflict (stripe_invoice) do update
      set paid_until = greatest(i.paid_until, excluded.paid_until), reversed = i.reversed or excluded.reversed
      where i.checkout_id = excluded.checkout_id;
  end if;
  select max(i.paid_until) into paid_until from public.creator_connect_invoices i
    where i.checkout_id = a.id and not i.reversed;
  if current_sub.stripe_subscription_id is not distinct from p_subscription and current_sub.status = 'canceled' then
    p_terminal := true;
  end if;
  -- Without a paid period keep the reservation. A failed or delayed charge cannot open another Checkout.
  if paid_until is null and p_invoice is null and not p_terminal and a.state = 'pending' then return 'pending'; end if;
  update public.creator_connect_checkouts set stripe_subscription = p_subscription, state = 'settled' where id = a.id;
  insert into public.creator_subscriptions (creator_id, fan_id, stripe_subscription_id, stripe_connect_account,
    amount_cents, currency, current_period_end, status, ending)
  values (a.creator_id, a.fan_id, p_subscription, p_account, a.price_cents, 'eur', paid_until,
    case when p_terminal then 'canceled' when paid_until > now() then 'active' else 'unpaid' end,
    p_ending or p_terminal)
  on conflict (creator_id, fan_id) do update set stripe_subscription_id = excluded.stripe_subscription_id,
    stripe_connect_account = excluded.stripe_connect_account, amount_cents = excluded.amount_cents,
    currency = excluded.currency, current_period_end = excluded.current_period_end,
    status = excluded.status, ending = excluded.ending;
  return 'applied';
end
$$;

revoke all on function public._creator_payment_ready(uuid, integer, text),
  public.creator_connect_checkout(text, uuid, text),
  public.creator_connect_apply(uuid, text, text, text, timestamptz, boolean, boolean, boolean)
  from public, anon, authenticated;
grant execute on function public.creator_connect_checkout(text, uuid, text),
  public.creator_connect_apply(uuid, text, text, text, timestamptz, boolean, boolean, boolean) to service_role;
revoke all on function public.creator_payment_status(text) from public;
grant execute on function public.creator_payment_status(text) to anon, authenticated;

create or replace function public.monetization_set(p_enabled boolean, p_price_cents integer default null::integer, p_benefits text[] default null::text[])
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_uid uuid := auth.uid(); v_prix int; v_meth text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if p_price_cents is not null and (p_price_cents < 0 or p_price_cents > 99999999) then
    return jsonb_build_object('ok', false, 'why', 'price', 'min', 0, 'max', 99999999);
  end if;

  insert into public.creator_profiles as cp (user_id, custom_sub_price, benefits)
  values (v_uid, p_price_cents, array['totehm','spots']::text[])
  on conflict (user_id) do update
    set custom_sub_price = coalesce(p_price_cents, cp.custom_sub_price),
        benefits         = array['totehm','spots']::text[];

  select custom_sub_price, payout_method into v_prix, v_meth
    from public.creator_profiles where user_id = v_uid;
  if p_enabled then
    if v_prix is null then return jsonb_build_object('ok', false, 'why', 'price_first'); end if;
    if v_prix between 1 and 49 and (select mode from public.creator_connect_settings) = 'connect' then
      return jsonb_build_object('ok', false, 'why', 'stripe_minimum');
    end if;
    if not public._creator_payment_ready(v_uid, v_prix, v_meth) then
      return jsonb_build_object('ok', false, 'why', case (select mode from public.creator_connect_settings)
        when 'legacy' then 'payout_first' when 'connect' then 'connect_first' else 'payments_paused' end);
    end if;
  end if;
  update public.creator_profiles set monetized = coalesce(p_enabled, monetized) where user_id = v_uid;
  if p_enabled then
    update public.totehms set totehm_visibility = public._vis_shared() where user_id = v_uid;
  end if;
  return jsonb_build_object('ok', true, 'monetized', p_enabled, 'open', public._offer_open(v_uid));
end $function$;

create or replace function public.creator_cut_off(p_creator uuid, p_pseudo text)
returns jsonb language plpgsql security definer set search_path to 'public'
as $f$
declare v_fan uuid; v_sub public.creator_subscriptions%rowtype;
begin
  if p_creator is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  select id into v_fan from public.profiles where lower(pseudo) = lower(btrim(coalesce(p_pseudo, ''))) limit 1;
  if v_fan is null then return jsonb_build_object('ok', false, 'why', 'nobody'); end if;
  if v_fan = p_creator then return jsonb_build_object('ok', false, 'why', 'self'); end if;
  perform pg_advisory_xact_lock(hashtextextended(p_creator::text || ':' || v_fan::text, 0));
  select * into v_sub from public.creator_subscriptions where creator_id = p_creator and fan_id = v_fan;
  if not found then return jsonb_build_object('ok', false, 'why', 'not_subscriber'); end if;
  insert into public.creator_bans (creator_id, fan_id, reason) values (p_creator, v_fan, 'cut_off')
    on conflict (creator_id, fan_id) do nothing;
  update public.creator_subscriptions set status = 'canceled', ending = true where id = v_sub.id;
  return jsonb_build_object('ok', true, 'pseudo', (select pseudo from public.profiles where id = v_fan),
    'stripe_subscription_id', v_sub.stripe_subscription_id, 'stripe_connect_account', v_sub.stripe_connect_account, 'was', v_sub.status);
end $f$;

create or replace function public.creator_payout_set(p_method text, p_handle text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not signed in'; end if;
  if (select mode from public.creator_connect_settings) <> 'legacy'
     and not coalesce((public.creator_payment_status()->>'legacy_payout')::boolean, false) then
    raise exception 'Connect is required for new paid offers';
  end if;
  if p_method not in ('iban','paypal') then raise exception 'unknown method'; end if;
  if btrim(coalesce(p_handle,'')) = '' then raise exception 'no handle'; end if;
  insert into public.creator_profiles(user_id, payout_method, payout_handle)
  values (v_uid, p_method, btrim(p_handle))
  on conflict (user_id) do update
    set payout_method = excluded.payout_method,
        payout_handle = excluded.payout_handle;
end $function$;
