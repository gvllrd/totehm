-- [COM+CLUB+SPACE+BOUTIQUE] ══ L'ÉCHELLE · 4 · LA VISION DE LA HABIT, PARTOUT ════════════════════════════════════
-- Suite de `20261205183500` (Wah, 05/12 : une Habit sert un objectif daté OU une vision). Règle n° 1 : la box Habit
-- est la MÊME partout. Les trois lecteurs des satellites rendent ses visions dans la même liste `objectives`, avec
-- `vision: true` (les pages leur donnent la couleur vision), les objectifs datés d'abord ; une COPIE de vision emporte
-- aussi les Habits qui la servent en direct. Même procédé que `20261130215819` : la définition en service est relue,
-- chaque fragment remplacé UNE fois, et la migration s'arrête si une fonction a changé entre-temps.
do $mig$
declare d text; f text; r record;
begin
  for r in select * from (values
    ('public._space_habit_box(uuid,jsonb)',
     $a$o.target_at is not null and (o.id::text=p_step->>'o'$a$, $b$(o.id::text=p_step->>'o'$b$),
    ('public._space_habit_box(uuid,jsonb)',
     $a$jsonb_build_object('id',o.id,'text',o.text,'is',o."is") order by o.created_at$a$,
     $b$jsonb_build_object('id',o.id,'text',o.text,'is',o."is",'vision',o.target_at is null) order by (o.target_at is null), o.created_at$b$),
    ('public.spot_habit_context(text)',
     $a$o.target_at is not null and (o.id::text = v_s->>'o'$a$, $b$(o.id::text = v_s->>'o'$b$),
    ('public.spot_habit_context(text)',
     $a$jsonb_agg(jsonb_build_object('text', o.text, 'is', to_jsonb(o."is")))$a$,
     $b$jsonb_agg(jsonb_build_object('text', o.text, 'is', to_jsonb(o."is"), 'vision', o.target_at is null) order by (o.target_at is null), o.created_at)$b$),
    ('public._box_matter(uuid,text,text)',
     $a$o.target_at is not null and (o.id::text = v_s->>'o'$a$, $b$(o.id::text = v_s->>'o'$b$),
    ('public._box_matter(uuid,text,text)',
     $a$jsonb_build_object('text', o.text, 'is', to_jsonb(o."is")) order by o.created_at)$a$,
     $b$jsonb_build_object('text', o.text, 'is', to_jsonb(o."is"), 'vision', o.target_at is null) order by (o.target_at is null), o.created_at)$b$),
    ('public.totehm_copy_box(text,text,text,jsonb)',
     $a$oh.objective_id::text = any(v_bt)$a$,
     $b$oh.objective_id::text = any(v_bt || (case when p_kind = 'v' then array[p_key] else '{}'::text[] end))$b$),
    ('public.totehm_copy_box(text,text,text,jsonb)',
     $a$x->>'o' = any(v_bt))$a$,
     $b$x->>'o' = any(v_bt || (case when p_kind = 'v' then array[p_key] else '{}'::text[] end)))$b$),
    ('public._totehm_copy_boxes(uuid,jsonb,jsonb)',
     $a$o.id::text = v_map->'t'->>l.oid
                  and o.target_at is not null and coalesce(o.status,'active') not in ('achieved','abandoned','converted'))
  on conflict do nothing;$a$,
     $b$o.id::text = v_map->'t'->>l.oid
                  and o.target_at is not null and coalesce(o.status,'active') not in ('achieved','abandoned','converted'))
  on conflict do nothing;
  -- 05/12 : …ou une VISION, en direct (la vision copiée, sans date).
  insert into public.objective_habits(user_id,objective_id,habit_text)
  select v_me,(v_map->'v'->>l.oid)::uuid,v_map->'h'->>l.habit from (
    select oh.objective_id::text as oid, oh.habit_text as habit from public.objective_habits oh where oh.user_id = p_source
    union select s->>'o', s->>'t' from jsonb_array_elements(v_src_habit_boxes) s where nullif(s->>'o','') is not null
  ) l
  where v_map->'v' ? l.oid and v_map->'h' ? l.habit
    and (v_batch ? ('v:'||l.oid) or v_batch ? ('h:'||l.habit))
    and exists (select 1 from public.objectives o where o.user_id = v_me and o.id::text = v_map->'v'->>l.oid
                  and o.target_at is null and coalesce(o.status,'active') not in ('achieved','abandoned','converted'))
  on conflict do nothing;$b$)
  ) as t(fn, avant, apres) loop
    d := pg_get_functiondef(r.fn::regprocedure);
    if (length(d) - length(replace(d, r.avant, ''))) / length(r.avant) <> 1 then
      raise exception '% a changé : « % »', r.fn, left(r.avant, 60);
    end if;
    execute replace(d, r.avant, r.apres);
  end loop;
end $mig$;
