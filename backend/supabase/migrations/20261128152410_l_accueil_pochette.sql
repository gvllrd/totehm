-- ═══════════════════════════════════════════════════════════════════════
-- BOUTIQUE · L'ACCUEIL « POCHETTE » · 28/11/2026
-- ═══════════════════════════════════════════════════════════════════════
-- higher.boutique se pilote comme totehm.com : le HIGHER au centre, les touches
-- de la manette, le manche. Ce que la base apporte à ce nouvel accueil :
--
-- 1. LA MÉTHODE STONER, EN IMAGES, SANS LES MOTS. Wah : « je veux toute la
--    méthode stoner MAIS sans les phrases en quantico coral qui explique chaque
--    animation » · « si l'utilisateur souhaite en savoir plus, il va sur
--    totehm.space acheter notamment un totehmpaper ». Un tap sur le Higher joue
--    les onze films ; ils deviennent PUBLICS (le seau ne contient qu'eux). Le
--    sens — les phrases, les explications neurologiques — reste sur
--    totehm.space, avec le Totehmpaper ; `stoner-gate` y signe toujours.
--
-- 2. ← ET → : MES MÉDIAS PHOTO, MES SPOTS PHOTO. Wah : « la vue de gauche permet
--    de choisir directement un media à totehmiser et la vue de droite lance un
--    spot à totehmiser ». Exactement ce que `_box_shots` sait relire au paiement :
--    une IMAGE d'une box encore vivante (`_element_ok`), un spot PUBLIÉ avec sa
--    photo, dont la Habit vit encore dans le TOTEHM. La session décide, jamais
--    un paramètre ; un invité ne lit rien.
--
-- 3. LE CONTACT. Wah : « mettre l'email news et la prise de contact dans le
--    dashboard ». higher.boutique n'a AUCUN serveur de messagerie déclaré (MX,
--    mesuré le 28/11) : `hello@higher.boutique` ne reçoit rien. Le formulaire
--    écrit ici, par la fonction `contact` seule, qui relaie aux administrateurs.
-- ═══════════════════════════════════════════════════════════════════════

-- 1 ─────────────────────────────────────────────────────────────────────
update storage.buckets set public = true where id = 'stoner-method';

-- 2 ─────────────────────────────────────────────────────────────────────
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
    from (select em.id, em.kind, em.ref, em.path, em.name, em.created_at
            from public.element_media em
           where em.user_id = auth.uid()
             and em.removed_at is null
             and coalesce(em.mime, '') like 'image/%'
             and em.kind in ('h', 'o', 'r', 'w', 'v')
             and public._element_ok(em.user_id, em.kind, em.ref)
           order by em.created_at desc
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
    from (select sp.spot_id, sp.habit, sp.photo, sp.place, sp.venue, sp.city, sp.starts_at
            from public.spot_plans sp
           where sp.user_id = auth.uid()
             and sp.status = 'published'
             and btrim(coalesce(sp.photo, '')) <> ''
             and btrim(coalesce(sp.habit, '')) <> ''
             and exists (select 1 from public.totehms t, jsonb_array_elements(coalesce(t.habits, '[]'::jsonb)) h
                          where t.user_id = sp.user_id and h->>'t' = sp.habit)
           order by sp.starts_at desc
           limit greatest(1, least(coalesce(p_limit, 120), 300))) s;
$function$;

-- 3 ─────────────────────────────────────────────────────────────────────
create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email      text not null check (char_length(email) between 3 and 254),
  message    text not null check (char_length(message) between 2 and 2000),
  user_id    uuid,            -- le compte, s'il y en a un, lu par la session ; JAMAIS de clé vers auth.users (backend/CLAUDE.md)
  ip_hash    text,            -- l'adresse IP HACHÉE, pour la limite : jamais en clair
  sent_at    timestamptz,
  error      text
);
alter table public.contact_messages enable row level security;
comment on table public.contact_messages is
  '[BOUTIQUE] Le formulaire de contact du verso du Higher (MY ACCOUNT) : écrit et lu par la fonction `contact` seule (RLS sans politique), relayé par email aux administrateurs — higher.boutique ne reçoit aucun email.';
create index if not exists contact_messages_recent_idx on public.contact_messages (created_at desc);
create index if not exists contact_messages_ip_idx on public.contact_messages (ip_hash, created_at desc);
revoke all on public.contact_messages from anon, authenticated;

-- Les grants APRÈS le dernier `create` (CLAUDE.md).
revoke all on function public.my_media_shots(integer) from public, anon;
grant execute on function public.my_media_shots(integer) to authenticated;
revoke all on function public.my_spot_shots(integer) from public, anon;
grant execute on function public.my_spot_shots(integer) to authenticated;
