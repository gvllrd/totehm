-- [CLUB] ══ SIGNALER UNE PHOTO DE « WHAT WE WANT » ══════════════════════════════════════════════
-- Un membre signale une photo : elle disparaît POUR LUI tout de suite, pour les autres seulement si l'administrateur
-- (`boutique_admins`) tranche. Il les reçoit dans la même lecture (`club_visions` → `reports`), aucun email, aucun appel de plus.
-- « Removed » retire la Vision du Club et l'empêche d'y revenir ; elle reste dans le TOTEHM de son auteur et chez ses abonnés.
-- Le signalement n'est lisible de personne d'autre, et l'administrateur ne reçoit pas le nom de qui a signalé.
do $mig$
declare r record;
begin
  for r in select * from (values
    ('public.club_visions(timestamptz,uuid,integer)', 'bfb55a5136f276273cd255cf59fd0924'),
    ('public.vision_club_set(uuid,boolean)', '74243ba4f9f9ff13ee3959261d490f20'),
    ('public._vision_in_club(uuid,text,uuid)', 'a4a7a195df662cbe5111adcaae42a0f5'),
    ('public._vision_club_guard()', '6f2493398f1761ea1f55ba64a6bc9d5d')
  ) as f(signature, attendu) loop
    if (select md5(regexp_replace(btrim(prosrc, E' \n\t\r'), '\s+', ' ', 'g')) from pg_proc
         where oid = r.signature::regprocedure) is distinct from r.attendu then
      raise exception '% a changé : relire avant de la remplacer', r.signature;
    end if;
  end loop;
end $mig$;

create table public.club_reports (
  id bigint generated always as identity primary key,
  vision uuid not null references public.objectives(id) on delete cascade,
  media uuid not null references public.element_media(id) on delete cascade,
  reporter uuid references auth.users(id) on delete set null,
  reason text not null check (reason in ('nudity', 'violence', 'consent', 'other')),
  at timestamptz not null default now(),
  decision text check (decision in ('kept', 'removed')),
  decided_at timestamptz,
  unique (reporter, media)
);
comment on table public.club_reports is '[CLUB] Signalements des photos de What we want ; écrits et lus par RPC seulement.';
alter table public.club_reports enable row level security;
revoke all on public.club_reports from public, anon, authenticated;
create index club_reports_vision on public.club_reports (vision);
create index club_reports_media on public.club_reports (media);

create function public._vision_removed(p_id uuid)
returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.club_reports where vision = p_id and decision = 'removed') $$;
revoke all on function public._vision_removed(uuid) from public, anon, authenticated;
grant execute on function public._vision_removed(uuid) to service_role;

-- `security definer` : l'auteur peut écrire sa ligne sans passer par la RPC ; une Vision retirée ne revient pas pour autant.
create or replace function public._vision_club_guard()
returns trigger language plpgsql security definer set search_path to ''
as $$
begin
  if new.club_at is not null and (new.target_at is not null or new.audience = 'private' or public._vision_removed(new.id)) then new.club_at := null; end if;
  return new;
end $$;

-- L'administrateur lit toute photo ouverte au Club, même d'un auteur qui l'a coupé : sinon couper suffirait à échapper à la modération.
create or replace function public._vision_in_club(p_owner uuid, p_ref text, p_viewer uuid)
returns boolean language plpgsql stable security definer set search_path to ''
as $$
begin
  if p_viewer is null or not exists (select 1 from public.objectives o
       where o.user_id = p_owner and o.id::text = p_ref and o.club_at is not null and o.target_at is null
         and o.audience <> 'private' and coalesce(o.status, 'active') = 'active') then return false; end if;
  if public._boutique_admin(p_viewer) then return true; end if;
  if exists (select 1 from public.creator_bans b where b.creator_id = p_owner and b.fan_id = p_viewer) then return false; end if;
  return public._is_figher(p_viewer);
end $$;

create or replace function public.vision_club_set(p_id uuid, p_on boolean)
returns jsonb language plpgsql security definer set search_path to ''
as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if p_on is null then return jsonb_build_object('ok', false, 'why', 'audience'); end if;
  if p_on and not public._is_figher(v_uid) then return jsonb_build_object('ok', false, 'why', 'figher'); end if;
  if p_on and exists (select 1 from public.objectives where id = p_id and user_id = v_uid) and public._vision_removed(p_id) then
    return jsonb_build_object('ok', false, 'why', 'removed'); end if;
  update public.objectives
     set audience = case when p_on and audience = 'private' then 'subscribers' else audience end,
         club_at = case when p_on then coalesce(club_at, now()) end
   where id = p_id and user_id = v_uid and target_at is null and coalesce(status, 'active') = 'active';
  if not found then return jsonb_build_object('ok', false, 'why', 'not_mine'); end if;
  perform public._totehm_audience_recalc(v_uid);
  return jsonb_build_object('ok', true, 'club', p_on);
end $$;

-- Vingt signalements par jour et par membre. Signaler deux fois la même photo ne change rien.
create function public.club_vision_report(p_media uuid, p_reason text)
returns jsonb language plpgsql security definer set search_path to ''
as $$
declare v_uid uuid := auth.uid(); m record;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if p_reason is null or p_reason not in ('nudity', 'violence', 'consent', 'other') then return jsonb_build_object('ok', false, 'why', 'reason'); end if;
  select e.user_id, e.ref into m from public.element_media e where e.id = p_media and e.kind = 'v' and e.removed_at is null;
  if m.user_id is null or m.user_id = v_uid or not public._vision_in_club(m.user_id, m.ref, v_uid) then
    return jsonb_build_object('ok', false, 'why', 'not_found'); end if;
  if (select count(*) from public.club_reports where reporter = v_uid and at > now() - interval '1 day') >= 20 then
    return jsonb_build_object('ok', false, 'why', 'limit'); end if;
  insert into public.club_reports (vision, media, reporter, reason) values (m.ref::uuid, p_media, v_uid, p_reason)
    on conflict (reporter, media) do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.club_vision_report(uuid, text) from public, anon;
grant execute on function public.club_vision_report(uuid, text) to authenticated, service_role;

create function public.club_report_decide(p_vision uuid, p_remove boolean)
returns jsonb language plpgsql security definer set search_path to ''
as $$
begin
  if not public._boutique_admin(auth.uid()) then return jsonb_build_object('ok', false, 'why', 'admin'); end if;
  if p_remove is null then return jsonb_build_object('ok', false, 'why', 'decision'); end if;
  update public.club_reports set decision = case when p_remove then 'removed' else 'kept' end, decided_at = now()
   where vision = p_vision and decision is null;
  if not found then return jsonb_build_object('ok', false, 'why', 'not_found'); end if;
  if p_remove then update public.objectives set club_at = null where id = p_vision; end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.club_report_decide(uuid, boolean) from public, anon;
grant execute on function public.club_report_decide(uuid, boolean) to authenticated, service_role;

create or replace function public.club_visions(p_before timestamptz default null, p_before_id uuid default null, p_limit integer default 24)
returns jsonb language plpgsql stable security definer set search_path to ''
as $$
declare v_uid uuid := auth.uid(); v_n int := least(greatest(coalesce(p_limit, 24), 1), 48); v_items jsonb; v_out jsonb; v_admin boolean;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  v_admin := public._boutique_admin(v_uid);
  if not v_admin and not public._is_figher(v_uid) then return jsonb_build_object('ok', false, 'why', 'figher'); end if;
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
       and not exists (select 1 from public.club_reports r where r.media = m.id and r.reporter = v_uid)
       and (p_before is null or (greatest(m.created_at, o.club_at), m.id) < (p_before, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000'::uuid)))
     order by greatest(m.created_at, o.club_at) desc, m.id desc
     limit v_n + 1) z;
  v_out := jsonb_build_object('ok', true, 'report', true, 'more', jsonb_array_length(v_items) > v_n,
    'items', case when jsonb_array_length(v_items) > v_n then v_items - v_n else v_items end);
  if v_admin and p_before is null then
    v_out := v_out || jsonb_build_object('reports', (select coalesce(jsonb_agg(to_jsonb(y) order by y.n desc, y.at), '[]'::jsonb) from (
      select m.id, o.id as vision, o.text, to_jsonb(coalesce(o."is", '{}'::text[])) as "is", p.pseudo, m.path, m.mime,
             false as mine, count(*)::int as n, min(r.at) as at, to_jsonb(array_agg(distinct r.reason)) as reasons
        from public.club_reports r
        join public.objectives o on o.id = r.vision and o.club_at is not null
        join public.element_media m on m.id = r.media and m.removed_at is null
        join public.profiles p on p.id = o.user_id
       where r.decision is null group by m.id, o.id, p.pseudo limit 48) y));
  end if;
  return v_out;
end $$;
