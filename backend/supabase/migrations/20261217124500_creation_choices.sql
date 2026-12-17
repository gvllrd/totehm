-- Preserve V2 membership, pricing, stock and human review. No checkout or external dispatch.
create or replace function public.totehmization_submit_v2(p_kind text,p_box_kind text,p_box_ref text,p_artist text,p_budget_cents bigint,
  p_creation_name text default null,p_support_id uuid default null,p_variant_id bigint default null,p_pick jsonb default '[]',p_brief jsonb default '{}')
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); box jsonb; support jsonb; chosen_size text; name text; request_id uuid;
  role_key text; media jsonb; details jsonb; edition uuid;
  artist text := nullif(btrim(p_artist),'');
  artist_choice text; style_name text;
  minimum bigint;
  epoch_time timestamp := current_timestamp at time zone 'UTC';
begin
  if member is null then return jsonb_build_object('error','signin'); end if;
  perform public._paper_member_lock(member);
  if not public._paper_can_totehmize(member) then return jsonb_build_object('error','paper_required'); end if;
  if p_kind is null or p_kind not in ('artwork','streetwear','luxury') then return jsonb_build_object('error','bad_kind'); end if;
  minimum := public.totehmization_minimum(p_kind);
  if p_budget_cents is null or p_budget_cents < minimum then
    return jsonb_build_object('error','budget_too_low');
  end if;
  if exists (select 1 from public.totehmization_requests where member_id=member
     and status not in ('declined','cancelled','delivered')) then return jsonb_build_object('error','active_request'); end if;
  box := public._totehmization_box(member,p_box_kind,p_box_ref,p_pick);
  if box is null then return jsonb_build_object('error','box_unavailable'); end if;
  edition := (public._paper_status(member)->>'edition_id')::uuid;
  if edition is null then return jsonb_build_object('error','paper_required'); end if;
  if jsonb_typeof(p_brief) is distinct from 'object' or length(p_brief::text)>16000 then
    return jsonb_build_object('error','invalid_brief');
  end if;
  select coalesce(jsonb_object_agg(k,btrim(v#>>'{}')),'{}') into details from jsonb_each(p_brief) e(k,v)
    where k in ('title','url','reference_artist','brand','item','gallery','city','country',
      'preferences','format','dimensions','technique','medium','brief','artist_choice')
      and jsonb_typeof(v)='string';
  artist_choice := coalesce(details->>'artist_choice','known');
  if artist_choice not in ('known','local','studio') or (p_kind='artwork' and artist_choice='studio') then
    return jsonb_build_object('error','invalid_brief');
  end if;
  details := details||jsonb_build_object('artist_choice',artist_choice);
  if artist_choice<>'known' then
    artist := null;
    details := details - 'gallery';
  elsif artist is null or length(artist) not between 2 and 200 then
    return jsonb_build_object('error','artist_required');
  end if;
  if artist_choice='local' then
    if coalesce(length(details->>'city'),0) not between 2 and 120
       or coalesce(length(details->>'country'),0) not between 2 and 120 then
      return jsonb_build_object('error','locality_required');
    end if;
  else
    details := details - array['city','country'];
  end if;
  if exists(select from jsonb_each_text(details) d(k,v) where length(v) >
    case when k in ('brief','preferences') then 1800 when k='url' then 2000 else 200 end) then
    return jsonb_build_object('error','invalid_brief');
  end if;

  if p_kind='streetwear' then
    if (nullif(details->>'url','') is not null and details->>'url' !~* '^https?://[^[:space:]]+$') then
      return jsonb_build_object('error','invalid_brief');
    end if;
    -- The December 16 client sends a titled original instead of a style.
    if p_brief ? 'style_id' or artist_choice='studio' or nullif(details->>'title','') is null or not (p_brief ? 'reference') then
      select s.name into style_name from (
        select a.id,a.name,a.remaining_capacity from public.artistic_styles a
        where active and status='active' and scope in ('streetwear','both') order by position,id limit 3
      ) s where s.id::text=p_brief->>'style_id' and coalesce(s.remaining_capacity,1)>0;
      if style_name is null then return jsonb_build_object('error','style_unavailable'); end if;
      details:=details||jsonb_build_object('style_id',p_brief->>'style_id','style_name',style_name);
    end if;
    details:=details-array['brand','item','format','dimensions','technique','medium','brief'];
  elsif p_kind='luxury' then
    if coalesce(details->>'brand','') not in ('Hermès','Louis Vuitton','Gucci')
        or coalesce(length(details->>'item'),0)<2 then
      return jsonb_build_object('error','invalid_brief');
    end if;
    details:=details-array['url','format','dimensions','technique','medium','brief'];
  else
    if coalesce(details->>'format','') not in ('Small painting','Medium painting','Large painting',
       'Sculpture','Fine-art photography','Drawing or work on paper','Street-art mural') then
      return jsonb_build_object('error','invalid_brief');
    end if;
    details:=details-array['brand','item','title','reference_artist','url','preferences'];
  end if;
  -- Keep the same two private paths and operator policies for all three offers.
  foreach role_key in array array['support','reference'] loop
      if p_kind='streetwear' and role_key='support' then continue; end if;
      if not (p_brief ? role_key) and not (p_kind='luxury' and role_key='support') then continue; end if;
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
    creation_name,support_id,support_title,variant_id,size,minimum_budget_cents)
  values (edition,(select pseudo from public.profiles where id=member),details,member,p_kind,p_box_kind,p_box_ref,box,artist,p_budget_cents,name,p_support_id,support->>'title',p_variant_id,chosen_size,minimum)
  returning id into request_id;
  insert into public.totehmization_decisions(request_id,actor_id,action) values(request_id,member,'submit');
  return jsonb_build_object('id',request_id,'status','requested');
end $$;

revoke all on function public.totehmization_submit_v2(text,text,text,text,bigint,text,uuid,bigint,jsonb,jsonb) from public,anon;
grant execute on function public.totehmization_submit_v2(text,text,text,text,bigint,text,uuid,bigint,jsonb,jsonb) to authenticated;
