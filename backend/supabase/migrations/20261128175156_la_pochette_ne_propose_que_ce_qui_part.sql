-- ═══════════════════════════════════════════════════════════════════════
-- BOUTIQUE · LA POCHETTE NE PROPOSE QUE CE QUI PART · 28/11/2026
-- ═══════════════════════════════════════════════════════════════════════
-- `_box_shots` — ce que le paiement relit — garde les DOUZE images les plus
-- récentes d'une box, et les DOUZE spots les plus récents d'une Habit (« au-delà
-- on ne CHOISIT plus, on subit »). L'accueil (← mes photos, → mes spots)
-- proposait TOUT : une photo plus ancienne, choisie là, serait partie en silence
-- hors de l'œuvre. `my_media_shots` et `my_spot_shots` appliquent donc la MÊME
-- borne, sur le même ensemble : ce qu'on tape sur l'accueil part avec la pièce.
-- ═══════════════════════════════════════════════════════════════════════

create or replace function public.my_media_shots(p_limit integer default 120)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', m.id::text, 'kind', m.kind, 'ref', m.ref, 'path', m.path,
           'txt', coalesce(nullif(btrim(m.name), ''), 'photo'),
           'at', to_char(m.created_at, 'YYYY-MM-DD'))
         order by m.created_at desc), '[]'::jsonb)
    from (select r.* from (
            select em.id, em.kind, em.ref, em.path, em.name, em.created_at, em.user_id,
                   row_number() over (partition by em.kind, em.ref order by em.created_at desc) as rang
              from public.element_media em
             where em.user_id = auth.uid()
               and em.removed_at is null
               and coalesce(em.mime, '') like 'image/%'
               and em.kind in ('h', 'o', 'r', 'w', 'v')) r
           where r.rang <= 12
             and public._element_ok(r.user_id, r.kind, r.ref)
           order by r.created_at desc
           limit greatest(1, least(coalesce(p_limit, 120), 300))) m;
$function$;

create or replace function public.my_spot_shots(p_limit integer default 120)
 returns jsonb
 language sql
 stable security definer
 set search_path to ''
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', s.spot_id::text, 'habit', s.habit, 'path', s.photo,
           'txt', coalesce(nullif(btrim(s.place), ''), nullif(btrim(s.venue), ''), nullif(btrim(s.city), ''), s.habit),
           'at', to_char(s.starts_at, 'YYYY-MM-DD'))
         order by s.starts_at desc), '[]'::jsonb)
    from (select r.* from (
            select sp.spot_id, sp.habit, sp.photo, sp.place, sp.venue, sp.city, sp.starts_at, sp.user_id,
                   row_number() over (partition by sp.habit order by sp.starts_at desc) as rang
              from public.spot_plans sp
             where sp.user_id = auth.uid()
               and sp.status = 'published'
               and btrim(coalesce(sp.photo, '')) <> ''
               and btrim(coalesce(sp.habit, '')) <> '') r
           where r.rang <= 12
             and exists (select 1 from public.totehms t, jsonb_array_elements(coalesce(t.habits, '[]'::jsonb)) h
                          where t.user_id = r.user_id and h->>'t' = r.habit)
           order by r.starts_at desc
           limit greatest(1, least(coalesce(p_limit, 120), 300))) s;
$function$;

-- Les grants APRÈS le dernier `create` (CLAUDE.md) : la session seule, jamais un invité.
revoke all on function public.my_media_shots(integer) from public, anon;
grant execute on function public.my_media_shots(integer) to authenticated;
revoke all on function public.my_spot_shots(integer) from public, anon;
grant execute on function public.my_spot_shots(integer) to authenticated;
