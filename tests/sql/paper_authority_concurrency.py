#!/usr/bin/env python3
"""Run Paper SQL tests and overlapping transactions in a disposable local Postgres."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time

TESTS = Path(__file__).resolve().parent
REPO = TESTS.parents[1]
MIGRATION = REPO / 'backend/supabase/migrations/20261212120000_paper_authority.sql'
PRICE = MIGRATION.with_name('20261230090000_paper_500.sql')
OPENING = REPO / 'backend/supabase/release/paper_open_primary.sql'
ROLLBACK = REPO / 'backend/supabase/rollback/paper_close_sales.sql'
BUYER = '20000000-0000-0000-0000-000000000001'
OTHER_BUYER = '20000000-0000-0000-0000-000000000002'
SELLER = '20000000-0000-0000-0000-000000000003'
CONSENT = 'paper-immediate-access-2026-12-12'


def main():
    bindir = Path(subprocess.check_output(['pg_config', '--bindir'], text=True).strip())
    with tempfile.TemporaryDirectory(prefix='paper-pg-') as cluster:
        data = Path(cluster) / 'data'
        subprocess.run([bindir / 'initdb', '-A', 'trust', '-D', data], check=True, stdout=subprocess.DEVNULL)
        control = [bindir / 'pg_ctl', '-D', data]
        subprocess.run(control + ['-l', str(Path(cluster) / 'server.log'), '-o', f"-h '' -k {cluster}", '-w',
                                  'start'], check=True, stdout=subprocess.DEVNULL)
        psql = [bindir / 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-h', cluster, '-d', 'postgres']

        def sql(statement, **options):
            return subprocess.check_output(psql, text=True, input=statement, **options).strip()

        def run_pair(before_pause, at_same_time):
            # Wait until the first transaction holds the relevant locks.
            env = dict(os.environ, PGAPPNAME='paper-concurrency-first')
            first = subprocess.Popen(
                psql + ['-c', f'begin; {before_pause}; select pg_sleep(0.7); commit;'],
                env=env, text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            )
            try:
                for _ in range(50):
                    if sql("""
                        select exists (select 1 from pg_stat_activity
                          where application_name='paper-concurrency-first' and wait_event='PgSleep');
                    """) == 't':
                        break
                    time.sleep(0.02)
                else:
                    raise RuntimeError('First transaction failed to reach the intended overlap')
                second_output = sql(at_same_time)
                first_output, first_error = first.communicate(timeout=5)
                if first.returncode:
                    raise RuntimeError(first_error)
                first_json = next(line for line in first_output.splitlines() if line.startswith('{'))
                return json.loads(first_json), json.loads(second_output)
            finally:
                if first.poll() is None:
                    first.terminate()
                    first.communicate(timeout=5)

        try:
            sql(subprocess.check_output([sys.executable, TESTS / 'paper_authority_local.py'], text=True))
            sql(MIGRATION.read_text())
            # The price: €500 and 777 signed copies. One offer moves, no assigned number does, and a pending checkout stops it.
            offer = "select to_jsonb(a) from public.artworks a where slug='totehmpaper';"
            registry = "select coalesce(jsonb_agg(to_jsonb(e) order by e.edition_no),'[]') from public.art_editions e;"
            old, numbers = json.loads(sql(offer)), sql(registry)
            for broken, why in (
                ("update public.artworks set paper_primary_open=true where slug='totehmpaper'", 'close the sale first'),
                ("update public.artworks set edition_sold=777 where slug='totehmpaper'", 'already assigned'),
            ):
                refused = subprocess.run(psql, text=True, capture_output=True, input='begin; ' + broken + ';\n' + PRICE.read_text())
                assert refused.returncode and why in refused.stderr, (broken, refused.stderr)
                assert json.loads(sql(offer)) == old, broken
            sql(PRICE.read_text())
            new = json.loads(sql(offer))
            assert (new['price_cents'], new['currency'], new['edition_total']) == (50000, 'eur', 777), new
            assert {k for k in new if new[k] != old[k]} <= {'price_cents', 'currency', 'edition_total'} and sql(registry) == numbers
            print('PASS the price migration sets €500 and 777 copies, and moves no assigned number')
            print(sql((TESTS / 'paper_authority_selftest.sql').read_text()))
            # The opening script changes one flag, or nothing at all.
            sale = "(select id from public.artworks where slug='totehmpaper')"
            for broken, why in (
                ("update public.artworks set price_cents=30000 where slug='totehmpaper'", 'price, currency or edition'),
                ("update public.artworks set currency='usd' where slug='totehmpaper'", 'price, currency or edition'),
                ("update public.artworks set edition_total=776 where slug='totehmpaper'", 'price, currency or edition'),
                ("update public.artworks set edition_sold=0 where slug='totehmpaper'", 'numbers already assigned'),
                ("update public.artworks set edition_sold=777 where slug='totehmpaper'", 'nothing left'),
                ("update public.artworks set paper_resale_open=true where slug='totehmpaper'", 'resale'),
                (f"insert into auth.users(id,email,email_confirmed_at) values ('{BUYER}','parallel@example.test',now()); "
                 f"insert into public.art_reservations(kind,artwork_id,buyer_id,price_cents,currency,until) "
                 f"values ('primary',{sale},'{BUYER}',50000,'eur',now()+interval '1 hour')", 'pending checkout'),
            ):
                before = sql("select to_jsonb(a) from public.artworks a where slug='totehmpaper';")
                refused = subprocess.run(psql, text=True, capture_output=True,
                                         input='begin; ' + broken + ';\n' + OPENING.read_text().replace('begin;', '', 1))
                assert refused.returncode and why in refused.stderr, (broken, refused.stderr)
                assert sql("select to_jsonb(a) from public.artworks a where slug='totehmpaper';") == before, broken
            before = json.loads(sql("select to_jsonb(a) from public.artworks a where slug='totehmpaper';"))
            assert before['paper_primary_open'] is False
            quote = json.loads(sql(OPENING.read_text()))
            assert quote['primary_open'] and not quote['resale_open'], quote
            assert (quote['amount'], quote['currency'], quote['consent_version']) == (50000, 'eur', CONSENT), quote
            after = json.loads(sql("select to_jsonb(a) from public.artworks a where slug='totehmpaper';"))
            assert {k for k in after if after[k] != before[k]} == {'paper_primary_open'}, (before, after)
            sql(ROLLBACK.read_text())
            assert json.loads(sql("select to_jsonb(a) from public.artworks a where slug='totehmpaper';")) == before
            print('PASS opening the primary sale changes one flag, refuses any drift, and closes back to the same row')

            sql(f"""
                update public.artworks set paper_primary_open=true,paper_resale_open=true where slug='totehmpaper';
                update public.art_collections set royalty_bps=900 where slug='totehmpaper';
                insert into auth.users(id,email,email_confirmed_at) values
                  ('{BUYER}','parallel@example.test',now()),
                  ('{OTHER_BUYER}','parallel-other@example.test',now()),
                  ('{SELLER}','legacy-6@example.test',now());
                update public.art_editions set owner_id='{SELLER}', list_price_cents=40000,list_currency='eur'
                 where lower(owner_email)='legacy-6@example.test';
            """)
            listed = sql("select id from public.art_editions where lower(owner_email)='legacy-6@example.test';")
            first, second = run_pair(f"select public.paper_reserve('{BUYER}',null,true,'{CONSENT}')",
                                     f"select public.paper_reserve('{BUYER}','{listed}');")
            assert first['ok'] and second['why'] == 'paper_purchase_pending', (first, second)
            assert sql(f"select count(*) from public.art_reservations where buyer_id='{BUYER}';") == '1'
            print('PASS simultaneous primary and resale yield one reservation per member')

            sql(f"""
                delete from public.art_reservations where buyer_id='{BUYER}';
                update public.artworks set edition_sold=777-1 where slug='totehmpaper';
            """)
            first, second = run_pair(f"select public.paper_reserve('{BUYER}',null,true,'{CONSENT}')",
                                     f"select public.paper_reserve('{OTHER_BUYER}',null,true,'{CONSENT}');")
            assert first['ok'] and second['why'] == 'sold_out', (first, second)
            reservation = first['reservation']
            assert sql(f"select public.paper_bind_checkout('{reservation}','cs_race');") == 't'
            print('PASS simultaneous buyers cannot reserve the final number twice')

            paid = (f"public.paper_payment_confirm('{{}}','cs_race','pi_race','{reservation}',"
                    f"'{BUYER}','primary',50000,'eur',true)")
            first, second = run_pair('select ' + paid.format('evt_race_one'),
                                     'select ' + paid.format('evt_race_two') + ';')
            assert first['ok'] and first['new'] and first['edition'] == 777, first
            assert second['ok'] and not second['new'], second
            assert sql("select count(*) from public.art_transfers where stripe_session='cs_race';") == '1'
            print('PASS overlapping webhook deliveries produce one title and one immutable transfer')

            sql(ROLLBACK.read_text())
            assert sql("""
                select not paper_primary_open and not paper_resale_open and edition_sold=777
                from public.artworks where slug='totehmpaper';
            """) == 't'
            assert sql("select count(*) from public.art_transfers where stripe_session='cs_race';") == '1'
            print('PASS sales rollback closes Checkout and preserves the settled title')
        finally:
            subprocess.run(control + ['-m', 'fast', '-w', 'stop'], check=True, stdout=subprocess.DEVNULL)


if __name__ == '__main__':
    main()
