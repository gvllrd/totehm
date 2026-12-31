-- A box a creator opens to me carries its music: the sounds of the intentions I can read in that TOTEHM, and nothing about the others.
-- A voice says its length ("Voice · 0:42"); the name of any other file stays with its owner.
create or replace function public.member_media(p_pseudo text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_me uuid := auth.uid(); v_uid uuid;
begin
  if v_me is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  select p.id into v_uid from public.profiles p
   where lower(p.pseudo) = lower(btrim(coalesce(p_pseudo, ''))) limit 1;
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'nobody'); end if;
  return jsonb_build_object('ok', true,
    'items', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', m.id, 'kind', m.kind, 'ref', m.ref, 'path', m.path,
                         'mime', m.mime, 'created_at', m.created_at,
                         'name', case when m.mime like 'audio/%' and m.name ~ '^Voice · [0-9]{1,2}:[0-5][0-9]$' then m.name end))
                       order by m.created_at desc)
        from (select * from public.element_media x
               where x.user_id = v_uid and x.removed_at is null
                 and public._element_ok(x.user_id, x.kind, x.ref)
                 and (v_uid = v_me or public._box_shared(x.user_id,
                        public._box_audience(x.user_id, case x.kind when 'o' then 't' else x.kind end, x.ref)))
               order by x.created_at desc limit 600) m), '[]'::jsonb),
    'sounds', coalesce((
      select jsonb_object_agg(s.intention, jsonb_build_object('kind', s.title, 'url', s.url))
        from public.intention_music s
       where s.user_id = v_uid and s.active and s.url is not null
         and s.intention in (
           select unnest(w."is") from public.stories w where w.user_id = v_uid
              and (v_uid = v_me or public._box_shared(v_uid, public._box_audience(v_uid, 'w', w.id::text)))
           union
           select unnest(v."is") from public.visions v where v.user_id = v_uid
              and (v_uid = v_me or public._box_shared(v_uid, public._box_audience(v_uid, 'v', v.id::text)))
           union
           select i.v from public.totehms t
             cross join lateral jsonb_array_elements(case when jsonb_typeof(t.habits) = 'array' then t.habits else '[]'::jsonb end) h
             cross join lateral jsonb_array_elements_text(case when jsonb_typeof(h->'is') = 'array' and h->'is' <> '[]'::jsonb then h->'is'
                                                               when h->>'i' is not null then jsonb_build_array(h->>'i') else '[]'::jsonb end) i(v)
            where t.user_id = v_uid
              and (v_uid = v_me or public._box_shared(v_uid, public._box_audience(v_uid, 'h', h->>'t'))))), '{}'::jsonb));
end $$;
