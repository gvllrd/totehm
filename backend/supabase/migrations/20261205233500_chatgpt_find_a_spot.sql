-- [COM] ══ FIND A SPOT WITH CHATGPT · la référence sécurisée d'une box Habit ═══════════════════════════════════
-- Wah (05/12) : « au clic, ne transmettre qu'une référence sécurisée de la box ; le MCP récupère le contexte ».
-- totehm.com crée une DEMANDE (`chatgpt_spot_request`) : la Habit (vérifiée dans MON TOTEHM), et, si je l'ai accepté,
-- mon point ARRONDI au dixième de degré (~11 km, l'arrondi du Club) ; ChatGPT ne reçoit que `sr_…`, opaque, deux
-- heures. Le connecteur la relit côté serveur (`chatgpt_spot_request_read`, service_role seul) et seulement pour le
-- membre de CETTE autorisation. Jamais un texte, une coordonnée ou un identifiant dans l'URL.
-- `chatgpt_read_ecosystem` passe enfin `lat`/`lng` de ses filtres au Club (`scope: near` existait, sans point).

create table if not exists public.chatgpt_spot_requests (
  ref        text primary key check (ref ~ '^sr_[0-9a-f]{24}$'),
  user_id    uuid not null,
  habit_text text not null check (length(habit_text) between 1 and 2000),
  lat        double precision check (lat between -90 and 90),
  lng        double precision check (lng between -180 and 180),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
comment on table public.chatgpt_spot_requests is '[COM] Find a Spot with ChatGPT : la demande opaque (sr_…) créée depuis une box Habit, relue par le connecteur ChatGPT pour le même membre, deux heures. Point arrondi à 0,1°.';
create index if not exists chatgpt_spot_requests_user_idx on public.chatgpt_spot_requests (user_id, created_at desc);
alter table public.chatgpt_spot_requests enable row level security;

create or replace function public.chatgpt_spot_request(p_habit text, p_lat double precision default null, p_lng double precision default null)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_uid uuid := auth.uid(); v_ref text; v_lat double precision; v_lng double precision; v_connected boolean;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if p_habit is null or btrim(p_habit) = '' or length(p_habit) > 2000
     or not exists (select 1 from public.totehms t, jsonb_array_elements(coalesce(t.habits, '[]'::jsonb)) x
                     where t.user_id = v_uid and x->>'t' = p_habit) then
    return jsonb_build_object('ok', false, 'why', 'habit');
  end if;
  delete from public.chatgpt_spot_requests where user_id = v_uid and expires_at < now();
  if (select count(*) from public.chatgpt_spot_requests where user_id = v_uid and created_at > now() - interval '1 hour') >= 30 then
    return jsonb_build_object('ok', false, 'why', 'rate');
  end if;
  if p_lat between -90 and 90 and p_lng between -180 and 180 then
    v_lat := round(p_lat::numeric, 1)::double precision; v_lng := round(p_lng::numeric, 1)::double precision;
  end if;
  v_ref := 'sr_' || encode(extensions.gen_random_bytes(12), 'hex');
  insert into public.chatgpt_spot_requests(ref, user_id, habit_text, lat, lng, expires_at)
  values (v_ref, v_uid, p_habit, v_lat, v_lng, now() + interval '2 hours');
  v_connected := exists (select 1 from public.chatgpt_grants g where g.user_id = v_uid and g.revoked_at is null);
  return jsonb_build_object('ok', true, 'ref', v_ref, 'connected', v_connected, 'located', v_lat is not null);
end $$;

create or replace function public.chatgpt_spot_request_read(p_grant uuid, p_ref text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare v_uid uuid; r public.chatgpt_spot_requests;
begin
  select g.user_id into v_uid from public.chatgpt_grants g where g.id = p_grant and g.revoked_at is null;
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'grant'); end if;
  if p_ref is null or p_ref !~ '^sr_[0-9a-f]{24}$' then return jsonb_build_object('ok', false, 'why', 'unknown'); end if;
  select * into r from public.chatgpt_spot_requests where ref = p_ref and user_id = v_uid;
  if not found then return jsonb_build_object('ok', false, 'why', 'unknown'); end if;
  if r.expires_at < now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  return jsonb_build_object('ok', true, 'habit', r.habit_text, 'lat', r.lat, 'lng', r.lng,
    'located', r.lat is not null, 'created_at', r.created_at, 'expires_at', r.expires_at);
end $$;

-- Le Club reçoit le point (déjà arrondi par `_club_spots_core`) quand les filtres en portent un.
do $mig$
declare d text; avant constant text := 'p_filters,null,null,v_lim';
  apres constant text := $b$p_filters,case when jsonb_typeof(p_filters->'lat') = 'number' then (p_filters->>'lat')::double precision end,case when jsonb_typeof(p_filters->'lng') = 'number' then (p_filters->>'lng')::double precision end,v_lim$b$;
begin
  d := pg_get_functiondef('public.chatgpt_read_ecosystem(uuid,text,text,text,jsonb,integer,integer)'::regprocedure);
  if (length(d) - length(replace(d, avant, ''))) / length(avant) <> 2 then
    raise exception 'chatgpt_read_ecosystem a changé';
  end if;
  execute replace(d, avant, apres);
end $mig$;

revoke all on function public.chatgpt_spot_request(text,double precision,double precision) from public, anon;
grant execute on function public.chatgpt_spot_request(text,double precision,double precision) to authenticated;
revoke all on function public.chatgpt_spot_request_read(uuid,text) from public, anon, authenticated;
grant execute on function public.chatgpt_spot_request_read(uuid,text) to service_role;
