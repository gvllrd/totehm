-- LA COPIE D'UNE BOX ET DE SA BRANCHE (01/12/2026). Fixtures annulées par l'exception finale. Attendu : « FAIL={} ».
-- Un créateur (ua) : vision V ← objectifs O1 (daté), O3 (daté, dans le PASSÉ), O2 (privé) ← Habits H1, H2, H4 (H3 privée)
-- ← répulsions R1, R3, R4 (R2 privée) ; MY STORY W1 (Learned from R1) ; des médias sur H1, O1 et V. Un abonné (ub), un inconnu (uc).
DO $t$
declare
  ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid();
  pa text := 'zzcopie_' || left(ua::text, 8);
  o1 uuid; o2 uuid; o3 uuid; v1 uuid; w1 uuid; r1 bigint; r2 bigint; r3 bigint; r4 bigint;
  d30 text := to_char((now() at time zone 'UTC')::date + 30, 'YYYY-MM-DD');
  d60 text := to_char((now() at time zone 'UTC')::date + 60, 'YYYY-MM-DD');
  t jsonb; s jsonb; n int; fails text[] := '{}';
  mo1 uuid; mo3 uuid; mv uuid; mr1 bigint; mr3 bigint; mw uuid;
begin
  insert into auth.users(id, email) values
    (ua, 'zzcop_a_' || left(ua::text,8) || '@example.invalid'),
    (ub, 'zzcop_b_' || left(ub::text,8) || '@example.invalid'),
    (uc, 'zzcop_c_' || left(uc::text,8) || '@example.invalid');
  insert into public.profiles(id, pseudo) values (ua, pa), (ub, pa || '_fan'), (uc, pa || '_out')
    on conflict (id) do update set pseudo = excluded.pseudo;
  insert into public.totehms(user_id, habits, audience) values (ua, jsonb_build_array(
      jsonb_build_object('t','Run the hill','i','fight','is',jsonb_build_array('fight'),'f','daily'),
      jsonb_build_object('t','Cold shower','i','fight','is',jsonb_build_array('fight'),'f','daily','rhythm_text','every morning'),
      jsonb_build_object('t','Secret habit','i','focus','is',jsonb_build_array('focus')),
      jsonb_build_object('t','Read at night','i','focus','is',jsonb_build_array('focus'))), 'subscribers')
    on conflict (user_id) do update set habits = excluded.habits, audience = excluded.audience;
  insert into public.habit_audience(user_id, habit_text, audience) values
    (ua,'Run the hill','subscribers'), (ua,'Cold shower','subscribers'), (ua,'Read at night','subscribers'), (ua,'Secret habit','private');
  insert into public.objectives(user_id, text, target_at, "is", i, audience) values (ua,'Marathon in May', now() + interval '90 days', array['fight'],'fight','subscribers') returning id into o1;
  insert into public.objectives(user_id, text, target_at, "is", i, audience) values (ua,'Secret goal', now() + interval '90 days', array['fight'],'fight','private') returning id into o2;
  insert into public.objectives(user_id, text, target_at, "is", i, audience) values (ua,'Swim 2k', now() - interval '10 days', array['flow'],'flow','subscribers') returning id into o3;
  insert into public.objectives(user_id, text, "is", i, audience) values (ua,'A strong body', array['fight'],'fight','subscribers') returning id into v1;
  insert into public.objective_visions(user_id, objective_id, vision_id) values (ua,o1,v1), (ua,o2,v1), (ua,o3,v1);
  insert into public.objective_habits(user_id, objective_id, habit_text) values
    (ua,o1,'Run the hill'), (ua,o1,'Cold shower'), (ua,o1,'Secret habit'), (ua,o3,'Read at night');
  insert into public.repulsions(user_id, habit_text, obstacle, repulsion, "is", i, audience) values (ua,'','Bed','Snooze',array['fight'],'fight','subscribers') returning id into r1;
  insert into public.repulsions(user_id, habit_text, obstacle, repulsion, "is", i, audience) values (ua,'','','Secret rep',array['fight'],'fight','private') returning id into r2;
  insert into public.repulsions(user_id, habit_text, obstacle, repulsion, "is", i, audience) values (ua,'Cold shower','','Hot water',array['fight'],'fight','subscribers') returning id into r3;
  insert into public.repulsions(user_id, habit_text, obstacle, repulsion, "is", i, audience) values (ua,'','','Phone in bed',array['focus'],'focus','subscribers') returning id into r4;
  insert into public.repulsion_habits(user_id, repulsion_id, habit_text) values (ua,r1,'Run the hill'), (ua,r2,'Run the hill'), (ua,r4,'Read at night');
  insert into public.stories(user_id, text, "is", i, audience) values (ua,'Sleep is the base',array['fight'],'fight','subscribers') returning id into w1;
  insert into public.repulsion_stories(user_id, repulsion_id, story_id) values (ua,r1,w1);
  insert into public.element_media(user_id, kind, ref, path, mime, bytes, name) values
    (ua,'h','Run the hill', ua::text || '/m-' || gen_random_uuid()::text || '.jpg','image/jpeg',10,'h'),
    (ua,'o',o1::text,       ua::text || '/m-' || gen_random_uuid()::text || '.jpg','image/jpeg',10,'o'),
    (ua,'v',v1::text,       ua::text || '/m-' || gen_random_uuid()::text || '.jpg','image/jpeg',10,'v');
  insert into public.creator_subscriptions(creator_id, fan_id, status) values (ua, ub, 'active');

  -- 0 · sans compte, hors abonnement, box privée
  perform set_config('request.jwt.claims', '{}', true);
  t := public.totehm_copy_box(pa, 'h', 'Run the hill');
  if t->>'why' is distinct from 'signin' then fails := array_append(fails, 'anonyme ' || t::text); end if;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', uc, 'role', 'authenticated')::text, true);
  t := public.totehm_copy_box(pa, 'h', 'Run the hill');
  if t->>'why' is distinct from 'access' then fails := array_append(fails, 'inconnu ' || t::text); end if;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
  t := public.totehm_copy_box(pa, 'h', 'Secret habit');
  if t->>'why' is distinct from 'changed' then fails := array_append(fails, 'habit_privee ' || t::text); end if;

  -- 1 · une Habit emporte ses répulsions lisibles, rien de privé, aucun objectif
  t := public.totehm_copy_box(pa, 'h', 'Run the hill');
  if t->>'ok' is distinct from 'true' or (t->>'created')::int <> 2 or t->'kinds' <> '{"h":1,"r":1}'::jsonb then
    fails := array_append(fails, 'habit_et_repulsions ' || t::text); end if;
  select id into mr1 from public.repulsions where user_id = ub and repulsion = 'Snooze';
  if mr1 is null or not exists (select 1 from public.repulsion_habits where user_id = ub and repulsion_id = mr1 and habit_text = 'Run the hill') then
    fails := array_append(fails, 'lien_repulsion_habit'); end if;
  if exists (select 1 from public.repulsions where user_id = ub and repulsion = 'Secret rep')
     or exists (select 1 from public.objectives where user_id = ub) then fails := array_append(fails, 'rien_de_prive_ni_au_dessus'); end if;
  if not exists (select 1 from public.totehms tt cross join lateral jsonb_array_elements(tt.habits) x
                  where tt.user_id = ub and x->>'t' = 'Run the hill' and x->>'f' is null and x->'is' = '["fight"]') then
    fails := array_append(fails, 'habit_sans_option'); end if;

  -- 2 · un objectif demande la deadline de l'abonné : rien n'est écrit sans elle, ni avec une date passée
  t := public.totehm_copy_box(pa, 't', o1::text);
  if t->>'why' is distinct from 'deadline' or t->'need' <> jsonb_build_array(jsonb_build_object('key', o1::text, 'text', 'Marathon in May')) then
    fails := array_append(fails, 'deadline_demandee ' || t::text); end if;
  t := public.totehm_copy_box(pa, 't', o1::text, jsonb_build_object(o1::text, '2001-01-01'));
  if t->>'why' is distinct from 'deadline' then fails := array_append(fails, 'deadline_passee ' || t::text); end if;
  if exists (select 1 from public.objectives where user_id = ub)
     or exists (select 1 from public.totehms tt cross join lateral jsonb_array_elements(tt.habits) x where tt.user_id = ub and x->>'t' = 'Cold shower') then
    fails := array_append(fails, 'rien_ecrit_sans_deadline'); end if;

  -- 3 · avec sa deadline : l'objectif, ses Habits lisibles, leurs répulsions ; ce qui est déjà là est réutilisé
  t := public.totehm_copy_box(pa, 't', o1::text, jsonb_build_object(o1::text, d30));
  if t->>'ok' is distinct from 'true' or (t->>'created')::int <> 3 or (t->>'reused')::int <> 2 or t->'kinds' <> '{"h":2,"r":2,"t":1}'::jsonb then
    fails := array_append(fails, 'objectif_et_sa_branche ' || t::text); end if;
  select id into mo1 from public.objectives where user_id = ub and text = 'Marathon in May';
  if mo1 is null or (select (target_at at time zone 'UTC')::date from public.objectives where id = mo1) <> d30::date then
    fails := array_append(fails, 'la_date_de_l_abonne'); end if;
  if not exists (select 1 from public.objective_habits where user_id = ub and objective_id = mo1 and habit_text = 'Run the hill')
     or not exists (select 1 from public.objective_habits where user_id = ub and objective_id = mo1 and habit_text = 'Cold shower') then
    fails := array_append(fails, 'objectif_relie_a_ses_habits'); end if;
  select id into mr3 from public.repulsions where user_id = ub and repulsion = 'Hot water';
  if mr3 is null or not exists (select 1 from public.repulsion_habits where user_id = ub and repulsion_id = mr3 and habit_text = 'Cold shower') then
    fails := array_append(fails, 'repulsion_par_l_ancien_lien'); end if;
  if exists (select 1 from public.totehms tt cross join lateral jsonb_array_elements(tt.habits) x where tt.user_id = ub and x->>'t' = 'Secret habit') then
    fails := array_append(fails, 'habit_privee_reste'); end if;
  if (select string_agg(x->>'t', '|' order by o) from public.totehms tt cross join lateral jsonb_array_elements(tt.habits) with ordinality e(x,o) where tt.user_id = ub)
     <> 'Run the hill|Cold shower' then fails := array_append(fails, 'ordre_du_createur'); end if;
  if not exists (select 1 from public.totehms tt cross join lateral jsonb_array_elements(tt.habits) x
                  where tt.user_id = ub and x->>'t' = 'Cold shower' and x->>'f' is null and x->>'rhythm_text' = 'every morning' and x->>'o' = mo1::text) then
    fails := array_append(fails, 'mots_du_createur_et_objectif'); end if;

  -- 4 · une vision : ses objectifs (le déjà copié réutilisé, le privé absent), la date demandée même si celle du créateur est passée
  t := public.totehm_copy_box(pa, 'v', v1::text);
  if t->>'why' is distinct from 'deadline' or t->'need' <> jsonb_build_array(jsonb_build_object('key', o3::text, 'text', 'Swim 2k')) then
    fails := array_append(fails, 'vision_demande_sa_deadline ' || t::text); end if;
  t := public.totehm_copy_box(pa, 'v', v1::text, jsonb_build_object(o3::text, d60));
  if t->>'ok' is distinct from 'true' or (t->>'created')::int <> 4 or (t->>'reused')::int <> 5 then
    fails := array_append(fails, 'vision_et_sa_branche ' || t::text); end if;
  select id into mv from public.visions where user_id = ub and text = 'A strong body';
  select id into mo3 from public.objectives where user_id = ub and text = 'Swim 2k';
  if mv is null or mo3 is null or (select (target_at at time zone 'UTC')::date from public.objectives where id = mo3) <> d60::date then
    fails := array_append(fails, 'vision_objectif_date'); end if;
  if not exists (select 1 from public.objective_visions where user_id = ub and objective_id = mo1 and vision_id = mv)
     or not exists (select 1 from public.objective_visions where user_id = ub and objective_id = mo3 and vision_id = mv) then
    fails := array_append(fails, 'objectifs_menent_a_la_vision'); end if;
  if exists (select 1 from public.objectives where user_id = ub and text = 'Secret goal') then fails := array_append(fails, 'objectif_prive_reste'); end if;
  if not exists (select 1 from public.objective_habits where user_id = ub and objective_id = mo3 and habit_text = 'Read at night')
     or not exists (select 1 from public.repulsions r join public.repulsion_habits rh on rh.repulsion_id = r.id
                     where r.user_id = ub and r.repulsion = 'Phone in bed' and rh.habit_text = 'Read at night') then
    fails := array_append(fails, 'branche_complete'); end if;
  if exists (select 1 from public.objective_habits oh join public.objectives o on o.id = oh.objective_id
              where oh.user_id = ub and o.target_at is null) then fails := array_append(fails, 'echelle_tenue'); end if;

  -- 5 · une MY STORY seule ; son lien vers une répulsion copiée plus tôt se refait. Aucun ancien lien story → objectif.
  t := public.totehm_copy_box(pa, 'w', w1::text);
  select id into mw from public.stories where user_id = ub and text = 'Sleep is the base';
  if t->>'ok' is distinct from 'true' or (t->>'created')::int <> 1 or mw is null
     or not exists (select 1 from public.repulsion_stories where user_id = ub and repulsion_id = mr1 and story_id = mw) then
    fails := array_append(fails, 'story_et_learned_from ' || t::text); end if;
  if exists (select 1 from public.story_objectives where user_id = ub) then fails := array_append(fails, 'pas_d_ancien_lien'); end if;

  -- 6 · recopier ne double rien ; l'ancien geste passe par le même cœur
  t := public.totehm_copy_box(pa, 'h', 'Run the hill');
  if (t->>'created')::int <> 0 or (t->>'reused')::int <> 2 then fails := array_append(fails, 'recopie ' || t::text); end if;
  t := public.totehm_import_boxes(pa, jsonb_build_array(jsonb_build_object('kind','r','key',r4::text)));
  if t->>'ok' is distinct from 'true' or (t->>'reused')::int <> 1 then fails := array_append(fails, 'ancien_geste ' || t::text); end if;
  t := public.totehm_import_boxes(pa, jsonb_build_array(jsonb_build_object('kind','h','key','Run the hill'), jsonb_build_object('kind','r','key',r2::text)));
  if t->>'why' is distinct from 'changed' then fails := array_append(fails, 'lot_prive_refuse ' || t::text); end if;

  -- 7 · la provenance : « from @créateur » et ses médias, tant que sa box m'est ouverte
  s := public.my_box_sources();
  if jsonb_array_length(s) <> 10 or exists (select 1 from jsonb_array_elements(s) x where x->>'pseudo' <> pa or (x->>'open')::boolean is not true) then
    fails := array_append(fails, 'provenance ' || jsonb_array_length(s)); end if;
  if (select jsonb_array_length(x->'medias') from jsonb_array_elements(s) x where x->>'kind' = 'h' and x->>'key' = 'Run the hill') <> 1
     or (select jsonb_array_length(x->'medias') from jsonb_array_elements(s) x where x->>'kind' = 't' and x->>'key' = mo1::text) <> 1
     or (select jsonb_array_length(x->'medias') from jsonb_array_elements(s) x where x->>'kind' = 'v' and x->>'key' = mv::text) <> 1
     or (select jsonb_array_length(x->'medias') from jsonb_array_elements(s) x where x->>'kind' = 'h' and x->>'key' = 'Cold shower') <> 0 then
    fails := array_append(fails, 'medias_du_createur'); end if;
  -- je renomme ma Habit copiée : elle garde sa provenance
  update public.totehms set habits = (select jsonb_agg(case when x->>'t' = 'Run the hill' then jsonb_set(x, '{t}', '"Run my hill"') else x end order by o)
                                        from jsonb_array_elements(habits) with ordinality e(x,o)) where user_id = ub;
  perform public.habit_rename_links('Run the hill', 'Run my hill');
  s := public.my_box_sources();
  if (select jsonb_array_length(x->'medias') from jsonb_array_elements(s) x where x->>'kind' = 'h' and x->>'key' = 'Run my hill') is distinct from 1 then
    fails := array_append(fails, 'renommer_garde_la_provenance'); end if;
  -- le créateur renomme la sienne : mes copies le suivent
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ua, 'role', 'authenticated')::text, true);
  update public.totehms set habits = (select jsonb_agg(case when x->>'t' = 'Run the hill' then jsonb_set(x, '{t}', '"Run the steep hill"') else x end order by o)
                                        from jsonb_array_elements(habits) with ordinality e(x,o)) where user_id = ua;
  perform public.habit_rename_links('Run the hill', 'Run the steep hill');
  perform public.element_media_rekey('Run the hill', 'Run the steep hill');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', ub, 'role', 'authenticated')::text, true);
  s := public.my_box_sources();
  if (select jsonb_array_length(x->'medias') from jsonb_array_elements(s) x where x->>'kind' = 'h' and x->>'key' = 'Run my hill') is distinct from 1 then
    fails := array_append(fails, 'le_createur_renomme'); end if;
  -- l'abonnement s'arrête : les copies restent à moi, les médias du créateur ne se voient plus, plus de copie
  update public.creator_subscriptions set status = 'canceled' where creator_id = ua and fan_id = ub;
  s := public.my_box_sources();
  if jsonb_array_length(s) <> 10 or exists (select 1 from jsonb_array_elements(s) x where (x->>'open')::boolean or jsonb_array_length(x->'medias') > 0) then
    fails := array_append(fails, 'fin_d_abonnement_ferme_les_medias'); end if;
  t := public.totehm_copy_box(pa, 'r', r4::text);
  if t->>'why' is distinct from 'access' then fails := array_append(fails, 'plus_de_copie ' || t::text); end if;

  -- 8 · les droits
  if has_function_privilege('anon', 'public.totehm_copy_box(text,text,text,jsonb)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.totehm_copy_box(text,text,text,jsonb)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public._totehm_copy_boxes(uuid,jsonb,jsonb)', 'EXECUTE')
     or has_function_privilege('anon', 'public._totehm_copy_boxes(uuid,jsonb,jsonb)', 'EXECUTE')
     or has_function_privilege('anon', 'public.my_box_sources()', 'EXECUTE')
     or has_table_privilege('authenticated', 'public.totehm_box_copies', 'SELECT') then fails := array_append(fails, 'grants'); end if;

  -- 9 · un créateur sans profil ne se lit plus dans mes provenances
  delete from public.profiles where id = ua;
  if jsonb_array_length(public.my_box_sources()) <> 0 then fails := array_append(fails, 'createur_parti'); end if;

  raise exception 'COPIE SELFTEST (rolled back) | FAIL=%', fails;
end $t$;
