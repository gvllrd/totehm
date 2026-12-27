-- [COM] ══ REMIND ME ON TELEGRAM · CHAQUE HABIT A SON RAPPEL ═══════════════════════════
-- Wah (27/12) : « j'aime bien cette fonctionnalité ». Dans la box ouverte, l'interrupteur écrit `tg:false` dans la
-- Habit (`totehms.habits`) : TotehmBot ne la relance plus. Sans ce champ, rien ne change : il la relance comme avant.
-- `_in_grind` est lu par `tracking_next` SEUL (l'écart entre deux envois et le choix de la Habit) : une Habit coupée
-- ne compte donc ni pour l'un ni pour l'autre. Le tableau de bord, l'historique et Higher GPT la lisent toujours.
-- Aucune table, aucune colonne, aucun envoi. Appliquer AVANT de publier la page.
--
-- Remplacement EXACT, vérifié : si la fonction en base n'est plus celle du 19/11, tout s'annule.
do $mig$
declare v text;
begin
  select regexp_replace(btrim(prosrc), '\s+', ' ', 'g') into v from pg_proc
   where oid = 'public._in_grind(uuid, text)'::regprocedure;
  if v is distinct from regexp_replace(btrim($o$
  select exists (select 1 from public.objective_habits oh join public.objectives o on o.id = oh.objective_id
                  where oh.user_id = p_user and o.user_id = p_user and oh.habit_text = p_habit
                    and coalesce(o.status, 'active') = 'active' and o.target_at is not null)
      or exists (select 1 from public.totehms t, jsonb_array_elements(coalesce(t.habits, '[]'::jsonb)) s, public.objectives o
                  where t.user_id = p_user and s->>'t' = p_habit and o.user_id = p_user and o.id::text = s->>'o'
                    and coalesce(o.status, 'active') = 'active' and o.target_at is not null)
$o$), '\s+', ' ', 'g') then
    raise exception '_in_grind a changé depuis le 19/11 : relire avant de la remplacer';
  end if;
end $mig$;

create or replace function public._in_grind(p_user uuid, p_habit text)
 returns boolean language sql stable security definer set search_path to 'public' as $function$
  select not exists (select 1 from public.totehms t, jsonb_array_elements(coalesce(t.habits, '[]'::jsonb)) s
                      where t.user_id = p_user and s->>'t' = p_habit and s->'tg' = 'false'::jsonb)
     and (exists (select 1 from public.objective_habits oh join public.objectives o on o.id = oh.objective_id
                   where oh.user_id = p_user and o.user_id = p_user and oh.habit_text = p_habit
                     and coalesce(o.status, 'active') = 'active' and o.target_at is not null)
       or exists (select 1 from public.totehms t, jsonb_array_elements(coalesce(t.habits, '[]'::jsonb)) s, public.objectives o
                   where t.user_id = p_user and s->>'t' = p_habit and o.user_id = p_user and o.id::text = s->>'o'
                     and coalesce(o.status, 'active') = 'active' and o.target_at is not null))
$function$;
revoke all on function public._in_grind(uuid, text) from public, anon, authenticated;
grant execute on function public._in_grind(uuid, text) to service_role;
comment on function public._in_grind(uuid, text) is
  '[COM] Le grind que TotehmBot relance : la Habit sert au moins un objectif actif DATÉ (objective_habits ou habits.o) et son rappel n''est pas coupé (habits.tg = false). Seul TotehmBot s''en sert.';
