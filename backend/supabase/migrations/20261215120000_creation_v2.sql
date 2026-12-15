-- V2. Existing requests keep their snapshots, permissions and checkout history.
create function public.totehmization_minimum(kind text) returns bigint
language sql immutable set search_path='' as $$
 select case kind when 'streetwear' then 30000 when 'luxury' then 70000 when 'artwork' then 70000 end::bigint;
$$;
alter table public.totehmization_requests
 drop constraint totehmization_requests_kind_check,
 add check(kind in ('streetwear','luxury','artwork')),
 add column paper_id uuid references public.art_editions(id),
 add column member_name text,
 add column brief jsonb not null default '{}',
 add column studio jsonb not null default '{}',
 add column fulfillment text,
 add column public_id uuid not null default gen_random_uuid() unique,
 add column attribution_at timestamptz,
 add column mini_consent_at timestamptz,
 add constraint creation_v2_budget_check
   check(paper_id is null or budget_cents >= public.totehmization_minimum(kind));

-- Original uploads are never served by Decode. Only reviewed derivatives can be released.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 select b,b,false,12582912,array['image/jpeg','image/png','image/webp']
 from unnest(array['creation-originals','creation-gallery']) b;
create policy creation_insert on storage.objects for insert to authenticated
 with check(bucket_id='creation-originals' and split_part(name,'/',1)=auth.uid()::text
   and name ~ '^[0-9a-f-]+/(reference|support)/[0-9a-f-]{36}[.](jpg|png|webp)$');
create policy creation_read on storage.objects for select to authenticated
 using(bucket_id='creation-originals' and split_part(name,'/',1)=auth.uid()::text);

create table public.creation_dopes(
 request_id uuid references public.totehmization_requests(id), member_id uuid,
 primary key(request_id,member_id));
comment on table public.creation_dopes is '[BOUTIQUE] Votes on published artistic requests.';
alter table public.creation_dopes enable row level security;
revoke all on public.creation_dopes from public,anon,authenticated;

-- V1 intake is retired, leaving the old orders readable.
revoke execute on function public.totehmization_submit(text,text,text,text,bigint,text,uuid,bigint,jsonb) from authenticated,anon,public;
create or replace function public.totehmization_submit_v2(p_kind text,p_box_kind text,p_box_ref text,p_artist text,p_budget_cents bigint,
  p_creation_name text default null,p_support_id uuid default null,p_variant_id bigint default null,p_pick jsonb default '[]',p_brief jsonb default '{}')
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); box jsonb; support jsonb; chosen_size text; name text; request_id uuid;
  role_key text; media jsonb; details jsonb; edition uuid;
  artist text := btrim(p_artist);
  epoch_time timestamp := current_timestamp at time zone 'UTC';
begin
  if member is null then return jsonb_build_object('error','signin'); end if;
  perform public._paper_member_lock(member);
  if not public._paper_can_totehmize(member) then return jsonb_build_object('error','paper_required'); end if;
  if p_kind is null or p_kind not in ('artwork','streetwear','luxury') then return jsonb_build_object('error','bad_kind'); end if;
  if artist is null or length(artist) not between 2 and 200 then return jsonb_build_object('error','artist_required'); end if;
  if p_budget_cents is null or p_budget_cents < public.totehmization_minimum(p_kind) then
    return jsonb_build_object('error','budget_too_low');
  end if;
  if exists (select 1 from public.totehmization_requests where member_id=member
     and status not in ('declined','cancelled','delivered')) then return jsonb_build_object('error','active_request'); end if;
  box := public._totehmization_box(member,p_box_kind,p_box_ref,p_pick);
  if box is null then return jsonb_build_object('error','box_unavailable'); end if;
  edition := (public._paper_status(member)->>'edition_id')::uuid;
  if edition is null then return jsonb_build_object('error','paper_required'); end if;
  if jsonb_typeof(p_brief) is distinct from 'object' or length(p_brief::text)>16000
     or (p_kind<>'artwork' and nullif(btrim(p_brief->>'title'),'') is null)
     or (nullif(p_brief->>'url','') is not null and p_brief->>'url' !~ '^https?://') then
    return jsonb_build_object('error','invalid_brief'); end if;
  select coalesce(jsonb_object_agg(k,btrim(v#>>'{}')),'{}') into details from jsonb_each(p_brief) e(k,v)
    where k in ('title','url','brand','model','gallery','preferences','format','dimensions','technique','medium','brief','category')
    and jsonb_typeof(v)='string';
  if p_kind<>'artwork' then
    if nullif(details->>'title','') is null then
      return jsonb_build_object('error','invalid_brief'); end if;
    foreach role_key in array array['reference','support'] loop
      exit when role_key='support' and p_kind='streetwear';
      media:=p_brief->role_key;
      if not exists(select 1 from storage.objects o where bucket_id='creation-originals'
        and o.name=media->>'path' and o.name like member::text||'/'||role_key||'/%'
        and o.metadata->>'mimetype' in ('image/jpeg','image/png','image/webp')
        and (o.metadata->>'size')::bigint between 1 and 12582912
        and (media->>'width') ~ '^[1-9][0-9]{0,5}$' and (media->>'height') ~ '^[1-9][0-9]{0,5}$') then
          return jsonb_build_object('error','invalid_media'); end if;
      details:=details||jsonb_build_object(role_key,jsonb_build_object('path',media->>'path','width',media->>'width',
        'height',media->>'height','format',split_part(media->>'path','.',2)));
    end loop;
    details:=details||jsonb_build_object('reference_artist',artist);
  end if;
  box:=box||jsonb_build_object('color',case p_box_kind when 'habit' then '#333366' when 'repulsion' then '#743169'
     when 'story' then '#743169' else '#36498c' end,'shots',coalesce((select jsonb_agg(x) from
     (select x from jsonb_array_elements(public._box_shots(member,p_box_kind,p_box_ref)) x
      where p_brief->'shots' @> jsonb_build_array(x->>'id') limit 24) allowed),'[]'));
    if p_creation_name is null or btrim(p_creation_name) !~ '^[a-zA-Z0-9_-]{2,14}$' then
      return jsonb_build_object('error','bad_name');
    end if;
    name := greatest(extract(year from epoch_time)::int - 2026 - (extract(month from epoch_time)<6)::int,0)
      || '.' || lower(btrim(p_creation_name));
    perform pg_advisory_xact_lock(hashtext('totehm-cloth-name:' || name));
    if not public._cloth_name_free(name,null) then return jsonb_build_object('error','name_taken'); end if;
  if p_kind='streetwear' then
    -- This is a request, so no support is reserved or decremented. Recheck before quoting and settling the work.
    select s into support from jsonb_array_elements(public.totehmization_supports()) s where s->>'id'=p_support_id::text;
    select a.key into chosen_size from jsonb_each(coalesce(support->'printful_variant_map','{}')) a
      where a.value->>'sync_variant_id'=p_variant_id::text limit 1;
    if chosen_size is null then return jsonb_build_object('error','support_unavailable'); end if;
    details:=details||jsonb_build_object('support_photo',support->>'image_url');
  else
    p_support_id := null; p_variant_id := null;
  end if;
  insert into public.totehmization_requests(paper_id,member_name,brief,member_id,kind,box_kind,box_ref,box_snapshot,artist,budget_cents,
    creation_name,support_id,support_title,variant_id,size)
  values (edition,(select pseudo from public.profiles where id=member),details,member,p_kind,p_box_kind,p_box_ref,box,artist,p_budget_cents,name,p_support_id,support->>'title',p_variant_id,chosen_size)
  returning id into request_id;
  insert into public.totehmization_decisions(request_id,actor_id,action) values(request_id,member,'submit');
  return jsonb_build_object('id',request_id,'status','requested');
end $$;

revoke all on function public.totehmization_submit_v2(text,text,text,text,bigint,text,uuid,bigint,jsonb,jsonb) from public,anon;
grant execute on function public.totehmization_submit_v2(text,text,text,text,bigint,text,uuid,bigint,jsonb,jsonb) to authenticated;

create or replace function public._totehmization_view(r public.totehmization_requests)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id',r.id,'kind',r.kind,'status',public._totehmization_effective(r),
    'artist',r.artist,'budget_cents',r.budget_cents,'currency','eur','creation_name',r.creation_name,
    'public_id',r.public_id,'brief',r.brief,'fulfillment',r.fulfillment,'member_name',r.member_name,
    'attribution_at',r.attribution_at,'mini_consent_at',r.mini_consent_at,'support',r.support_title,'size',r.size,'box',r.box_snapshot,'proposal',r.proposal,'quote',r.quote,
    'artist_sharing_at',r.artist_sharing_at,'decode_consent_at',r.decode_consent_at,
    'decode_published_at',r.decode_published_at,'created_at',r.created_at,'paid_at',r.paid_at);
$$;

create or replace function public.totehmization_action(p_id uuid,p_action text,p_details jsonb default '{}')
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
        if length(proposed_artist) not between 2 and 200 or proposed_budget < public.totehmization_minimum(r.kind) then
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
          or (final_quote->>'total_cents')::bigint < public.totehmization_minimum(r.kind) then return jsonb_build_object('error','invalid_quote'); end if;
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
    when 'arrange_collection' then if founder and r.kind='luxury' and r.status='paid' and r.fulfillment is null and note is not null then
      new_status:=r.status; r.fulfillment:='collection_arranged'; end if;
    when 'receive_piece' then if founder and r.status='paid' and r.fulfillment='collection_arranged' then
      new_status:=r.status; r.fulfillment:='received'; end if;
    when 'complete' then if founder and r.status='in_production' and r.fulfillment='creating' and note is not null then
      new_status:=r.status; r.fulfillment:='completed'; end if;
    when 'return_piece' then if founder and r.kind='luxury' and r.status='in_production' and r.fulfillment='completed' and note is not null then
      new_status:=r.status; r.fulfillment:='returning'; end if;
    when 'begin_work' then if founder and r.status='paid' and (r.kind<>'luxury' or r.fulfillment='received') then
      new_status := 'in_production'; r.fulfillment:='creating'; end if;
    when 'deliver' then if founder and r.status='in_production' and (r.paper_id is null or
      r.fulfillment=case when r.kind='luxury' then 'returning' else 'completed' end) then
      new_status := 'delivered'; r.fulfillment:='delivered'; end if;
    when 'credit_member','share_minis' then if actor=member and r.status='delivered' and r.decode_consent_at is not null then
      new_status:=r.status;
      if p_action='credit_member' then r.attribution_at:=now(); else r.mini_consent_at:=now(); end if;
    end if;
    when 'consent_decode' then if actor=member and r.status='delivered' and r.creation_name is not null then
      new_status:=r.status; r.decode_consent_at:=now(); end if;
    when 'withdraw_decode_consent' then if actor=member and r.creation_name is not null then
      new_status:=r.status; r.decode_consent_at:=null; r.attribution_at:=null; r.mini_consent_at:=null; r.decode_published_at:=null; end if;
    when 'publish_decode' then if founder and r.status='delivered' and r.creation_name is not null
      and r.decode_consent_at is not null and r.stripe_livemode is true and r.payment_review_at is null then new_status:=r.status; r.decode_published_at:=now(); end if;
    when 'withdraw_decode' then if founder and r.creation_name is not null and r.decode_published_at is not null then
      new_status:=r.status; r.decode_published_at:=null; end if;
    else return jsonb_build_object('error','invalid_action');
  end case;
  if new_status is null then return jsonb_build_object('error',case when r.status='suspended' then 'paper_required' else 'invalid_transition' end); end if;
  update public.totehmization_requests set status=new_status,fulfillment=r.fulfillment,attribution_at=r.attribution_at,
    mini_consent_at=r.mini_consent_at,suspended_from=r.suspended_from,artist=r.artist,budget_cents=r.budget_cents,
    proposal=coalesce(alternative,r.proposal),quote=coalesce(final_quote,r.quote),customer_accepted_at=r.customer_accepted_at,
    artist_sharing_at=r.artist_sharing_at,decode_consent_at=r.decode_consent_at,
    decode_published_at=r.decode_published_at,updated_at=now() where id=r.id returning * into r;
  insert into public.totehmization_decisions(request_id,actor_id,action,note) values(r.id,actor,p_action,note);
  return public._totehmization_view(r);
end $$;

create or replace function public.totehmization_payment_settle(p_request uuid,p_session text,p_intent text,p_amount bigint,p_currency text,p_live boolean,p_clear boolean default true)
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
    if r.kind<>'streetwear' or not p_live then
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
