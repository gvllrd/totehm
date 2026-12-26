-- A member opens a request to galleries. Each invited gallery reads it on totehm.space/invitation, then accepts it,
-- proposes another artist, price, size or time, or declines. The member chooses. TOTEHM engraves the words in the web;
-- the gallery and its artist make the work.
--
-- `gallery_mode` decides what leaves:
--   off     (its value here) nothing is planned, written or sent;
--   review  every letter waits until the founder has read it, with its exact recipient;
--   auto    letters leave by themselves and the member reads each answer at once.
-- An empty `sender_footer` or `gallery_terms` stops everything too: no gallery answers without knowing the terms.
-- A letter is frozen when it is written, so what is approved is what leaves. It is claimed before it is sent and keeps
-- one key at the provider, so a retry never writes twice.
--
-- The machine sleeps. A member who opens a request, a gallery that answers and the founder who approves wake it, once
-- the change is committed (`_gallery_wake`). One run a day, from n8n, takes care of what depends on a date.

alter table public.outreach_prospects add column requests_ok boolean not null default false;
comment on column public.outreach_prospects.requests_ok is
  'The founder lets this gallery receive the requests of members.';
alter table public.totehmization_requests add column galleries_at timestamptz;
comment on column public.totehmization_requests.galleries_at is
  'The member lets galleries read the box, the brief and the photos of this request. Empty: no gallery reads anything.';

create table public.gallery_offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.totehmization_requests(id) on delete restrict,
  gallery_id uuid not null references public.outreach_prospects(id) on delete restrict,
  token uuid not null unique default gen_random_uuid(),
  status text not null default 'planned' check (status in
    ('planned','sent','opened','accepted','countered','declined','chosen','closed')),
  closed_why text check (closed_why in ('expired','undelivered','skipped','set_aside','stopped','another','request_closed')),
  days integer not null check (days between 5 and 30),
  terms text not null,
  artist text check (length(artist) between 2 and 200),
  budget_cents bigint check (budget_cents > 0),
  dimensions text check (length(dimensions) between 1 and 200),
  weeks integer check (weeks between 1 and 104),
  note text check (length(note) between 1 and 1000),
  sent_at timestamptz,
  expires_at timestamptz,
  opened_at timestamptz,
  answered_at timestamptz,
  told_at timestamptz,
  shown_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  unique (request_id, gallery_id),
  check (status not in ('accepted','countered','chosen') or
    (artist is not null and budget_cents is not null and weeks is not null and answered_at is not null))
);
comment on table public.gallery_offers is '[SPACE] One request read by one gallery, and its answer. Read and written by function only.';
comment on column public.gallery_offers.told_at is 'The founder was told once that this answer waits.';
create index gallery_offers_gallery on public.gallery_offers (gallery_id);
create index gallery_offers_expiry on public.gallery_offers (expires_at) where status in ('sent','opened');
create unique index gallery_offers_one_choice on public.gallery_offers (request_id) where status = 'chosen';
alter table public.gallery_offers enable row level security;
revoke all on public.gallery_offers from public, anon, authenticated, service_role;

-- The outbox and the ledger. The member's address is read when the letter leaves, never copied here.
create table public.gallery_letters (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.gallery_offers(id) on delete restrict,
  kind text not null check (kind in ('invitation','reminder','answer','chosen','closed')),
  recipient text check (kind = 'answer' or recipient is not null),
  subject text not null,
  body text not null,
  status text not null check (status in ('held','ready','sending','sent','failed','dropped')),
  approved_by uuid,
  approved_at timestamptz,
  due_at timestamptz not null default now(),
  attempts integer not null default 0,
  claimed_at timestamptz,
  unsure_since timestamptz,
  sent_at timestamptz,
  told_at timestamptz,
  provider_id text,
  last_error text,
  created_at timestamptz not null default clock_timestamp(),
  unique (offer_id, kind)
);
comment on table public.gallery_letters is '[SPACE] Letters between TOTEHM, the galleries and the member: what waits, what left, what failed.';
comment on column public.gallery_letters.unsure_since is
  'A send whose receipt never came back. The provider keeps the key of a letter for 24 hours: it retries inside 23, then the founder looks at it.';
create index gallery_letters_open on public.gallery_letters (status, due_at) where status in ('held','ready','sending','failed');
alter table public.gallery_letters enable row level security;
revoke all on public.gallery_letters from public, anon, authenticated, service_role;

insert into public.outreach_settings (key, value, note) values
('gallery_mode', 'off', 'Letters to galleries: off, review (the founder approves each one) or auto.'),
('gallery_count', '3', 'Galleries reading one request at the same time, 1 to 10.'),
('gallery_days', '7', 'Days a gallery has to answer, 5 to 30. One reminder leaves two to three days before the end.'),
('gallery_terms', '', 'What a gallery accepts with a request: commission, who sells, when it is paid. Empty: nothing starts. Each invitation keeps its own.'),
('gallery_page', 'https://www.totehm.space/invitation', 'The page a gallery opens from its letter.'),
('gallery_digest_at', '', 'Last note to the founder about what waits on totehm.space/galleries.'),
('gallery_run_at', '', 'Last run of the machine, woken by someone or by the day. Empty: it has never run.')
on conflict (key) do nothing;

-- The words, editable without a deployment. A field without a value stops the letter.
insert into public.outreach_templates (slug, subject, body) values
('invitation', '{{title}} is looking for its artist', $t$Hello {{gallery}},

Someone wrote {{words}} on TOTEHM and wants an artist to interpret it{{on}}.

{{facts}}

Read the words and answer here:
{{link}}

You can accept the request as it is, propose another artist, price, size or time, or decline. You need no account, and nothing commits you before the member accepts a quote. The page stays open for {{days}} days.

Our terms:
{{terms}}

TOTEHM engraves Visions and Stories in the web. The gallery and its artist make the work.

Wah
Founder, TOTEHM

{{sender_footer}}
No more invitations: {{stop_link}}$t$),
('invitation_reminder', '{{title}} is still looking for its artist', $t$Hello {{gallery}},

This request is still open. Its page stays open for at least two more days.

{{facts}}

{{link}}

Accept it, change it or decline it. This is our only reminder.

Wah
Founder, TOTEHM

{{sender_footer}}
No more invitations: {{stop_link}}$t$),
('invitation_answer', '{{gallery}} answered your {{box}}', $t${{gallery}} read your {{box}} and proposes {{artist}}, for {{price}}, in {{weeks}}.

Read the proposal and choose:
https://www.totehm.space/materialize?requests=1

You pay nothing until you accept a quote.

TOTEHM

{{sender_footer}}$t$),
('invitation_chosen', 'Your proposal was chosen', $t$Hello {{gallery}},

The member chose your proposal: {{artist}}, for {{price}}, in {{weeks}}.

{{facts}}

We now write the quote with you: the work, the delivery, the taxes and the date. The work begins once the member has accepted and paid it. Reply to this email with the name and the phone number of the person who follows the work.

{{link}}

Wah
Founder, TOTEHM

{{sender_footer}}$t$),
('invitation_closed', 'This request is closed', $t$Hello {{gallery}},

{{reason}} Thank you for reading it, and for your answer.

We will write again when another request suits your artists.

Wah
Founder, TOTEHM

{{sender_footer}}
No more invitations: {{stop_link}}$t$)
on conflict (slug) do nothing;

create function public._gallery_setting(p_key text) returns text
language sql stable set search_path = '' as $$
  select nullif(btrim(value),'') from public.outreach_settings where key = p_key;
$$;
create function public._gallery_number(p_key text, p_default integer, p_low integer, p_high integer) returns integer
language sql stable set search_path = '' as $$
  select least(p_high, greatest(p_low, case when v ~ '^[0-9]{1,4}$' then v::integer else p_default end))
    from (select public._gallery_setting(p_key) as v) s;
$$;
create function public._gallery_on() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(public._gallery_setting('gallery_mode') in ('review','auto'), false);
$$;
-- Galleries take part while no artist is named and no quote exists.
create function public._gallery_open(r public.totehmization_requests) returns boolean
language sql stable set search_path = '' as $$
  select r.kind in ('artwork','luxury') and r.artist is null
    and public._totehmization_effective(r) in ('requested','qualified','accepted','alternative');
$$;

-- « Montréal » and « montreal » are one place. Nothing is no place.
create function public._gallery_place(p_name text) returns text
language sql immutable set search_path = '' as $$
  select nullif(btrim(regexp_replace(lower(regexp_replace(normalize(p_name,NFD),'[\u0300-\u036f]','','g')),'[[:space:]''’.-]+',' ','g')),'');
$$;
create function public._gallery_euros(p_cents bigint) returns text
language sql immutable set search_path = '' as $$
  select '€' || to_char(p_cents / 100, 'FM999,999,990') || case when p_cents % 100 = 0 then '' else '.' || lpad((p_cents % 100)::text,2,'0') end;
$$;
-- One named line of the brief that totehm.space writes (« Style: Figurative »).
create function public._gallery_line(p_brief jsonb, p_label text) returns text
language sql immutable set search_path = '' as $$
  select nullif(btrim(substring(coalesce(p_brief->>'brief', p_brief->>'preferences', '') from '(?n)^' || p_label || ': (.+)$')),'');
$$;
create function public._gallery_city(p_brief jsonb) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(p_brief->>'city',''), nullif(btrim(split_part(public._gallery_line(p_brief,'Location'),',',1)),''));
$$;
create function public._gallery_country(p_brief jsonb) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(nullif(p_brief->>'country',''),'To confirm'),
    nullif(btrim(substring(public._gallery_line(p_brief,'Location') from '^[^,]*,(.*)$')),''));
$$;
create function public._gallery_size(p_brief jsonb) returns text
language sql immutable set search_path = '' as $$
  select nullif(btrim(regexp_replace(coalesce(nullif(p_brief->>'dimensions',''), public._gallery_line(p_brief,'Size')),'[[:space:]]+',' ','g')),'');
$$;

create function public._gallery_fields(o public.gallery_offers, g public.outreach_prospects, r public.totehmization_requests)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'gallery', g.name,
    'box', initcap(r.box_kind),
    'words', case r.box_kind when 'objective' then 'an ' else 'a ' end || initcap(r.box_kind),
    'title', case r.box_kind when 'objective' then 'An ' else 'A ' end || initcap(r.box_kind) || coalesce(' from ' || public._gallery_city(r.brief),''),
    'on', case r.kind when 'luxury' then ' on a piece they own' else ' in a work of art' end,
    'facts', concat_ws(E'\n',
      nullif(case r.kind when 'luxury' then concat_ws(', ', r.brief->>'brand', r.brief->>'item')
        else concat_ws(', ', r.brief->>'format', r.brief->>'dimensions') end,''),
      'Style: ' || public._gallery_line(r.brief,'Style'),
      'City: ' || nullif(concat_ws(', ', public._gallery_city(r.brief), public._gallery_country(r.brief)),''),
      'Needed by: ' || public._gallery_line(r.brief,'Needed by'),
      'Budget: ' || public._gallery_euros(r.budget_cents)),
    'link', public._gallery_setting('gallery_page') || '#' || o.token,
    'days', o.days::text,
    'terms', o.terms,
    'artist', o.artist,
    'price', public._gallery_euros(o.budget_cents),
    'weeks', o.weeks || case when o.weeks = 1 then ' week' else ' weeks' end,
    'reason', case o.closed_why when 'another' then 'The member chose another proposal.'
      when 'set_aside' then 'We did not keep this proposal.' else 'This request was withdrawn.' end,
    'sender_footer', public._gallery_setting('sender_footer'),
    'stop_link', public._gallery_setting('stop_url') || g.stop_token);
$$;
-- Values are data: braces typed by someone never become a field.
create function public._gallery_write(p_slug text, p_fields jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare words public.outreach_templates; field record; missing text;
begin
  select * into words from public.outreach_templates where slug = p_slug;
  if not found then return jsonb_build_object('error', p_slug); end if;
  for field in select key, replace(replace(value,'{{',''),'}}','') as value from jsonb_each_text(p_fields) where btrim(value) <> '' loop
    words.subject := replace(words.subject, '{{' || field.key || '}}', field.value);
    words.body := replace(words.body, '{{' || field.key || '}}', field.value);
  end loop;
  missing := substring(words.subject || ' ' || words.body from '\{\{([^{}]*)\}\}');
  if missing is not null then return jsonb_build_object('error', p_slug || ':' || missing); end if;
  return jsonb_build_object('subject', left(btrim(regexp_replace(words.subject,'[[:space:]]+',' ','g')),200), 'body', words.body);
end $$;
-- What keeps every letter from being written: the first missing word, or nothing.
create function public._gallery_blocked() returns text
language sql stable set search_path = '' as $$
  select case when public._gallery_setting('sender_footer') is null then 'sender_footer'
    when public._gallery_setting('gallery_terms') is null then 'gallery_terms' else
    (select w->>'error' from unnest(array['invitation','invitation_reminder','invitation_answer','invitation_chosen','invitation_closed']) slug
      cross join lateral public._gallery_write(slug, (select jsonb_object_agg(k,'-') from unnest(array['gallery','box','words','title','on','facts',
          'days','terms','artist','price','weeks','reason','sender_footer']) k)
        || jsonb_build_object('link', public._gallery_setting('gallery_page'), 'stop_link', public._gallery_setting('stop_url'))) w
      where w ? 'error' limit 1) end;
$$;

-- Writes a letter, or writes it again after a failure. In review it waits for the founder.
create function public._gallery_letter(p_offer uuid, p_kind text) returns void
language plpgsql volatile set search_path = '' as $$
declare o public.gallery_offers; g public.outreach_prospects; r public.totehmization_requests; letter jsonb;
begin
  select * into o from public.gallery_offers where id = p_offer;
  select * into g from public.outreach_prospects where id = o.gallery_id;
  select * into r from public.totehmization_requests where id = o.request_id;
  letter := public._gallery_write(case p_kind when 'invitation' then p_kind else 'invitation_' || p_kind end, public._gallery_fields(o,g,r));
  insert into public.gallery_letters as l (offer_id, kind, recipient, subject, body, status, last_error)
    values (o.id, p_kind, case when p_kind <> 'answer' then g.email end, coalesce(letter->>'subject',''), coalesce(letter->>'body',''),
      case when letter ? 'error' then 'failed' when p_kind = 'reminder' or public._gallery_setting('gallery_mode') is distinct from 'auto' then 'held' else 'ready' end,
      letter->>'error')
    on conflict (offer_id, kind) do update set subject = excluded.subject, body = excluded.body, status = excluded.status, last_error = excluded.last_error,
      approved_by = null, approved_at = null, due_at = now(), attempts = 0, unsure_since = null where l.status = 'failed';
end $$;

-- What someone does wakes the machine once the change is committed: pg_net calls the function with a key used once, as
-- `edge_call` does. No loop reads this base. A wake that fails never undoes what the person did: the daily run catches up.
create function public._gallery_wake() returns void
language plpgsql volatile set search_path = '' as $$
declare once text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not public._gallery_on() then return; end if;
  insert into public.edge_tokens(token, purpose) values (once, 'gallery');
  perform net.http_post(url := 'https://abujjbkbbiumxrokozph.supabase.co/functions/v1/gallery',
    headers := jsonb_build_object('Content-Type','application/json','x-tick-token',once),
    body := jsonb_build_object('action','deliver'), timeout_milliseconds := 55000);
exception when others then
  raise warning 'gallery wake: %', sqlerrm;
end $$;

-- Every end goes through here: the live offers of a request close, and whoever answered is told.
create function public._gallery_close(p_request uuid, p_why text) returns void
language plpgsql volatile set search_path = '' as $$
declare ended record;
begin
  for ended in
    with live as (select id, status from public.gallery_offers where request_id = p_request
      and status in ('planned','sent','opened','accepted','countered') order by id for update)
    update public.gallery_offers o set status = 'closed', closed_why = p_why from live where o.id = live.id
      returning o.id, live.status in ('accepted','countered') as answered
  loop
    update public.gallery_letters set status = 'dropped' where offer_id = ended.id and status in ('held','ready');
    if ended.answered then perform public._gallery_letter(ended.id,'closed'); end if;
  end loop;
end $$;
create function public._gallery_follow() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.galleries_at is null or not public._gallery_open(new) then
    perform public._gallery_close(new.id, case when new.artist is not null and new.galleries_at is not null then 'another' else 'request_closed' end);
    perform public._gallery_wake();
  end if;
  return null;
end $$;
create trigger gallery_follow after update of status, artist, galleries_at on public.totehmization_requests
  for each row when (old.galleries_at is not null and (old.status, old.artist, old.galleries_at) is distinct from (new.status, new.artist, new.galleries_at))
  execute function public._gallery_follow();

-- The next galleries of each open request: the member's city, then the country, then the rank. A gallery reads three
-- requests at most at the same time, and never the same one twice.
create function public._gallery_plan() returns integer
language plpgsql volatile set search_path = '' as $$
declare wanted integer := public._gallery_number('gallery_count',3,1,10); answer_days integer := public._gallery_number('gallery_days',7,5,30);
  r public.totehmization_requests; g record; o uuid; live integer; planned integer := 0;
begin
  if not public._gallery_on() or public._gallery_blocked() is not null then return 0; end if;
  for r in select q.* from public.totehmization_requests q
    where q.galleries_at is not null and q.artist is null and q.status in ('requested','qualified','accepted')
    order by q.galleries_at limit 50 for update skip locked
  loop
    continue when not public._gallery_open(r);
    select count(*) into live from public.gallery_offers
      where request_id = r.id and status in ('planned','sent','opened','accepted','countered');
    for g in
      select p.id from public.outreach_prospects p
        cross join lateral (select
          coalesce(public._gallery_place(p.city) = public._gallery_place(public._gallery_city(r.brief)),false) as city,
          coalesce(public._gallery_place(p.country) = public._gallery_place(public._gallery_country(r.brief)),false) as country) near
        where p.segment = 'gallery' and p.requests_ok and p.email is not null and p.status not in ('refused','bounced','stopped')
          and (near.city or near.country or r.brief->>'artist_choice' is distinct from 'local')
          and not exists (select 1 from public.gallery_offers x where x.request_id = r.id and x.gallery_id = p.id)
          and (select count(*) from public.gallery_offers x where x.gallery_id = p.id and x.status in ('planned','sent','opened')) < 3
        order by near.city desc, near.country desc, p.rank desc, p.created_at, p.id
        limit greatest(wanted - live, 0)
    loop
      insert into public.gallery_offers (request_id, gallery_id, days, terms)
        values (r.id, g.id, answer_days, public._gallery_setting('gallery_terms')) returning id into o;
      perform public._gallery_letter(o, 'invitation');
      perform public._gallery_letter(o, 'reminder');
      planned := planned + 1;
    end loop;
  end loop;
  return planned;
end $$;

-- One run of the machine: end what expired, plan, then claim the letters that are due. Two runs never overlap: the second
-- waits a moment, so what woke it is never missed.
create function public.gallery_tick(p_limit integer default 8) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare planned integer; letters jsonb;
begin
  perform pg_advisory_xact_lock(174490028, 243);
  update public.outreach_settings set value = now()::text, updated_at = now() where key = 'gallery_run_at';
  if not public._gallery_on() then return jsonb_build_object('mode','off','planned',0,'letters','[]'::jsonb); end if;
  update public.gallery_offers set status = 'closed', closed_why = 'expired' where status in ('sent','opened') and expires_at <= now();
  update public.gallery_offers o set status = 'closed', closed_why = 'stopped' from public.outreach_prospects g
    where g.id = o.gallery_id and g.status in ('refused','bounced','stopped') and o.status in ('planned','sent','opened');
  -- A reminder promises two more days: once it cannot, it does not leave.
  update public.gallery_letters l set status = 'dropped' from public.gallery_offers o
    where o.id = l.offer_id and l.kind in ('invitation','reminder') and l.status in ('held','ready') and (o.status not in ('planned','sent','opened')
      or l.kind = 'reminder' and l.due_at <= now() and o.expires_at < now() + interval '2 days');
  -- A run stopped between the claim and the receipt is an unsure send too.
  update public.gallery_letters set status = 'ready', unsure_since = coalesce(unsure_since, claimed_at), last_error = 'unconfirmed'
    where status = 'sending' and claimed_at < now() - interval '15 minutes';
  update public.gallery_letters set status = 'failed', last_error = 'unconfirmed', told_at = null where status = 'ready' and unsure_since < now() - interval '23 hours';
  planned := public._gallery_plan();

  -- The page of an invitation opens with its claim, so the link already works when the letter arrives.
  with due as (
    select l.id, l.kind, l.offer_id from public.gallery_letters l join public.gallery_offers o on o.id = l.offer_id
      where l.status = 'ready' and l.due_at <= now()
      order by l.due_at, l.created_at limit greatest(1, least(coalesce(p_limit,8), 20)) for update of o, l skip locked),
  opened as (
    update public.gallery_offers o set status = 'sent', sent_at = now(), expires_at = now() + o.days * interval '1 day'
      from due where o.id = due.offer_id and due.kind = 'invitation' and o.status = 'planned'),
  claimed as (
    update public.gallery_letters l set status = 'sending', attempts = l.attempts + 1, claimed_at = now()
      from due where l.id = due.id returning l.*)
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'kind', c.kind, 'subject', c.subject, 'body', c.body,
      'to', coalesce(c.recipient, (select u.email from auth.users u where u.id = r.member_id)),
      'stop', case when c.kind <> 'answer' then public._gallery_setting('stop_url') || g.stop_token end) order by c.due_at, c.created_at),'[]')
    into letters from claimed c join public.gallery_offers o on o.id = c.offer_id
      join public.totehmization_requests r on r.id = o.request_id join public.outreach_prospects g on g.id = o.gallery_id;
  return jsonb_build_object('mode', public._gallery_setting('gallery_mode'), 'planned', planned, 'letters', letters);
end $$;

-- sent     the provider has the letter;
-- refused  this letter can never leave (a wrong address);
-- later    the provider refuses for now (key, quota, outage): nothing left, the gallery is still to be asked;
-- unknown  no answer came back: the same key tries again, then the founder looks at it.
create function public.gallery_sent(p_letter uuid, p_result text, p_provider text default null, p_error text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare o public.gallery_offers; l public.gallery_letters; outcome text; unsure timestamptz;
begin
  if p_result is null or p_result not in ('sent','refused','later','unknown') then return jsonb_build_object('error','invalid'); end if;
  select x.* into o from public.gallery_offers x join public.gallery_letters y on y.offer_id = x.id where y.id = p_letter for update of x;
  select * into l from public.gallery_letters where id = p_letter and status = 'sending' for update;
  if not found then return jsonb_build_object('error','not_claimed'); end if;
  unsure := case when p_result = 'unknown' then coalesce(l.unsure_since, l.claimed_at) else l.unsure_since end;
  outcome := case p_result when 'sent' then 'sent' when 'refused' then 'failed' else case when unsure < now() - interval '23 hours' then 'failed' else 'ready' end end;
  update public.gallery_letters set status = outcome, sent_at = case when outcome = 'sent' then now() end,
      provider_id = left(p_provider,200), last_error = left(p_error,300),
      unsure_since = case when outcome = 'sent' then null else unsure end, told_at = case when outcome <> 'failed' then told_at end,
      due_at = case when outcome = 'ready' then now() + least(attempts,6) * interval '10 minutes' else due_at end
    where id = l.id;
  if l.kind = 'invitation' and o.status in ('sent','opened') then
    if outcome = 'sent' then
      update public.gallery_offers set sent_at = now(), expires_at = now() + o.days * interval '1 day' where id = o.id;
      update public.gallery_letters set status = 'ready', due_at = now() + (o.days - 3) * interval '1 day'
        where offer_id = o.id and kind = 'reminder' and status = 'held';
    elsif p_result = 'later' and unsure is null and o.status = 'sent' then
      update public.gallery_offers set status = 'planned', sent_at = null, expires_at = null where id = o.id;
    elsif p_result = 'refused' then
      update public.gallery_offers set status = 'closed', closed_why = 'undelivered' where id = o.id;
      update public.gallery_letters set status = 'dropped' where offer_id = o.id and status = 'held';
    end if;
  end if;
  return jsonb_build_object('ok',true,'status',outcome);
end $$;

-- What the founder hears at the end of a run: at once what is new, then what still waits, with the run of the next morning.
create function public.gallery_news() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare fresh boolean; waiting jsonb;
begin
  update public.gallery_letters set told_at = now() where told_at is null and (status = 'held' and kind <> 'reminder' or status = 'failed');
  fresh := found;
  update public.gallery_offers set told_at = now() where told_at is null and shown_at is null and status in ('accepted','countered');
  if not (fresh or found) and public._gallery_setting('gallery_digest_at')::timestamptz > now() - interval '12 hours' then return null; end if;
  select jsonb_build_object(
      'letters', (select count(*) from public.gallery_letters where status = 'held' and kind <> 'reminder'),
      'answers', (select count(*) from public.gallery_offers where status in ('accepted','countered') and shown_at is null),
      'failed', (select count(*) from public.gallery_letters where status = 'failed')) into waiting;
  if not exists (select 1 from jsonb_each_text(waiting) w where w.value <> '0') then return null; end if;
  update public.outreach_settings set value = now()::text, updated_at = now() where key = 'gallery_digest_at';
  return waiting || jsonb_build_object('to', (select coalesce(jsonb_agg(u.email),'[]') from public.boutique_admins a
    join auth.users u on u.id = a.user_id where u.email is not null));
end $$;

-- What a gallery reads. Never the member's name, nor the value written for the insurance. The words, the brief and the
-- photos come with the member's permission and disappear with it.
create function public._gallery_state(o public.gallery_offers) returns text
language sql stable set search_path = '' as $$
  select case when o.status in ('sent','opened') then case when o.expires_at > now() then 'open' else 'closed' end
    when o.status in ('accepted','countered') then case when o.shown_at is null then 'answered' else 'read' end
    when o.status in ('declined','chosen','closed') then o.status end;
$$;
create function public._gallery_view(o public.gallery_offers) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('state', s.state, 'gallery', g.name, 'kind', r.kind, 'box', jsonb_build_object('kind', r.box_kind),
      'why', case when s.state = 'closed' then coalesce(o.closed_why,'expired') end)
    || case when s.state not in ('closed','declined') and r.galleries_at is not null then jsonb_build_object(
      'box', jsonb_build_object('kind', r.box_kind, 'text', r.box_snapshot->'text', 'is', coalesce(r.box_snapshot->'is','[]')),
      'brief', jsonb_strip_nulls(jsonb_build_object('format', r.brief->'format', 'medium', r.brief->'medium', 'technique', r.brief->'technique',
        'brand', r.brief->'brand', 'item', r.brief->'item', 'title', r.brief->'title', 'reference_artist', r.brief->'reference_artist',
        'city', public._gallery_city(r.brief), 'country', public._gallery_country(r.brief), 'size', public._gallery_size(r.brief),
        'lines', nullif(btrim(regexp_replace(coalesce(r.brief->>'brief', r.brief->>'preferences',''),'(?n)^(Value|Location): .*$\n?','','g'),E'\n '),''))),
      'photos', (select coalesce(jsonb_agg(k),'[]') from unnest(array['support','reference']) k where r.brief->k->>'path' is not null),
      'budget_cents', r.budget_cents, 'minimum_cents', coalesce(r.minimum_budget_cents,70000), 'terms', o.terms,
      'expires_at', case when s.state = 'open' then o.expires_at end,
      'name', case when s.state = 'chosen' then r.creation_name end,
      'answer', case when o.answered_at is not null then jsonb_build_object('artist', o.artist, 'budget_cents', o.budget_cents,
        'dimensions', o.dimensions, 'weeks', o.weeks, 'note', o.note) end)
      else '{}'::jsonb end
  from public.totehmization_requests r, public.outreach_prospects g, public._gallery_state(o) as s(state)
  where r.id = o.request_id and g.id = o.gallery_id and s.state is not null;
$$;
create function public.gallery_read(p_token uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare o public.gallery_offers;
begin
  update public.gallery_offers set status = 'opened', opened_at = now() where token = p_token and status = 'sent' and expires_at > now();
  select * into o from public.gallery_offers where token = p_token;
  return coalesce(public._gallery_view(o), jsonb_build_object('error','not_found'));
end $$;
-- The path of one photo, for the server alone: the page receives the picture, never its address.
create function public.gallery_photo(p_token uuid, p_slot text) returns text
language sql stable security definer set search_path = '' as $$
  select r.brief->p_slot->>'path' from public.gallery_offers o join public.totehmization_requests r on r.id = o.request_id
    where o.token = p_token and p_slot in ('support','reference') and r.galleries_at is not null
      and public._gallery_state(o) in ('open','answered','read','chosen');
$$;

-- Same lock order as submissions, Paper transfers and member actions: the member, the request, then its offers.
create function public._gallery_lock(p_request uuid) returns public.totehmization_requests
language plpgsql volatile set search_path = '' as $$
declare r public.totehmization_requests; member uuid;
begin
  select member_id into member from public.totehmization_requests where id = p_request;
  perform public._paper_member_lock(member);
  select * into r from public.totehmization_requests where id = p_request for update;
  return r;
end $$;
create function public._gallery_show(p_offer uuid) returns void
language plpgsql volatile set search_path = '' as $$
begin
  update public.gallery_offers set shown_at = now() where id = p_offer and shown_at is null and status in ('accepted','countered');
  if found then perform public._gallery_letter(p_offer,'answer'); end if;
end $$;

-- A gallery can change its answer until the member reads it.
create function public.gallery_answer(p_token uuid, p_answer jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare o public.gallery_offers; r public.totehmization_requests; asked text;
  v_artist text := nullif(btrim(regexp_replace(p_answer->>'artist','[[:space:]]+',' ','g')),'');
  v_size text := nullif(btrim(regexp_replace(p_answer->>'dimensions','[[:space:]]+',' ','g')),'');
  v_note text := nullif(btrim(p_answer->>'note'),''); v_price text := p_answer->>'budget_cents'; v_weeks text := p_answer->>'weeks';
begin
  select * into o from public.gallery_offers where token = p_token;
  if not found then return jsonb_build_object('error','not_found'); end if;
  r := public._gallery_lock(o.request_id);
  select * into o from public.gallery_offers where id = o.id for update;
  if coalesce(public._gallery_state(o),'') not in ('open','answered') then
    return jsonb_build_object('error','not_open','view',public._gallery_view(o));
  end if;
  if length(v_size) > 120 or length(v_note) > 1000 then return jsonb_build_object('error','too_long'); end if;
  if p_answer->'decline' = 'true'::jsonb then
    update public.gallery_offers set status = 'declined', answered_at = now(), note = v_note where id = o.id returning * into o;
    update public.gallery_letters set status = 'dropped' where offer_id = o.id and status in ('held','ready');
    if p_answer->'stop' = 'true'::jsonb then
      update public.outreach_prospects set status = 'stopped', updated_at = now() where id = o.gallery_id;
    end if;
    perform public._gallery_wake();
    return public._gallery_view(o);
  end if;
  if coalesce(length(v_artist),0) not between 2 and 200 then return jsonb_build_object('error','artist'); end if;
  if coalesce(v_price,'') !~ '^[0-9]{1,8}$' then return jsonb_build_object('error','price'); end if;
  if v_price::bigint < coalesce(r.minimum_budget_cents,70000) then return jsonb_build_object('error','price_too_low'); end if;
  if coalesce(v_weeks,'') !~ '^[0-9]{1,3}$' or v_weeks::integer not between 1 and 104 then return jsonb_build_object('error','weeks'); end if;
  asked := public._gallery_size(r.brief);
  update public.gallery_offers set artist = v_artist, budget_cents = v_price::bigint, weeks = v_weeks::integer, dimensions = coalesce(v_size,asked),
      note = v_note, answered_at = coalesce(answered_at, now()),
      status = case when v_price::bigint = r.budget_cents and coalesce(v_size,asked) is not distinct from asked then 'accepted' else 'countered' end
    where id = o.id;
  update public.gallery_letters set status = 'dropped' where offer_id = o.id and kind = 'reminder' and status in ('held','ready');
  if public._gallery_setting('gallery_mode') = 'auto' then perform public._gallery_show(o.id); end if;
  perform public._gallery_wake();
  select * into o from public.gallery_offers where id = o.id;
  return public._gallery_view(o);
end $$;

-- The member opens the request to galleries or closes it, reads their answers, and chooses one.
create function public._gallery_mine(r public.totehmization_requests) returns jsonb
language sql stable set search_path = '' as $$
  select case when r.kind in ('artwork','luxury') and (r.galleries_at is not null or public._gallery_on() and public._gallery_open(r)) then jsonb_build_object(
    'on', public._gallery_on(), 'open', public._gallery_open(r), 'shared_at', r.galleries_at,
    'reading', (select count(*) from public.gallery_offers o join public.gallery_letters l on l.offer_id = o.id and l.kind = 'invitation' and l.status = 'sent'
      where o.request_id = r.id and o.status in ('sent','opened') and o.expires_at > now()),
    'offers', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'gallery', g.name, 'city', g.city, 'artist', o.artist, 'budget_cents', o.budget_cents,
        'dimensions', o.dimensions, 'weeks', o.weeks, 'note', o.note, 'as_asked', o.status = 'accepted', 'chosen', o.status = 'chosen') order by o.shown_at, o.id),'[]')
      from public.gallery_offers o join public.outreach_prospects g on g.id = o.gallery_id
      where o.request_id = r.id and o.shown_at is not null and o.status in ('accepted','countered','chosen'))) end;
$$;
create or replace function public.totehmization_mine() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public._totehmization_view(r) || case when g.its is null then '{}'::jsonb else jsonb_build_object('galleries',g.its) end
    order by r.created_at desc),'[]')
  from (select * from public.totehmization_requests where member_id=auth.uid() order by created_at desc limit 25) r
    cross join lateral (select public._gallery_mine(r) as its) g;
$$;
create function public.gallery_share(p_request uuid, p_on boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); r public.totehmization_requests;
begin
  if member is null then return jsonb_build_object('error','signin'); end if;
  if not exists (select 1 from public.totehmization_requests where id = p_request and member_id = member) then
    return jsonb_build_object('error','not_found'); end if;
  r := public._gallery_lock(p_request);
  if p_on and not (public._gallery_on() and public._gallery_open(r)) then return jsonb_build_object('error','not_open'); end if;
  if coalesce(p_on,false) <> (r.galleries_at is not null) then
    update public.totehmization_requests set galleries_at = case when p_on then now() end, updated_at = now() where id = r.id;
    insert into public.totehmization_decisions(request_id,actor_id,action) values(r.id,member,case when p_on then 'open_galleries' else 'close_galleries' end);
    if p_on then perform public._gallery_wake(); end if;   -- closing wakes it through gallery_follow
  end if;
  return jsonb_build_object('ok',true);
end $$;
create function public.gallery_choose(p_offer uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); o public.gallery_offers; g public.outreach_prospects; r public.totehmization_requests; told text;
begin
  if member is null then return jsonb_build_object('error','signin'); end if;
  select x.* into o from public.gallery_offers x join public.totehmization_requests q on q.id = x.request_id where x.id = p_offer and q.member_id = member;
  if not found then return jsonb_build_object('error','not_found'); end if;
  r := public._gallery_lock(o.request_id);
  select * into o from public.gallery_offers where id = o.id for update;
  if not public._paper_can_totehmize(member) then return jsonb_build_object('error','paper_required'); end if;
  if o.status not in ('accepted','countered') or o.shown_at is null or not public._gallery_open(r) then return jsonb_build_object('error','not_open'); end if;
  select * into g from public.outreach_prospects where id = o.gallery_id;
  told := left(concat_ws(' · ', g.name || ', ' || g.city, o.dimensions, o.weeks || case when o.weeks = 1 then ' week' else ' weeks' end, o.note),2000);
  update public.gallery_offers set status = 'chosen' where id = o.id;
  update public.gallery_letters set status = 'dropped' where offer_id = o.id and status in ('held','ready');
  -- The same landing as an accepted alternative: the atelier records the artist's agreement, then writes the quote.
  -- The member chose this artist for these words, so the artist reads them.
  update public.totehmization_requests set artist = o.artist, budget_cents = o.budget_cents, status = 'accepted', artist_sharing_at = now(),
      proposal = jsonb_build_object('artist',o.artist,'budget_cents',o.budget_cents,'note',told), updated_at = now() where id = r.id;
  perform public._gallery_letter(o.id,'chosen');
  insert into public.totehmization_decisions(request_id,actor_id,action,note) values(r.id,member,'choose_gallery',told);
  return jsonb_build_object('ok',true);
end $$;

-- The founder's desk.
create function public.gallery_desk() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if public._boutique_admin(auth.uid()) is distinct from true then return jsonb_build_object('error','forbidden'); end if;
  return jsonb_build_object('mode', coalesce(public._gallery_setting('gallery_mode'),'off'), 'blocked', public._gallery_blocked(),
    'ran_at', public._gallery_setting('gallery_run_at')::timestamptz,
    'terms', public._gallery_setting('gallery_terms'), 'footer', public._gallery_setting('sender_footer'),
    'letters', (select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'kind',l.kind,'status',l.status,'error',l.last_error,'gallery',g.name,'city',g.city,
          'to',coalesce(l.recipient,(select u.email from auth.users u where u.id=r.member_id)),'subject',l.subject,'body',l.body,
          'reminder',case when l.kind='invitation' then (select jsonb_build_object('subject',m.subject,'body',m.body) from public.gallery_letters m
            where m.offer_id=o.id and m.kind='reminder' and m.status='held') end) order by l.created_at),'[]')
        from public.gallery_letters l join public.gallery_offers o on o.id=l.offer_id join public.outreach_prospects g on g.id=o.gallery_id
          join public.totehmization_requests r on r.id=o.request_id where l.status='held' and l.kind<>'reminder' or l.status='failed'),
    -- Approved, not gone yet: they leave within a minute, or the mail provider's own words say why they are still here.
    'leaving', (select coalesce(jsonb_agg(jsonb_build_object('gallery',g.name,'kind',l.kind,'error',l.last_error,'due_at',l.due_at) order by l.due_at),'[]')
        from public.gallery_letters l join public.gallery_offers o on o.id=l.offer_id join public.outreach_prospects g on g.id=o.gallery_id
        where l.status in ('ready','sending') and (l.due_at <= now() or l.attempts > 0)),
    'answers', (select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'gallery',g.name,'city',g.city,'status',o.status,'title',f->>'title','facts',f->>'facts',
          'artist',o.artist,'budget_cents',o.budget_cents,'dimensions',o.dimensions,'weeks',o.weeks,'note',o.note,'shown_at',o.shown_at) order by o.answered_at desc),'[]')
        from (select * from public.gallery_offers where status in ('accepted','countered','chosen') order by answered_at desc limit 50) o
          join public.outreach_prospects g on g.id=o.gallery_id join public.totehmization_requests r on r.id=o.request_id
          cross join lateral public._gallery_fields(o,g,r) f),
    'requests', (select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'kind',r.kind,'box',r.box_kind,'city',public._gallery_city(r.brief),'budget_cents',r.budget_cents,
          'invited',n.invited,'reading',n.reading,'answered',n.answered) order by r.galleries_at),'[]')
        from (select * from public.totehmization_requests where galleries_at is not null and artist is null order by galleries_at desc limit 50) r
          cross join lateral (select count(*) as invited, count(*) filter (where status in ('sent','opened')) as reading,
            count(*) filter (where status in ('accepted','countered')) as answered from public.gallery_offers where request_id=r.id) n
        where public._gallery_open(r)),
    'history', (select coalesce(jsonb_agg(jsonb_build_object('gallery',g.name,'kind',l.kind,'sent_at',l.sent_at) order by l.sent_at desc),'[]')
        from (select * from public.gallery_letters where sent_at is not null order by sent_at desc limit 20) l
          join public.gallery_offers o on o.id=l.offer_id join public.outreach_prospects g on g.id=o.gallery_id),
    'galleries', (select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'city',city,'country',country,'email',email,'status',status,'on',requests_ok)
          order by requests_ok desc, rank desc, city, name),'[]')
        from (select * from public.outreach_prospects where segment='gallery' order by requests_ok desc, rank desc, created_at limit 200) g));
end $$;
create function public.gallery_act(p_action text, p_id uuid default null, p_value text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare actor uuid := auth.uid(); o public.gallery_offers; l public.gallery_letters; done boolean := true;
begin
  if public._boutique_admin(actor) is distinct from true then return jsonb_build_object('error','forbidden'); end if;
  if p_action = 'mode' then
    if p_value is null or p_value not in ('off','review','auto') then return jsonb_build_object('error','invalid'); end if;
    if p_value <> 'off' and public._gallery_blocked() is not null then return jsonb_build_object('error','blocked','blocked',public._gallery_blocked()); end if;
    update public.outreach_settings set value = p_value, updated_at = now() where key = 'gallery_mode';
  elsif p_action in ('terms','footer') then
    if coalesce(length(btrim(p_value)),0) not between 1 and 2000 then return jsonb_build_object('error','invalid'); end if;
    update public.outreach_settings set value = btrim(p_value), updated_at = now()
      where key = case p_action when 'terms' then 'gallery_terms' else 'sender_footer' end;
  elsif p_action = 'gallery' then
    update public.outreach_prospects set requests_ok = p_value = 'on', updated_at = now() where id = p_id and segment = 'gallery'
      and (p_value = 'off' or p_value = 'on' and email is not null and status not in ('refused','bounced','stopped'));
    done := found;
  elsif p_action = 'send' then   -- what already tried to leave tries again now
    update public.gallery_letters set due_at = now() where status = 'ready' and attempts > 0 and due_at > now();
  else
    select x.* into o from public.gallery_offers x where x.id = p_id or x.id = (select offer_id from public.gallery_letters where id = p_id);
    if not found then return jsonb_build_object('error','not_found'); end if;
    perform public._gallery_lock(o.request_id);
    select * into o from public.gallery_offers where id = o.id for update;
    select * into l from public.gallery_letters where id = p_id for update;
    if p_action = 'approve' and l.status = 'held' and l.kind <> 'reminder' then
      update public.gallery_letters set approved_by = actor, approved_at = now(), due_at = now(), status = case when kind = 'reminder' then 'held' else 'ready' end
        where id = l.id or l.kind = 'invitation' and offer_id = o.id and kind = 'reminder' and status = 'held';
    elsif p_action = 'skip' and (l.status = 'held' and l.kind <> 'reminder' or l.status = 'failed') then
      update public.gallery_letters set status = 'dropped' where id = l.id or l.kind = 'invitation' and offer_id = o.id and status = 'held';
      update public.gallery_offers set status = 'closed', closed_why = 'skipped' where id = o.id and l.kind = 'invitation' and status = 'planned';
    elsif p_action = 'retry' and l.status = 'failed' and (l.kind not in ('invitation','reminder') or public._gallery_state(o) = 'open') then
      perform public._gallery_letter(o.id, l.kind);
    elsif p_action = 'show' and l.id is null and o.status in ('accepted','countered') and o.shown_at is null then
      perform public._gallery_show(o.id);
    elsif p_action = 'aside' and l.id is null and o.status in ('accepted','countered') and o.shown_at is null then
      update public.gallery_offers set status = 'closed', closed_why = 'set_aside' where id = o.id;
      perform public._gallery_letter(o.id,'closed');
    else done := false;
    end if;
  end if;
  if not done then return jsonb_build_object('error','not_open'); end if;
  perform public._gallery_wake();
  return jsonb_build_object('ok',true);
end $$;

-- Pages reach two functions as a member and two as the founder. The rest belongs to the server.
revoke all on function public._gallery_setting(text), public._gallery_number(text,integer,integer,integer), public._gallery_on(),
  public._gallery_open(public.totehmization_requests), public._gallery_place(text), public._gallery_euros(bigint), public._gallery_line(jsonb,text),
  public._gallery_city(jsonb), public._gallery_country(jsonb), public._gallery_size(jsonb),
  public._gallery_fields(public.gallery_offers,public.outreach_prospects,public.totehmization_requests), public._gallery_write(text,jsonb), public._gallery_blocked(),
  public._gallery_letter(uuid,text), public._gallery_wake(), public._gallery_close(uuid,text), public._gallery_follow(), public._gallery_plan(),
  public._gallery_state(public.gallery_offers), public._gallery_view(public.gallery_offers), public._gallery_lock(uuid), public._gallery_show(uuid),
  public._gallery_mine(public.totehmization_requests) from public, anon, authenticated, service_role;
revoke all on function public.gallery_tick(integer), public.gallery_news(), public.gallery_sent(uuid,text,text,text), public.gallery_read(uuid), public.gallery_photo(uuid,text),
  public.gallery_answer(uuid,jsonb) from public, anon, authenticated;
grant execute on function public.gallery_tick(integer), public.gallery_news(), public.gallery_sent(uuid,text,text,text), public.gallery_read(uuid), public.gallery_photo(uuid,text),
  public.gallery_answer(uuid,jsonb) to service_role;
revoke all on function public.gallery_share(uuid,boolean), public.gallery_choose(uuid), public.gallery_desk(), public.gallery_act(text,uuid,text) from public, anon;
grant execute on function public.gallery_share(uuid,boolean), public.gallery_choose(uuid), public.gallery_desk(), public.gallery_act(text,uuid,text) to authenticated;
