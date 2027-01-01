-- Nothing more leaves and no page reaches the galleries. Offers, letters, cities and permissions stay as a record.
update public.outreach_settings set value='off', updated_at=now() where key='gallery_mode';
drop trigger if exists gallery_start on public.totehmization_requests;
drop trigger if exists gallery_follow on public.totehmization_requests;
revoke execute on function public.gallery_tick(integer), public.gallery_found(uuid,jsonb,text), public.gallery_news(), public.gallery_sent(uuid,text,text,text), public.gallery_read(uuid),
  public.gallery_photo(uuid,text), public.gallery_shelf(uuid), public.gallery_answer(uuid,jsonb) from service_role;
revoke execute on function public.gallery_town(uuid) from anon, authenticated;
revoke execute on function public.gallery_share(uuid,boolean), public.gallery_choose(uuid), public.gallery_act(text,uuid,text) from authenticated;
create or replace function public.totehmization_mine() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public._totehmization_view(r) order by r.created_at desc),'[]')
  from (select * from public.totehmization_requests where member_id=auth.uid() order by created_at desc limit 25) r;
$$;
