-- totehm.space brings its eight steps back: Simple asks little, Detailed lets the member say it all. One door for both,
-- `totehmization_submit_v3`, same signature: the page that is live keeps working. An answer is optional unless the work needs it.
-- The deposit, its refund and the quote do not change. Goes live with the pages.

-- A name written on a request that was never paid stays free for the member who wrote it: the new request replaces the old one.
create or replace function public._cloth_name_free(p_name text, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select length(btrim(coalesce(p_name,''))) >= 2
    and not exists (select 1 from public.totehm_clothes c where lower(c.name)=lower(btrim(p_name))
      and not (c.status='draft' and p_user is not null and c.user_id=p_user))
    and not exists (select 1 from public.luxury_quotes q where q.name is not null
      and q.status in ('requested','quoted','paid') and lower(btrim(q.name))=lower(btrim(p_name)))
    and not exists (select 1 from public.totehmization_requests r where r.creation_name=lower(btrim(p_name))
      and r.status not in ('declined','cancelled')
      and not (r.status='deposit' and r.deposit_paid_at is null and p_user is not null and r.member_id=p_user));
$$;

create or replace function public.totehmization_submit_v3(p_kind text,p_box_kind text,p_box_ref text,p_budget_cents bigint,p_brief jsonb default '{}')
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); box jsonb; edition uuid; request_id uuid; deposit bigint; name text; media jsonb; role_key text;
  details jsonb; wanted text; choice text; asked text;
  epoch_time timestamp := now() at time zone 'UTC';
begin
  if member is null then return jsonb_build_object('error','signin'); end if;
  perform public._paper_member_lock(member);
  if not public._paper_can_totehmize(member) then return jsonb_build_object('error','paper_required'); end if;
  if p_kind is null or p_kind not in ('artwork','luxury') then return jsonb_build_object('error','bad_kind'); end if;
  if p_budget_cents is null or p_budget_cents < public.totehmization_minimum(p_kind) or p_budget_cents > 100000000 then
    return jsonb_build_object('error','budget_too_low');
  end if;
  if p_box_kind is null or p_box_kind not in ('story','vision') then return jsonb_build_object('error','box_unavailable'); end if;
  if jsonb_typeof(p_brief) is distinct from 'object' or length(p_brief::text)>16000 then return jsonb_build_object('error','invalid_brief'); end if;
  box := public._totehmization_box(member,p_box_kind,p_box_ref,p_brief->'pick');
  if box is null then return jsonb_build_object('error','box_unavailable'); end if;
  edition := (public._paper_status(member)->>'edition_id')::uuid;
  if edition is null then return jsonb_build_object('error','paper_required'); end if;

  -- What the member said, and only what this kind of work can use.
  select coalesce(jsonb_object_agg(k,btrim(v#>>'{}')),'{}') into details from jsonb_each(p_brief) e(k,v)
    where jsonb_typeof(v)='string' and btrim(v#>>'{}')<>'' and (k in ('artist','gallery','city','country','artist_choice')
      or p_kind='luxury' and k in ('brand','item','preferences') or p_kind='artwork' and k in ('format','dimensions','technique','medium','way','brief'));
  if exists (select from jsonb_each_text(details) d(k,v) where length(v) > case when k in ('brief','preferences') then 1800 else 200 end)
     or details->>'brand' not in ('Hermès','Louis Vuitton','Gucci') or length(details->>'item')<2
     or details->>'format' not in ('Small painting','Medium painting','Large painting','Sculpture','Fine-art photography','Drawing or work on paper','Street-art mural')
     or details->>'way' not in ('Created for me','Found for me') then
    return jsonb_build_object('error','invalid_brief');
  end if;
  wanted := case when length(details->>'artist')>1 then details->>'artist' end;
  choice := coalesce(details->>'artist_choice',case when wanted is null then 'studio' else 'known' end);
  if choice not in ('known','local','studio') then return jsonb_build_object('error','invalid_brief'); end if;
  if choice='known' and wanted is null then return jsonb_build_object('error','artist_required'); end if;
  if choice<>'known' then wanted := null; details := details-'gallery'; end if;
  -- The city is where the call goes: kept whoever chooses the artist, required when an artist is looked for there.
  if coalesce(length(details->>'city'),0) not between 2 and 120 or coalesce(length(details->>'country'),0) not between 2 and 120 then
    if choice='local' then return jsonb_build_object('error','locality_required'); end if;
    details := details-array['city','country'];
  end if;
  details := details-'artist'||jsonb_build_object('artist_choice',choice);
  -- The member lets the galleries, or the tattoo studios, of that city read this request once its deposit is in.
  if p_brief->'call'='true'::jsonb and choice<>'known' and details ? 'city' then details := details||'{"call":true}'; end if;

  -- `support` is the piece to paint, or the memory behind an artwork. `reference` is a style the member loves.
  foreach role_key in array array['support','reference'] loop
    if not (p_brief ? role_key) and not (p_kind='luxury' and role_key='support') then continue; end if;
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
  asked := nullif(btrim(coalesce(p_brief->>'name','')),'');
  if asked !~ '^[a-zA-Z0-9_-]{2,14}$' then return jsonb_build_object('error','bad_name'); end if;

  -- A request whose deposit never came gives way to the new one. Paid late, its deposit is refundable.
  if exists (select 1 from public.totehmization_requests where member_id=member
     and status not in ('deposit','declined','cancelled','delivered')) then return jsonb_build_object('error','active_request'); end if;
  with gone as (update public.totehmization_requests set status='cancelled',updated_at=now()
    where member_id=member and status='deposit' and deposit_paid_at is null returning id)
  insert into public.totehmization_decisions(request_id,actor_id,action) select id,member,'cancel' from gone;
  if exists (select 1 from public.totehmization_requests where member_id=member
     and status not in ('declined','cancelled','delivered')) then return jsonb_build_object('error','active_request'); end if;

  if asked is null then name := public._totehmize_name(box->>'text');
  else
    name := greatest(extract(year from epoch_time)::int-2026-(extract(month from epoch_time)<6)::int,0)||'.'||lower(asked);
    perform pg_advisory_xact_lock(hashtext('totehm-cloth-name:'||name));
    if not public._cloth_name_free(name,null) then return jsonb_build_object('error','name_taken'); end if;
  end if;
  deposit := ceil(p_budget_cents/10.0);
  insert into public.totehmization_requests(paper_id,member_name,brief,member_id,kind,box_kind,box_ref,box_snapshot,artist,budget_cents,
    creation_name,minimum_budget_cents,deposit_cents,status)
  values (edition,(select pseudo from public.profiles where id=member),details,member,p_kind,p_box_kind,p_box_ref,
    box||jsonb_build_object('color',case p_box_kind when 'story' then '#743169' else '#36498c' end,
      'shots',coalesce((select jsonb_agg(x) from (select x from jsonb_array_elements(public._box_shots(member,p_box_kind,p_box_ref)) x
        where p_brief->'shots' @> jsonb_build_array(x->>'id') limit 24) allowed),'[]')),
    wanted,p_budget_cents,name,public.totehmization_minimum(p_kind),deposit,'deposit')
  returning id into request_id;
  return jsonb_build_object('id',request_id,'status','deposit','name',name,'deposit_cents',deposit);
end $$;
