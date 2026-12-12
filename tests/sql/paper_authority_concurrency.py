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
            print(sql((TESTS / 'paper_authority_selftest.sql').read_text()))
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
                update public.artworks set edition_sold=777000-1 where slug='totehmpaper';
            """)
            first, second = run_pair(f"select public.paper_reserve('{BUYER}',null,true,'{CONSENT}')",
                                     f"select public.paper_reserve('{OTHER_BUYER}',null,true,'{CONSENT}');")
            assert first['ok'] and second['why'] == 'sold_out', (first, second)
            reservation = first['reservation']
            assert sql(f"select public.paper_bind_checkout('{reservation}','cs_race');") == 't'
            print('PASS simultaneous buyers cannot reserve the final number twice')

            paid = (f"public.paper_payment_confirm('{{}}','cs_race','pi_race','{reservation}',"
                    f"'{BUYER}','primary',30000,'eur',true)")
            first, second = run_pair('select ' + paid.format('evt_race_one'),
                                     'select ' + paid.format('evt_race_two') + ';')
            assert first['ok'] and first['new'] and first['edition'] == 777000, first
            assert second['ok'] and not second['new'], second
            assert sql("select count(*) from public.art_transfers where stripe_session='cs_race';") == '1'
            print('PASS overlapping webhook deliveries produce one title and one immutable transfer')

            sql(ROLLBACK.read_text())
            assert sql("""
                select not paper_primary_open and not paper_resale_open and edition_sold=777000
                from public.artworks where slug='totehmpaper';
            """) == 't'
            assert sql("select count(*) from public.art_transfers where stripe_session='cs_race';") == '1'
            print('PASS sales rollback closes Checkout and preserves the settled title')
        finally:
            subprocess.run(control + ['-m', 'fast', '-w', 'stop'], check=True, stdout=subprocess.DEVNULL)


if __name__ == '__main__':
    main()
