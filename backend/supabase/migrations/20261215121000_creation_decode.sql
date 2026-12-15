-- Only an operator may attach reviewed copies. Each file has its own rights evidence.
create table public.creation_exhibits (
 request_id uuid references public.totehmization_requests(id),
 slot text check(slot in ('reference','illustration','front','back','final','detail','patch','original')),
 path text unique not null, rights text not null check(length(btrim(rights))>=8),
 primary key(request_id,slot)
);
comment on table public.creation_exhibits is '[BOUTIQUE] Reviewed gallery copies and private proof of publication rights.';
alter table public.creation_exhibits enable row level security;
revoke all on public.creation_exhibits from public,anon,authenticated;

create function public.creation_exhibit(p_id uuid,p_slot text,p_file text,p_rights text,p_studio jsonb default '{}')
returns boolean language plpgsql security definer set search_path='' as $$
declare r public.totehmization_requests;
begin
 if public._boutique_admin(auth.uid()) is distinct from true then return false; end if;
 select * into r from public.totehmization_requests where id=p_id for update;
 if not found or r.status not in ('in_production','delivered') or r.payment_review_at is not null
   or (r.kind='artwork')<>(p_slot='original') or jsonb_typeof(p_studio) is distinct from 'object' then return false; end if;
 if p_file is null then
   delete from public.creation_exhibits where request_id=r.id and slot=p_slot;
 else
   if not exists(select from storage.objects where bucket_id='creation-gallery' and name=p_file
     and name like r.public_id::text||'/%' and metadata->>'mimetype' in ('image/jpeg','image/webp','image/png')) then return false; end if;
   insert into public.creation_exhibits values(p_id,p_slot,p_file,p_rights)
     on conflict(request_id,slot) do update set path=excluded.path, rights=excluded.rights;
 end if;
 update public.totehmization_requests set studio=studio||p_studio,decode_published_at=null where id=p_id;
 insert into public.totehmization_decisions(request_id,actor_id,action,note) values(p_id,auth.uid(),'exhibit',
    jsonb_build_object('slot',p_slot,'file',p_file,'rights',p_rights,'studio',p_studio)::text);
 return true;
end $$;
revoke all on function public.creation_exhibit(uuid,text,text,text,jsonb) from public,anon;
grant execute on function public.creation_exhibit(uuid,text,text,text,jsonb) to authenticated;

create function public._creation_visible(r public.totehmization_requests)
returns boolean language sql stable set search_path='' as $$
 select r.status='delivered' and r.stripe_livemode is true and r.payment_review_at is null
   and r.decode_consent_at is not null and r.decode_published_at is not null;
$$;
revoke all on function public._creation_visible(public.totehmization_requests) from public,anon,authenticated;
create function public.creation_visible_file(p_path text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.creation_exhibits e join public.totehmization_requests r on r.id=e.request_id
   where path=p_path and public._creation_visible(r));
$$;
create policy creation_view on storage.objects for select to anon,authenticated
 using(bucket_id='creation-gallery' and public.creation_visible_file(name));

create or replace function public.totehmization_decode(p_name text)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce((select jsonb_strip_nulls(jsonb_build_object('found',true,'manual',true,'name',r.creation_name,
  'public_id',r.public_id,'line',r.kind,'level','public','public',true,'stage','shipped','art',false,
  'view',case r.box_kind when 'story' then 'stories' else r.box_kind||'s' end,
  'text',r.box_snapshot->>'text','is',r.box_snapshot->'is',
  'matter',case when r.mini_consent_at is not null then (select jsonb_object_agg(k,items) from
    (select x->>'kind' k,jsonb_agg(x) items from jsonb_array_elements(r.box_snapshot->'matter') x group by 1) m) end,
  'owner',case when r.attribution_at is not null then (select pseudo from public.profiles where id=r.member_id) end,
  'reference_artist',r.studio->>'reference_artist','artist',r.studio->>'credit','title',r.studio->>'title','dimensions',r.studio->>'dimensions',
  'technique',r.studio->>'technique','garment',coalesce(r.studio->>'support',r.support_title),
  'published_at',r.decode_published_at,'created_at',case when r.paper_id is null then r.created_at::date::text else r.studio->>'date' end,
  'exhibits',(select jsonb_object_agg(slot,path) from public.creation_exhibits where request_id=r.id),
  'dopes',(select count(*) from public.creation_dopes where request_id=r.id),
  'i_doped',exists(select from public.creation_dopes where request_id=r.id and member_id=auth.uid())))
 from public.totehmization_requests r where public._creation_visible(r) and
 (r.creation_name=lower(btrim(p_name)) or (p_name !~ '^\d+\.' and split_part(r.creation_name,'.',2)=lower(btrim(p_name))))
 order by r.decode_published_at desc limit 1),jsonb_build_object('found',false));
$$;
create function public.creation_dope(p_name text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare request uuid; doped boolean;
begin
 select id into request from public.totehmization_requests r where creation_name=lower(btrim(p_name))
   and public._creation_visible(r) for update;
 if not found or auth.uid() is null then return '{"ok":false}'; end if;
 delete from public.creation_dopes where request_id=request and member_id=auth.uid();
 doped:=not found;
 if doped then insert into public.creation_dopes values(request,auth.uid()); end if;
 return jsonb_build_object('ok',true,'doped',doped,'count',(select count(*) from public.creation_dopes where request_id=request));
end $$;
revoke all on function public.creation_dope(text) from public,anon;
grant execute on function public.creation_dope(text) to authenticated;

-- Private append-only event source. No network triggers.
alter table public.totehmization_decisions add column context jsonb;
create function public._capture_creation() returns trigger language plpgsql security definer set search_path='' as $$
begin
 select jsonb_strip_nulls(jsonb_build_object('kind',kind,'status',status,'fulfillment',fulfillment,
    'proposal',proposal,'quote',quote,'artist',artist,'budget',budget_cents,'sharing',artist_sharing_at))
 into new.context from public.totehmization_requests where id=new.request_id;
 return new;
end $$;
create trigger creation_log before insert on public.totehmization_decisions for each row execute function public._capture_creation();
revoke all on function public._capture_creation() from public,anon,authenticated;

-- Private operator preview, limited to objects actually bound to a submitted request.
create function public.creation_operator_file(p_path text)
returns boolean language sql stable security definer set search_path='' as $$
 select public._boutique_admin(auth.uid()) is true and exists(select from public.totehmization_requests
    where p_path in (brief#>>'{reference,path}',brief#>>'{support,path}'));
$$;
revoke all on function public.creation_operator_file(text) from public,anon;
grant execute on function public.creation_operator_file(text) to authenticated;
create policy creation_operator_read on storage.objects for select to authenticated
 using(bucket_id='creation-originals' and public.creation_operator_file(name));

-- A task is identified by the immutable decision, never by a mutable request status.
-- No contact, price, brief, member information or capability is sent to the router.
create function public.creation_tasks(p_after bigint default 0)
returns table(event_id bigint,request_id uuid,action text,kind text,stage text,research text)
language sql stable security definer set search_path='' as $$
 select d.id,d.request_id,d.action,d.context->>'kind',coalesce(d.context->>'fulfillment',d.context->>'status'),
   case when d.action='founder_research' then d.note::jsonb->>'status' end
 from public.totehmization_decisions d where d.context is not null and d.id>p_after order by d.id limit 100;
$$;
revoke all on function public.creation_tasks(bigint) from public,anon,authenticated;
grant execute on function public.creation_tasks(bigint) to service_role;
