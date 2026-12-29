-- [CLUB] ══ UN TOTEHM SUFFIT, ET LE CLUB N'A QUE DES SPOTS ══════════════════════════════════
-- Wah : « La seule condition pour utiliser figher.club c'est d'avoir un totehm » ; « figher.club, c'est le réseau social
-- par l'action, le grind. Pas de vue Vision ».
-- 1. `_figher().member` : une box écrite, dans n'importe quelle vue (`_totehm_complete().any`, déjà la règle de la
--    boutique). `needs` dit `["totehm"]` à qui n'en a pas. Personne ne perd l'accès : une Habit et un objectif daté sont des boxes.
-- 2. Les Visions du Club se referment : fonctions, garde, index et colonne `club_at` partent, et la lecture d'un média
--    reprend sa seule règle d'audience. Aucune Vision n'est ouverte ; s'il y en a une, tout s'annule.
--
-- Remplacement EXACT, vérifié : si une de ces fonctions a changé en base, tout s'annule.
do $mig$
declare r record;
begin
  for r in select * from (values
    ('public._figher(uuid)', '6f1bd2b6f1c34bf46a90192f23d17cb8'),
    ('public.my_box_audiences()', 'a8c137dd7dab2aea0ac5d34b3d3dda5c'),
    ('public._element_media_readable(text)', 'beb887c1ade1489676950fafe6e9fff8')
  ) as f(signature, attendu) loop
    if (select md5(regexp_replace(btrim(prosrc, E' \n\t\r'), '\s+', ' ', 'g')) from pg_proc
         where oid = r.signature::regprocedure) is distinct from r.attendu then
      raise exception '% a changé : relire avant de la remplacer', r.signature;
    end if;
  end loop;
  if exists (select 1 from public.objectives where club_at is not null) then
    raise exception 'une Vision est ouverte au Club : la refermer avec son auteur avant de retirer la colonne';
  end if;
end $mig$;

create or replace function public._figher(p_user uuid)
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
declare
  v_pass jsonb; v_email text; v_num int; v_thp boolean; v_st text; v_comp boolean := false;
  v_h boolean; v_o boolean; v_r boolean; v_t boolean;
begin
  if p_user is null then
    return jsonb_build_object('signed_in', false, 'complete', false, 'remplies', 0, 'habit', false,
      'thp', false, 'number', null, 'annual', false, 'trial', false, 'comp', false, 'member', false);
  end if;
  v_pass := public._totehm_complete(p_user);
  v_h := coalesce((v_pass->>'habits')::boolean, false);
  v_o := coalesce((v_pass->>'objectives')::boolean, false);
  v_r := coalesce((v_pass->>'repulsions')::boolean, false);
  v_t := coalesce((v_pass->>'any')::boolean, false);
  select lower(u.email) into v_email from auth.users u where u.id = p_user;
  v_num := public._thp_number(p_user);
  v_thp := public._art_owns_thp(p_user);
  if v_email is not null then
    select exists(select 1 from public.figher_comps c where c.email = v_email
                   and (c.expires_at is null or c.expires_at > now())) into v_comp;
  end if;
  select s.status into v_st from public.subscriptions s where s.user_id = p_user;
  return jsonb_build_object(
    'signed_in', true, 'complete', coalesce((v_pass->>'complete')::boolean, false),
    'remplies', coalesce((v_pass->>'remplies')::int, 0),
    'habit', v_h,
    'views', jsonb_build_object('habits', v_h, 'objectives', v_o, 'repulsions', v_r,
      'wisdom', coalesce((v_pass->>'wisdom')::boolean, false),
      'visions', coalesce((v_pass->>'visions')::boolean, false)),
    -- Ce qui MANQUE pour entrer, pour que la page le dise sans recomposer la règle.
    'needs', case when v_t then '[]'::jsonb else '["totehm"]'::jsonb end,
    -- Métadonnées conservées pour les consommateurs anciens : aucune de ces clés n'est une
    -- condition Club ; le numéro reste celui du THP possédé.
    'thp', v_thp, 'number', v_num, 'annual', coalesce(v_st in ('active','trialing'), false),
    'trial', coalesce(v_st = 'trialing', false), 'comp', v_comp,
    -- ⚠️ LA RÈGLE, ICI ET NULLE PART AILLEURS : avoir un TOTEHM, c'est-à-dire une box écrite, dans n'importe quelle vue.
    'member', v_t);
end $function$;

create or replace function public._element_media_readable(p_name text)
 returns boolean
 language sql
 stable security definer
 set search_path to ''
as $function$
  select exists (
    select 1 from public.element_media m
     where m.removed_at is null
       and (m.path = p_name or m.path || '.jpg' = p_name)
       and (m.user_id = auth.uid()
            or public._box_shared(m.user_id,
                 public._box_audience(m.user_id, case m.kind when 'o' then 't' else m.kind end, m.ref))));
$function$;

create or replace function public.my_box_audiences()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  return jsonb_build_object('ok', true,
    'h', coalesce((select jsonb_object_agg(habit_text, audience) from public.habit_audience where user_id = v_uid), '{}'::jsonb),
    't', coalesce((select jsonb_object_agg(id::text, audience) from public.objectives where user_id = v_uid), '{}'::jsonb),
    'r', coalesce((select jsonb_object_agg(id::text, audience) from public.repulsions where user_id = v_uid), '{}'::jsonb),
    'w', coalesce((select jsonb_object_agg(id::text, audience) from public.stories     where user_id = v_uid), '{}'::jsonb),
    'v', coalesce((select jsonb_object_agg(id::text, audience) from public.visions    where user_id = v_uid), '{}'::jsonb));
end $function$;

drop function public.club_visions(timestamptz, uuid, integer);
drop function public.vision_club_set(uuid, boolean);
drop function public._vision_in_club(uuid, text, uuid);
drop trigger vision_club_guard on public.objectives;
drop function public._vision_club_guard();
drop index public.objectives_club;
alter table public.objectives drop column club_at;
