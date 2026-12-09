-- Disposable DB only. Run after the two OS migrations and creation of the Auth/profile fixtures.
\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('11111111-1111-4111-8111-111111111111');
insert into public.profiles(id,telegram_id) values ('11111111-1111-4111-8111-111111111111',123);
insert into public.boutique_admins(user_id) values ('11111111-1111-4111-8111-111111111111');
insert into public.os_jobs(kind,request,idempotency_key) values('sales_research','{}','historic-fixture');

do $$
declare
  mission jsonb := '{"department":"sales","scope":"creator_economy_internal_review","idempotency_key":"fixture-gek003-01","source_sha":"627728157bc9d98043a234fa6859957b01532bda","brief":"Contrôle interne d’un prospect fictif."}';
  draft jsonb := '{"title":"Dossier fictif Creator Economy","why":"Vérifier le parcours complet.","how":"Analyser les preuves du prospect fictif.","what":"Contrôle interne sans diffusion.","items":[{"name":"Fixture fictive","email":"fixture@example.com","subject":"Exemple fictif","text":"Ceci est un exemple assez long, fourni uniquement pour le banc local.","source_url":"https://example.com/contact","evidence_url":"https://example.com/","evidence":"Source fictive, aucun accès réseau.","source_checked_at":"2026-01-01","legal_basis":"Fixture"}]}';
  actor jsonb := '{"founder":"11111111-1111-4111-8111-111111111111","chat":"123","message":7}';
  report jsonb := '{"verdict":"pass","summary":"Résultat fictif du banc local PostgreSQL.","checks":{"complete":true,"deduplicated":true,"sources_consistent":true,"scope_respected":true},"run_id":"11111111-1111-4111-8111-111111111111","thread_id":"22222222-2222-4222-8222-222222222222","model":"fixture","usage":{"input_tokens":10,"cached_input_tokens":0,"output_tokens":5}}';
  j jsonb; d jsonb; b jsonb; b2 jsonb; receipt jsonb; lease jsonb; old_lease jsonb; r jsonb; revise jsonb;
  founder uuid := '11111111-1111-4111-8111-111111111111';
begin
  assert not has_function_privilege('anon','public.os_pilot(text,jsonb)','execute');
  assert not has_function_privilege('authenticated','public.os_pilot(text,jsonb)','execute');
  assert not has_table_privilege('authenticated','public.os_pilot_callbacks','select');
  assert (select relrowsecurity from pg_class where oid='public.os_pilot_callbacks'::regclass);
  j := public.os_pilot('enqueue',mission);
  assert public.os_pilot('enqueue',mission)=j;
  assert public.os_pilot('claim','{}') is null;
  assert (select status from public.os_jobs where idempotency_key='historic-fixture')='queued';
  assert public.os_sales_claim('historic') ->> 'kind'='sales_research';
  d := public.os_pilot('prepare',jsonb_build_object('id',j->'id','dossier',draft));
  assert public.os_pilot('prepare',jsonb_build_object('id',j->'id','dossier',draft))=d;
  assert (public.os_pilot('desk',actor))->'payload'->>'title'=draft->>'title';
  begin
    perform public.os_pilot('desk',actor||'{"chat":"124"}');
    raise exception 'expected_rejection' using errcode='ZX001';
  exception when raise_exception then assert sqlerrm='not_authorized'; end;
  begin
    perform public.os_sales_decide((d->>'dossier_id')::uuid,1,d->>'hash',founder,'approved');
    raise exception 'expected_rejection' using errcode='ZX001';
  exception when raise_exception then assert sqlerrm='stale_dossier'; end;
  begin
    update public.os_dossiers set content=content||'{"title":"Modified"}' where id=(d->>'dossier_id')::uuid;
    raise exception 'expected_rejection' using errcode='ZX001';
  exception when raise_exception then assert sqlerrm='immutable_pilot_dossier'; end;
  begin
    perform public.os_pilot('buttons',actor||d||jsonb_build_object('id',d->'dossier_id','hash','bad'));
    raise exception 'expected_rejection' using errcode='ZX001';
  exception when raise_exception then assert sqlerrm='stale_dossier'; end;
  b := public.os_pilot('buttons', actor||d||jsonb_build_object('id',d->'dossier_id'));
  begin
    perform public.os_pilot('decide',actor||jsonb_build_object('reference',b->'approved','message',8));
    raise exception 'expected_rejection' using errcode='ZX001';
  exception when raise_exception then assert sqlerrm='invalid_reference'; end;
  update public.os_pilot_callbacks set expires_at=now()-interval '1 second' where message_id=7 and decision='approved';
  begin
    perform public.os_pilot('decide',actor||jsonb_build_object('reference',b->'approved'));
    raise exception 'expected_rejection' using errcode='ZX001';
  exception when raise_exception then assert sqlerrm='stale_dossier'; end;
  b2 := public.os_pilot('buttons', actor||d||jsonb_build_object('id',d->'dossier_id','message',8));
  delete from public.boutique_admins where user_id=founder;
  begin
    perform public.os_pilot('decide',actor||jsonb_build_object('reference',b2->'approved','message',8));
    raise exception 'expected_rejection' using errcode='ZX001';
  exception when raise_exception then assert sqlerrm='not_authorized'; end;
  insert into public.boutique_admins values(founder);
  revise := public.os_pilot('decide',actor||jsonb_build_object('reference',b2->'changes_requested','message',8));
  assert revise->>'status'='changes_requested';
  d := public.os_pilot('prepare',jsonb_build_object('id',revise->'job_id','dossier',draft || '{"what":"Révision fictive pour contrôle interne."}'));
  assert (d->>'version')::int=2;
  b := public.os_pilot('buttons', actor||d||jsonb_build_object('id',d->'dossier_id','message',9));
  begin
    receipt := public.os_pilot('decide',actor||jsonb_build_object('reference',b->'rejected','message',9));
    assert receipt->>'status'='rejected' and receipt->>'job_id' is null;
    assert (select count(*) from public.os_jobs where kind='sales_internal_execute')=0;
    raise exception 'rollback_fixture_refusal' using errcode='ZX001';
  exception when sqlstate 'ZX001' then null; end;
  receipt := public.os_pilot('decide',actor||jsonb_build_object('reference',b->'approved','message',9));
  assert receipt=public.os_pilot('decide',actor||jsonb_build_object('reference',b->'approved','message',9));
  assert (select count(*) from public.os_jobs where kind='sales_internal_execute')=1;
  old_lease := public.os_pilot('claim','{}');
  update public.os_jobs set lease_until=now()-interval '1 second' where id=(old_lease->>'id')::uuid;
  lease := public.os_pilot('claim','{}');
  assert old_lease->>'lease' <> lease->>'lease';
  begin
    perform public.os_pilot('start',old_lease);
    raise exception 'expected_rejection' using errcode='ZX001';
  exception when raise_exception then assert sqlerrm='invalid_lease'; end;
  assert (public.os_pilot('start',lease))->>'hash'=d->>'hash';
  begin
    perform public.os_pilot('start',lease);
    raise exception 'expected_rejection' using errcode='ZX001';
  exception when raise_exception then assert sqlerrm='launch_not_allowed'; end;
  assert public.os_pilot('heartbeat',lease)='{"ok":true}';
  begin
    perform public.os_pilot('finish',lease||'{"report":{}}');
    raise exception 'expected_rejection' using errcode='ZX001';
  exception when raise_exception then assert sqlerrm='invalid_report'; end;
  r := public.os_pilot('finish',lease||jsonb_build_object('report',report));
  assert r=public.os_pilot('finish',lease||jsonb_build_object('report',report));
  assert r->>'dossier_id' <> d->>'dossier_id';
  b := public.os_pilot('buttons', actor||r||jsonb_build_object('id',r->'dossier_id','message',10));
  receipt := public.os_pilot('decide',actor||jsonb_build_object('reference',b->'approved','message',10));
  assert receipt->>'status'='verified' and receipt->>'job_id' is null;
  assert (select count(*) from public.os_jobs where kind='sales_internal_execute')=1;
  assert (select count(*) from public.os_jobs where kind='sales_send')=0;
  d := (select jsonb_build_object('id',id) from public.os_jobs where idempotency_key='historic-fixture');
  r := to_jsonb(public.os_sales_finish((d->>'id')::uuid,'historic',draft,'fixture'));
  select to_jsonb(dossier) into d from public.os_dossiers dossier where id=(r#>>'{}')::uuid;
  assert (public.os_sales_decide((d->>'id')::uuid,1,d->>'content_hash',founder,'approved'))
    ->>'execution_state'='blocked_pending_sender_activation';
  assert (select count(*) from public.os_jobs where kind='sales_send' and status='blocked')=1;
end $$;
rollback;
