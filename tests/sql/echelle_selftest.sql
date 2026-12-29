-- L'ÉCHELLE (30/11/2026, 05/12) : vision ← objectif daté ← Habit, et une Habit peut servir une vision. Fixtures annulées par l'exception finale.
-- Attendu : « FAIL={} ».
DO $t$
declare
  ua uuid := gen_random_uuid();   -- l'échelle complète
  ub uuid := gen_random_uuid();   -- un autre membre
  uc uuid := gen_random_uuid();   -- une Habit et une vision seule : membre du Club, un TOTEHM suffit
  o1 uuid; o2 uuid; o3 uuid; o4 uuid; o5 uuid; v1 uuid; v2 uuid; v3 uuid; v4 uuid; vb uuid;
  fails text[] := '{}'; ok boolean; t jsonb;
begin
  insert into auth.users(id, email) values
    (ua, 'zzech_a_' || left(ua::text,8) || '@example.invalid'),
    (ub, 'zzech_b_' || left(ub::text,8) || '@example.invalid'),
    (uc, 'zzech_c_' || left(uc::text,8) || '@example.invalid');
  insert into public.profiles(id, pseudo) values
    (ua, 'zzecha' || left(ua::text,6)), (ub, 'zzechb' || left(ub::text,6)), (uc, 'zzechc' || left(uc::text,6))
    on conflict (id) do update set pseudo = excluded.pseudo;
  insert into public.totehms(user_id, steps) values
    (ua, '[{"t":"Run the hill","i":"fight"}]'::jsonb),
    (uc, '[{"t":"Paint at dawn","i":"express"}]'::jsonb)
    on conflict (user_id) do update set steps = excluded.steps;
  insert into public.objectives(user_id, text, target_at) values (ua, 'Marathon in May', now() + interval '90 days') returning id into o1;
  insert into public.objectives(user_id, text, target_at) values (ua, 'Run 10k', now() + interval '30 days') returning id into o2;
  insert into public.objectives(user_id, text) values (ua, 'A strong body') returning id into v1;
  insert into public.objectives(user_id, text) values (ua, 'A studio by the sea') returning id into v2;
  insert into public.objectives(user_id, text) values (ub, 'Not mine') returning id into vb;
  insert into public.objectives(user_id, text) values (uc, 'A painter''s life');

  perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);

  -- 1 · un objectif DATÉ mène à une vision ; my_totehm le rend des deux côtés
  perform public.objective_vision_link(o1, v1);
  if not exists (select 1 from public.objective_visions where user_id = ua and objective_id = o1 and vision_id = v1) then
    fails := array_append(fails, 'lien_objectif_vision'); end if;
  t := public.my_totehm();
  if not exists (select 1 from jsonb_array_elements(t->'objectives') x where x->>'id' = o1::text and x->'visions' ? v1::text) then
    fails := array_append(fails, 'my_totehm_objectif_rend_sa_vision'); end if;
  if not exists (select 1 from jsonb_array_elements(t->'visions') x where x->>'id' = v1::text and x->'os' ? o1::text) then
    fails := array_append(fails, 'my_totehm_vision_rend_ses_objectifs'); end if;
  perform public.objective_vision_link(o1, v1);   -- deux fois : aucun doublon, aucune erreur
  if (select count(*) from public.objective_visions where objective_id = o1 and vision_id = v1) <> 1 then
    fails := array_append(fails, 'lien_idempotent'); end if;

  -- 2 · jamais une vision vers une vision, un objectif vers un objectif, la box vers elle-même, ni chez un autre
  begin perform public.objective_vision_link(v2, v1); fails := array_append(fails, 'vision_vers_vision'); exception when invalid_parameter_value then null; end;
  begin perform public.objective_vision_link(o1, o2); fails := array_append(fails, 'objectif_vers_objectif'); exception when invalid_parameter_value then null; end;
  begin perform public.objective_vision_link(o1, o1); fails := array_append(fails, 'vers_soi'); exception when invalid_parameter_value then null; end;
  begin perform public.objective_vision_link(o1, vb); fails := array_append(fails, 'vision_d_un_autre'); exception when invalid_parameter_value then null; end;

  -- 3 · une Habit sert un objectif DATÉ ou une VISION (05/12) ; jamais la box d'un autre
  ok := public.objective_link(o1, 'Run the hill');
  if ok is not true or not exists (select 1 from public.objective_habits where user_id = ua and objective_id = o1 and habit_text = 'Run the hill') then
    fails := array_append(fails, 'habit_vers_objectif'); end if;
  ok := public.objective_link(v2, 'Run the hill');
  if ok is not true or not exists (select 1 from public.objective_habits where user_id = ua and objective_id = v2 and habit_text = 'Run the hill') then
    fails := array_append(fails, 'habit_vers_vision'); end if;
  if not coalesce((public.my_totehm()->'objs'->'Run the hill') ? v2::text, false) then
    fails := array_append(fails, 'my_totehm_habit_rend_sa_vision'); end if;
  if public.objective_link(vb, 'Run the hill') is not false then fails := array_append(fails, 'habit_vers_box_d_un_autre'); end if;

  -- 4 · la date ne fait changer de marche que si l'échelle tient
  if public.objective_set_target(o1, null) is not false
     or (select target_at from public.objectives where id = o1) is null then fails := array_append(fails, 'objectif_tenu_garde_sa_date'); end if;
  if public.objective_set_target(v1, now() + interval '10 days') is not false
     or (select target_at from public.objectives where id = v1) is not null then fails := array_append(fails, 'vision_tenue_reste_vision'); end if;
  ok := public.objective_set_target(o2, null);
  if ok is not true or (select target_at from public.objectives where id = o2) is not null then
    fails := array_append(fails, 'objectif_libre_devient_vision ' || coalesce(ok::text, 'null')); end if;
  -- ⚠️ L'appel et la relecture en DEUX instructions : dans un même IF, la relecture voit la photo d'avant l'appel.
  ok := public.objective_set_target(v2, now() + interval '20 days');
  if ok is not true or (select target_at from public.objectives where id = v2) is null then
    fails := array_append(fails, 'vision_libre_devient_objectif ' || coalesce(ok::text, 'null')); end if;
  if public.objective_set_target(o1, now() + interval '120 days') is not true then fails := array_append(fails, 'changer_de_date'); end if;
  if public.objective_set_target(vb, null) is not false then fails := array_append(fails, 'date_d_un_autre'); end if;
  -- porter des Habits ne retient plus la date (05/12) : la box passe en Vision avec ses Habits
  insert into public.objectives(user_id, text, target_at) values (ua, 'Hill sprints', now() + interval '40 days') returning id into o5;
  perform public.objective_link(o5, 'Run the hill');
  if public.objective_set_target(o5, null) is not true then fails := array_append(fails, 'habits_ne_retiennent_plus_la_date'); end if;
  -- un objectif qui ne mène qu'à une vision (sans Habit) garde aussi sa date
  update public.objectives set target_at = now() + interval '40 days' where id = o2;
  perform public.objective_vision_link(o2, v1);
  if public.objective_set_target(o2, null) is not false then fails := array_append(fails, 'objectif_vers_vision_garde_sa_date'); end if;
  -- défaire le lien rend la liberté
  perform public.objective_vision_unlink(o2, v1);
  if public.objective_set_target(o2, null) is not true then fails := array_append(fails, 'delie_devient_vision'); end if;
  -- un lien vers une box disparue ne retient rien : vision supprimée, objectif fermé
  insert into public.objectives(user_id, text, target_at) values (ua, 'Swim 2k', now() + interval '15 days') returning id into o3;
  insert into public.objectives(user_id, text) values (ua, 'Calm mind') returning id into v3;
  perform public.objective_vision_link(o3, v3);
  perform public.vision_delete(v3);
  if public.objective_set_target(o3, null) is not true then fails := array_append(fails, 'vision_supprimee_ne_retient_rien'); end if;
  insert into public.objectives(user_id, text, target_at) values (ua, 'Bike 50k', now() + interval '15 days') returning id into o4;
  insert into public.objectives(user_id, text) values (ua, 'Freedom') returning id into v4;
  perform public.objective_vision_link(o4, v4);
  perform public.objective_close(o4, 'dropped');
  if public.objective_set_target(v4, now() + interval '5 days') is not true then fails := array_append(fails, 'objectif_ferme_ne_retient_rien'); end if;

  -- 5 · le FIGHER CLUB : un TOTEHM suffit — une box écrite, dans n'importe quelle vue
  if coalesce((public._figher(ua)->>'member')::boolean, false) is not true then fails := array_append(fails, 'a_membre'); end if;
  if coalesce((public._figher(uc)->>'member')::boolean, false) is not true then fails := array_append(fails, 'c_vision_seule_membre'); end if;
  if public._figher(uc)->'needs' <> '[]'::jsonb then fails := array_append(fails, ('c_needs ' || (public._figher(uc)->'needs')::text)); end if;

  -- 7 · UNE BOX PARTOUT (`l_echelle_4`, 05/12) : la box Habit du club, de space, d'un spot et d'une pièce imprimée
  --     montre ses objectifs DATÉS d'abord, puis ses VISIONS (`vision: true`), dans la même liste.
  insert into public.objective_habits(objective_id, user_id, habit_text) values (v1, ua, 'Run the hill') on conflict do nothing;
  t := public._space_habit_box(ua, '{"t":"Run the hill","i":"fight"}'::jsonb);
  if not (t->'objectives'->0 @> jsonb_build_object('id', o1, 'vision', false))
     or not (t->'objectives' @> jsonb_build_array(jsonb_build_object('id', v1, 'vision', true))) then
    fails := array_append(fails, 'space_habit_box ' || (t->'objectives')::text); end if;
  t := public.spot_habit_context('Run the hill');
  if not ((t->'objectives'->0->>'text') = 'Marathon in May')
     or not (t->'objectives' @> jsonb_build_array(jsonb_build_object('text', 'A strong body', 'vision', true))) then
    fails := array_append(fails, 'spot_habit_context ' || (t->'objectives')::text); end if;
  t := public._box_matter(ua, 'habit', 'Run the hill');
  if not (t::text like '%Marathon in May%') or not jsonb_path_exists(t, '$.** ? (@.text == "A strong body" && @.vision == true)') then
    fails := array_append(fails, 'box_matter ' || coalesce(t::text, 'null')); end if;

  -- 6 · les droits ne bougent pas
  if has_function_privilege('anon', 'public.objective_vision_link(uuid,uuid)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.objective_vision_link(uuid,uuid)', 'EXECUTE')
     or has_function_privilege('anon', 'public.objective_set_target(uuid,timestamptz)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.objective_set_target(uuid,timestamptz)', 'EXECUTE')
     or has_function_privilege('anon', 'public.objective_link(uuid,text)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.objective_link(uuid,text)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public._figher(uuid)', 'EXECUTE') then fails := array_append(fails, 'grants'); end if;

  raise exception 'ECHELLE SELFTEST (rolled back) | FAIL=%', fails;
end $t$;
