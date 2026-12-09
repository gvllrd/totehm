-- The live identity is checked through boutique_admins + profiles in every decision.
-- Keep the historical founder UUID without taking a dependency on auth.users.
set lock_timeout = '2s';
alter table public.os_pilot_callbacks drop constraint if exists os_pilot_callbacks_founder_id_fkey;
reset lock_timeout;
