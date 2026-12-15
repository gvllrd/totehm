-- Close new submissions, retaining ownership, decisions, withdrawal and settlement.
revoke execute on function public.totehmization_submit_v2(text,text,text,text,bigint,text,uuid,bigint,jsonb,jsonb)
  from public, anon, authenticated;
revoke execute on function public.creation_tasks(bigint) from service_role;
drop policy if exists creation_insert on storage.objects;
