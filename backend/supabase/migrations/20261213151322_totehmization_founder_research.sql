-- Founder-only tracking in the existing request decision log. No outreach is performed.
create function public.totehmization_save_research(p_id uuid,p_status text,p_representative text,p_note text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare actor uuid := auth.uid(); entry jsonb;
begin
  if actor is null or public._boutique_admin(actor) is distinct from true then
    return jsonb_build_object('error','forbidden');
  end if;
  if p_status is null or p_status not in ('researching','identified','contacted','awaiting_reply','closed')
     or length(coalesce(p_representative,'')) > 250 or length(coalesce(p_note,'')) > 2000 then
    return jsonb_build_object('error','invalid_research');
  end if;
  perform 1 from public.totehmization_requests where id=p_id for update;
  if not found then return jsonb_build_object('error','not_found'); end if;
  entry:=jsonb_build_object('status',p_status,'representative',nullif(btrim(p_representative),''),
                             'note',nullif(btrim(p_note),''));
  insert into public.totehmization_decisions(request_id,actor_id,action,note)
  values(p_id,actor,'founder_research',entry::text);
  return entry;
end $$;

revoke all on function public.totehmization_save_research(uuid,text,text,text) from public,anon;
grant execute on function public.totehmization_save_research(uuid,text,text,text) to authenticated;

create or replace function public.totehmization_queue()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if public._boutique_admin(auth.uid()) is distinct from true then return jsonb_build_object('error','forbidden'); end if;
  return coalesce((select jsonb_agg(public._totehmization_view(r) ||
      jsonb_build_object('research',(select d.note::jsonb from public.totehmization_decisions d
        where d.request_id=r.id and d.action='founder_research' order by d.id desc limit 1))
      order by r.created_at desc)
      from (select * from public.totehmization_requests where status not in ('declined','cancelled')
        order by (status='delivered'), created_at desc limit 100) r),'[]');
end $$;
