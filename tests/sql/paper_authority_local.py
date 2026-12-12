#!/usr/bin/env python3
"""Emit a synthetic Paper catalog and the repository's existing financial DDL."""
import contextlib
import io

# Reuse the existing Postgres fixture's small set of baseline tables and SQL
# extraction for schema already present in hosted Supabase.
with contextlib.redirect_stdout(io.StringIO()):
    from club_gallery_local import parts, function, table

MARKET = '20260930_la_source_unique.sql'
LEDGER = '20260923_le_club_l_espace_la_boite.sql'
CLUB = '20261016090000_club_ouvert_trois_objets.sql'

print(''.join(parts))
print("""
alter table auth.users add column email_confirmed_at timestamptz;
alter table public.stoner_access
  add column stripe_session_id text,
  add column granted_at timestamptz default now();
alter table public.artworks
  add column reserved_for uuid,
  add column reserved_until timestamptz,
  add column sold_to uuid;
""")
print(table('market_incidents', MARKET))
print(table('member_ledger', LEDGER))
for name in (
    '_art_append_only', '_market_incident', '_thp_mint_on_access', 'art_settle',
    '_art_media', 'my_collection', 'art_list', 'art_unlist', 'art_primary_reserve', 'art_resale_reserve',
):
    print(function(name, MARKET))
print(function('_balances', LEDGER))
print(function('_figher', CLUB))
print("""
create trigger art_transfers_append_only before update or delete on public.art_transfers
  for each row execute function public._art_append_only();
create trigger stoner_access_mint after insert on public.stoner_access
  for each row execute function public._thp_mint_on_access();

update public.artworks set edition_sold=6,currency='usd' where slug='totehmpaper';

-- Mirror five email-only test checkouts and a grant. Add a synthetic live
-- checkout plus an unexplained counter gap to exercise both historical outcomes.
alter table public.stoner_access disable trigger stoner_access_mint;
insert into auth.users(id,email,email_confirmed_at) values
 ('10000000-0000-0000-0000-000000000001','grant@example.test',now());
insert into public.stoner_access(email,source,stripe_session_id,granted_at) values
 ('grant@example.test','grant',null,'2026-09-10 12:00Z');
insert into public.stoner_access(email,source,stripe_session_id,granted_at)
select 'legacy-' || n || '@example.test','stripe',
       case when n=6 then 'cs_live_legacy_proof' else 'cs_test_legacy_' || n end,
       '2026-09-10 12:00Z'::timestamptz + n * interval '1 minute'
  from generate_series(1,6) n;
insert into public.art_editions(artwork_id,edition_no,owner_id,owner_email,acquired_at)
select a.id,row_number() over (order by s.granted_at),u.id,s.email,s.granted_at
  from public.artworks a cross join public.stoner_access s
  left join auth.users u on u.email = s.email where a.slug = 'totehmpaper';
insert into public.art_transfers(edition_id,kind,to_user,to_email,currency,created_at)
select id,'backfill',owner_id,owner_email,'usd',acquired_at from public.art_editions;
update public.artworks set edition_sold = 8 where slug = 'totehmpaper';
alter table public.stoner_access enable trigger stoner_access_mint;
""")
