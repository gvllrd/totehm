-- Le test fabrique des lignes fictives et les annule avec son résultat.
do $$
declare u uuid; photo text; luxe text; ancien text; d jsonb; failures text[] := '{}';
begin
  select user_id into u from public.boutique_admins limit 1;
  if u is null then raise exception 'SELFTEST | fixture owner absent'; end if;
  photo := '0.p' || substr(gen_random_uuid()::text,1,8);
  luxe := '0.l' || substr(gen_random_uuid()::text,1,8);
  ancien := '0.a' || substr(gen_random_uuid()::text,1,8);
  insert into public.totehm_clothes (name, size, message, user_id, paid_at, public_at, status, test, box_snapshot)
  values (photo, 'M', 'A photograph inspired this piece.', u, now(), now(), 'draft', true,
          '{"source":"media","view":"media","text":"A photograph inspired this piece.","shots":[{"id":"fixture"}]}'),
         (ancien, 'M', 'A legacy message', u, now(), null, 'draft', true, null);
  insert into public.luxury_quotes (name, user_id, email, piece, brand, status, paid_at, test, box_snapshot)
  values (luxe, u, 'fixture@example.test', 'bag', 'Hermès', 'paid', now(), true,
          '{"source":"spot","view":"spot","text":"A photograph inspired this piece."}');

  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  if public.cloth_page(photo)->>'found' is distinct from 'false' then failures := array_append(failures,'public photo'); end if;
  if public.cloth_page(luxe)->>'found' is distinct from 'false' then failures := array_append(failures,'public luxury'); end if;
  if public.reveal_cloth(ancien)->>'message' is distinct from 'A legacy message' then failures := array_append(failures,'legacy'); end if;
  perform set_config('request.jwt.claims', json_build_object('sub',gen_random_uuid(),'role','authenticated')::text, true);
  if public.cloth_page(photo)->>'found' is distinct from 'false' then failures := array_append(failures,'other account'); end if;
  if public.cloth_shots(photo) <> '[]'::jsonb then failures := array_append(failures,'other account photo'); end if;
  perform set_config('request.jwt.claims', json_build_object('sub',u,'role','authenticated')::text, true);
  d:=public.cloth_page(photo);
  if d->>'level' is distinct from 'full' or d->>'public' is distinct from 'false' or d->>'view' is distinct from 'media'
  then failures := array_append(failures,'owner photo'); end if;
  if public.cloth_page(luxe)->>'view' is distinct from 'spot' then failures := array_append(failures,'owner luxury'); end if;
  if public.cloth_shots(photo)->0->>'id' is distinct from 'fixture' then failures := array_append(failures,'owner photo file'); end if;
  raise exception 'SELFTEST (rolled back) | FAIL=%', failures;
end $$;
