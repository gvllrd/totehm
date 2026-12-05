-- LA COPIE D'UNE VISION EMPORTE AUSSI SES HABITS DIRECTES (05/12/2026, l'échelle · 4). Fixtures annulées. Attendu : « FAIL={} ».
DO $t$
declare
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid();
  pa text := 'zzcopv_' || left(ua::text, 8);
  v1 uuid; mv uuid; t jsonb; fails text[] := '{}';
begin
  insert into auth.users(id, email) values (ua, 'zzcopv_a_' || left(ua::text,8) || '@example.invalid'), (ub, 'zzcopv_b_' || left(ub::text,8) || '@example.invalid');
  insert into public.profiles(id, pseudo) values (ua, pa), (ub, pa || '_fan') on conflict (id) do update set pseudo = excluded.pseudo;
  insert into public.totehms(user_id, habits, audience) values (ua, jsonb_build_array(
      jsonb_build_object('t','Paint at dawn','i','express','is',jsonb_build_array('express'),'f','daily')), 'subscribers')
    on conflict (user_id) do update set habits = excluded.habits, audience = excluded.audience;
  insert into public.habit_audience(user_id, habit_text, audience) values (ua,'Paint at dawn','subscribers');
  insert into public.objectives(user_id, text, "is", i, audience) values (ua,'A painter''s life', array['express'],'express','subscribers') returning id into v1;
  insert into public.objective_habits(user_id, objective_id, habit_text) values (ua, v1, 'Paint at dawn');
  insert into public.creator_subscriptions(creator_id, fan_id, status) values (ua, ub, 'active');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
  t := public.totehm_copy_box(pa, 'v', v1::text);
  if t->>'ok' is distinct from 'true' then fails := array_append(fails, 'copie ' || t::text); end if;
  select id into mv from public.visions where user_id = ub and text = 'A painter''s life';
  if mv is null then fails := array_append(fails, 'vision_copiee'); end if;
  if not exists (select 1 from public.totehms tt, jsonb_array_elements(tt.habits) x where tt.user_id = ub and x->>'t' = 'Paint at dawn') then
    fails := array_append(fails, 'habit_copiee'); end if;
  if not exists (select 1 from public.objective_habits where user_id = ub and objective_id = mv and habit_text = 'Paint at dawn') then
    fails := array_append(fails, 'habit_sert_la_vision_copiee'); end if;
  raise exception 'COPIE VISION SELFTEST (rolled back) | FAIL=%', fails;
end $t$;
