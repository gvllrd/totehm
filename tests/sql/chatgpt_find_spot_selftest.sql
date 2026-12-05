-- FIND A SPOT WITH CHATGPT (05/12/2026) : la demande opaque d'une box Habit. Fixtures annulées. Attendu : « FAIL={} ».
DO $t$
declare
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); cl uuid; ga uuid; gb uuid;
  r jsonb; v_ref text; fails text[] := '{}';
begin
  insert into auth.users(id, email) values (ua, 'zzfs_a_' || left(ua::text,8) || '@example.invalid'), (ub, 'zzfs_b_' || left(ub::text,8) || '@example.invalid');
  insert into public.profiles(id, pseudo) values (ua, 'zzfsa' || left(ua::text,6)), (ub, 'zzfsb' || left(ub::text,6)) on conflict (id) do update set pseudo = excluded.pseudo;
  insert into public.totehms(user_id, habits) values (ua, '[{"t":"Run the hill","i":"fight"}]'::jsonb)
    on conflict (user_id) do update set habits = excluded.habits;
  insert into public.chatgpt_clients(name, redirect_uris) values ('zzfs', array['https://example.invalid/cb']) returning client_id into cl;
  insert into public.chatgpt_grants(user_id, client_id, resource) values (ua, cl, 'https://www.totehm.com/mcp') returning id into ga;
  insert into public.chatgpt_grants(user_id, client_id, resource) values (ub, cl, 'https://www.totehm.com/mcp') returning id into gb;

  perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
  -- 1 · une Habit qui n'est pas à moi : refusée
  r := public.chatgpt_spot_request('Not my habit', null, null);
  if r->>'why' is distinct from 'habit' then fails := array_append(fails, 'habit_inconnue ' || r::text); end if;
  -- 2 · ma Habit + mon point : la référence est opaque, le point arrondi à 0,1°
  r := public.chatgpt_spot_request('Run the hill', 38.7223, -9.1393);
  v_ref := r->>'ref';
  if r->>'ok' is distinct from 'true' or v_ref !~ '^sr_[0-9a-f]{24}$' or (r->>'connected')::boolean is not true then fails := array_append(fails, 'creation ' || r::text); end if;
  if not exists (select 1 from public.chatgpt_spot_requests where ref = v_ref and lat = 38.7 and lng = -9.1) then fails := array_append(fails, 'point_arrondi'); end if;
  -- 3 · relue par MON autorisation : la Habit et le point ; par celle d'un autre : rien
  r := public.chatgpt_spot_request_read(ga, v_ref);
  if r->>'habit' is distinct from 'Run the hill' or (r->>'lat')::float8 <> 38.7 then fails := array_append(fails, 'lecture ' || r::text); end if;
  r := public.chatgpt_spot_request_read(gb, v_ref);
  if r->>'why' is distinct from 'unknown' then fails := array_append(fails, 'autre_membre ' || r::text); end if;
  -- 4 · sans point : une demande sans coordonnées
  r := public.chatgpt_spot_request('Run the hill');
  if (r->>'located')::boolean is not false then fails := array_append(fails, 'sans_point ' || r::text); end if;
  -- 5 · expirée, révoquée
  update public.chatgpt_spot_requests set expires_at = now() - interval '1 minute' where ref = v_ref;
  if public.chatgpt_spot_request_read(ga, v_ref)->>'why' is distinct from 'expired' then fails := array_append(fails, 'expiree'); end if;
  update public.chatgpt_grants set revoked_at = now() where id = ga;
  if public.chatgpt_spot_request_read(ga, v_ref)->>'why' is distinct from 'grant' then fails := array_append(fails, 'revoquee'); end if;
  -- 6 · les droits
  if has_function_privilege('anon', 'public.chatgpt_spot_request(text,double precision,double precision)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.chatgpt_spot_request(text,double precision,double precision)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.chatgpt_spot_request_read(uuid,text)', 'EXECUTE')
     or has_function_privilege('anon', 'public.chatgpt_spot_request_read(uuid,text)', 'EXECUTE') then fails := array_append(fails, 'droits'); end if;
  raise exception 'FIND A SPOT SELFTEST (rolled back) | FAIL=%', fails;
end $t$;
