-- ═══════════════════════════════════════════════════════════════════════
-- TOTEHM · 19/12/2026 — CONQUER THE WORLD : LES CRÉATEURS
-- ═══════════════════════════════════════════════════════════════════════
-- Wah : « créer des templates emails puissants, personnalisés pour chaque
-- influenceur… un système de vente ». Le système existe (prospects, grand
-- livre, mots en base, relance à J+5, envoi par `atelier`) : on lui ajoute
-- un segment `creator` au lieu d'en construire un second.
--
--   · `outreach_prospects` gagne les chiffres d'un créateur (abonnés, vues,
--     dernière vidéo), son profil (grind · mode · educateur) et un jeton de
--     désinscription ;
--   · `outreach_settings` garde les nombres de la projection, en base : Wah
--     change la part créateur, la TVA ou le taux de conversion sans déployer ;
--   · `outreach_claim` rend ces chiffres et calcule `proj_net` en SQL, avec
--     la même formule que le contrat : membres × prix hors TVA × part ;
--   · `outreach_stop` : le lien de désinscription, une ligne, sans retour.
--
-- RÈGLE : une valeur manquante = pas d'envoi. `atelier` refuse un email où
-- reste un {{champ}} ; la ligne revient à la file avec « missing:champ ».
-- Tant que `sender_footer` (raison sociale + adresse) et le prix d'exemple
-- sont vides, AUCUN email créateur ne peut partir.
-- ═══════════════════════════════════════════════════════════════════════

do $$
declare c text;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.outreach_prospects'::regclass and contype = 'c'
              and pg_get_constraintdef(oid) like '%segment%' loop
    execute format('alter table public.outreach_prospects drop constraint %I', c);
  end loop;
end $$;

alter table public.outreach_prospects
  add constraint outreach_prospects_segment_check
  check (segment in ('gallery', 'hotel', 'concierge', 'leather', 'creator', 'other'));

alter table public.outreach_prospects
  add column if not exists first_name    text check (first_name is null or char_length(first_name) <= 60),
  add column if not exists platform      text check (platform is null or platform in ('youtube', 'instagram', 'tiktok', 'twitch', 'x', 'other')),
  add column if not exists channel       text check (channel is null or char_length(channel) <= 120),
  add column if not exists followers     int  check (followers is null or followers >= 0),
  add column if not exists avg_views     int  check (avg_views is null or avg_views >= 0),
  add column if not exists last_video    text check (last_video is null or char_length(last_video) <= 160),
  add column if not exists profile       text check (profile is null or profile in ('grind', 'mode', 'educateur')),
  add column if not exists proj_members  int  check (proj_members is null or proj_members > 0),
  add column if not exists annual_price  numeric(10,2) check (annual_price is null or annual_price > 0),
  add column if not exists enriched_at   timestamptz,
  add column if not exists stop_token    uuid not null default gen_random_uuid();

create unique index if not exists outreach_prospects_stop_token on public.outreach_prospects (stop_token);

create table if not exists public.outreach_settings (
  key        text primary key,
  value      text not null default '',
  note       text,
  updated_at timestamptz not null default now()
);
alter table public.outreach_settings enable row level security;
comment on table public.outreach_settings is
  '[BOUTIQUE+COM] Les nombres et la signature de la prospection, en base : part créateur, TVA, taux de conversion, prix d''exemple, pied de mail légal. Lu par `outreach_claim`, jamais par une page.';

insert into public.outreach_settings(key, value, note) values
('creator_share',        '80',    'Part du créateur en %, sur le prix HORS TVA. Base HT/TTC à confirmer par le fiscaliste (COM-03).'),
('vat_rate',             '23',    'TVA en % pour la projection (Portugal, hypothèse prudente).'),
('conversion_rate',      '0.005', 'Hypothèse : part des abonnés qui paient, si `proj_members` est vide. 0.005 = 0,5 %.'),
('default_annual_price', '',      'Prix annuel d''exemple en € TTC si le prospect n''en a pas. VIDE = aucun email créateur ne part.'),
('sender_footer',        '',      'Raison sociale + adresse postale. VIDE = aucun email créateur ne part.'),
('stop_url',             'https://abujjbkbbiumxrokozph.supabase.co/functions/v1/atelier?stop=', 'Base du lien de désinscription.')
on conflict (key) do nothing;

-- ─── LA RÉSERVATION — mêmes règles, plus les chiffres du créateur ─────
create or replace function public.outreach_claim(p_kind text, p_city text default null, p_limit int default 10)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v jsonb; s jsonb;
  v_share numeric; v_vat numeric; v_conv numeric; v_price numeric;
begin
  if p_kind not in ('first', 'followup') then return jsonb_build_object('error', 'bad_kind'); end if;
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) into s from public.outreach_settings;
  v_share := nullif(s->>'creator_share', '')::numeric;
  v_vat   := coalesce(nullif(s->>'vat_rate', '')::numeric, 0);
  v_conv  := nullif(s->>'conversion_rate', '')::numeric;
  v_price := nullif(s->>'default_annual_price', '')::numeric;
  with pris as (
    update public.outreach_prospects q
       set status       = case when p_kind = 'first' then 'contacted' else 'followed' end,
           contacted_at = case when p_kind = 'first' then now() else contacted_at end,
           followed_at  = case when p_kind = 'followup' then now() else followed_at end,
           updated_at   = now()
     where q.id in (
       select id from public.outreach_prospects
        where email is not null
          and (p_city is null or lower(city) = lower(p_city))
          and ((p_kind = 'first'    and status = 'to_contact')
            or (p_kind = 'followup' and status = 'contacted' and contacted_at < now() - interval '5 days'))
        order by rank desc, created_at
        limit greatest(1, least(coalesce(p_limit, 10), 40))
        for update skip locked)
    returning q.*),
  chiffres as (
    select p.*,
           coalesce(p.proj_members, nullif(round(p.followers * v_conv)::int, 0)) as m,
           coalesce(p.annual_price, v_price) as prix
      from pris p)
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', id, 'segment', segment, 'name', name, 'city', city, 'email', email,
           'first_name', first_name, 'platform', platform, 'channel', channel,
           'followers', followers, 'avg_views', avg_views, 'last_video', last_video,
           'profile', profile, 'proj_members', m, 'annual_price', prix,
           -- La même formule que le contrat, arrondie à la dizaine : on montre un ordre de grandeur, pas une promesse.
           'proj_net', round(m * prix / (1 + v_vat / 100) * v_share / 100 / 10) * 10,
           'stop_token', stop_token)), '[]'::jsonb)
    into v from chiffres;
  return jsonb_build_object('ok', true, 'jobs', v,
    'settings', s - 'conversion_rate' - 'default_annual_price' - 'vat_rate',
    'templates', coalesce((select jsonb_object_agg(slug, jsonb_build_object('subject', subject, 'body', body))
                             from public.outreach_templates), '{}'::jsonb));
end $function$;

-- ─── L'AJOUT PAR LOT — les colonnes du créateur en plus ───────────────
create or replace function public.outreach_add(p_rows jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_uid uuid := auth.uid(); n int := 0; r jsonb;
begin
  if not public._boutique_admin(v_uid) then return jsonb_build_object('error', 'forbidden'); end if;
  if jsonb_typeof(p_rows) <> 'array' then return jsonb_build_object('error', 'bad_rows'); end if;
  for r in select * from jsonb_array_elements(p_rows) limit 200 loop
    begin
      insert into public.outreach_prospects(segment, name, city, country, email, site, social, note, rank,
                                            first_name, platform, channel, followers, avg_views, profile,
                                            proj_members, annual_price)
      values (coalesce(nullif(r->>'segment', ''), 'gallery'),
              left(trim(coalesce(r->>'name', '')), 120),
              left(trim(coalesce(r->>'city', '')), 80),
              nullif(left(trim(coalesce(r->>'country', '')), 80), ''),
              nullif(lower(trim(coalesce(r->>'email', ''))), ''),
              nullif(left(trim(coalesce(r->>'site', '')), 300), ''),
              nullif(left(trim(coalesce(r->>'social', '')), 300), ''),
              nullif(left(trim(coalesce(r->>'note', '')), 500), ''),
              least(3, greatest(0, coalesce((r->>'rank')::int, 1))),
              nullif(left(trim(coalesce(r->>'first_name', '')), 60), ''),
              nullif(lower(trim(coalesce(r->>'platform', ''))), ''),
              nullif(left(trim(coalesce(r->>'channel', '')), 120), ''),
              (r->>'followers')::int,
              (r->>'avg_views')::int,
              nullif(lower(trim(coalesce(r->>'profile', ''))), ''),
              (r->>'proj_members')::int,
              (r->>'annual_price')::numeric);
      n := n + 1;
    exception when unique_violation or check_violation or invalid_text_representation then
      null;
    end;
  end loop;
  return jsonb_build_object('ok', true, 'added', n);
end $function$;

-- ─── LA DÉSINSCRIPTION — un clic, et on n'écrit plus jamais ───────────
create or replace function public.outreach_stop(p_token uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare n int;
begin
  update public.outreach_prospects
     set status = 'stopped', note = left(coalesce(note || ' · ', '') || 'désinscrit ' || to_char(now(), 'DD/MM/YYYY'), 500),
         updated_at = now()
   where stop_token = p_token and status <> 'stopped';
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'stopped', n);
end $function$;

-- ─── LES MOTS DES CRÉATEURS — modifiables dans `outreach_templates` ────
-- Seulement ce qui existe en production : tarif annuel, spots visibles par
-- les subscribers, Map, couper un accès. Pas de ticket pass, pas de
-- rassemblement payant, pas d'offre de commission : rien de tout ça n'est construit.
insert into public.outreach_templates(slug, subject, body) values
('creator_first', '{{first_name}}, une question sur {{channel}}', $t${{first_name}},

J'ai vu « {{last_video}} ». {{followers}} personnes te suivent sur {{platform}}, ~{{avg_views}} vues par vidéo : ces gens te regardent, mais c'est l'algo qui décide qui te voit et combien tu touches.

Un follow ne crée pas de vrais liens. Sur TOTEHM, tu ouvres ta stratégie de vie (Vision, Objectives, Habits, Repulsions, Story) : un livre digital vivant qui s'écrit jour après jour, au rythme des spots où tu fais ce que ton TOTEHM décrit. Tu ne vends pas du contenu : tu monétises tes pas dans le monde.

Tu fixes ton prix annuel et tu gardes {{creator_share}} % du prix hors TVA. Tu choisis les spots que tes subscribers voient sur la Map, et tu peux couper un accès quand tu veux.

Exemple : {{proj_members}} subscribers à {{annual_price}} €/an, c'est environ {{proj_net}} € par an pour toi.

Ça te parle ? Réponds à ce mail, je te montre en 10 minutes.

Wah, fondateur de TOTEHM
https://www.totehm.com

{{sender_footer}}
Ne plus recevoir ces emails : {{stop_link}}$t$),
('creator_grind_first', '{{first_name}}, tes séances valent plus qu''une vue', $t${{first_name}},

J'ai vu « {{last_video}} ». {{followers}} personnes te suivent sur {{platform}} pour ta discipline, ~{{avg_views}} vues par vidéo. Elles regardent ta cadence ; très peu la tiennent.

Sur TOTEHM, tu ouvres ta stratégie (Vision, Objectives, Habits, Repulsions, Story) et tu poses tes spots : là où tu t'entraînes, là où tu bosses. Tes subscribers voient ces spots sur la Map et suivent tes pas sur le terrain. Ton TOTEHM devient un livre digital vivant, écrit par ce que tu fais vraiment.

Tu fixes ton prix annuel, tu gardes {{creator_share}} % du prix hors TVA, et tu peux couper un accès quand tu veux.

Exemple : {{proj_members}} subscribers à {{annual_price}} €/an, c'est environ {{proj_net}} € par an pour toi.

Ça te parle ? Réponds à ce mail, je te montre en 10 minutes.

Wah, fondateur de TOTEHM
https://www.totehm.com

{{sender_footer}}
Ne plus recevoir ces emails : {{stop_link}}$t$),
('creator_mode_first', '{{first_name}}, ton style a une histoire', $t${{first_name}},

J'ai vu « {{last_video}} ». {{followers}} personnes te suivent sur {{platform}} pour ce que tu portes ; presque aucune ne sait pourquoi tu le portes.

Sur TOTEHM, tu ouvres ce qu'il y a derrière : ta Vision, tes Objectives, tes Habits, tes Repulsions et ta Story. Un livre digital vivant, qui s'écrit au fil des spots où tu vis ce que ton TOTEHM décrit. Tes subscribers ne suivent plus une tenue : ils suivent une trajectoire.

Tu fixes ton prix annuel, tu gardes {{creator_share}} % du prix hors TVA, tu choisis les spots visibles sur la Map, et tu peux couper un accès quand tu veux.

Exemple : {{proj_members}} subscribers à {{annual_price}} €/an, c'est environ {{proj_net}} € par an pour toi.

Ça te parle ? Réponds à ce mail, je te montre en 10 minutes.

Wah, fondateur de TOTEHM
https://www.totehm.com

{{sender_footer}}
Ne plus recevoir ces emails : {{stop_link}}$t$),
('creator_educateur_first', '{{first_name}}, ta méthode mérite mieux qu''un tuto gratuit', $t${{first_name}},

J'ai vu « {{last_video}} ». Tu donnes ta méthode à {{followers}} personnes sur {{platform}}, ~{{avg_views}} vues par vidéo, et c'est l'algo qui décide ce que ça te rapporte.

Sur TOTEHM, ta méthode devient ta stratégie de vie ouverte (Vision, Objectives, Habits, Repulsions, Story) : un livre digital vivant qui s'écrit jour après jour, au rythme des spots où tu l'appliques. Ceux qui veulent vraiment apprendre te suivent à l'année.

Tu fixes ton prix annuel, tu gardes {{creator_share}} % du prix hors TVA, tu choisis les spots que tes subscribers voient sur la Map, et tu peux couper un accès quand tu veux.

Exemple : {{proj_members}} subscribers à {{annual_price}} €/an, c'est environ {{proj_net}} € par an pour toi, chaque année.

Ça te parle ? Réponds à ce mail, je te montre en 10 minutes.

Wah, fondateur de TOTEHM
https://www.totehm.com

{{sender_footer}}
Ne plus recevoir ces emails : {{stop_link}}$t$),
('creator_followup', 'Re: {{first_name}}, une question sur {{channel}}', $t${{first_name}},

Je remonte mon message, une seule question : si {{proj_members}} de tes abonnés payaient pour suivre ta route sur le terrain, tu ouvrirais ton TOTEHM ?

Si c'est non, réponds « non » et je ne relance plus.

Wah, fondateur de TOTEHM
https://www.totehm.com

{{sender_footer}}
Ne plus recevoir ces emails : {{stop_link}}$t$)
on conflict (slug) do nothing;

-- ─── GRANTS — après le dernier create : seul le service envoie ────────
revoke execute on function public.outreach_claim(text, text, int) from public, anon, authenticated;
revoke execute on function public.outreach_stop(uuid) from public, anon, authenticated;
revoke execute on function public.outreach_add(jsonb) from public, anon;
grant  execute on function public.outreach_add(jsonb) to authenticated;
