-- SHOP SELFTEST (20/12/2026) — l'achat direct de la boutique, de bout en bout, puis TOUT est annulé.
-- Lancer en entier ; la dernière ligne lève « SHOP SELFTEST (rolled back) | FAIL={} » quand tout passe.
do $$
declare c jsonb; o jsonb; p jsonb; sid uuid; claimed0 int; claimed1 int; fails text[] := '{}';
begin
  -- 1 · la collection, telle qu'un visiteur la lit
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  c := public.shop_catalog();
  if jsonb_array_length(c) < 1 then fails := fails || 'catalogue_vide'; end if;
  if (c->0->>'price_cents')::int <= 0 or c->0->'sizes' is null or (c->0->>'remaining') is null then fails := fails || 'catalogue_champs'; end if;
  if has_function_privilege('anon', 'public.shop_order_open(jsonb,boolean)', 'execute')
     or has_function_privilege('authenticated', 'public.shop_order_paid(uuid,text,boolean,integer,text,text,text,jsonb)', 'execute')
     or has_table_privilege('anon', 'public.shop_orders', 'select') then fails := fails || 'droits_ouverts'; end if;
  if not has_function_privilege('anon', 'public.shop_catalog()', 'execute') then fails := fails || 'catalogue_ferme'; end if;
  sid := (c->0->>'id')::uuid;
  select claimed into claimed0 from public.totehm_cloth_support where id = sid;

  -- 2 · le panier relu en base
  o := public.shop_order_open(jsonb_build_array(jsonb_build_object('id', sid, 'size', 'M', 'qty', 2)), true);
  if not coalesce((o->>'ok')::boolean, false) then fails := fails || ('ouverture=' || o::text); end if;
  if (o->>'amount_cents')::int <> 2 * (c->0->>'price_cents')::int then fails := fails || 'prix_relu'; end if;
  if (public.shop_order_open(jsonb_build_array(jsonb_build_object('id', sid, 'size', 'XXXL', 'qty', 1)), true)->>'error') <> 'size_unavailable' then fails := fails || 'taille'; end if;
  if (public.shop_order_open(jsonb_build_array(jsonb_build_object('id', sid, 'size', 'M', 'qty', 9)), true)->>'error') <> 'bad_qty' then fails := fails || 'quantite'; end if;
  if (public.shop_order_open(jsonb_build_array(jsonb_build_object('id', 'pas-un-uuid', 'size', 'M')), true)->>'error') <> 'bad_item' then fails := fails || 'id'; end if;
  if (public.shop_order_open('[]'::jsonb, true)->>'error') <> 'empty' then fails := fails || 'vide'; end if;
  update public.totehm_cloth_support set claimed = max_pieces - 1 where id = sid;
  if (public.shop_order_open(jsonb_build_array(jsonb_build_object('id', sid, 'size', 'M', 'qty', 2)), true)->>'error') <> 'sold_out' then fails := fails || 'rupture'; end if;
  update public.totehm_cloth_support set claimed = claimed0 where id = sid;

  -- 3 · la session puis le paiement LIVE : une seule fois, le stock se consomme
  if not public.shop_order_session((o->>'id')::uuid, 'cs_selftest_live') then fails := fails || 'session'; end if;
  if public.shop_order_session((o->>'id')::uuid, 'cs_autre') then fails := fails || 'session_double'; end if;
  if (public.shop_order_paid((o->>'id')::uuid, 'cs_mauvaise', true, 1, 'a@b.test', 'A', null, null)->>'error') <> 'mismatch' then fails := fails || 'session_verifiee'; end if;
  p := public.shop_order_paid((o->>'id')::uuid, 'cs_selftest_live', true, (o->>'amount_cents')::int, 'Buyer@Selftest.TEST', 'Buyer', '+351', '{"address":{"country":"PT"}}');
  if not coalesce((p->>'fresh')::boolean, false) or p->'order'->>'email' <> 'buyer@selftest.test' then fails := fails || ('paiement=' || p::text); end if;
  select claimed into claimed1 from public.totehm_cloth_support where id = sid;
  if claimed1 <> claimed0 + 2 then fails := fails || ('stock=' || claimed1); end if;
  p := public.shop_order_paid((o->>'id')::uuid, 'cs_selftest_live', true, (o->>'amount_cents')::int, 'x@y.test', null, null, null);
  if coalesce((p->>'fresh')::boolean, true) then fails := fails || 'paye_deux_fois'; end if;
  select claimed into claimed1 from public.totehm_cloth_support where id = sid;
  if claimed1 <> claimed0 + 2 then fails := fails || 'stock_deux_fois'; end if;

  -- 4 · une commande de TEST ne touche jamais au stock
  o := public.shop_order_open(jsonb_build_array(jsonb_build_object('id', sid, 'size', 'L')), false);
  perform public.shop_order_session((o->>'id')::uuid, 'cs_selftest_test');
  p := public.shop_order_paid((o->>'id')::uuid, 'cs_selftest_test', false, (o->>'amount_cents')::int, 't@t.test', null, null, null);
  select claimed into claimed1 from public.totehm_cloth_support where id = sid;
  if not coalesce((p->>'fresh')::boolean, false) or claimed1 <> claimed0 + 2 then fails := fails || 'test_stock'; end if;
  if (public.shop_order_paid((o->>'id')::uuid, 'cs_selftest_test', true, 1, null, null, null, null)->>'error') <> 'mismatch' then fails := fails || 'live_vs_test'; end if;

  -- 5 · l'expiration
  o := public.shop_order_open(jsonb_build_array(jsonb_build_object('id', sid, 'size', 'S')), true);
  perform public.shop_order_session((o->>'id')::uuid, 'cs_selftest_exp');
  if not public.shop_order_expire((o->>'id')::uuid, 'cs_selftest_exp') then fails := fails || 'expiration'; end if;
  if (select status from public.shop_orders where id = (o->>'id')::uuid) <> 'expired' then fails := fails || 'expiree'; end if;

  raise exception 'SHOP SELFTEST (rolled back) | FAIL=%', fails;
end $$;
