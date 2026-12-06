-- ══════════════════════════════════════════════════════════════════════
-- TOTEHM · 06/12/2026 — UNE HABIT NAÎT AUSSI DANS LA BOUTIQUE
-- ══════════════════════════════════════════════════════════════════════
-- Wah : « à la fin de la liste de box, un plus — le plus de totehm.com — pour rajouter une box »,
-- y compris quand l'utilisateur n'est jamais passé par totehm.com (son TOTEHM est vide).
--
-- objective_create · repulsion_create · story_create · vision_create existaient. Il manquait la
-- Habit, que totehm.com écrit en réécrivant `totehms.habits` entier (`cloudSave`). `habit_create`
-- AJOUTE une Habit au bout de la liste (l'ordre natif est celui de totehm.com), crée la ligne
-- `totehms` d'un membre qui a un nom mais pas de ligne (sans nom : `no_name`), et rend la Habit déjà présente au même texte au lieu
-- d'en faire un doublon (le texte EST la référence d'une Habit). Ses champs : ceux d'une Habit
-- neuve de totehm.com — `f` nul, donc TotehmBot ne la suit qu'après le choix du membre.
-- Le compte vient de la session ; `totehms_habits_sync` tient `steps` et le journal suit.
-- ══════════════════════════════════════════════════════════════════════

create or replace function public.habit_create(p_text text)
returns jsonb
language plpgsql
volatile
security definer
set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); v_t text := left(btrim(coalesce(p_text, '')), 300); v_habits jsonb;
begin
  if v_uid is null then raise exception 'not signed in'; end if;
  if v_t = '' then return jsonb_build_object('error', 'empty'); end if;
  -- Un TOTEHM porte un NOM (`profiles.pseudo`, exigé par `totehms`) : sans nom, la page le demande.
  if not exists (select 1 from public.profiles where id = v_uid) then return jsonb_build_object('error', 'no_name'); end if;
  insert into public.totehms(user_id) values (v_uid) on conflict (user_id) do nothing;
  select habits into v_habits from public.totehms where user_id = v_uid for update;
  if exists (select 1 from jsonb_array_elements(coalesce(v_habits, '[]'::jsonb)) h where lower(btrim(h->>'t')) = lower(v_t)) then
    return jsonb_build_object('ok', true, 'existing', true, 'ref',
      (select h->>'t' from jsonb_array_elements(v_habits) h where lower(btrim(h->>'t')) = lower(v_t) limit 1));
  end if;
  if jsonb_array_length(coalesce(v_habits, '[]'::jsonb)) >= 200 then return jsonb_build_object('error', 'too_many'); end if;
  update public.totehms
     set habits = coalesce(habits, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
           't', v_t, 't0', v_t, 'f', null, 'i', null, 'is', '[]'::jsonb, 'o', null)),
         updated_at = now()
   where user_id = v_uid;
  return jsonb_build_object('ok', true, 'ref', v_t);
end $$;

revoke all on function public.habit_create(text) from public, anon;
grant execute on function public.habit_create(text) to authenticated;
