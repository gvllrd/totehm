-- ═══════════════════════════════════════════════════════════════════════
-- TOTEHM · 20/12/2026 — HIGHER BOUTIQUE : L'ACHAT DIRECT
-- ═══════════════════════════════════════════════════════════════════════
-- Wah (mission du 20/12) : « dès la première visite, donne accès à la collection, aux photos recto/verso,
-- au prix, aux variantes disponibles, à la taille, au panier puis au paiement ». Jusqu'ici la boutique ne
-- vendait que la totémisation (une demande à 300 €, Paper obligatoire) : aucun achat direct.
--   · `shop_catalog()` (anon)          la collection active : prix, tailles ouvertes, pièces restantes, photos ;
--   · `shop_order_open` (service)      le panier RELU EN BASE (prix, taille, stock) devient une commande ;
--   · `shop_order_session` (service)   la session Stripe attachée à la commande ;
--   · `shop_order_paid` (service)      payée une seule fois ; en live, le stock se consomme ;
--   · `shop_order_expire` (service)    la session a expiré sans paiement.
-- Le navigateur n'envoie qu'un id, une taille et une quantité : le prix vient toujours de
-- `totehm_cloth_support.price`. Une commande de TEST ne touche jamais au stock.
-- ═══════════════════════════════════════════════════════════════════════

create table if not exists public.shop_orders (
  id             uuid primary key default gen_random_uuid(),
  status         text not null default 'open' check (status in ('open', 'paid', 'expired', 'fulfilled', 'cancelled')),
  live           boolean not null,
  items          jsonb not null check (jsonb_typeof(items) = 'array'),
  amount_cents   integer not null check (amount_cents > 0),
  currency       text not null default 'eur',
  stripe_session text unique,
  email          text,
  name           text,
  phone          text,
  shipping       jsonb,
  note           text,
  created_at     timestamptz not null default now(),
  paid_at        timestamptz
);
create index if not exists shop_orders_status_idx on public.shop_orders (status, created_at desc);
alter table public.shop_orders enable row level security;
comment on table public.shop_orders is
  '[BOUTIQUE] Les commandes de l''achat direct (collection Higher × Champion) : panier relu en base, payé par Stripe, stock consommé en live. Service seul.';

-- ─── LA COLLECTION — ce que voit un visiteur, sans compte ──────────────
create or replace function public.shop_catalog()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id,
    'title', s.title,
    'details', s.details,
    'price_cents', (round(s.price * 100))::int,
    'currency', 'eur',
    'edition', s.max_pieces,
    'remaining', greatest(coalesce(s.max_pieces, 0) - coalesce(s.claimed, 0), 0),
    'sizes', (select coalesce(jsonb_agg(jsonb_build_object('size', e.k, 'open', coalesce(e.v->>'availability', 'active') = 'active')
                order by coalesce(array_position(array['XS','S','M','L','XL','2XL','3XL','4XL','5XL'], e.k), 99)), '[]'::jsonb)
              from jsonb_each(coalesce(s.printful_variant_map, '{}'::jsonb)) as e(k, v)),
    'image', s.image_url,
    'photos', (select coalesce(jsonb_agg(o.name order by o.name), '[]'::jsonb)
                 from storage.objects o
                where o.bucket_id = 'totehm-cloth-support' and s.storage_folder is not null
                  and o.name like s.storage_folder || '/%' and o.name ~* '\.(png|jpe?g|webp)$'
                  and position('/' in substr(o.name, length(s.storage_folder) + 2)) = 0),
    'days', s.avg_fulfillment_days
  ) order by s.position), '[]'::jsonb)
  from public.totehm_cloth_support s
  where s.active and s.price is not null and s.price > 0;
$$;

-- ─── LE PANIER DEVIENT UNE COMMANDE — tout est relu ici ────────────────
create or replace function public.shop_order_open(p_items jsonb, p_live boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare r jsonb; s public.totehm_cloth_support%rowtype; v jsonb; q int; sz text;
  lignes jsonb := '[]'::jsonb; total int := 0; v_id uuid;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    return jsonb_build_object('error', 'empty');
  end if;
  if jsonb_array_length(p_items) > 10 then return jsonb_build_object('error', 'too_many'); end if;
  for r in select * from jsonb_array_elements(p_items) loop
    select * into s from public.totehm_cloth_support
     where id = (r->>'id')::uuid and active and price is not null and price > 0;
    if not found then return jsonb_build_object('error', 'unknown_item'); end if;
    sz := r->>'size';
    q := coalesce((r->>'qty')::int, 1);
    if q < 1 or q > 5 then return jsonb_build_object('error', 'bad_qty'); end if;
    v := coalesce(s.printful_variant_map, '{}'::jsonb) -> sz;
    if v is null or coalesce(v->>'availability', 'active') <> 'active' then
      return jsonb_build_object('error', 'size_unavailable', 'title', s.title, 'size', sz);
    end if;
    lignes := lignes || jsonb_build_array(jsonb_build_object(
      'id', s.id, 'title', s.title, 'size', sz, 'variant', v->'sync_variant_id', 'qty', q,
      'unit_cents', (round(s.price * 100))::int, 'image', s.image_url));
    total := total + q * (round(s.price * 100))::int;
  end loop;
  -- Le stock : la somme des quantités d'une pièce ne dépasse jamais ce qui reste de son édition.
  if exists (select 1
               from (select (l->>'id')::uuid as sid, sum((l->>'qty')::int) as n
                       from jsonb_array_elements(lignes) l group by 1) t
               join public.totehm_cloth_support c on c.id = t.sid
              where t.n > greatest(coalesce(c.max_pieces, 0) - coalesce(c.claimed, 0), 0)) then
    return jsonb_build_object('error', 'sold_out');
  end if;
  insert into public.shop_orders(live, items, amount_cents) values (coalesce(p_live, false), lignes, total)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'amount_cents', total, 'currency', 'eur', 'lines', lignes,
    'days', (select max(c.avg_fulfillment_days) from public.totehm_cloth_support c
              where c.id in (select (l->>'id')::uuid from jsonb_array_elements(lignes) l)));
exception when invalid_text_representation or numeric_value_out_of_range then
  return jsonb_build_object('error', 'bad_item');
end $$;

create or replace function public.shop_order_session(p_order uuid, p_session text)
returns boolean language sql volatile security definer set search_path = '' as $$
  with u as (update public.shop_orders set stripe_session = p_session
              where id = p_order and status = 'open' and stripe_session is null returning 1)
  select exists (select 1 from u);
$$;

-- ─── PAYÉE — une seule fois ; le stock se consomme en live ─────────────
create or replace function public.shop_order_paid(p_order uuid, p_session text, p_live boolean, p_amount integer,
  p_email text, p_name text, p_phone text, p_shipping jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare o public.shop_orders%rowtype; it jsonb;
begin
  select * into o from public.shop_orders where id = p_order for update;
  if not found then return jsonb_build_object('error', 'unknown'); end if;
  if o.stripe_session is distinct from p_session or o.live is distinct from p_live then
    return jsonb_build_object('error', 'mismatch');
  end if;
  if o.status in ('paid', 'fulfilled') then return jsonb_build_object('ok', true, 'fresh', false); end if;
  if o.status not in ('open', 'expired') then return jsonb_build_object('error', 'state'); end if;
  update public.shop_orders
     set status = 'paid', paid_at = now(),
         email = nullif(lower(btrim(coalesce(p_email, ''))), ''),
         name = nullif(left(btrim(coalesce(p_name, '')), 200), ''),
         phone = nullif(left(btrim(coalesce(p_phone, '')), 40), ''),
         shipping = p_shipping,
         note = case when p_amount is distinct from o.amount_cents
                     then 'amount paid ' || coalesce(p_amount::text, '?') || ' ≠ ' || o.amount_cents end
   where id = p_order;
  if o.live then
    for it in select * from jsonb_array_elements(o.items) loop
      update public.totehm_cloth_support
         set claimed = coalesce(claimed, 0) + (it->>'qty')::int
       where id = (it->>'id')::uuid;
    end loop;
  end if;
  return jsonb_build_object('ok', true, 'fresh', true,
    'order', (select to_jsonb(x) from public.shop_orders x where x.id = p_order));
end $$;

create or replace function public.shop_order_expire(p_order uuid, p_session text)
returns boolean language sql volatile security definer set search_path = '' as $$
  with u as (update public.shop_orders set status = 'expired'
              where id = p_order and stripe_session = p_session and status = 'open' returning 1)
  select exists (select 1 from u);
$$;

-- ─── GRANTS — après le dernier create ──────────────────────────────────
revoke all on table public.shop_orders from public, anon, authenticated;
revoke execute on function public.shop_order_open(jsonb, boolean) from public, anon, authenticated;
revoke execute on function public.shop_order_session(uuid, text) from public, anon, authenticated;
revoke execute on function public.shop_order_paid(uuid, text, boolean, integer, text, text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.shop_order_expire(uuid, text) from public, anon, authenticated;
grant execute on function public.shop_order_open(jsonb, boolean) to service_role;
grant execute on function public.shop_order_session(uuid, text) to service_role;
grant execute on function public.shop_order_paid(uuid, text, boolean, integer, text, text, text, jsonb) to service_role;
grant execute on function public.shop_order_expire(uuid, text) to service_role;
revoke execute on function public.shop_catalog() from public;
grant execute on function public.shop_catalog() to anon, authenticated, service_role;
