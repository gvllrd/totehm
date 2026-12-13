-- Restore the previous queue response without deleting recorded decisions.
create or replace function public.totehmization_queue()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._boutique_admin(auth.uid()) then return jsonb_build_object('error','forbidden'); end if;
  return coalesce((select jsonb_agg(public._totehmization_view(r) order by r.created_at desc)
      from (select * from public.totehmization_requests where status not in ('declined','cancelled')
        order by (status='delivered'), created_at desc limit 100) r),'[]');
end $$;

drop function if exists public.totehmization_save_research(uuid,text,text,text);
