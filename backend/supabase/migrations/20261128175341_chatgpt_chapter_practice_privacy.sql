-- [COM] My Chapter reads practice answers only through explicit sharing.
-- This replaces a reader. It does not change journal entries or grants.
create or replace function public.chatgpt_activity(p_grant uuid, p_days integer default 7)
returns jsonb
language plpgsql stable security definer set search_path to ''
as $function$
declare
  u uuid;
  days integer := case when p_days = 28 then 28 else 7 end;
  until_at timestamptz := now();
  since_at timestamptz := until_at - make_interval(days => days);
  share_practice boolean;
  gestures jsonb;
  gestures_truncated boolean;
begin
  select g.user_id into u
  from public.chatgpt_grants g
  where g.id = p_grant and g.revoked_at is null
    and g.scope = array['totehm:read']::text[]
    and g.resource = 'https://www.totehm.com/mcp';
  if u is null then
    return jsonb_build_object('available', false, 'why', 'unavailable');
  end if;

  share_practice := coalesce((select s.share_chatgpt from public.tracking_settings s where s.user_id = u), false);
  with recent as (
    select j.id, j.at, j.box, j.kind, j.label, j.intention,
           row_number() over (order by j.at desc, j.id desc) as position
    from public.totehm_journal j
    where j.user_id = u and j.at between since_at and until_at
      and j.box is distinct from 'track'
      and left(j.kind, 8) is distinct from 'tracked_'
    order by j.at desc, j.id desc limit 401
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'at', r.at, 'box', r.box, 'kind', r.kind, 'label', left(r.label, 300),
           'intention', r.intention) order by r.at, r.id) filter (where r.position <= 400), '[]'::jsonb),
         count(*) > 400
  into gestures, gestures_truncated
  from recent r;

  return jsonb_build_object(
    'available', true,
    'period', jsonb_build_object('days', days, 'start', since_at, 'end', until_at,
                                 'timezone', public.tracking_settings_for(u)->>'timezone'),
    'gestures', gestures,
    'gestures_truncated', gestures_truncated,
    'spots', coalesce((
      select jsonb_agg(jsonb_build_object(
        'habit', left(s.habit, 300), 'created_at', s.created_at, 'starts_at', s.starts_at,
        'duration_min', s.duration_min, 'city', s.city, 'place', left(s.place, 120),
        'audience', s.audience, 'mode', s.mode, 'comment', left(s.comment, 300), 'status', s.status,
        'url', case when s.status = 'published' then
          'https://www.totehm.com/totehm?open=spot&id=' || s.spot_id::text end
      ) order by s.starts_at, s.spot_id)
      from public.spot_plans s
      where s.user_id = u and s.format = 'spot'
        and (s.created_at between since_at and until_at or s.starts_at between since_at and until_at)
    ), '[]'::jsonb),
    'practice_shared', share_practice,
    'answers', case when share_practice then coalesce((
      select jsonb_agg(jsonb_build_object(
        'at', c.reported_at, 'habit', left(o.habit_text, 300), 'answer', c.status
      ) order by c.reported_at, c.outcome_id)
      from public.tracking_checkins c
      join public.habit_outcomes o on o.id = c.outcome_id and o.user_id = c.user_id
      where c.user_id = u and c.reported_at between since_at and until_at
    ), '[]'::jsonb) end,
    'interpretation', 'Journal gestures are actions in the app. Spots are recorded plans, including scheduled or cancelled plans. Shared answers are self-reports. None establishes presence or completion.'
  );
end;
$function$;
revoke all on function public.chatgpt_activity(uuid, integer) from public, anon, authenticated;
grant execute on function public.chatgpt_activity(uuid, integer) to service_role;
