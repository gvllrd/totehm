-- [COM] ══ L'ÉCHELLE · 1 · LA BASE ═══════════════════════════════════════════════════════════════════
-- Wah (30/11) : « On a des visions, des objectifs datés qui permettent de s'en approcher, chaque objectif a son
-- lot d'habitudes, chaque Habit a ses répulsions (une répulsion peut servir plusieurs Habits) et le wisdom c'est
-- ce que l'on a compris des répulsions. » Échelle STRICTE : une Habit sert un objectif DATÉ ; un objectif daté
-- mène à une vision (sans date) ; une vision n'est jamais servie directement par une Habit.
-- La règle de la date reste (sans date = vision, avec date = objectif) tant que l'échelle tient.
-- Le lien objectif → vision vit dans `objective_visions`, que `my_totehm` et `totehm_read` relisent toujours :
-- seule son ÉCRITURE avait été vidée le 19/11. Les anciens liens Habit → vision restent en base : rien n'est effacé.

-- 1 · Un objectif DATÉ mène à une vision. Jamais une vision vers une vision, jamais la box vers elle-même.
create or replace function public.objective_vision_link(p_obj uuid, p_vision uuid)
returns void language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not signed in'; end if;
  if p_obj is null or p_vision is null or p_obj = p_vision
     or not exists (select 1 from public.objectives o
                    where o.id = p_obj and o.user_id = v_uid and o.target_at is not null
                      and coalesce(o.status, 'active') not in ('achieved', 'abandoned', 'converted'))
     or not exists (select 1 from public.visions v where v.id = p_vision and v.user_id = v_uid) then
    raise exception 'ladder: a dated objective leads to a vision' using errcode = '22023';
  end if;
  insert into public.objective_visions(user_id, objective_id, vision_id)
  values (v_uid, p_obj, p_vision) on conflict do nothing;
end $$;

-- 2 · Une Habit sert un objectif DATÉ. Les anciens liens vers une vision restent, aucun nouveau ne s'écrit.
create or replace function public.objective_link(p_obj uuid, p_habit text)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or p_habit is null or btrim(p_habit) = '' then return false; end if;
  if not exists (select 1 from public.objectives o
                 where o.id = p_obj and o.user_id = v_uid and o.target_at is not null) then return false; end if;
  insert into public.objective_habits(objective_id, user_id, habit_text)
  values (p_obj, v_uid, p_habit) on conflict do nothing;
  return true;
end $$;

-- 3 · La date fait changer la box de marche SEULEMENT si l'échelle tient :
--     un objectif qui porte des Habits ou mène à une vision garde sa date ;
--     une vision vers laquelle mènent des objectifs ne prend pas de date.
--     Seuls comptent les liens vers des boxes VIVANTES : `vision_delete` ne retire pas les lignes de lien
--     (`vision_id` n'a pas de clé) et un objectif fermé (`objective_close`) ne mène plus nulle part.
create or replace function public.objective_set_target(p_obj uuid, p_target timestamptz)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_avant timestamptz; v_trouve boolean := false;
begin
  if v_uid is null then return false; end if;
  select o.target_at, true into v_avant, v_trouve
    from public.objectives o where o.id = p_obj and o.user_id = v_uid;
  if not coalesce(v_trouve, false) then return false; end if;
  if p_target is null and v_avant is not null and (
       exists (select 1 from public.objective_habits oh where oh.user_id = v_uid and oh.objective_id = p_obj)
    or exists (select 1 from public.totehms t, jsonb_array_elements(coalesce(t.habits, '[]'::jsonb)) s
               where t.user_id = v_uid and s->>'o' = p_obj::text)
    or exists (select 1 from public.objective_visions ov join public.visions v on v.id = ov.vision_id
               where ov.user_id = v_uid and ov.objective_id = p_obj)) then
    return false;
  end if;
  if p_target is not null and v_avant is null
     and exists (select 1 from public.objective_visions ov join public.objectives o on o.id = ov.objective_id
                 where ov.user_id = v_uid and ov.vision_id = p_obj and o.target_at is not null
                   and coalesce(o.status, 'active') not in ('achieved', 'abandoned', 'converted')) then
    return false;
  end if;
  update public.objectives set target_at = p_target where id = p_obj and user_id = v_uid;
  return true;
end $$;

-- 4 · Le FIGHER CLUB : une Habit et un objectif DATÉ (une vision seule ne suffit plus, c'est l'échelle).
--     Même procédé que `20261130165952` : la définition en service est relue, chaque fragment remplacé UNE fois,
--     et la migration s'arrête si la fonction a changé entre-temps.
do $mig$
declare d text; n int;
begin
  d := pg_get_functiondef('public._figher(uuid)'::regprocedure);
  n := (select count(*) from regexp_matches(d, $re$case\s+when\s+v_o\s+or\s+coalesce\(\(v_pass->>'visions'\)::boolean,\s*false\)\s+then$re$, 'g'));
  if n <> 1 then raise exception '_figher a changé (needs) : % fragment(s)', n; end if;
  d := regexp_replace(d, $re$case\s+when\s+v_o\s+or\s+coalesce\(\(v_pass->>'visions'\)::boolean,\s*false\)\s+then$re$, 'case when v_o then');
  n := (select count(*) from regexp_matches(d, $re$'member',\s*v_h\s+and\s+\(v_o\s+or\s+coalesce\(\(v_pass->>'visions'\)::boolean,\s*false\)\)$re$, 'g'));
  if n <> 1 then raise exception '_figher a changé (member) : % fragment(s)', n; end if;
  d := regexp_replace(d, $re$'member',\s*v_h\s+and\s+\(v_o\s+or\s+coalesce\(\(v_pass->>'visions'\)::boolean,\s*false\)\)$re$, $new$'member', v_h and v_o$new$);
  d := regexp_replace(d, $re$une Habit et un why \(objectif daté OU vision, 19/11\)\.$re$, $new$une Habit et un objectif DATÉ (l'échelle, 30/11).$new$);
  execute d;
end $mig$;
