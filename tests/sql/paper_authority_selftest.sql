\set ON_ERROR_STOP on
begin;

create function pg_temp.check_paper(p_ok boolean, p_message text)
returns void language plpgsql as $$
begin
  if p_ok is distinct from true then raise exception 'FAIL: %', p_message; end if;
end
$$;

do $$
declare
  a uuid := '10000000-0000-0000-0000-000000000001';
  b uuid := '10000000-0000-0000-0000-000000000002';
  c uuid := '10000000-0000-0000-0000-000000000003';
  d uuid := '10000000-0000-0000-0000-000000000004';
  e uuid := '10000000-0000-0000-0000-000000000005';
  r uuid;
  listing uuid;
  consent_version text := public.paper_quote()->>'consent_version';
  f jsonb;
  x jsonb;
begin
  insert into auth.users(id,email,email_confirmed_at) values
    (b,'new@paper.test',now()),
    (c,'legacy-6@example.test',null),
    (d,'buyer@paper.test',now()),
    (e,'legacy-1@example.test',now());
  perform pg_temp.check_paper(not has_function_privilege('anon','public.paper_status()','execute'), 'anonymous cannot call member status');
  perform pg_temp.check_paper(not has_function_privilege('authenticated','public._paper_status(uuid)','execute'), 'members cannot read another status');
  perform pg_temp.check_paper(not has_function_privilege('authenticated','public.paper_reserve(uuid,uuid,boolean,text)','execute'), 'transactions only service role');
  perform pg_temp.check_paper(not has_function_privilege('service_role','public.art_primary_reserve(text,uuid)','execute'), 'new independent artwork reservations retired');
  perform pg_temp.check_paper(not has_function_privilege('authenticated','public._paper_previous_art_list(uuid,integer)','execute'), 'old listing path closed to API');
  perform pg_temp.check_paper((public.paper_quote()->>'amount')::int = 50000 and
    public.paper_quote()->>'currency' = 'eur' and (public.paper_quote()->>'left')::int = 769, 'one EUR500 catalog, 777 copies, with historical high-water mark');
  perform pg_temp.check_paper(exists (select 1 from public.market_incidents where kind='paper_inventory_reconciliation'),
    'counter discrepancy preserved and recorded');
  perform pg_temp.check_paper((select count(*)=7 from public.art_editions) and
    (select count(*)=7 from public.art_transfers), 'historical numbers and ledger stay intact');
  perform pg_temp.check_paper(public.paper_reserve(b)->>'why'='paper_primary_closed','new sales off by default');
  perform pg_temp.check_paper(public._paper_status(a) @> '{"owned":false,"stoner":true,"legacy_stoner":true,"totehmize":false}',
    'historic grant retains Stoner, not commercial ownership');
  perform pg_temp.check_paper(public._paper_status(e) @> '{"owned":false,"stoner":true,"legacy_stoner":true,"totehmize":false}',
    'matching Stripe test evidence remains independent historical access');
  perform pg_temp.check_paper((select count(*)=5 from public.art_editions
    where paper_state='historical_review' and owner_email like 'legacy-%'), 'all five historical test numbers kept for review');
  perform pg_temp.check_paper(public._paper_status(b) @> '{"owned":false,"stoner":false,"totehmize":false}',
    'member without Paper or gift has no protected right');
  perform pg_temp.check_paper(public._paper_status(c) @> '{"owned":false,"stoner":false}', 'unverified email cannot claim paid history');
  perform set_config('request.jwt.claim.sub',c::text,true);
  perform public.my_collection();
  perform pg_temp.check_paper(not exists(select 1 from public.art_editions where owner_id=c),
    'collection cannot attach unverified email to any edition');
  update auth.users set email_confirmed_at=now() where id=c;
  perform public.my_collection();
  perform pg_temp.check_paper(public._paper_status(c) @> '{"owned":true,"edition_no":7,"totehmize":true}',
    'verified email binds matching checkout-backed edition');
  perform pg_temp.check_paper(exists(select 1 from public.art_editions where owner_id=c and edition_no=7),'legacy verified claim persisted');
  insert into public.stoner_access(email,source) values ('new-gift@paper.test','grant');
  perform pg_temp.check_paper((select count(*)=7 from public.art_editions),'new courtesy access never mints');

  update public.artworks set paper_primary_open=true where slug='totehmpaper';
  perform pg_temp.check_paper(public.paper_reserve(b)->>'why'='consent_version_required', 'reserver must accept the prepared consent version');
  perform pg_temp.check_paper(public.paper_reserve(c, null, true, consent_version)->>'why'='already_owns_paper', 'existing holder cannot reserve primary');
  r := (public.paper_reserve(b, null, true, consent_version)->>'reservation')::uuid;
  perform pg_temp.check_paper(r is not null and (public.paper_reserve(b, null, true, consent_version)->>'reservation')::uuid=r,
    'same member retries reuse reservation');
  perform pg_temp.check_paper(public.paper_bind_checkout(r,'cs_test_primary'), 'checkout bound');
  perform pg_temp.check_paper(not public.paper_bind_checkout(r,'cs_wrong'), 'cannot rebind reservation');
  perform pg_temp.check_paper(public.paper_payment_confirm('evt_bad','cs_test_primary','pi_bad',r,b,'primary',49999,'eur',true)
    @> '{"ok":false,"why":"paper_payment_mismatch"}','wrong amount rejected');
  perform pg_temp.check_paper(public.paper_payment_confirm('evt_bad_currency','cs_test_primary','pi_bad',r,b,'primary',50000,'usd',true)
    @> '{"ok":false}','wrong currency rejected');
  perform pg_temp.check_paper(public.paper_payment_confirm('evt_bad_mode','cs_test_primary','pi_bad',r,b,'primary',50000,'eur',false)
    @> '{"ok":false}','wrong Stripe mode rejected');
  f := public.paper_payment_confirm('evt_primary','cs_test_primary','pi_primary',r,b,'primary',50000,'eur',true);
  perform pg_temp.check_paper(f @> '{"ok":true,"edition":9,"new":true}', 'successful payment allocates next safe number');
  perform pg_temp.check_paper(exists (select 1 from public.art_transfers where stripe_session='cs_test_primary'
    and paper_consent_version=consent_version and paper_consent_at is not null), 'immutable primary transaction preserves versioned consent');
  perform pg_temp.check_paper(public._paper_status(b) @> '{"stoner":true,"art_experiences":true,"totehmize":true}',
    'primary settles all Paper entitlements');
  x := public.paper_payment_confirm('evt_primary_dupe','cs_test_primary','pi_primary',r,b,'primary',50000,'eur',true);
  perform pg_temp.check_paper(x @> '{"ok":true,"new":false}', 'a different event cannot settle the same session twice');

  listing := (f->>'edition_id')::uuid;
  perform set_config('request.jwt.claim.sub',b::text,true);
  perform pg_temp.check_paper(public.art_list(listing,40000)->>'why'='paper_resale_closed','resale is staged independently');
  update public.art_collections set royalty_bps=900 where slug='totehmpaper';
  update public.artworks set paper_resale_open=true where slug='totehmpaper';
  insert into public.creator_profiles(user_id,payout_method) values (b,'paypal');
  perform pg_temp.check_paper(public.art_list(listing,40000) @> '{"ok":true,"currency":"eur"}','seller sets price in EUR after activation');
  perform pg_temp.check_paper(public.paper_reserve(c,listing)->>'why'='already_owns_paper',
    'legacy holder cannot purchase resale');
  r := (public.paper_reserve(d, null, true, consent_version)->>'reservation')::uuid;
  perform pg_temp.check_paper(public.paper_reserve(d,listing)->>'why'='paper_purchase_pending',
    'holding a primary reservation excludes buying resale simultaneously');
  perform pg_temp.check_paper(public.paper_bind_checkout(r,'cs_expired') and public.paper_release_checkout(r,'cs_expired'),
    'failed or expired bound checkout releases reservation');
  r := (public.paper_reserve(d,listing)->>'reservation')::uuid;
  perform pg_temp.check_paper(public.paper_bind_checkout(r,'cs_test_resale'), 'resale checkout bound');
  perform pg_temp.check_paper(public.art_unlist(listing)->>'why'='reserved','seller cannot unlist while reservation is held');
  perform pg_temp.check_paper(public.paper_reserve(a,listing)->>'why'='reserved','same listing cannot be reserved twice');
  f := public.paper_payment_confirm('evt_resale','cs_test_resale','pi_resale',r,d,'resale',40000,'eur',true);
  perform pg_temp.check_paper(f @> '{"ok":true,"edition":9,"royalty_cents":3600,"seller_cents":36400}',
    'resale makes one atomic transfer with 9/91 terms');
  perform pg_temp.check_paper(public._paper_status(e) @> '{"owned":false,"stoner":true,"legacy_stoner":true,"totehmize":false}',
    'matching Stripe test evidence remains independent historical access');
  perform pg_temp.check_paper((select count(*)=5 from public.art_editions
    where paper_state='historical_review' and owner_email like 'legacy-%'), 'all five historical test numbers kept for review');
  perform pg_temp.check_paper(public._paper_status(b) @> '{"owned":false,"stoner":false,"totehmize":false}',
    'seller loses rights stemming only from edition');
  perform pg_temp.check_paper(public._paper_status(d) @> '{"owned":true,"stoner":true,"totehmize":true}',
    'buyer gains ownership and rights after confirmed settlement');

  perform public.paper_payment_risk('evt_risk_open',11,'pi_resale',r,0,'paper_dispute_open',true);
  perform pg_temp.check_paper(public._paper_status(d) @> '{"owned":false,"stoner":false}', 'active dispute suspends dependent usage');
  perform public.paper_payment_risk('evt_risk_won',12,'pi_resale',r,0,'paper_dispute_won',true);
  perform public.paper_payment_risk('evt_risk_open',11,'pi_resale',r,0,'paper_dispute_open',true);
  perform pg_temp.check_paper(public._paper_status(d) @> '{"owned":true,"stoner":true}', 'won dispute restores rights even on out-of-order replay');
  perform public.paper_payment_risk('evt_refund',13,'pi_resale',r,40000,'paper_refund',true);
  perform public.paper_payment_risk('evt_refund',13,'pi_resale',r,40000,'paper_refund',true);
  perform pg_temp.check_paper(public._paper_status(d) @> '{"owned":false,"stoner":false}', 'confirmed full refund withdraws dependent usage once');
  perform pg_temp.check_paper((select sum(amount_cents)=0 from public.member_ledger where user_id=b),
    'resale refund reverses seller accrual without changing append-only records');
  perform pg_temp.check_paper((select count(*)=1 from public.market_incidents where paper_event_id='evt_refund'),
    'refund event is durably idempotent');

  r := (public.paper_reserve(b, null, true, consent_version)->>'reservation')::uuid;
  perform pg_temp.check_paper(public.paper_bind_checkout(r,'cs_pre_refund'), 'new reservation after transfer');
  perform public.paper_payment_risk('evt_pre_refund',14,'pi_pre_refund',r,50000,'paper_refund',true);
  perform pg_temp.check_paper(public.paper_payment_confirm('evt_late_paid','cs_pre_refund','pi_pre_refund',r,b,
    'primary',50000,'eur',true) @> '{"ok":false}', 'refund before delayed paid event cannot mint');
end
$$;

rollback;
\echo PASS Paper rights, historical claims, price, reservations, payment, resale, dispute and full refund checks
