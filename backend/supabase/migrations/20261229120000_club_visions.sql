-- [CLUB] ══ WHAT WE WANT : LES VISIONS QUE CHAQUE MEMBRE OUVRE AU FIGHER CLUB ══════════════════
-- Wah : « Sur figher.club, on doit trouver la même vue de droite mais avec tout le monde ».
-- L'accord est PROPRE À UNE VISION (`club_at`) et à elle seule : rien ne s'ouvre sans le geste de son auteur.
-- Ce n'est PAS le niveau `figher` de `box_audience_set` : celui-là monte tout le TOTEHM à `figher`, et la lecture
-- d'un créateur (`totehm_read`, `_shared_with_me`) remplacerait sa porte d'abonnement. Ici la box reste
-- « subscribers », l'abonnement garde sa valeur, et seuls sa phrase, ses intentions et ses médias vont au Club.
-- Une box redevenue privée, ou une Vision qui reçoit une date (elle devient un objectif), quitte le Club d'elle-même.
--
-- Remplacement EXACT, vérifié : si une de ces fonctions a changé en base, tout s'annule.
do $mig$
declare r record;
begin
  for r in select * from (values
    ('public.my_box_audiences()', '7fd929dc5a0d0b77fa6b2a98bd385fe6'),
    ('public._element_media_readable(text)', '17f8ae75a27e1dd8150101800c0cf459')
  ) as f(signature, attendu) loop
    if (select md5(regexp_replace(btrim(prosrc, E' \n\t\r'), '\s+', ' ', 'g')) from pg_proc
         where oid = r.signature::regprocedure) is distinct from r.attendu then
      raise exception '% a changé : relire avant de la remplacer', r.signature;
    end if;
  end loop;
end $mig$;

alter table public.objectives add column club_at timestamptz;
comment on column public.objectives.club_at is '[CLUB] Vision ouverte aux membres du Figher Club par son auteur ; null = non.';
create index objectives_club on public.objectives (club_at desc) where club_at is not null;

create function public._vision_club_guard()
returns trigger language plpgsql set search_path to ''
as $$
begin
  if new.club_at is not null and (new.target_at is not null or new.audience = 'private') then new.club_at := null; end if;
  return new;
end $$;
revoke all on function public._vision_club_guard() from public, anon, authenticated;
create trigger vision_club_guard before insert or update on public.objectives
  for each row when (new.club_at is not null) execute function public._vision_club_guard();

-- Cette Vision est-elle au Club, pour CETTE personne ? Un membre coupé par l'auteur ne la voit pas.
create function public._vision_in_club(p_owner uuid, p_ref text, p_viewer uuid)
returns boolean language plpgsql stable security definer set search_path to ''
as $$
begin
  if p_viewer is null or not exists (select 1 from public.objectives o
       where o.user_id = p_owner and o.id::text = p_ref and o.club_at is not null and o.target_at is null
         and o.audience <> 'private' and coalesce(o.status, 'active') = 'active')
     or exists (select 1 from public.creator_bans b where b.creator_id = p_owner and b.fan_id = p_viewer) then
    return false;
  end if;
  return public._is_figher(p_viewer);
end $$;
revoke all on function public._vision_in_club(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public._vision_in_club(uuid, text, uuid) to service_role;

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
                 public._box_audience(m.user_id, case m.kind when 'o' then 't' else m.kind end, m.ref))
            or (m.kind = 'v' and public._vision_in_club(m.user_id, m.ref, auth.uid()))));
$function$;

-- Ouvrir au Club ouvre aussi la box aux abonnés ; refermer la laisse à ses abonnés.
create function public.vision_club_set(p_id uuid, p_on boolean)
returns jsonb language plpgsql security definer set search_path to ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if p_on is null then return jsonb_build_object('ok', false, 'why', 'audience'); end if;
  if p_on and not public._is_figher(v_uid) then return jsonb_build_object('ok', false, 'why', 'figher'); end if;
  update public.objectives
     set audience = case when p_on and audience = 'private' then 'subscribers' else audience end,
         club_at = case when p_on then coalesce(club_at, now()) end
   where id = p_id and user_id = v_uid and target_at is null and coalesce(status, 'active') = 'active';
  if not found then return jsonb_build_object('ok', false, 'why', 'not_mine'); end if;
  perform public._totehm_audience_recalc(v_uid);
  return jsonb_build_object('ok', true, 'club', p_on);
end $$;
revoke all on function public.vision_club_set(uuid, boolean) from public, anon;
grant execute on function public.vision_club_set(uuid, boolean) to authenticated, service_role;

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
    'v', coalesce((select jsonb_object_agg(id::text, audience) from public.visions    where user_id = v_uid), '{}'::jsonb),
    'club', coalesce((select jsonb_agg(id) from public.objectives where user_id = v_uid and club_at is not null), '[]'::jsonb));
end $function$;

-- La vue : une photo (ou une vidéo), un désir, son auteur ; la plus récemment partagée d'abord.
create function public.club_visions(p_before timestamptz default null, p_before_id uuid default null, p_limit integer default 24)
returns jsonb language plpgsql stable security definer set search_path to ''
as $$
declare v_uid uuid := auth.uid(); v_n int := least(greatest(coalesce(p_limit, 24), 1), 48); v_items jsonb;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if not public._is_figher(v_uid) then return jsonb_build_object('ok', false, 'why', 'figher'); end if;
  select coalesce(jsonb_agg(to_jsonb(z) order by z.at desc, z.id desc), '[]'::jsonb) into v_items from (
    select m.id, o.id as vision, o.text, to_jsonb(coalesce(o."is", '{}'::text[])) as "is", p.pseudo,
           m.path, m.mime, greatest(m.created_at, o.club_at) as at, o.user_id = v_uid as mine
      from public.objectives o
      join public.element_media m on m.user_id = o.user_id and m.kind = 'v' and m.ref = o.id::text and m.removed_at is null
      join public.profiles p on p.id = o.user_id
     where o.club_at is not null and o.target_at is null and o.audience <> 'private'
       and coalesce(o.status, 'active') = 'active' and btrim(coalesce(o.text, '')) <> ''
       and (m.mime like 'image/%' or m.mime like 'video/%') and p.pseudo is not null
       and not exists (select 1 from public.creator_bans b where b.creator_id = o.user_id and b.fan_id = v_uid)
       and (p_before is null or (greatest(m.created_at, o.club_at), m.id) < (p_before, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000'::uuid)))
     order by greatest(m.created_at, o.club_at) desc, m.id desc
     limit v_n + 1) z;
  return jsonb_build_object('ok', true, 'more', jsonb_array_length(v_items) > v_n,
    'items', case when jsonb_array_length(v_items) > v_n then v_items - v_n else v_items end);
end $$;
revoke all on function public.club_visions(timestamptz, uuid, integer) from public, anon;
grant execute on function public.club_visions(timestamptz, uuid, integer) to authenticated, service_role;
