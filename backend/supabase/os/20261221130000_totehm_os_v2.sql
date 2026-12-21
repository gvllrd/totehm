-- TOTEHM OS v2 — la mémoire commune des huit départements, dans le projet Supabase « Totehm OS »
-- (ilwiulbsgbjftmkiemjd), séparé de la base des sites (abujjbkbbiumxrokozph) depuis le 21/12/2026.
-- why : chaque H d'un département lit ce qui a changé et laisse un travail : un dossier pour Wah,
--       ou une consigne de code pour le terminal (Claude Code + Graphify), seul à pousser sur main.
-- how : quatre tables privées (service_role seulement) et six fonctions. Aucune donnée client ici,
--       aucun envoi, aucun paiement : la base des sites reste la seule autorité sur l'argent et les comptes.

create table public.os_departments (
  code text primary key,
  name text not null
);
insert into public.os_departments(code, name) values
  ('directeurs','Directeurs'), ('creatifs','Créatifs'), ('persuasifs','Persuasifs'), ('vendeurs','Vendeurs'),
  ('geeks','Geeks'), ('financiers','Financiers'), ('avocats','Avocats'), ('robots','Robots');

-- Un dossier pour Wah : WHY → HOW → WHAT, versionné ; une signature porte sur une version précise.
create table public.os_dossiers (
  id uuid primary key default gen_random_uuid(),
  department text not null references public.os_departments(code),
  status text not null default 'ready_for_review'
    check (status in ('draft','ready_for_review','approved','retouch','rejected','executed','verified')),
  version integer not null default 1 check (version > 0),
  title text not null check (length(title) between 5 and 200),
  why_text text not null check (length(why_text) >= 12),
  how_text text not null check (length(how_text) >= 12),
  what_text text not null check (length(what_text) >= 12),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  content_hash text not null default '',
  sha_main text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Une consigne : ce qu'un département demande au terminal (code) ou à un autre département (mission).
create table public.os_jobs (
  id uuid primary key default gen_random_uuid(),
  department text not null references public.os_departments(code),
  kind text not null check (kind in ('code','mission')),
  target text not null default 'terminal',
  status text not null default 'awaiting_approval'
    check (status in ('awaiting_approval','queued','running','done','failed','blocked','rejected')),
  title text not null check (length(title) between 5 and 200),
  request jsonb not null check (jsonb_typeof(request) = 'object'),
  dossier_id uuid references public.os_dossiers(id) on delete restrict,
  result jsonb,
  worker text,
  lease_until timestamptz,
  attempts integer not null default 0,
  sha_main text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- La décision de Wah, liée à une version et à son empreinte. actor = son identifiant de compte de la
-- base des sites (texte : ce projet n'a pas de comptes).
create table public.os_approvals (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid references public.os_dossiers(id) on delete restrict,
  job_id uuid references public.os_jobs(id) on delete restrict,
  dossier_version integer,
  content_hash text,
  actor text not null,
  decision text not null check (decision in ('approved','retouch','rejected')),
  comment text,
  created_at timestamptz not null default now(),
  check ((dossier_id is null) <> (job_id is null))
);

-- Le journal : tout ce qui arrive, dans l'ordre. Le H suivant repart d'ici.
create table public.os_events (
  id bigint generated always as identity primary key,
  department text references public.os_departments(code),
  dossier_id uuid references public.os_dossiers(id) on delete restrict,
  job_id uuid references public.os_jobs(id) on delete restrict,
  event_type text not null,
  actor text not null,
  sha_main text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.os_dossiers is 'TOTEHM OS : dossiers WHY/HOW/WHAT soumis à Wah';
comment on table public.os_jobs is 'TOTEHM OS : consignes (code pour le terminal, missions entre départements)';
comment on table public.os_approvals is 'TOTEHM OS : décisions de Wah, liées à une version';
comment on table public.os_events is 'TOTEHM OS : journal commun, point de départ de chaque H';

create index os_jobs_queue_idx on public.os_jobs (target, status, created_at);
create index os_dossiers_review_idx on public.os_dossiers (status, created_at desc);
create index os_events_dept_idx on public.os_events (department, id desc);

create function public._os_hash() returns trigger language plpgsql set search_path = '' as $$
begin
  new.content_hash := encode(sha256(convert_to(
    new.title || E'\n' || new.why_text || E'\n' || new.how_text || E'\n' || new.what_text || E'\n' || new.content::text,
    'UTF8')), 'hex');
  new.updated_at := now();
  return new;
end $$;
create trigger os_dossiers_hash before insert or update of title, why_text, how_text, what_text, content
  on public.os_dossiers for each row execute function public._os_hash();

alter table public.os_departments enable row level security;
alter table public.os_dossiers enable row level security;
alter table public.os_jobs enable row level security;
alter table public.os_approvals enable row level security;
alter table public.os_events enable row level security;
revoke all on public.os_departments, public.os_dossiers, public.os_jobs, public.os_approvals, public.os_events
  from public, anon, authenticated;
grant all on public.os_departments, public.os_dossiers, public.os_jobs, public.os_approvals, public.os_events
  to service_role;

-- H · 1 : ce qui a changé depuis le dernier H de ce département, ses consignes et dossiers ouverts.
create function public.os_h_start(p_department text, p_worker text, p_sha text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare last_h public.os_events; result jsonb;
begin
  if not exists (select 1 from public.os_departments where code = p_department) then raise exception 'bad_department'; end if;
  if length(coalesce(p_worker,'')) not between 2 and 100 then raise exception 'bad_worker'; end if;
  select * into last_h from public.os_events
    where department = p_department and event_type = 'h_start' order by id desc limit 1;
  result := jsonb_build_object(
    'department', p_department,
    'last_h', case when last_h.id is null then null else
      jsonb_build_object('at', last_h.created_at, 'sha_main', last_h.sha_main) end,
    'events_since', coalesce((select jsonb_agg(jsonb_build_object('at', e.created_at, 'department', e.department,
        'type', e.event_type, 'actor', e.actor, 'sha_main', e.sha_main, 'details', e.details) order by e.id)
      from (select * from public.os_events where id > coalesce(last_h.id, 0) order by id desc limit 200) e), '[]'::jsonb),
    'open_dossiers', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'title', d.title, 'status', d.status,
        'version', d.version) order by d.created_at)
      from public.os_dossiers d where d.department = p_department
        and d.status in ('draft','ready_for_review','retouch','approved')), '[]'::jsonb),
    'open_jobs', coalesce((select jsonb_agg(jsonb_build_object('id', j.id, 'title', j.title, 'kind', j.kind,
        'status', j.status, 'from', j.department, 'target', j.target) order by j.created_at)
      from public.os_jobs j where (j.department = p_department or j.target = p_department)
        and j.status not in ('done','rejected')), '[]'::jsonb));
  insert into public.os_events(department, event_type, actor, sha_main) values (p_department, 'h_start', p_worker, p_sha);
  return result;
end $$;

-- H · 2a : un dossier pour Wah (nouveau, ou nouvelle version d'un dossier à retoucher).
create function public.os_dossier_submit(p_department text, p_worker text, p_sha text, p_title text,
  p_why text, p_how text, p_what text, p_content jsonb default '{}'::jsonb, p_retouch uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare d public.os_dossiers;
begin
  if p_retouch is null then
    insert into public.os_dossiers(department, title, why_text, how_text, what_text, content, sha_main)
      values (p_department, p_title, p_why, p_how, p_what, coalesce(p_content,'{}'::jsonb), p_sha) returning * into d;
  else
    update public.os_dossiers set title = p_title, why_text = p_why, how_text = p_how, what_text = p_what,
      content = coalesce(p_content,'{}'::jsonb), sha_main = p_sha, version = version + 1, status = 'ready_for_review'
      where id = p_retouch and department = p_department and status in ('retouch','draft','ready_for_review')
      returning * into d;
    if d.id is null then raise exception 'dossier_not_retouchable'; end if;
  end if;
  insert into public.os_events(department, dossier_id, event_type, actor, sha_main, details)
    values (p_department, d.id, 'dossier_ready', p_worker, p_sha, jsonb_build_object('version', d.version, 'title', d.title));
  return jsonb_build_object('id', d.id, 'version', d.version, 'content_hash', d.content_hash);
end $$;

-- H · 2b : une consigne. Le code attend la signature de Wah ; une mission entre départements part tout de suite.
create function public.os_job_add(p_department text, p_worker text, p_sha text, p_kind text, p_title text,
  p_request jsonb, p_target text default 'terminal', p_dossier uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare j uuid;
begin
  if p_kind = 'code' and p_target <> 'terminal' then raise exception 'code_goes_to_terminal'; end if;
  if p_kind = 'mission' and not exists (select 1 from public.os_departments where code = p_target) then
    raise exception 'bad_target'; end if;
  if jsonb_typeof(p_request) is distinct from 'object'
     or length(coalesce(p_request->>'objectif','')) < 12
     or length(coalesce(p_request->>'fini_quand','')) < 12 then
    raise exception 'consigne_incomplete: objectif et fini_quand requis';
  end if;
  insert into public.os_jobs(department, kind, target, status, title, request, dossier_id, sha_main)
    values (p_department, p_kind, p_target, case when p_kind = 'code' then 'awaiting_approval' else 'queued' end,
            p_title, p_request, p_dossier, p_sha) returning id into j;
  insert into public.os_events(department, job_id, event_type, actor, sha_main, details)
    values (p_department, j, 'job_added', p_worker, p_sha, jsonb_build_object('kind', p_kind, 'target', p_target, 'title', p_title));
  return j;
end $$;

-- Wah : approuver, retoucher ou refuser un dossier (version et empreinte exactes) ou une consigne de code.
create function public.os_decide(p_actor text, p_decision text, p_dossier uuid default null, p_version integer default null,
  p_hash text default null, p_job uuid default null, p_comment text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare d public.os_dossiers; j public.os_jobs;
begin
  if p_decision not in ('approved','retouch','rejected') then raise exception 'bad_decision'; end if;
  if (p_dossier is null) = (p_job is null) then raise exception 'one_target'; end if;
  if p_dossier is not null then
    select * into d from public.os_dossiers where id = p_dossier for update;
    if d.id is null or d.status <> 'ready_for_review' or d.version <> p_version or d.content_hash <> p_hash then
      raise exception 'stale_dossier'; end if;
    insert into public.os_approvals(dossier_id, dossier_version, content_hash, actor, decision, comment)
      values (p_dossier, p_version, p_hash, p_actor, p_decision, p_comment);
    update public.os_dossiers set status = p_decision, updated_at = now() where id = p_dossier;
    insert into public.os_events(department, dossier_id, event_type, actor, details)
      values (d.department, p_dossier, 'dossier_' || p_decision, p_actor, jsonb_build_object('version', p_version, 'comment', p_comment));
  else
    select * into j from public.os_jobs where id = p_job for update;
    if j.id is null or j.status <> 'awaiting_approval' then raise exception 'job_not_awaiting'; end if;
    insert into public.os_approvals(job_id, actor, decision, comment) values (p_job, p_actor, p_decision, p_comment);
    update public.os_jobs set status = case p_decision when 'approved' then 'queued' when 'rejected' then 'rejected'
      else 'blocked' end, updated_at = now() where id = p_job;
    insert into public.os_events(department, job_id, event_type, actor, details)
      values (j.department, p_job, 'job_' || p_decision, p_actor, jsonb_build_object('comment', p_comment));
  end if;
  return jsonb_build_object('ok', true, 'decision', p_decision);
end $$;

-- Terminal (/h) · prendre la prochaine consigne approuvée (bail de 2 h, 3 essais au plus).
create function public.os_job_claim(p_target text, p_worker text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare j public.os_jobs;
begin
  select * into j from public.os_jobs
    where target = p_target and attempts < 3
      and (status = 'queued' or (status = 'running' and lease_until < now()))
    order by created_at for update skip locked limit 1;
  if j.id is null then return null; end if;
  update public.os_jobs set status = 'running', worker = p_worker, attempts = attempts + 1,
    lease_until = now() + interval '2 hours', updated_at = now() where id = j.id returning * into j;
  insert into public.os_events(department, job_id, event_type, actor) values (j.department, j.id, 'job_claimed', p_worker);
  return jsonb_build_object('id', j.id, 'department', j.department, 'kind', j.kind, 'title', j.title,
    'request', j.request, 'sha_main', j.sha_main);
end $$;

-- Terminal (/h) · rendre la consigne : faite (avec le SHA poussé et les preuves) ou échouée (avec la raison).
create function public.os_job_finish(p_job uuid, p_worker text, p_status text, p_sha text, p_result jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare j public.os_jobs;
begin
  if p_status not in ('done','failed','blocked') then raise exception 'bad_status'; end if;
  if jsonb_typeof(p_result) is distinct from 'object' then raise exception 'result_object_required'; end if;
  select * into j from public.os_jobs where id = p_job for update;
  if j.id is null or j.status <> 'running' or j.worker is distinct from p_worker then raise exception 'job_not_claimed'; end if;
  update public.os_jobs set status = p_status, result = p_result, worker = null, lease_until = null, updated_at = now()
    where id = p_job;
  insert into public.os_events(department, job_id, event_type, actor, sha_main, details)
    values (j.department, p_job, 'job_' || p_status, p_worker, p_sha, p_result);
  return jsonb_build_object('ok', true, 'status', p_status);
end $$;

revoke all on function public.os_h_start(text,text,text), public.os_dossier_submit(text,text,text,text,text,text,text,jsonb,uuid),
  public.os_job_add(text,text,text,text,text,jsonb,text,uuid), public.os_decide(text,text,uuid,integer,text,uuid,text),
  public.os_job_claim(text,text), public.os_job_finish(uuid,text,text,text,jsonb), public._os_hash()
  from public, anon, authenticated;
grant execute on function public.os_h_start(text,text,text), public.os_dossier_submit(text,text,text,text,text,text,text,jsonb,uuid),
  public.os_job_add(text,text,text,text,text,jsonb,text,uuid), public.os_decide(text,text,uuid,integer,text,uuid,text),
  public.os_job_claim(text,text), public.os_job_finish(uuid,text,text,text,jsonb)
  to service_role;
