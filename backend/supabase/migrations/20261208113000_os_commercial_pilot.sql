-- TOTEHM OS: isolated, provider-neutral commercial pilot.
-- No emails, payments or production changes are triggered by this migration.

create table public.os_jobs (
 id uuid primary key default gen_random_uuid(),
 kind text not null check (kind in ('sales_research','sales_send')),
 status text not null default 'queued' check (status in ('queued','running','done','failed','blocked')),
 request jsonb not null default '{}'::jsonb,
 result jsonb,
 idempotency_key text not null unique,
 worker_id text, lease_until timestamptz, attempts integer not null default 0,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.os_dossiers (
 id uuid primary key default gen_random_uuid(),
 job_id uuid unique references public.os_jobs(id) on delete restrict,
 department text not null default 'sales',
 status text not null default 'ready_for_review'
   check(status in ('draft','ready_for_review','approved','rejected','blocked','executed','verified')),
 version integer not null default 1 check(version>0),
 title text not null, why_text text not null, how_text text not null, what_text text not null,
 content jsonb not null check(jsonb_typeof(content)='object'),
 content_hash text generated always as (encode(extensions.digest(content::text,'sha256'),'hex')) stored,
 provider text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.os_approvals (
 id uuid primary key default gen_random_uuid(),
 dossier_id uuid not null references public.os_dossiers(id) on delete restrict,
 dossier_version integer not null, content_hash text not null,
 actor_id uuid not null references auth.users(id) on delete restrict,
 decision text not null check(decision in ('approved','rejected')),
 created_at timestamptz not null default now(), unique(dossier_id,dossier_version)
);
create table public.os_events (
 id bigint generated always as identity primary key,
 dossier_id uuid references public.os_dossiers(id) on delete restrict,
 job_id uuid references public.os_jobs(id) on delete restrict,
 event_type text not null, actor text not null,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
comment on table public.os_jobs is '[COM]+[BOUTIQUE] TOTEHM OS: portable job queue';
comment on table public.os_dossiers is '[COM]+[BOUTIQUE] TOTEHM OS: complete founder dossiers';
comment on table public.os_approvals is '[COM]+[BOUTIQUE] TOTEHM OS: version-bound approvals';
comment on table public.os_events is '[COM]+[BOUTIQUE] TOTEHM OS: operational audit log';
create index os_jobs_claim_idx on public.os_jobs(kind,status,created_at);
create index os_dossiers_review_idx on public.os_dossiers(status,created_at desc);
alter table public.os_jobs enable row level security;
alter table public.os_dossiers enable row level security;
alter table public.os_approvals enable row level security;
alter table public.os_events enable row level security;
revoke all on public.os_jobs,public.os_dossiers,public.os_approvals,public.os_events from public,anon,authenticated;
grant all on public.os_jobs,public.os_dossiers,public.os_approvals,public.os_events to service_role;
revoke all on sequence public.os_events_id_seq from public,anon,authenticated;
grant usage,select on sequence public.os_events_id_seq to service_role;

create function public.os_sales_claim(p_worker text) returns jsonb
language plpgsql security definer
set search_path = pg_catalog, public, extensions, pg_temp
as $$
declare j public.os_jobs%rowtype;
begin
 if length(trim(coalesce(p_worker,''))) not between 3 and 100 then raise exception 'invalid_worker'; end if;
 select * into j from public.os_jobs
 where kind='sales_research' and attempts < 3
   and (status='queued' or (status='running' and lease_until < now()))
 order by created_at for update skip locked limit 1;
 if not found then return null; end if;
 update public.os_jobs set status='running', worker_id=p_worker, attempts=attempts+1,
   lease_until=now()+interval '10 minutes',updated_at=now()
 where id=j.id returning * into j;
 insert into public.os_events(job_id,event_type,actor) values(j.id,'job_claimed',p_worker);
 return jsonb_build_object('id',j.id,'kind',j.kind,'request',j.request,'worker_id',j.worker_id);
end $$;

create function public.os_sales_finish(p_job uuid,p_worker text,p_result jsonb,p_provider text)
returns uuid language plpgsql security definer
set search_path = pg_catalog, public, extensions, pg_temp
as $$
declare j public.os_jobs%rowtype; d uuid; item jsonb;
begin
 select * into j from public.os_jobs where id=p_job for update;
 if not found or j.status <> 'running' or j.kind <> 'sales_research'
    or j.worker_id is distinct from p_worker or j.lease_until<=now()
 then raise exception 'job_not_claimed_or_expired'; end if;
 if jsonb_typeof(p_result) is distinct from 'object' then raise exception 'invalid_result'; end if;
 if jsonb_typeof(p_result->'items') is distinct from 'array' then raise exception 'missing_items'; end if;
 if jsonb_array_length(p_result->'items') not between 1 and 10 then raise exception 'item_count'; end if;
 if length(coalesce(p_result->>'title','')) not between 5 and 200
 or length(coalesce(p_result->>'why','')) < 12
 or length(coalesce(p_result->>'how','')) < 12
 or length(coalesce(p_result->>'what','')) < 12
 then raise exception 'missing_why_how_what'; end if;
 for item in select value from jsonb_array_elements(p_result->'items') loop
  if jsonb_typeof(item) is distinct from 'object'
    or position('@' in coalesce(item->>'email','')) < 2
    or length(coalesce(item->>'name',''))<2
    or length(coalesce(item->>'subject',''))<5
    or length(coalesce(item->>'text',''))<20
    or coalesce(item->>'source_url','') not like 'https://%'
  then raise exception 'incomplete_prospect_draft'; end if;
 end loop;
 insert into public.os_dossiers(job_id,title,why_text,how_text,what_text,content,provider)
 values(p_job,p_result->>'title',p_result->>'why',p_result->>'how',p_result->>'what',
        p_result,left(p_provider,80)) returning id into d;
 update public.os_jobs set status='done',result=jsonb_build_object('dossier_id',d),
   worker_id=null,lease_until=null,updated_at=now() where id=p_job;
 insert into public.os_events(job_id,dossier_id,event_type,actor)
 values(p_job,d,'dossier_ready',p_worker);
 return d;
end $$;

create function public.os_sales_decide(p_dossier uuid,p_version int,p_hash text,p_actor uuid,p_decision text)
returns jsonb language plpgsql security definer
set search_path = pg_catalog, public, extensions, pg_temp
as $$
declare d public.os_dossiers%rowtype; executable uuid;
begin
 if not exists(select 1 from public.boutique_admins where user_id=p_actor)
 then raise exception 'not_authorized'; end if;
 if p_decision not in ('approved','rejected') then raise exception 'bad_decision'; end if;
 select * into d from public.os_dossiers where id=p_dossier for update;
 if not found or d.status <> 'ready_for_review' or d.version <> p_version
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

revoke all on function public.os_sales_claim(text) from public,anon,authenticated;
revoke all on function public.os_sales_finish(uuid,text,jsonb,text) from public,anon,authenticated;
revoke all on function public.os_sales_decide(uuid,integer,text,uuid,text) from public,anon,authenticated;
grant execute on function public.os_sales_claim(text) to service_role;
grant execute on function public.os_sales_finish(uuid,text,jsonb,text) to service_role;
grant execute on function public.os_sales_decide(uuid,integer,text,uuid,text) to service_role;
