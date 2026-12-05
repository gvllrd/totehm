-- [COM+CLUB+SPACE+BOUTIQUE] ══ L'ÉCHELLE · 3 · LA VISION DANS LA HABIT ═══════════════════════════════════
-- Wah (05/12) : « une habitude mène à une vision et pas forcément à un objectif ». Le WHY d'une Habit = ses
-- objectifs DATÉS et ses VISIONS. Ce qui ne bouge pas : le GRIND (`_in_grind`, TotehmBot) et le FIGHER CLUB
-- (`_figher`) restent aux objectifs DATÉS ; un objectif daté mène toujours à une vision (`objective_vision_link`).
-- Les anciens liens directs Habit → vision (d'avant le 30/11, jamais effacés) se revoient sur totehm.com.

-- 1 · Une Habit sert un objectif daté OU une vision (une box à moi, vivante).
create or replace function public.objective_link(p_obj uuid, p_habit text)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null or p_habit is null or btrim(p_habit) = '' then return false; end if;
  if not exists (select 1 from public.objectives o
                 where o.id = p_obj and o.user_id = v_uid
                   and coalesce(o.status, 'active') not in ('achieved', 'abandoned', 'converted')) then return false; end if;
  insert into public.objective_habits(objective_id, user_id, habit_text)
  values (p_obj, v_uid, p_habit) on conflict do nothing;
  return true;
end $$;

-- 2 · La date : porter des Habits ne la bloque plus (la box passe en Vision avec ses Habits).
--     Restent : un objectif qui mène à une vision garde sa date ; une vision vers laquelle mènent des objectifs
--     ne prend pas de date.
create or replace function public.objective_set_target(p_obj uuid, p_target timestamptz)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare v_uid uuid := auth.uid(); v_avant timestamptz; v_trouve boolean := false;
begin
  if v_uid is null then return false; end if;
  select o.target_at, true into v_avant, v_trouve
    from public.objectives o where o.id = p_obj and o.user_id = v_uid;
  if not coalesce(v_trouve, false) then return false; end if;
  if p_target is null and v_avant is not null
     and exists (select 1 from public.objective_visions ov join public.visions v on v.id = ov.vision_id
                 where ov.user_id = v_uid and ov.objective_id = p_obj) then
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

-- 3 · Les box Habit de figher.club, totehm.space et higher.boutique (`_space_habit_box`, `spot_habit_context`,
--     `_box_matter`) gardent pour l'instant leurs seuls objectifs DATÉS : elles ne disent pas encore « vision »,
--     une vision y prendrait la couleur d'un objectif. Leur tour est un lot séparé.
