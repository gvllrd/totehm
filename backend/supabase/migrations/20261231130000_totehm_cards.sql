-- The TOTEHM Card: an object, its intention and its music, then the Story or the Vision it carries, read full screen on totehm.space.
-- Any member makes one. The TOTEHM Certification is added to it and asks for a confirmed TOTEHM Paper: it dates and seals who tells this
-- story, never the maker's authenticity. An artwork or a luxury piece made here has its Card too, under the name engraved on it.
-- Additive. Goes live with the pages; without it they keep reading `totehmization_decode`.

create table public.totehm_cards (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references auth.users(id) on delete cascade,
  kind text not null default 'object' check (kind in ('object','artwork','luxury')),
  request_id uuid unique references public.totehmization_requests(id) on delete cascade,
  name text not null unique check (name ~ '^\d+\.[a-z0-9_-]{2,14}$'),
  title text not null check (length(title) between 2 and 80),
  intention text not null check (intention in ('fight','flow','enrich','love','express','focus','celebrate')),
  view text not null check (view in ('story','vision')),
  box_ref text check (length(box_ref) <= 200),
  words text check (length(words) between 1 and 2000),
  voice jsonb,
  music jsonb,
  media jsonb not null default '[]',
  facts jsonb not null default '{}',
  shown boolean not null default false,
  exhibitions boolean not null default false,
  paper_no integer,
  certified_at timestamptz,
  sealed_at timestamptz,
  seal text,
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (words is not null or voice is not null),
  check ((kind='object') = (request_id is null)),
  check ((certified_at is null) = (seal is null) and (seal is null) = (paper_no is null))
);
create index totehm_cards_member on public.totehm_cards (member_id, created_at desc);
alter table public.totehm_cards enable row level security;
revoke all on public.totehm_cards from public, anon, authenticated;

-- One private folder per member. A file is read by its owner, or by anyone once the Card that holds it is shown.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('totehm-cards','totehm-cards',false,26214400,array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime',
  'audio/mp4','audio/webm','audio/ogg','audio/mpeg'])
on conflict (id) do nothing;

create function public.totehm_card_file(p_path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select case when p_path ~ '^[0-9a-f-]{36}/' then exists (select from public.totehm_cards c
    where c.member_id = split_part(p_path,'/',1)::uuid and c.shown and c.hidden_at is null
      and (c.voice->>'path' = p_path or c.media @> jsonb_build_array(jsonb_build_object('path',p_path)))) else false end;
$$;
create policy totehm_cards_own on storage.objects for all to authenticated
  using (bucket_id='totehm-cards' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id='totehm-cards' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy totehm_cards_shown on storage.objects for select to anon, authenticated
  using (bucket_id='totehm-cards' and public.totehm_card_file(name));

-- Same names, same register: a Card, a piece on its way and a cloth never share one.
create or replace function public._cloth_name_free(p_name text, p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select length(btrim(coalesce(p_name,''))) >= 2
    and not exists (select 1 from public.totehm_clothes c where lower(c.name)=lower(btrim(p_name))
      and not (c.status='draft' and p_user is not null and c.user_id=p_user))
    and not exists (select 1 from public.luxury_quotes q where q.name is not null
      and q.status in ('requested','quoted','paid') and lower(btrim(q.name))=lower(btrim(p_name)))
    and not exists (select 1 from public.totehmization_requests r where r.creation_name=lower(btrim(p_name))
      and r.status not in ('declined','cancelled')
      and not (r.status='deposit' and r.deposit_paid_at is null and p_user is not null and r.member_id=p_user))
    and not exists (select 1 from public.totehm_cards t where t.name=lower(btrim(p_name)));
$$;

-- What a file really is comes from storage, never from the page.
create function public._totehm_card_media(p_member uuid, p_item jsonb, p_types text)
returns text language sql stable security definer set search_path = '' as $$
  select split_part(o.metadata->>'mimetype','/',1) from storage.objects o
   where o.bucket_id='totehm-cards' and o.name=p_item->>'path' and o.name like p_member::text||'/%'
     and o.metadata->>'mimetype' ~ ('^('||p_types||')/') and (o.metadata->>'size')::bigint between 1 and 26214400;
$$;

-- The seal covers what the Card says and shows, who signs it and with which Paper.
create function public._totehm_card_seal(c public.totehm_cards, p_at timestamptz)
returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(jsonb_build_object('name',c.name,'kind',c.kind,'title',c.title,'intention',c.intention,'view',c.view,
    'words',c.words,'voice',c.voice,'media',c.media,'facts',c.facts,'member',c.member_id,'paper',c.paper_no,'at',extract(epoch from p_at))::text,'UTF8')),'hex');
$$;

create function public._totehm_card_view(c public.totehm_cards, p_own boolean)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object('name',c.name,'kind',c.kind,'title',c.title,'intention',c.intention,'view',c.view,'words',c.words,
    'voice',c.voice,'music',c.music,'media',c.media,'created_at',c.created_at,'owner',(select nullif(btrim(pseudo),'') from public.profiles where id=c.member_id),
    -- A serial number proves something only while it stays with its owner.
    'facts',case when p_own or not c.facts ? 'number' then c.facts else c.facts||jsonb_build_object('number','···'||case when length(c.facts->>'number')>6 then right(c.facts->>'number',3) else '' end) end,
    'certified',case when c.certified_at is not null then jsonb_build_object('at',c.certified_at,'sealed_at',c.sealed_at,'paper_no',c.paper_no,'seal',c.seal) end))
  || case when p_own then jsonb_build_object('id',c.id,'request_id',c.request_id,'box_ref',c.box_ref,'shown',c.shown,'exhibitions',c.exhibitions,
      'hidden',c.hidden_at is not null) else '{}'::jsonb end;
$$;

create function public.totehm_card(p_name text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select public._totehm_card_view(c, false) from public.totehm_cards c
   where ((c.shown and c.hidden_at is null) or c.member_id=(select auth.uid()))
     and (c.name=lower(btrim(p_name)) or (p_name !~ '^\s*\d+\.' and split_part(c.name,'.',2)=lower(btrim(p_name))))
   order by c.created_at limit 1;
$$;

create function public.totehm_card_mine()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('paper',public._paper_can_totehmize((select auth.uid())),
    'cards',coalesce((select jsonb_agg(public._totehm_card_view(c,true) order by c.created_at desc)
      from (select * from public.totehm_cards where member_id=(select auth.uid()) order by created_at desc limit 100) c),'[]'));
$$;

-- One door to make a Card and to change it. A certified Card is sealed again, with the date of the change.
create function public.totehm_card_save(p_card jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  member uuid := auth.uid(); c public.totehm_cards; old public.totehm_cards; made public.totehmization_requests; paper boolean; asked text;
  item jsonb; type text; clips integer := 0; n integer := 0; stamp timestamptz := clock_timestamp();
  epoch_time timestamp := now() at time zone 'UTC';
begin
  if member is null then return jsonb_build_object('error','signin'); end if;
  if jsonb_typeof(p_card) is distinct from 'object' or length(p_card::text)>16000 then return jsonb_build_object('error','invalid_card'); end if;
  perform public._paper_member_lock(member);
  paper := public._paper_can_totehmize(member);
  if p_card ? 'id' then
    select * into old from public.totehm_cards where id::text=p_card->>'id' and member_id=member for update;
    if not found then return jsonb_build_object('error','not_found'); end if;
  elsif (select count(*) from public.totehm_cards where member_id=member) >= (case when paper then 100 else 3 end) then
    return jsonb_build_object('error','full');
  end if;
  c := old;
  c.member_id := member;
  if old.id is null then
    c.id := gen_random_uuid(); c.created_at := stamp; c.kind := 'object';
    -- A piece made here: its owner, delivered, one Card, the name already engraved.
    if p_card ? 'request' then
      select * into made from public.totehmization_requests where id::text=p_card->>'request' and member_id=member and status='delivered' and kind in ('artwork','luxury');
      if not found then return jsonb_build_object('error','not_found'); end if;
      if exists (select from public.totehm_cards where request_id=made.id) then return jsonb_build_object('error','already'); end if;
      c.request_id := made.id; c.kind := made.kind; c.name := made.creation_name;
    end if;
  end if;

  c.title := btrim(regexp_replace(coalesce(p_card->>'title',''),'\s+',' ','g'));
  if length(c.title) not between 2 and 80 then return jsonb_build_object('error','title_required'); end if;
  c.intention := p_card->>'intention';
  if c.intention is null or c.intention not in ('fight','flow','enrich','love','express','focus','celebrate') then return jsonb_build_object('error','intention_required'); end if;
  c.view := p_card->>'view'; c.box_ref := left(p_card->>'box_ref',200);
  if c.view is null or c.view not in ('story','vision') then return jsonb_build_object('error','box_required'); end if;
  c.words := nullif(btrim(coalesce(p_card->>'words','')),'');
  if length(c.words)>2000 then return jsonb_build_object('error','words_long'); end if;
  c.voice := null;
  if jsonb_typeof(p_card->'voice')='object' then
    if public._totehm_card_media(member,p_card->'voice','audio') is null or (p_card#>>'{voice,seconds}') !~ '^[0-9]{1,3}(\.[0-9]+)?$' then return jsonb_build_object('error','invalid_media'); end if;
    c.voice := jsonb_build_object('path',p_card#>>'{voice,path}','seconds',round((p_card#>>'{voice,seconds}')::numeric));
  end if;
  if c.words is null and c.voice is null then return jsonb_build_object('error','box_required'); end if;

  c.music := null;
  if jsonb_typeof(p_card->'music')='object' then
    if length(p_card#>>'{music,url}')>300 or coalesce(p_card#>>'{music,url}','') !~ '^https://(open\.spotify\.com|(www\.|m\.|music\.)?youtube\.com|youtu\.be|(www\.|m\.)?soundcloud\.com)/[^[:space:]<>"'']+$' then return jsonb_build_object('error','invalid_music'); end if;
    c.music := jsonb_strip_nulls(jsonb_build_object('url',p_card#>>'{music,url}','title',nullif(left(btrim(p_card#>>'{music,title}'),120),''),'artist',nullif(left(btrim(p_card#>>'{music,artist}'),120),'')));
  end if;

  -- The first image is the object. Films come with the certification.
  c.media := '[]';
  for item in select x from jsonb_array_elements(case when jsonb_typeof(p_card->'media')='array' then p_card->'media' else '[]' end) x loop
    type := public._totehm_card_media(member,item,'image|video'); n := n+1;
    if type is null or (n=1 and type<>'image') then return jsonb_build_object('error','invalid_media'); end if;
    clips := clips+(type='video')::int;
    c.media := c.media||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('path',item->>'path','type',type,'text',nullif(left(btrim(item->>'text'),120),''))));
  end loop;
  if n=0 then return jsonb_build_object('error','photo_required'); end if;
  if not paper and (n>3 or clips>0) and not (old.certified_at is not null and c.media=old.media) then return jsonb_build_object('error','paper_required'); end if;
  if n>9 or clips>3 then return jsonb_build_object('error','too_many'); end if;

  select coalesce(jsonb_object_agg(k,left(btrim(v#>>'{}'),120)),'{}') into c.facts from jsonb_each(case when jsonb_typeof(p_card->'facts')='object' then p_card->'facts' else '{}' end) e(k,v)
    where jsonb_typeof(v)='string' and btrim(v#>>'{}')<>'' and k in ('what','maker','model','year','material','number','size','place','day','people');
  c.shown := coalesce(p_card->>'shown','')='true'; c.exhibitions := coalesce(p_card->>'exhibitions','')='true';

  if c.request_id is null then
    asked := lower(btrim(coalesce(p_card->>'name','')));
    if asked !~ '^[a-z0-9_-]{2,14}$' then return jsonb_build_object('error','bad_name'); end if;
    if old.id is null or split_part(old.name,'.',2)<>asked then
      if old.certified_at is not null then return jsonb_build_object('error','name_sealed'); end if;
      c.name := greatest(extract(year from epoch_time)::int-2026-(extract(month from epoch_time)<6)::int,0)||'.'||asked;
      perform pg_advisory_xact_lock(hashtext('totehm-cloth-name:'||c.name));
      if not public._cloth_name_free(c.name,null) then return jsonb_build_object('error','name_taken'); end if;
    end if;
  end if;
  c.updated_at := stamp;
  if c.certified_at is not null then
    if (c.title,c.intention,c.view,c.words,c.voice,c.media,c.facts) is distinct from (old.title,old.intention,old.view,old.words,old.voice,old.media,old.facts) then
      c.sealed_at := stamp; c.seal := public._totehm_card_seal(c,stamp);
    end if;
  end if;
  if old.id is null then insert into public.totehm_cards values (c.*);
  else
    update public.totehm_cards t set (title,intention,view,box_ref,words,voice,music,media,facts,shown,exhibitions,name,sealed_at,seal,updated_at)
      = (c.title,c.intention,c.view,c.box_ref,c.words,c.voice,c.music,c.media,c.facts,c.shown,c.exhibitions,c.name,c.sealed_at,c.seal,c.updated_at) where t.id=c.id;
  end if;
  return public._totehm_card_view(c,true)||jsonb_build_object('paper',paper);
end $$;

-- `p_mine`: the member declares the object is theirs and what the Card says is true.
create function public.totehm_card_certify(p_id uuid, p_mine boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); c public.totehm_cards;
begin
  if member is null then return jsonb_build_object('error','signin'); end if;
  perform public._paper_member_lock(member);
  if not public._paper_can_totehmize(member) then return jsonb_build_object('error','paper_required'); end if;
  if p_mine is not true then return jsonb_build_object('error','declaration_required'); end if;
  select * into c from public.totehm_cards where id=p_id and member_id=member for update;
  if not found then return jsonb_build_object('error','not_found'); end if;
  if c.certified_at is null then
    c.paper_no := (public._paper_status(member)->>'edition_no')::integer; c.certified_at := clock_timestamp(); c.sealed_at := c.certified_at;
    c.seal := public._totehm_card_seal(c,c.certified_at);
    update public.totehm_cards t set paper_no=c.paper_no,certified_at=c.certified_at,sealed_at=c.sealed_at,seal=c.seal,updated_at=c.certified_at where t.id=c.id;
  end if;
  return public._totehm_card_view(c,true);
end $$;

create function public.totehm_card_show(p_id uuid, p_shown boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare c public.totehm_cards;
begin
  if auth.uid() is null then return jsonb_build_object('error','signin'); end if;
  update public.totehm_cards set shown=coalesce(p_shown,false),updated_at=now() where id=p_id and member_id=auth.uid() returning * into c;
  if not found then return jsonb_build_object('error','not_found'); end if;
  return public._totehm_card_view(c,true);
end $$;

-- The Card goes, its files are handed back so the page can take them out of storage.
create function public.totehm_card_remove(p_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare c public.totehm_cards;
begin
  if auth.uid() is null then return jsonb_build_object('error','signin'); end if;
  delete from public.totehm_cards where id=p_id and member_id=auth.uid() returning * into c;
  if not found then return jsonb_build_object('error','not_found'); end if;
  return jsonb_build_object('ok',true,'files',(select coalesce(jsonb_agg(p),'[]') from (select x->>'path' p from jsonb_array_elements(c.media) x
    union all select c.voice->>'path' where c.voice is not null) f));
end $$;

revoke all on function public._totehm_card_media(uuid,jsonb,text), public._totehm_card_seal(public.totehm_cards,timestamptz),
  public._totehm_card_view(public.totehm_cards,boolean), public.totehm_card_file(text), public.totehm_card(text), public.totehm_card_mine(),
  public.totehm_card_save(jsonb), public.totehm_card_certify(uuid,boolean), public.totehm_card_show(uuid,boolean), public.totehm_card_remove(uuid)
from public, anon, authenticated;
grant execute on function public.totehm_card_file(text), public.totehm_card(text) to anon, authenticated;
grant execute on function public.totehm_card_mine(), public.totehm_card_save(jsonb), public.totehm_card_certify(uuid,boolean),
  public.totehm_card_show(uuid,boolean), public.totehm_card_remove(uuid) to authenticated;
revoke all on function public._cloth_name_free(text,uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';
