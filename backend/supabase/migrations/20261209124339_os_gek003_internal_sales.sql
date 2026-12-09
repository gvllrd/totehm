-- GEK-003. The historic Sales worker never claims these kinds.
alter table public.os_jobs add constraint os_jobs_kind_gek003
  check (kind in ('sales_research','sales_send','sales_pilot_prepare','sales_internal_execute'));
alter table public.os_jobs drop constraint os_jobs_kind_check;
alter table public.os_jobs add column pilot_started_at timestamptz;
create unique index os_pilot_one_root on public.os_jobs ((1))
  where kind='sales_pilot_prepare' and request->>'previous' is null;

alter table public.os_dossiers add column pilot_phase text check (pilot_phase in ('proposal','result')),
  add column pilot_previous uuid references public.os_dossiers(id);
alter table public.os_dossiers add constraint os_dossiers_status_gek003
  check (status in ('draft','ready_for_review','approved','rejected','blocked','executed','verified','changes_requested'));
alter table public.os_dossiers drop constraint os_dossiers_status_check;
alter table public.os_approvals add constraint os_approvals_decision_gek003
  check (decision in ('approved','rejected','changes_requested'));
alter table public.os_approvals drop constraint os_approvals_decision_check;

create table public.os_pilot_callbacks (
  token_hash text primary key,
  dossier_id uuid not null references public.os_dossiers(id),
  version int not null,
  content_hash text not null,
  founder_id uuid not null references auth.users(id),
  chat_id bigint not null,
  message_id bigint not null,
  decision text not null check (decision in ('approved','rejected','changes_requested')),
  expires_at timestamptz not null default (now()+interval '20 minutes'),
  receipt jsonb,
  unique (chat_id,message_id,decision)
);
comment on table public.os_pilot_callbacks is '[COM] Private message-bound GEK-003 decision references';
alter table public.os_pilot_callbacks enable row level security;
revoke all on public.os_pilot_callbacks from public,anon,authenticated;
grant select,insert,update on public.os_pilot_callbacks to service_role;

create function public.os_pilot_immutable() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.pilot_phase is not null then
    if tg_op='DELETE' then raise exception 'immutable_pilot_dossier'; end if;
    if (to_jsonb(old) - 'status' - 'updated_at' - 'content_hash') is distinct from
       (to_jsonb(new) - 'status' - 'updated_at' - 'content_hash')
    then raise exception 'immutable_pilot_dossier'; end if;
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
create trigger os_pilot_immutable before update or delete on public.os_dossiers
  for each row execute function public.os_pilot_immutable();

create function public.os_pilot_approval_immutable() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists(select from public.os_dossiers where id=old.dossier_id and pilot_phase is not null)
  then raise exception 'immutable_pilot_approval'; end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end $$;
create trigger os_pilot_approval_immutable before update or delete on public.os_approvals
  for each row execute function public.os_pilot_approval_immutable();

-- Authorization comes from the independently pinned account, current role and existing authenticated link.
create function public.os_pilot_actor(p_founder uuid,p_chat bigint) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.boutique_admins a join public.profiles p on p.id=a.user_id
    where a.user_id=p_founder and p.telegram_id is not null
      and (p_chat is null or p.telegram_id=p_chat)
  )
$$;

-- The existing registry holds all inputs, approvals, jobs and evidence.
create function public.os_pilot(p_action text,p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  j public.os_jobs%rowtype;
  d public.os_dossiers%rowtype;
  prior public.os_dossiers%rowtype;
  c public.os_pilot_callbacks%rowtype;
  v jsonb; item jsonb; proof jsonb;
  founder uuid; chat bigint; msg bigint; new_id uuid; version_num int;
  action_name text; phase text; deadline timestamptz;
  tokens jsonb := '{}'::jsonb;
  scope constant text := 'creator_economy_internal_review';
  restrictions constant jsonb := '["zero_envoi","aucun_paiement","aucune_publication","aucun_changement_de_droits"]';
begin
  if p_action='enqueue' then
    if p->>'department' is distinct from 'sales' or p->>'scope' is distinct from scope
      or not coalesce(p->>'idempotency_key' ~ '^[A-Za-z0-9._-]{12,90}$',false)
      or not coalesce(p->>'source_sha' ~ '^[a-f0-9]{40}$',false)
      or not coalesce(length(trim(p->>'brief')) between 15 and 500,false)
    then raise exception 'invalid_mission'; end if;
    v := jsonb_build_object('department','sales','scope',scope,'brief',trim(p->>'brief'),
      'source_sha',p->>'source_sha','prohibitions',restrictions);
    insert into public.os_jobs(kind,request,idempotency_key)
    values('sales_pilot_prepare',v,'gek003:'||(p->>'idempotency_key'))
    on conflict do nothing returning * into j;
    if not found then
      select * into j from public.os_jobs where kind='sales_pilot_prepare'
        and idempotency_key='gek003:'||(p->>'idempotency_key');
      if not found or j.request is distinct from v then raise exception 'mission_conflict'; end if;
    else
      insert into public.os_events(job_id,event_type,actor)
      values(j.id,'pilot_direction_queued','direction');
    end if;
    return jsonb_build_object('id',j.id,'status',j.status);
  end if;

  if p_action in ('desk','buttons','decide') then
    founder := (p->>'founder')::uuid;
    chat := (p->>'chat')::bigint;
    msg := (p->>'message')::bigint;
    if chat is null or chat<=0 or not public.os_pilot_actor(founder,chat)
    then raise exception 'not_authorized'; end if;
  end if;

  if p_action='desk' then
    select * into d from public.os_dossiers
      where pilot_phase is not null
      order by (status='ready_for_review') desc,created_at desc,id desc limit 1;
    if not found then return null; end if;
    return jsonb_build_object('id',d.id,'payload',d.content,'hash',d.content_hash,
      'version',d.version,'status',d.status,'phase',d.pilot_phase);
  end if;

  if p_action='buttons' then
    select * into d from public.os_dossiers where id=(p->>'id')::uuid for update;
    if not found or d.pilot_phase is null or d.status<>'ready_for_review' or not coalesce(msg>0,false)
      or d.content_hash is distinct from p->>'hash' or d.version is distinct from (p->>'version')::int
    then raise exception 'stale_dossier'; end if;
    foreach action_name in array array['approved','changes_requested','rejected'] loop
      v := to_jsonb(encode(extensions.gen_random_bytes(18),'hex'));
      insert into public.os_pilot_callbacks(token_hash,dossier_id,version,content_hash,founder_id,chat_id,message_id,decision)
      values(encode(extensions.digest(v#>>'{}','sha256'),'hex'),d.id,d.version,d.content_hash,founder,chat,msg,action_name);
      tokens := tokens || jsonb_build_object(action_name,v);
    end loop;
    return tokens;
  end if;

  if p_action='decide' then
    select * into c from public.os_pilot_callbacks
      where token_hash=encode(extensions.digest(p->>'reference','sha256'),'hex') for update;
    if not found or c.founder_id<>founder or c.chat_id<>chat or c.message_id is distinct from msg
    then raise exception 'invalid_reference'; end if;
    if c.receipt is not null then return c.receipt; end if;
    select * into d from public.os_dossiers where id=c.dossier_id for update;
    if c.expires_at <= clock_timestamp() or d.status<>'ready_for_review'
      or d.version<>c.version or d.content_hash<>c.content_hash or not public.os_pilot_actor(founder,chat)
    then raise exception 'stale_dossier'; end if;
    perform 1 from public.boutique_admins a join public.profiles p on p.id=a.user_id
      where a.user_id=founder and p.telegram_id=chat for share of a,p;
    if not found then raise exception 'not_authorized'; end if;
    insert into public.os_approvals(dossier_id,dossier_version,content_hash,actor_id,decision)
      values(d.id,d.version,d.content_hash,founder,c.decision);
    if c.decision='approved' and d.pilot_phase='proposal' then
      insert into public.os_jobs(kind,request,idempotency_key)
      values('sales_internal_execute',jsonb_build_object('dossier',d.id,'version',d.version,
        'hash',d.content_hash,'founder',founder,'chat',chat,'expires_at',now()+interval '24 hours',
        'scope',scope,'max_model_calls',1),'gek003:execute:'||d.id)
      returning id into new_id;
    elsif c.decision='changes_requested' then
      if d.version>=3 then raise exception 'revision_limit'; end if;
      select * into j from public.os_jobs where id=d.job_id;
      v := case when d.pilot_phase='proposal' then j.request else d.content->'mission' end;
      insert into public.os_jobs(kind,request,idempotency_key)
      values('sales_pilot_prepare', v || jsonb_build_object('previous',d.id,'phase',d.pilot_phase),
        'gek003:revise:'||d.id) returning id into new_id;
    end if;
    action_name := case when c.decision='approved' and d.pilot_phase='result' then 'verified' else c.decision end;
    update public.os_dossiers set status=action_name,updated_at=now() where id=d.id;
    v := jsonb_build_object('status',action_name,'version',d.version,'job_id',new_id);
    insert into public.os_events(dossier_id,job_id,event_type,actor,details)
      values(d.id,new_id,'pilot_telegram_'||action_name,founder::text,
        v || jsonb_build_object('hash',d.content_hash));
    update public.os_pilot_callbacks set receipt=v where token_hash=c.token_hash;
    return v;
  end if;

  if p_action='status' then
    return jsonb_build_object('jobs',coalesce((
      select jsonb_object_agg(kind||':'||status,n) from (
        select kind,status,count(*) n from public.os_jobs where kind in ('sales_pilot_prepare','sales_internal_execute')
        group by kind,status
      ) s),'{}'::jsonb),'dossiers',coalesce((
      select jsonb_object_agg(pilot_phase||':'||status,n) from (
        select pilot_phase,status,count(*) n from public.os_dossiers where pilot_phase is not null
        group by pilot_phase,status
      ) s),'{}'::jsonb));
  end if;

  if p_action='claim' then
    -- A claim lost before launch can be reclaimed. After launch, an uncertain attempt cannot run again.
    with expired as (
      update public.os_jobs set status='failed',lease_until=null,updated_at=now(),
        result=jsonb_build_object('error','expired_or_execution_uncertain')
      where kind='sales_internal_execute' and (
        (status='queued' and ((request->>'expires_at')::timestamptz<=now()
          or not public.os_pilot_actor((request->>'founder')::uuid,(request->>'chat')::bigint)))
        or (status='running' and lease_until<=now() and (pilot_started_at is not null or attempts>=3
          or (request->>'expires_at')::timestamptz<=now()
          or not public.os_pilot_actor((request->>'founder')::uuid,(request->>'chat')::bigint))))
      returning id
    )
    insert into public.os_events(job_id,event_type,actor)
      select id,'pilot_execution_expired','runner' from expired;
    select * into j from public.os_jobs
      where kind='sales_internal_execute' and attempts<3 and pilot_started_at is null
        and (status='queued' or (status='running' and lease_until<=now()))
        and (request->>'expires_at')::timestamptz>now()
        and public.os_pilot_actor((request->>'founder')::uuid,(request->>'chat')::bigint)
      order by created_at for update skip locked limit 1;
    if not found then return null; end if;
    update public.os_jobs set status='running', worker_id=gen_random_uuid()::text,
      lease_until=least(now()+interval '90 seconds',(request->>'expires_at')::timestamptz),
      attempts=attempts+1,updated_at=now() where id=j.id returning * into j;
    insert into public.os_events(job_id,event_type,actor,details)
      values(j.id,'pilot_execution_claimed','runner',jsonb_build_object('attempt',j.attempts));
    return jsonb_build_object('id',j.id,'lease',j.worker_id);
  end if;

  select * into j from public.os_jobs where id=(p->>'id')::uuid for update;
  if not found then raise exception 'job_not_found'; end if;

  if p_action='prepare' then
    if j.kind<>'sales_pilot_prepare' then raise exception 'op_not_allowed'; end if;
    select * into prior from public.os_dossiers where id=(j.request->>'previous')::uuid;
    phase := coalesce(prior.pilot_phase,'proposal');
    version_num := coalesce(prior.version,0)+1;
    if phase='proposal' then
      v := p->'dossier';
      if jsonb_typeof(v) is distinct from 'object' or length(v::text)>2600
        or jsonb_typeof(v->'items') is distinct from 'array'
        or exists (select from jsonb_object_keys(v) k where k not in ('title','why','how','what','items'))
        or exists (select from unnest(array['title','why','how','what']) k
          where jsonb_typeof(v->k) is distinct from 'string' or not coalesce(length(trim(v->>k)) between 12 and 350,false))
      then raise exception 'invalid_dossier'; end if;
      if jsonb_array_length(v->'items') not between 1 and 3 then raise exception 'invalid_items'; end if;
      for item in select value from jsonb_array_elements(v->'items') loop
        if jsonb_typeof(item) is distinct from 'object' or exists (select from
          unnest(array['name','email','subject','text','source_url','source_checked_at','legal_basis','evidence_url','evidence']) k
          where jsonb_typeof(item->k) is distinct from 'string' or not coalesce(length(trim(item->>k))>=2,false))
        then raise exception 'invalid_item'; end if;
        if exists (select from jsonb_object_keys(item) k where k not in
          ('name','email','subject','text','source_url','source_checked_at','legal_basis','evidence_url','evidence'))
          or not (item->>'email' ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
          or not (item->>'source_url' ~ '^https://[^/@[:space:]]+(/[^[:space:]]*)?$'
              and item->>'evidence_url' ~ '^https://[^/@[:space:]]+(/[^[:space:]]*)?$')
          or not (item->>'source_checked_at' ~ '^\d{4}-\d{2}-\d{2}$')
          or (item->>'source_checked_at')::date > current_date
          or length(item->>'text')<40 then raise exception 'invalid_evidence'; end if;
      end loop;
      if (select count(distinct lower(value->>'email')) from jsonb_array_elements(v->'items'))
        <> jsonb_array_length(v->'items') then raise exception 'duplicate_prospect'; end if;
    else
      if not coalesce(length(trim(p->>'notes')) between 15 and 300,false)
      then raise exception 'invalid_revision'; end if;
      v := prior.content || jsonb_build_object('revision_notes',trim(p->>'notes'));
    end if;
    v := v || jsonb_build_object('mission',j.request,'version',version_num,'phase',phase,
      'scope',scope,'prohibitions',restrictions);
    if j.status='done' then
      select * into d from public.os_dossiers where job_id=j.id;
      if d.content is distinct from v then raise exception 'dossier_conflict'; end if;
      return j.result;
    end if;
    if j.status<>'queued' then raise exception 'invalid_state'; end if;
  elsif p_action in ('start','heartbeat','finish','fail') then
    if j.kind<>'sales_internal_execute' or p->>'lease' is null or j.worker_id is distinct from p->>'lease'
    then raise exception 'invalid_lease'; end if;
    if p_action='finish' and j.status='done' then
      select * into d from public.os_dossiers where job_id=j.id;
      if d.content->'report' is distinct from p->'report' then raise exception 'result_conflict'; end if;
      return j.result;
    end if;
    if p_action='fail' and j.status='failed' then return j.result; end if;
    deadline := (j.request->>'expires_at')::timestamptz;
    founder := (j.request->>'founder')::uuid;
    if j.status<>'running' or j.lease_until<=clock_timestamp() or deadline<=clock_timestamp()
      or not public.os_pilot_actor(founder,(j.request->>'chat')::bigint) then raise exception 'expired_lease_or_approval'; end if;
    select * into prior from public.os_dossiers where id=(j.request->>'dossier')::uuid;
    if prior.status is distinct from 'approved' or prior.pilot_phase is distinct from 'proposal'
      or prior.content_hash is distinct from j.request->>'hash'
      or prior.version is distinct from (j.request->>'version')::int
      or not exists (select 1 from public.os_approvals a where a.dossier_id=prior.id
        and a.dossier_version=prior.version and a.content_hash=prior.content_hash
        and a.actor_id=founder and a.decision='approved') then raise exception 'approval_missing'; end if;
    if p_action='start' then
      if j.pilot_started_at is not null or deadline<=clock_timestamp()+interval '3 minutes'
      then raise exception 'launch_not_allowed'; end if;
      update public.os_jobs set pilot_started_at=now(),updated_at=now() where id=j.id;
      insert into public.os_events(job_id,dossier_id,event_type,actor)
        values(j.id,prior.id,'pilot_execution_started','runner');
      return jsonb_build_object('payload',prior.content,'hash',prior.content_hash);
    end if;
    if j.pilot_started_at is null then raise exception 'not_started'; end if;
    if p_action='heartbeat' then
      update public.os_jobs set lease_until=least(now()+interval '90 seconds',deadline),
        updated_at=now() where id=j.id;
      return jsonb_build_object('ok',true);
    end if;
    if p_action='fail' then
      action_name := p->>'reason';
      if action_name is null or action_name not in ('timeout','invalid_output','runner_failed','lease_lost')
        then raise exception 'invalid_failure'; end if;
      v := jsonb_build_object('error',action_name);
      update public.os_jobs set status='failed',lease_until=null,result=v,updated_at=now() where id=j.id;
      insert into public.os_events(job_id,dossier_id,event_type,actor,details)
        values(j.id,prior.id,'pilot_execution_failed','runner',v);
      return v;
    end if;
    proof := p->'report';
    if jsonb_typeof(proof) is distinct from 'object' or length(proof::text)>1350
      or not coalesce(proof->>'verdict' in ('pass','changes_needed'),false)
      or not coalesce(length(trim(proof->>'summary')) between 20 and 800,false)
      or not coalesce(proof->>'model' ~ '^[A-Za-z0-9._-]{1,60}$',false)
      or not coalesce(proof->>'run_id' ~ '^[a-f0-9-]{36}$',false)
      or not coalesce(proof->>'thread_id' ~ '^[a-f0-9-]{36}$',false)
      or jsonb_typeof(proof->'usage') is distinct from 'object'
      or exists(select from unnest(array['input_tokens','cached_input_tokens','output_tokens']) k
        where not coalesce(proof->'usage'->>k ~ '^[0-9]{1,9}$',false))
      or length(proof->>'summary')>800
      or jsonb_typeof(proof->'checks') is distinct from 'object'
      or exists(select from unnest(array['complete','deduplicated','sources_consistent','scope_respected']) k
          where jsonb_typeof(proof->'checks'->k) is distinct from 'boolean')
      or ((proof->>'verdict'='pass') is distinct from
        (proof->'checks' @> '{"complete":true,"deduplicated":true,"sources_consistent":true,"scope_respected":true}'))
    then raise exception 'invalid_report'; end if;
    -- The database verifies the approved input and scopes independently of the model's verdict.
    phase := 'result'; version_num := 1;
    v := jsonb_build_object('phase',phase,'version',version_num,'scope',scope,'prohibitions',restrictions,
      'title','Creator Economy — résultat du contrôle', 'why','Vérifier le dossier Vendeurs approuvé.',
      'how','Codex a examiné les textes et les preuves fournies. Le registre a vérifié la décision et l’empreinte.',
      'what','Accepter le rapport interne sans exécuter de nouvelle action.',
      'mission',prior.content->'mission','approved_dossier',prior.id,'approved_version',prior.version,
      'approved_hash',prior.content_hash,'job',j.id,'report',proof,
      'registry_verification',jsonb_build_object('approval_bound',true,'attempt',j.attempts,'checked_at',now()));
  else
    raise exception 'op_not_allowed';
  end if;

  insert into public.os_dossiers(job_id,version,title,why_text,how_text,what_text,content,provider,pilot_phase,pilot_previous)
  values(j.id,version_num,v->>'title',v->>'why',v->>'how',v->>'what',v,
    case when j.kind='sales_internal_execute' then 'codex' else 'sales' end,phase,prior.id)
  returning * into d;
  v := jsonb_build_object('dossier_id',d.id,'version',version_num,'hash',d.content_hash);
  update public.os_jobs set status='done',result=v,lease_until=null,updated_at=now() where id=j.id;
  insert into public.os_events(job_id,dossier_id,event_type,actor,details)
    values(j.id,d.id,case when j.kind='sales_internal_execute' then 'pilot_result_verified'
      else 'pilot_proposal_ready' end,case when j.kind='sales_internal_execute' then 'runner' else 'sales' end,v);
  return v;
end $$;

revoke all on function public.os_pilot(text,jsonb),public.os_pilot_actor(uuid,bigint),
  public.os_pilot_immutable(),public.os_pilot_approval_immutable() from public,anon,authenticated;
grant execute on function public.os_pilot(text,jsonb),public.os_pilot_actor(uuid,bigint) to service_role;

-- A pilot version cannot enter the historic sales_send branch.
create or replace function public.os_sales_decide(p_dossier uuid,p_version int,p_hash text,p_actor uuid,p_decision text)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, extensions, pg_temp
as $$
declare d public.os_dossiers%rowtype; executable uuid;
begin
 if not exists(select 1 from public.boutique_admins where user_id=p_actor)
 then raise exception 'not_authorized'; end if;
 if p_decision not in ('approved','rejected') then raise exception 'bad_decision'; end if;
 select * into d from public.os_dossiers where id=p_dossier for update;
 if not found or d.pilot_phase is not null or d.status <> 'ready_for_review' or d.version <> p_version
    or d.content_hash <> p_hash then raise exception 'stale_dossier'; end if;
 insert into public.os_approvals(dossier_id,dossier_version,content_hash,actor_id,decision)
 values(p_dossier,p_version,p_hash,p_actor,p_decision);
 update public.os_dossiers set status=p_decision,updated_at=now() where id=p_dossier;
 if p_decision='approved' then
   insert into public.os_jobs(kind,status,request,idempotency_key)
   values('sales_send','blocked',
    jsonb_build_object('dossier_id',p_dossier,'version',p_version,'hash',p_hash),
    'send:'||p_dossier::text||':'||p_version::text)
   returning id into executable;
 end if;
 insert into public.os_events(dossier_id,event_type,actor,details)
 values(p_dossier,'dossier_'||p_decision,p_actor::text,
        jsonb_build_object('version',p_version,'execution_job_id',executable));
 return jsonb_build_object('status',p_decision,'execution_job_id',executable,
    'execution_state',case when executable is null then 'none' else 'blocked_pending_sender_activation' end);
end $$;

