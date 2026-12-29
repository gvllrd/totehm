-- totehm.space in one screen: a budget, two photos, a Story or a Vision. Artwork from €1,500, Luxury from €500.
-- A request opens with a deposit, 10% of its budget. It comes off the final price, and goes back in full when
-- the request ends without an accepted, paid quote. V2 stays for higher.boutique. Goes live with the pages.
create or replace function public.totehmization_minimum(kind text) returns bigint
language sql immutable set search_path='' as $$
 select case kind when 'streetwear' then 30000 when 'luxury' then 50000 when 'artwork' then 150000 end::bigint;
$$;

alter table public.totehmization_requests
  add column deposit_cents bigint check (deposit_cents > 0),
  add column deposit_attempt uuid,
  add column deposit_started_at timestamptz,
  add column deposit_session text unique,
  add column deposit_live boolean,
  add column deposit_intent text unique,
  add column deposit_paid_at timestamptz,
  add column deposit_refunded_at timestamptz;

-- `deposit`: written, not yet paid. The atelier and the dispatch only meet a request once its deposit is in.
do $$ declare c text; begin
  select conname into strict c from pg_constraint where conrelid='public.totehmization_requests'::regclass
    and contype='c' and pg_get_constraintdef(oid) like '%status%requested%qualified%' and pg_get_constraintdef(oid) not like '%suspended_from%';
  execute format('alter table public.totehmization_requests drop constraint %I', c);
end $$;
alter table public.totehmization_requests add constraint totehmization_requests_status_check check (status in ('deposit','requested','qualified',
  'accepted','alternative','artist_agreed','quoted','customer_accepted','paid','in_production','delivered','declined','cancelled','suspended','payment_review'));
create or replace function public._totehmization_unpaid(p_status text)
returns boolean language sql immutable set search_path = '' as $$
  select p_status in ('deposit','requested','qualified','accepted','alternative','artist_agreed','quoted','customer_accepted');
$$;

-- The engraved name comes from the box itself: its first whole words, 14 signs, never taken twice.
create function public._totehmize_name(p_text text) returns text
language plpgsql volatile set search_path = '' as $$
declare
  epoch text := greatest(extract(year from now() at time zone 'UTC')::int - 2026 - (extract(month from now() at time zone 'UTC')<6)::int,0)::text;
  base text := btrim(regexp_replace(translate(lower(coalesce(p_text,'')),'àâäáãåçéèêëíìîïñóòôöõúùûüýÿ','aaaaaaceeeeiiiinooooouuuuyy'),'[^a-z0-9]+','-','g'),'-');
  name text; n integer := 1;
begin
  if length(base)>14 then
    base := case when substr(base,15,1)='-' then left(base,14) else regexp_replace(left(base,14),'-[^-]*$','') end;
  end if;
  if length(base)<2 then base := 'totehm'; end if;
  loop
    name := epoch||'.'||case when n=1 then base else btrim(left(base,14-length(n::text)),'-')||n end;
    perform pg_advisory_xact_lock(hashtext('totehm-cloth-name:'||name));
    exit when public._cloth_name_free(name,null);
    n := n+1;
  end loop;
  return name;
end $$;

create function public.totehmization_submit_v3(p_kind text,p_box_kind text,p_box_ref text,p_budget_cents bigint,p_brief jsonb default '{}')
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); box jsonb; edition uuid; request_id uuid; deposit bigint; name text; media jsonb; role_key text;
  wanted text := nullif(btrim(coalesce(p_brief->>'artist','')),''); details jsonb;
begin
  if member is null then return jsonb_build_object('error','signin'); end if;
  perform public._paper_member_lock(member);
  if not public._paper_can_totehmize(member) then return jsonb_build_object('error','paper_required'); end if;
  if p_kind is null or p_kind not in ('artwork','luxury') then return jsonb_build_object('error','bad_kind'); end if;
  if p_budget_cents is null or p_budget_cents < public.totehmization_minimum(p_kind) or p_budget_cents > 100000000 then
    return jsonb_build_object('error','budget_too_low');
  end if;
  if p_box_kind is null or p_box_kind not in ('story','vision') then return jsonb_build_object('error','box_unavailable'); end if;
  if jsonb_typeof(p_brief) is distinct from 'object' or length(p_brief::text)>4000 or length(wanted)>200 then
    return jsonb_build_object('error','invalid_brief');
  end if;
  box := public._totehmization_box(member,p_box_kind,p_box_ref,'[]');
  if box is null then return jsonb_build_object('error','box_unavailable'); end if;
  edition := (public._paper_status(member)->>'edition_id')::uuid;
  if edition is null then return jsonb_build_object('error','paper_required'); end if;
  if length(wanted)<2 then wanted := null; end if;
  details := jsonb_build_object('artist_choice',case when wanted is null then 'studio' else 'known' end);
  -- `support` is the piece to paint, or the memory behind an artwork. `reference` is the style.
  foreach role_key in array array['support','reference'] loop
    if role_key='support' and p_kind='artwork' and not (p_brief ? role_key) then continue; end if;
    media := p_brief->role_key;
    if not exists(select 1 from storage.objects o where bucket_id='creation-originals'
      and o.name=media->>'path' and o.name like member::text||'/'||role_key||'/%'
      and o.metadata->>'mimetype' in ('image/jpeg','image/png','image/webp')
      and (o.metadata->>'size')::bigint between 1 and 12582912
      and (media->>'width') ~ '^[1-9][0-9]{0,5}$' and (media->>'height') ~ '^[1-9][0-9]{0,5}$') then
        return jsonb_build_object('error','invalid_media'); end if;
    details := details||jsonb_build_object(role_key,jsonb_build_object('path',media->>'path','width',media->>'width',
      'height',media->>'height','format',split_part(media->>'path','.',2)));
  end loop;
  -- A request whose deposit never came gives way to the new one. Paid late, its deposit is refundable.
  with gone as (update public.totehmization_requests set status='cancelled',updated_at=now()
    where member_id=member and status='deposit' and deposit_paid_at is null returning id)
  insert into public.totehmization_decisions(request_id,actor_id,action) select id,member,'cancel' from gone;
  if exists (select 1 from public.totehmization_requests where member_id=member
     and status not in ('declined','cancelled','delivered')) then return jsonb_build_object('error','active_request'); end if;
  deposit := ceil(p_budget_cents/10.0);
  name := public._totehmize_name(box->>'text');
  insert into public.totehmization_requests(paper_id,member_name,brief,member_id,kind,box_kind,box_ref,box_snapshot,artist,budget_cents,
    creation_name,minimum_budget_cents,deposit_cents,status)
  values (edition,(select pseudo from public.profiles where id=member),details,member,p_kind,p_box_kind,p_box_ref,
    box||jsonb_build_object('color',case p_box_kind when 'story' then '#743169' else '#36498c' end,'shots','[]'::jsonb),
    wanted,p_budget_cents,name,public.totehmization_minimum(p_kind),deposit,'deposit')
  returning id into request_id;
  return jsonb_build_object('id',request_id,'status','deposit','name',name,'deposit_cents',deposit);
end $$;
revoke all on function public.totehmization_submit_v3(text,text,text,bigint,jsonb),public._totehmize_name(text) from public,anon,authenticated;
grant execute on function public.totehmization_submit_v3(text,text,text,bigint,jsonb) to authenticated;

-- ── The deposit in Stripe: begin, bind, expire, settle, refund. Service only, one lock order. ──
create function public.totehmization_deposit_begin(p_member uuid,p_request uuid,p_live boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r public.totehmization_requests;
begin
  perform public._paper_member_lock(p_member);
  select * into r from public.totehmization_requests where id=p_request and member_id=p_member for update;
  if not found then return jsonb_build_object('error','not_found'); end if;
  if r.status<>'deposit' or r.deposit_cents is null or r.deposit_paid_at is not null then return jsonb_build_object('error','request_not_payable'); end if;
  if not public._paper_can_totehmize(p_member) then return jsonb_build_object('error','paper_required'); end if;
  if r.deposit_attempt is not null and r.deposit_live is distinct from p_live then return jsonb_build_object('error','mode_mismatch'); end if;
  if r.deposit_attempt is null or (r.deposit_session is null and r.deposit_started_at<now()-interval '36 minutes') then
    update public.totehmization_requests set deposit_attempt=gen_random_uuid(),deposit_started_at=now(),deposit_live=p_live,updated_at=now()
      where id=r.id returning * into r;
  end if;
  return jsonb_build_object('attempt',r.deposit_attempt,'session',r.deposit_session,
    'expires_at',floor(extract(epoch from r.deposit_started_at+interval '36 minutes'))::bigint,
    'amount',r.deposit_cents,'currency','eur','kind',r.kind);
end $$;
create function public.totehmization_deposit_bind(p_member uuid,p_request uuid,p_attempt uuid,p_session text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public._paper_member_lock(p_member);
  update public.totehmization_requests set deposit_session=p_session,updated_at=now()
    where id=p_request and member_id=p_member and deposit_attempt=p_attempt and (deposit_session is null or deposit_session=p_session);
  return found;
end $$;
create function public.totehmization_deposit_expire(p_request uuid,p_session text,p_live boolean)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare member uuid;
begin
  select member_id into member from public.totehmization_requests where id=p_request and deposit_session=p_session;
  if not found then return false; end if;
  perform public._paper_member_lock(member);
  update public.totehmization_requests set deposit_attempt=null,deposit_started_at=null,deposit_session=null,deposit_live=null,updated_at=now()
    where id=p_request and deposit_session=p_session and deposit_live=p_live and deposit_paid_at is null;
  return found;
end $$;
-- Money received is always recorded, whatever became of the request meanwhile: that is what makes it refundable.
create function public.totehmization_deposit_settle(p_request uuid,p_session text,p_intent text,p_amount bigint,p_currency text,p_live boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid; r public.totehmization_requests;
begin
  select member_id into member from public.totehmization_requests where id=p_request;
  if not found then return jsonb_build_object('error','not_found'); end if;
  perform public._paper_member_lock(member);
  select * into r from public.totehmization_requests where id=p_request for update;
  if p_session is null or r.deposit_session is distinct from p_session or p_live is null or r.deposit_live is distinct from p_live
     or nullif(p_intent,'') is null or p_currency is distinct from 'eur' or p_amount is distinct from r.deposit_cents then
    return jsonb_build_object('error','payment_mismatch');
  end if;
  if r.deposit_paid_at is not null then
    if r.deposit_intent=p_intent then return jsonb_build_object('status',r.status,'replayed',true); end if;
    return jsonb_build_object('error','payment_mismatch');
  end if;
  update public.totehmization_requests set deposit_intent=p_intent,deposit_paid_at=now(),updated_at=now(),
    status=case when status='deposit' then 'requested' else status end,
    suspended_from=case when suspended_from='deposit' then 'requested' else suspended_from end where id=r.id returning * into r;
  insert into public.totehmization_decisions(request_id,actor_id,action) values(r.id,member,'deposit');
  return jsonb_build_object('status',r.status);
end $$;
-- Refund: the member whose request ended, or the founder. Never once the piece itself is paid.
create function public.totehmization_refund_begin(p_actor uuid,p_request uuid,p_live boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r public.totehmization_requests;
begin
  select * into r from public.totehmization_requests where id=p_request and (member_id=p_actor or public._boutique_admin(p_actor)) for update;
  if not found then return jsonb_build_object('error','not_found'); end if;
  if r.deposit_refunded_at is not null then return jsonb_build_object('refunded',true); end if;
  if r.status not in ('declined','cancelled') or r.deposit_intent is null or r.paid_at is not null then return jsonb_build_object('error','not_refundable'); end if;
  if r.deposit_live is distinct from p_live then return jsonb_build_object('error','mode_mismatch'); end if;
  return jsonb_build_object('intent',r.deposit_intent,'amount',r.deposit_cents);
end $$;
create function public.totehmization_deposit_event(p_intent text,p_live boolean,p_reason text,p_event_id text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare r public.totehmization_requests;
begin
  if p_reason not in ('charge.refunded','charge.dispute.created') then return false; end if;
  select * into r from public.totehmization_requests where deposit_intent=p_intent and deposit_live=p_live for update;
  if not found then return false; end if;
  if not exists (select 1 from public.totehmization_decisions where request_id=r.id and action='deposit.'||p_reason) then
    insert into public.totehmization_decisions(request_id,action,note) values(r.id,'deposit.'||p_reason,p_event_id);
    -- A deposit taken back while the work goes on needs the founder's eyes.
    update public.totehmization_requests set updated_at=now(),
      deposit_refunded_at=case when p_reason='charge.refunded' then now() else deposit_refunded_at end,
      status=case when status in ('declined','cancelled','delivered') then status else 'payment_review' end where id=r.id;
  end if;
  return true;
end $$;

-- ── The deposit comes off the quote. ──
create function public._totehmization_due(r public.totehmization_requests) returns bigint
language sql stable set search_path = '' as $$
  select (r.quote->>'total_cents')::bigint - case when r.deposit_paid_at is not null and r.deposit_refunded_at is null then r.deposit_cents else 0 end;
$$;
do $$
declare fn text; body text; wrote text;
begin
  -- Only the amount changes in the two money functions: every other line stays as reviewed.
  foreach fn in array array['public.totehmization_checkout_begin(uuid,uuid,boolean)','public.totehmization_payment_settle(uuid,text,text,bigint,text,boolean,boolean)'] loop
    body := pg_get_functiondef(fn::regprocedure);
    wrote := replace(replace(body,'''amount'',r.quote->''total_cents''','''amount'',public._totehmization_due(r)'),
      '(r.quote->>''total_cents'')::bigint','public._totehmization_due(r)');
    if wrote=body then raise exception 'amount not found in %',fn; end if;
    execute wrote;
  end loop;
  body := pg_get_functiondef('public._totehmization_view(public.totehmization_requests)'::regprocedure);
  wrote := replace(body,'''created_at'',r.created_at','''deposit_cents'',r.deposit_cents,''deposit_paid_at'',r.deposit_paid_at,''deposit_refunded_at'',r.deposit_refunded_at,
    ''due_cents'',case when r.quote is not null then public._totehmization_due(r) end,''created_at'',r.created_at');
  if wrote=body then raise exception 'view not found'; end if;
  execute wrote;
  -- The atelier reads paid requests, and the ended ones whose deposit is still to give back.
  body := pg_get_functiondef('public.totehmization_queue()'::regprocedure);
  wrote := replace(body,'where status not in (''declined'',''cancelled'')',
    'where status not in (''deposit'',''declined'',''cancelled'') or status<>''deposit'' and deposit_paid_at is not null and deposit_refunded_at is null and paid_at is null');
  if wrote=body then raise exception 'queue not found'; end if;
  execute wrote;
  -- The former door stays for streetwear only: an artwork or a luxury piece always writes its deposit.
  body := pg_get_functiondef('public.totehmization_submit_v2(text,text,text,text,bigint,text,uuid,bigint,jsonb,jsonb)'::regprocedure);
  wrote := replace(body,'p_kind not in (''artwork'',''streetwear'',''luxury'')','p_kind<>''streetwear''');
  if wrote=body then raise exception 'submit_v2 not found'; end if;
  execute wrote;
end $$;

revoke all on function public.totehmization_deposit_begin(uuid,uuid,boolean),public.totehmization_deposit_bind(uuid,uuid,uuid,text),
  public.totehmization_deposit_expire(uuid,text,boolean),public.totehmization_deposit_settle(uuid,text,text,bigint,text,boolean),
  public.totehmization_refund_begin(uuid,uuid,boolean),public.totehmization_deposit_event(text,boolean,text,text),
  public._totehmization_due(public.totehmization_requests) from public,anon,authenticated;
grant execute on function public.totehmization_deposit_begin(uuid,uuid,boolean),public.totehmization_deposit_bind(uuid,uuid,uuid,text),
  public.totehmization_deposit_expire(uuid,text,boolean),public.totehmization_deposit_settle(uuid,text,text,bigint,text,boolean),
  public.totehmization_refund_begin(uuid,uuid,boolean),public.totehmization_deposit_event(text,boolean,text,text) to service_role;
