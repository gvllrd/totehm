-- Only high-entropy capability digests reach Supabase. Each row authorizes one gateway role.
create table public.os_pilot_capabilities (
  capability text primary key check (capability in ('DIRECTION','SALES','MONITOR','RUNNER')),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null
);
comment on table public.os_pilot_capabilities is '[COM] Revocable credentials for the private GEK-003 gateway';
alter table public.os_pilot_capabilities enable row level security;
revoke all on public.os_pilot_capabilities from public,anon,authenticated,service_role;
grant select on public.os_pilot_capabilities to service_role;
