-- Shared manual request queue. Existing cloths, luxury quotes and their settlement stay intact.
create table public.totehmization_support_checks (
  support_id uuid primary key references public.totehm_cloth_support(id) on delete cascade,
  checked_at timestamptz not null default now(),
  checked_by uuid,
  evidence text not null check (length(evidence) between 8 and 500),
  image_url text not null,
  approved_sizes jsonb not null,
  max_pieces int not null
);
alter table public.totehmization_support_checks enable row level security;
revoke all on public.totehmization_support_checks from public, anon, authenticated;

create table public.totehmization_handoffs (
  token uuid primary key default gen_random_uuid(),
  member_id uuid not null,
  box_kind text not null,
  box_ref text not null,
  expires_at timestamptz not null default (now() + interval '15 minutes')
);
create index totehmization_handoffs_expiry on public.totehmization_handoffs (expires_at);
alter table public.totehmization_handoffs enable row level security;
revoke all on public.totehmization_handoffs from public, anon, authenticated;

create table public.totehmization_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null,
  kind text not null check (kind in ('artwork', 'streetwear')),
  box_kind text not null check (box_kind in ('habit', 'objective', 'repulsion', 'vision', 'story')),
  box_ref text not null,
  box_snapshot jsonb not null,
  artist text not null check (length(artist) between 2 and 200),
  budget_cents bigint not null check (case kind when 'artwork' then budget_cents >= 70000 else budget_cents >= 30000 end),
  creation_name text,
  support_id uuid,
  support_title text,
  variant_id bigint,
  size text,
  check ((kind = 'streetwear') = (creation_name is not null and support_id is not null and variant_id is not null and size is not null)),
  status text not null default 'requested' check (status in ('requested','qualified','accepted','alternative','artist_agreed',
    'quoted','customer_accepted','paid','in_production','delivered','declined','cancelled','suspended','payment_review')),
  suspended_from text,
  proposal jsonb,
  quote jsonb,
  customer_accepted_at timestamptz,
  artist_sharing_at timestamptz,
  decode_consent_at timestamptz,
  decode_published_at timestamptz,
  checkout_attempt uuid,
  checkout_started_at timestamptz,
  stripe_session text unique,
  stripe_payment_intent text unique,
  stripe_livemode boolean,
  paid_at timestamptz,
  payment_review_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index totehmization_one_active on public.totehmization_requests (member_id)
  where status not in ('declined','cancelled','delivered');
create unique index totehmization_creation_name on public.totehmization_requests (creation_name)
  where creation_name is not null and status not in ('declined','cancelled');
create index totehmization_queue_status on public.totehmization_requests (status, created_at);
alter table public.totehmization_requests enable row level security;
revoke all on public.totehmization_requests from public, anon, authenticated;

create table public.totehmization_decisions (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.totehmization_requests(id) on delete restrict,
  actor_id uuid,
  action text not null,
  note text,
  created_at timestamptz not null default now()
);
alter table public.totehmization_decisions enable row level security;
revoke all on public.totehmization_decisions from public, anon, authenticated;

-- Only the box and material the member actually selects are copied. The native reader also
-- returns private habits' usual places, dates and music. Those fields never enter this queue.
create function public._totehmization_box(p_member uuid, p_kind text, p_ref text, p_pick jsonb default '{}')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare box jsonb;
begin
  if p_member is null or p_kind is null or p_kind not in ('habit','objective','repulsion','vision','story')
    or p_ref is null or length(p_ref) not between 1 and 2000 then return null; end if;
  box := public._box_matter(p_member, p_kind, p_ref);
  if nullif(box->>'text','') is null then return null; end if;
  return jsonb_build_object('kind',p_kind,'text',box->'text','is',coalesce(box->'is','[]'),
    'matter',coalesce((select jsonb_agg(jsonb_build_object('kind', m.kind,'text',item->'text','is',item->'is'))
      from jsonb_each(coalesce(box->'matter','{}')) m(kind, items)
      cross join lateral jsonb_array_elements(m.items) item
      where exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p_pick)='array' then p_pick else '[]' end) pick
                    where pick->>'kind'=m.kind and pick->>'text'=item->>'text')), '[]'));
end $$;

create function public.totehmization_handoff(p_box_kind text,p_box_ref text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); v_token uuid;
begin
  if member is null then return jsonb_build_object('error','signin'); end if;
  if public._totehmization_box(member,p_box_kind,p_box_ref) is null then
    return jsonb_build_object('error','box_unavailable');
  end if;
  perform public._paper_member_lock(member);
  delete from public.totehmization_handoffs where expires_at <= now();
  if (select count(*) from public.totehmization_handoffs where member_id=member) >= 10 then
    return jsonb_build_object('error','try_later');
  end if;
  insert into public.totehmization_handoffs(member_id,box_kind,box_ref)
  values (member,p_box_kind,p_box_ref) returning token into v_token;
  return jsonb_build_object('token',v_token);
end $$;

create function public.totehmization_redeem(p_token uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); handoff public.totehmization_handoffs;
begin
  if member is null then return jsonb_build_object('error','signin'); end if;
  delete from public.totehmization_handoffs where token=p_token and member_id=member and expires_at > now()
    returning * into handoff;
  if not found or public._totehmization_box(member,handoff.box_kind,handoff.box_ref) is null then
    return jsonb_build_object('error','handoff_unavailable');
  end if;
  return jsonb_build_object('kind',handoff.box_kind,'ref',handoff.box_ref);
end $$;

-- The Shelf remains the catalog. A separate verification opt-in limits the new collection to
-- five proven supports, and current stock/size/photo fields from the existing record still apply.
create function public.totehmization_supports()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'title',s.title,'image_url',s.image_url,
    'max_pieces',least(s.max_pieces,c.max_pieces),'claimed',s.claimed,'printful_variant_map',v.sizes)
    order by s.position,s.id),'[]')
  from public.totehm_cloth_support s join public.totehmization_support_checks c on c.support_id=s.id
  cross join lateral (select jsonb_object_agg(k,jsonb_build_object('sync_variant_id',a->'sync_variant_id',
    'availability','active')) as sizes from jsonb_each(coalesce(s.printful_variant_map,'{}')) vars(k,a)
    where a->>'availability'='active' and a->>'sync_variant_id'=(c.approved_sizes->>k)) v
  where s.active and least(s.max_pieces,c.max_pieces)>s.claimed
    and s.image_url=c.image_url and v.sizes is not null;
$$;

create function public.totehmization_verify_support(p_id uuid,p_evidence text default null)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); support public.totehm_cloth_support; sizes jsonb;
begin
  if not public._boutique_admin(member) then return jsonb_build_object('error','forbidden'); end if;
  perform pg_advisory_xact_lock(hashtext('totehmization-collection'));
  if p_evidence is null then
    delete from public.totehmization_support_checks where support_id=p_id;
    return jsonb_build_object('ok',true);
  end if;
  if length(btrim(p_evidence)) not between 8 and 500 then return jsonb_build_object('error','evidence_required'); end if;
  select * into support from public.totehm_cloth_support where id=p_id for update;
  select jsonb_object_agg(a.key,a.value->'sync_variant_id') into sizes
    from jsonb_each(coalesce(support.printful_variant_map,'{}')) a
    where a.value->>'availability'='active' and a.value->>'sync_variant_id' ~ '^[1-9][0-9]{0,14}$';
  if support.id is null or not support.active or support.image_url is null or support.image_url !~ '^https://'
    or support.max_pieces<=support.claimed or sizes is null then
    return jsonb_build_object('error','support_unavailable');
  end if;
  if not exists (select 1 from public.totehmization_support_checks where support_id=p_id)
     and (select count(*) from public.totehmization_support_checks) >= 5 then
    return jsonb_build_object('error','collection_full');
  end if;
  insert into public.totehmization_support_checks(support_id,checked_by,evidence,image_url,approved_sizes,max_pieces)
  values (p_id,member,btrim(p_evidence),support.image_url,sizes,support.max_pieces) on conflict(support_id) do update
    set checked_at=now(),checked_by=excluded.checked_by,evidence=excluded.evidence,image_url=excluded.image_url,
    approved_sizes=excluded.approved_sizes,max_pieces=excluded.max_pieces;
  return jsonb_build_object('ok',true);
end $$;

create function public.totehmization_verified_supports()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._boutique_admin(auth.uid()) then return jsonb_build_object('error','forbidden'); end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id',support_id,'at',checked_at,'evidence',evidence))
    from public.totehmization_support_checks),'[]');
end $$;

-- Existing public name check and the old draft lock are shared with the manual queue.
create or replace function public._cloth_name_free(p_name text, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select length(btrim(coalesce(p_name,''))) >= 2
    and not exists (select 1 from public.totehm_clothes c where lower(c.name)=lower(btrim(p_name))
      and not (c.status='draft' and p_user is not null and c.user_id=p_user))
    and not exists (select 1 from public.luxury_quotes q where q.name is not null
      and q.status in ('requested','quoted','paid') and lower(btrim(q.name))=lower(btrim(p_name)))
    and not exists (select 1 from public.totehmization_requests r where r.creation_name=lower(btrim(p_name))
      and r.status not in ('declined','cancelled'));
$$;

create function public.totehmization_submit(p_kind text,p_box_kind text,p_box_ref text,p_artist text,p_budget_cents bigint,
  p_creation_name text default null,p_support_id uuid default null,p_variant_id bigint default null,p_pick jsonb default '[]')
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); box jsonb; support jsonb; chosen_size text; name text; request_id uuid;
  artist text := btrim(p_artist);
  epoch_time timestamp := current_timestamp at time zone 'UTC';
begin
  if member is null then return jsonb_build_object('error','signin'); end if;
  perform public._paper_member_lock(member);
  if not public._paper_can_totehmize(member) then return jsonb_build_object('error','paper_required'); end if;
  if p_kind is null or p_kind not in ('artwork','streetwear') then return jsonb_build_object('error','bad_kind'); end if;
  if artist is null or length(artist) not between 2 and 200 then return jsonb_build_object('error','artist_required'); end if;
  if p_budget_cents is null or p_budget_cents < (case when p_kind='artwork' then 70000 else 30000 end) then
    return jsonb_build_object('error','budget_too_low');
  end if;
  if exists (select 1 from public.totehmization_requests where member_id=member
     and status not in ('declined','cancelled','delivered')) then return jsonb_build_object('error','active_request'); end if;
  box := public._totehmization_box(member,p_box_kind,p_box_ref,p_pick);
  if box is null then return jsonb_build_object('error','box_unavailable'); end if;
  if p_kind='streetwear' then
    if p_creation_name is null or btrim(p_creation_name) !~ '^[a-zA-Z0-9_-]{2,14}$' then
      return jsonb_build_object('error','bad_name');
    end if;
    name := greatest(extract(year from epoch_time)::int - 2026 - (extract(month from epoch_time)<6)::int,0)
      || '.' || lower(btrim(p_creation_name));
    perform pg_advisory_xact_lock(hashtext('totehm-cloth-name:' || name));
    if not public._cloth_name_free(name,null) then return jsonb_build_object('error','name_taken'); end if;
    -- This is a request, so no support is reserved or decremented. Recheck before quoting and settling the work.
    select s into support from jsonb_array_elements(public.totehmization_supports()) s where s->>'id'=p_support_id::text;
    select a.key into chosen_size from jsonb_each(coalesce(support->'printful_variant_map','{}')) a
      where a.value->>'sync_variant_id'=p_variant_id::text limit 1;
    if chosen_size is null then return jsonb_build_object('error','support_unavailable'); end if;
  else
    p_support_id := null; p_variant_id := null;
  end if;
  insert into public.totehmization_requests(member_id,kind,box_kind,box_ref,box_snapshot,artist,budget_cents,
    creation_name,support_id,support_title,variant_id,size)
  values (member,p_kind,p_box_kind,p_box_ref,box,artist,p_budget_cents,name,p_support_id,support->>'title',p_variant_id,chosen_size)
  returning id into request_id;
  insert into public.totehmization_decisions(request_id,actor_id,action) values(request_id,member,'submit');
  return jsonb_build_object('id',request_id,'status','requested');
end $$;

create function public._totehmization_unpaid(p_status text)
returns boolean language sql immutable set search_path = '' as $$
  select p_status in ('requested','qualified','accepted','alternative','artist_agreed','quoted','customer_accepted');
$$;

create function public._totehmization_effective(p_request public.totehmization_requests)
returns text language sql stable security definer set search_path = '' as $$
  select case when p_request.payment_review_at is not null then 'payment_review'
                   when public._totehmization_unpaid(p_request.status)
                   and not public._paper_can_totehmize(p_request.member_id) then 'suspended' else p_request.status end;
$$;

create function public._totehmization_paper_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.owner_id is not null and not public._paper_can_totehmize(old.owner_id) then
    update public.totehmization_requests set suspended_from=status,status='suspended',updated_at=now()
      where member_id=old.owner_id and public._totehmization_unpaid(status);
  end if;
  return null;
end $$;
create trigger totehmization_paper_change after update of owner_id, paper_state on public.art_editions
  for each row when (old.owner_id is distinct from new.owner_id or old.paper_state is distinct from new.paper_state) execute function public._totehmization_paper_change();

create function public._totehmization_view(r public.totehmization_requests)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id',r.id,'kind',r.kind,'status',public._totehmization_effective(r),
    'artist',r.artist,'budget_cents',r.budget_cents,'currency','eur','creation_name',r.creation_name,
    'support',r.support_title,'size',r.size,'box',r.box_snapshot,'proposal',r.proposal,'quote',r.quote,
    'artist_sharing_at',r.artist_sharing_at,'decode_consent_at',r.decode_consent_at,
    'decode_published_at',r.decode_published_at,'created_at',r.created_at,'paid_at',r.paid_at);
$$;

create function public.totehmization_mine()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public._totehmization_view(r) order by r.created_at desc),'[]')
  from (select * from public.totehmization_requests where member_id=auth.uid() order by created_at desc limit 25) r;
$$;

create function public.totehmization_queue()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._boutique_admin(auth.uid()) then return jsonb_build_object('error','forbidden'); end if;
  return coalesce((select jsonb_agg(public._totehmization_view(r) order by r.created_at desc)
      from (select * from public.totehmization_requests where status not in ('declined','cancelled')
        order by (status='delivered'), created_at desc limit 100) r),'[]');
end $$;

create function public._totehmization_quote(p_quote jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare item text; value text; items jsonb := '{}'; total bigint := 0; net bigint; commission bigint;
begin
  if jsonb_typeof(p_quote) is distinct from 'object' then return null; end if;
  foreach item in array array['artistic_cents','support_cents','delivery_cents','fees_cents','intermediary_cents','vat_cents'] loop
    value := p_quote->>item;
    -- Stripe's technical amount representation is eight digits in the minor unit.
    if value is null or value !~ '^[0-9]{1,8}$' then return null; end if;
    total := total + value::bigint;
    items := items || jsonb_build_object(item,value::bigint);
  end loop;
  if total < 50 or total > 99999999 or (items->>'artistic_cents')::bigint <= 0 then return null; end if;
  net := total - (items->>'vat_cents')::bigint;
  -- Draft calculation for review only. Checkout live stays off until the commission base and VAT are approved.
  commission := round((items->>'artistic_cents')::numeric * 0.30)::bigint;
  return items || jsonb_build_object('net_cents',net,'total_cents',total,'currency','eur',
    'commission_basis_cents',items->'artistic_cents','commission_cents',commission,'commission_rate',30,
    'terms',left(btrim(coalesce(p_quote->>'terms','')),4000));
end $$;

create function public.totehmization_action(p_id uuid,p_action text,p_details jsonb default '{}')
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare actor uuid := auth.uid(); member uuid; founder boolean; r public.totehmization_requests;
  new_status text; alternative jsonb; final_quote jsonb; proposed_artist text; proposed_budget bigint;
  note text := nullif(left(btrim(coalesce(p_details->>'note','')),2000),'');
begin
  if actor is null then return jsonb_build_object('error','signin'); end if;
  founder := public._boutique_admin(actor);
  select member_id into member from public.totehmization_requests where id=p_id and (member_id=actor or founder);
  if not found then return jsonb_build_object('error','not_found'); end if;
  perform public._paper_member_lock(member);
  select * into r from public.totehmization_requests where id=p_id for update;
  if public._totehmization_unpaid(r.status) and not public._paper_can_totehmize(member) then
    update public.totehmization_requests set suspended_from=r.status,status='suspended',updated_at=now() where id=r.id;
    r.suspended_from := r.status; r.status := 'suspended';
  end if;
  case p_action
    when 'qualify' then if founder and r.status='requested' then new_status := 'qualified'; end if;
    when 'accept' then if founder and r.status='qualified' then new_status := 'accepted'; end if;
    when 'decline' then
      if founder and (public._totehmization_unpaid(r.status) or r.status='suspended')
        and r.checkout_attempt is null then new_status := 'declined'; end if;
    when 'propose' then
      if founder and r.status in ('qualified','accepted') then
        proposed_artist := btrim(coalesce(p_details->>'artist',r.artist));
        if coalesce(p_details->>'budget_cents',r.budget_cents::text) !~ '^[0-9]{1,16}$' then
          return jsonb_build_object('error','budget_too_low');
        end if;
        proposed_budget := coalesce(p_details->>'budget_cents',r.budget_cents::text)::bigint;
        if length(proposed_artist) not between 2 and 200 or proposed_budget < (case when r.kind='artwork' then 70000 else 30000 end) then
          return jsonb_build_object('error','invalid_proposal');
        end if;
        alternative := jsonb_build_object('artist',proposed_artist,'budget_cents',proposed_budget,'note',note);
        new_status := 'alternative';
      end if;
    when 'accept_proposal' then
      if actor=member and r.status='alternative' then
        r.artist := r.proposal->>'artist'; r.budget_cents := (r.proposal->>'budget_cents')::bigint;
        r.artist_sharing_at := null;
        new_status := 'accepted';
      end if;
    when 'artist_agreement' then if founder and r.status='accepted' and note is not null then new_status := 'artist_agreed'; end if;
    when 'quote' then
      if founder and r.status in ('artist_agreed','quoted') then
        final_quote := public._totehmization_quote(p_details);
        if final_quote is null or length(final_quote->>'terms')<8
          or (final_quote->>'total_cents')::bigint < (case when r.kind='artwork' then 70000 else 30000 end) then return jsonb_build_object('error','invalid_quote'); end if;
        if r.kind='streetwear' and not exists (select 1 from jsonb_array_elements(public.totehmization_supports()) s
            cross join lateral jsonb_each(s->'printful_variant_map') v where s->>'id'=r.support_id::text
            and v.value->>'sync_variant_id'=r.variant_id::text) then return jsonb_build_object('error','support_unavailable'); end if;
        new_status := 'quoted';
      end if;
    when 'accept_quote' then if actor=member and r.status='quoted' and p_details->'quote'=r.quote then
        new_status := 'customer_accepted'; r.customer_accepted_at := now(); end if;
    when 'share_with_artist' then if actor=member and (public._totehmization_unpaid(r.status) or r.status='paid')
      then new_status:=r.status; r.artist_sharing_at:=now(); end if;
    when 'withdraw_artist_sharing' then if actor=member then new_status:=r.status; r.artist_sharing_at:=null; end if;
    when 'cancel' then if actor=member and (public._totehmization_unpaid(r.status) or r.status='suspended')
      and r.checkout_attempt is null then new_status := 'cancelled'; end if;
    when 'resume' then if actor=member and r.status='suspended' and public._paper_can_totehmize(member)
      and r.checkout_attempt is null then new_status:=r.suspended_from; r.suspended_from:=null; end if;
    when 'begin_work' then if founder and r.status='paid' then new_status := 'in_production'; end if;
    when 'deliver' then if founder and r.status='in_production' then new_status := 'delivered'; end if;
    when 'consent_decode' then if actor=member and r.status='delivered' and r.kind='streetwear' then
      new_status:=r.status; r.decode_consent_at:=now(); end if;
    when 'withdraw_decode_consent' then if actor=member and r.kind='streetwear' then
      new_status:=r.status; r.decode_consent_at:=null; r.decode_published_at:=null; end if;
    when 'publish_decode' then if founder and r.status='delivered' and r.kind='streetwear'
      and r.decode_consent_at is not null and r.stripe_livemode is true and r.payment_review_at is null then new_status:=r.status; r.decode_published_at:=now(); end if;
    when 'withdraw_decode' then if founder and r.kind='streetwear' and r.decode_published_at is not null then
      new_status:=r.status; r.decode_published_at:=null; end if;
    else return jsonb_build_object('error','invalid_action');
  end case;
  if new_status is null then return jsonb_build_object('error',case when r.status='suspended' then 'paper_required' else 'invalid_transition' end); end if;
  update public.totehmization_requests set status=new_status,suspended_from=r.suspended_from,artist=r.artist,budget_cents=r.budget_cents,
    proposal=coalesce(alternative,r.proposal),quote=coalesce(final_quote,r.quote),customer_accepted_at=r.customer_accepted_at,
    artist_sharing_at=r.artist_sharing_at,decode_consent_at=r.decode_consent_at,
    decode_published_at=r.decode_published_at,updated_at=now() where id=r.id returning * into r;
  insert into public.totehmization_decisions(request_id,actor_id,action,note) values(r.id,actor,p_action,note);
  return public._totehmization_view(r);
end $$;

revoke all on function public._totehmization_box(uuid,text,text,jsonb), public._totehmization_unpaid(text),
  public._totehmization_effective(public.totehmization_requests),public._totehmization_paper_change(),
  public._totehmization_view(public.totehmization_requests),public._totehmization_quote(jsonb)
  from public, anon, authenticated;
revoke all on function public.totehmization_handoff(text,text),public.totehmization_redeem(uuid),
  public.totehmization_verify_support(uuid,text),public.totehmization_verified_supports(),
  public.totehmization_submit(text,text,text,text,bigint,text,uuid,bigint,jsonb),public.totehmization_mine(),
  public.totehmization_queue(),public.totehmization_action(uuid,text,jsonb) from public,anon;
grant execute on function public.totehmization_handoff(text,text),public.totehmization_redeem(uuid),
  public.totehmization_verify_support(uuid,text),public.totehmization_verified_supports(),
  public.totehmization_submit(text,text,text,text,bigint,text,uuid,bigint,jsonb),public.totehmization_mine(),
  public.totehmization_queue(),public.totehmization_action(uuid,text,jsonb) to authenticated;
revoke all on function public.totehmization_supports() from public;
grant execute on function public.totehmization_supports() to anon,authenticated;

-- Stripe checkout is an attempt against an already accepted immutable quote. Keep all
-- attempt/settlement RPCs service-only and serialize them with the Paper ownership authority.
create function public.totehmization_checkout_begin(p_member uuid,p_request uuid,p_live boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r public.totehmization_requests;
begin
  perform public._paper_member_lock(p_member);
  select * into r from public.totehmization_requests where id=p_request and member_id=p_member for update;
  if not found then return jsonb_build_object('error','not_found'); end if;
  if r.status not in ('customer_accepted','suspended') or not public._paper_can_totehmize(p_member) then
    return jsonb_build_object('error','request_not_payable');
  end if;
  if r.status='suspended' then return jsonb_build_object('error','paper_required'); end if;
  if r.kind='streetwear' and r.checkout_attempt is null and not exists (
    select 1 from jsonb_array_elements(public.totehmization_supports()) s
    cross join lateral jsonb_each(s->'printful_variant_map') v where s->>'id'=r.support_id::text
      and v.value->>'sync_variant_id'=r.variant_id::text) then return jsonb_build_object('error','support_unavailable'); end if;
  if r.checkout_attempt is not null and r.stripe_livemode is distinct from p_live then
    return jsonb_build_object('error','mode_mismatch');
  end if;
  if r.checkout_attempt is null or (r.stripe_session is null and r.checkout_started_at<now()-interval '36 minutes') then
    update public.totehmization_requests set checkout_attempt=gen_random_uuid(),checkout_started_at=now(),
      stripe_livemode=p_live,updated_at=now() where id=r.id returning * into r;
  end if;
  return jsonb_build_object('attempt',r.checkout_attempt,'session',r.stripe_session,
    'expires_at',floor(extract(epoch from r.checkout_started_at+interval '36 minutes'))::bigint,
    'amount',r.quote->'total_cents','currency','eur','kind',r.kind);
end $$;

create function public.totehmization_checkout_bind(p_member uuid,p_request uuid,p_attempt uuid,p_session text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  perform public._paper_member_lock(p_member);
  update public.totehmization_requests set stripe_session=p_session,updated_at=now()
    where id=p_request and member_id=p_member and checkout_attempt=p_attempt and (stripe_session is null or stripe_session=p_session);
  return found;
end $$;

create function public.totehmization_checkout_expire(p_request uuid,p_session text,p_live boolean)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare member uuid;
begin
  select member_id into member from public.totehmization_requests where id=p_request and stripe_session=p_session;
  if not found then return false; end if;
  perform public._paper_member_lock(member);
  update public.totehmization_requests set checkout_attempt=null,checkout_started_at=null,stripe_session=null,
    stripe_livemode=null,updated_at=now() where id=p_request and stripe_session=p_session and stripe_livemode=p_live
    and status in ('suspended','customer_accepted') and paid_at is null;
  return found;
end $$;

create function public.totehmization_payment_settle(p_request uuid,p_session text,p_intent text,p_amount bigint,p_currency text,p_live boolean,p_clear boolean default true)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid; r public.totehmization_requests; next_status text;
begin
  select member_id into member from public.totehmization_requests where id=p_request;
  if not found then return jsonb_build_object('error','not_found'); end if;
  perform public._paper_member_lock(member);
  select * into r from public.totehmization_requests where id=p_request for update;
  if r.stripe_session is distinct from p_session or p_session is null
     or r.stripe_livemode is distinct from p_live or p_live is null
     or nullif(p_intent,'') is null or p_currency is distinct from 'eur'
     or p_amount is distinct from (r.quote->>'total_cents')::bigint then
    return jsonb_build_object('error','payment_mismatch');
  end if;
  if r.paid_at is not null then
    if r.stripe_payment_intent=p_intent then return jsonb_build_object('status',r.status,'replayed',true); end if;
    return jsonb_build_object('error','payment_mismatch');
  end if;
  if r.status not in ('customer_accepted','suspended') then return jsonb_build_object('error','request_not_payable'); end if;
  next_status := 'payment_review';
  if p_clear and r.status='customer_accepted' and public._paper_can_totehmize(member) then
    if r.kind='artwork' or not p_live then
      next_status := 'paid';
    else
      update public.totehm_cloth_support s set claimed=claimed+1
      where s.id=r.support_id and s.active and s.max_pieces>s.claimed
        and exists (select 1 from public.totehmization_support_checks c where c.support_id=s.id
          and c.max_pieces>s.claimed and c.image_url=s.image_url and c.approved_sizes->>r.size=r.variant_id::text)
        and exists (select 1 from jsonb_each(coalesce(s.printful_variant_map,'{}')) vars where vars.key=r.size
          and vars.value->>'availability'='active' and vars.value->>'sync_variant_id'=r.variant_id::text);
      if found then next_status := 'paid'; end if;
    end if;
  end if;
  update public.totehmization_requests set status=next_status,stripe_payment_intent=p_intent,paid_at=now(),updated_at=now() where id=r.id;
  insert into public.totehmization_decisions(request_id,action) values(r.id,next_status);
  return jsonb_build_object('status',next_status);
end $$;

create function public.totehmization_payment_review(p_intent text,p_live boolean,p_reason text,p_event_id text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare r public.totehmization_requests;
begin
  if p_reason not in ('charge.refunded','charge.dispute.created') then return false; end if;
  select * into r from public.totehmization_requests where stripe_payment_intent=p_intent and stripe_livemode=p_live for update;
  if not found then return false; end if;
  if not exists (select 1 from public.totehmization_decisions where request_id=r.id and action=p_reason and note=p_event_id) then
    insert into public.totehmization_decisions(request_id,action,note) values(r.id,p_reason,p_event_id);
    update public.totehmization_requests set status=case when r.status='delivered' then r.status else 'payment_review' end,
      payment_review_at=now(),decode_published_at=null,updated_at=now() where id=r.id;
  end if;
  return true;
end $$;

revoke all on function public.totehmization_checkout_begin(uuid,uuid,boolean),public.totehmization_checkout_bind(uuid,uuid,uuid,text),
  public.totehmization_checkout_expire(uuid,text,boolean),public.totehmization_payment_settle(uuid,text,text,bigint,text,boolean,boolean),
  public.totehmization_payment_review(text,boolean,text,text) from public,anon,authenticated;
grant execute on function public.totehmization_checkout_begin(uuid,uuid,boolean),public.totehmization_checkout_bind(uuid,uuid,uuid,text),
  public.totehmization_checkout_expire(uuid,text,boolean),public.totehmization_payment_settle(uuid,text,text,bigint,text,boolean,boolean),
  public.totehmization_payment_review(text,boolean,text,text) to service_role;

-- Keep the existing Decode API and historical rendering untouched. A delivered manual
-- Streetwear signature is visible only after separate member consent and founder publication.
create function public.totehmization_decode(p_name text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('found',true,'manual',true,'name',r.creation_name,'level','public',
    'line','streetwear','garment',r.support_title,'stage','shipped','art',false,'public',true,
    'view',case r.box_kind when 'story' then 'stories' when 'repulsion' then 'repulsions' else r.box_kind||'s' end,
    'text',r.box_snapshot->>'text','is',r.box_snapshot->'is','created_at',r.created_at::date)
  from public.totehmization_requests r
  where r.status='delivered' and r.stripe_livemode is true and r.decode_consent_at is not null and r.decode_published_at is not null
    and (r.creation_name=lower(btrim(p_name)) or (p_name !~ '^\d+\.' and split_part(r.creation_name,'.',2)=lower(btrim(p_name))))
  order by r.decode_published_at desc limit 1),jsonb_build_object('found',false));
$$;
revoke all on function public.totehmization_decode(text) from public;
grant execute on function public.totehmization_decode(text) to anon,authenticated;
