-- ══════════════════════════════════════════════════════════════════════
-- TOTEHM · 07/12/2026 — ENTRER AVEC SON TOTEHM (son NOM), OU AVEC SON EMAIL
-- ══════════════════════════════════════════════════════════════════════
-- Wah : « en haut, simplement CONNECT, puisqu'ensuite on a deux possibilités : se connecter avec son
-- TOTEHM sur totehm.com, ou via son email et un code de confirmation ».
--
-- WITH MY TOTEHM = on tape le NOM de son TOTEHM ; le code part à l'email de ce TOTEHM, jamais montré.
-- La fonction Edge `sso-name` fait tout au serveur (le nom → le compte → l'email → le code, puis la
-- vérification) ; la page ne voit JAMAIS l'email. Les noms sont déjà publics (recherche, `/@nom`) :
-- dire « aucun TOTEHM à ce nom » n'apprend rien de plus.
--
-- `sso_name_tries` borne les abus : chaque envoi et chaque essai de code, avec l'IP HACHÉE (jamais
-- en clair). RLS sans politique, serveur seul ; `sso_name_user` aussi.
-- ══════════════════════════════════════════════════════════════════════

create table if not exists public.sso_name_tries (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('send', 'verify')),
  name_key text not null,
  ip_hash text not null,
  ok boolean not null default false,
  created_at timestamptz not null default now()
);
comment on table public.sso_name_tries is
  '[COM] Connexion par le NOM du TOTEHM (07/12) : chaque envoi de code et chaque essai, pour borner les abus (IP hachée). Serveur seul, via sso-name.';
alter table public.sso_name_tries enable row level security;
create index if not exists sso_name_tries_name_idx on public.sso_name_tries (name_key, created_at desc);
create index if not exists sso_name_tries_ip_idx on public.sso_name_tries (ip_hash, created_at desc);

-- Le compte d'un NOM de TOTEHM — la même clé que l'index unique `profiles_lower_pseudo_unique`.
create or replace function public.sso_name_user(p_name text)
returns uuid
language sql
stable
security definer
set search_path to 'public'
as $$
  select id from public.profiles where lower(btrim(pseudo)) = lower(btrim(p_name)) limit 1;
$$;

revoke all on table public.sso_name_tries from public, anon, authenticated;
revoke all on function public.sso_name_user(text) from public, anon, authenticated;
grant execute on function public.sso_name_user(text) to service_role;
