-- ══════════════════════════════════════════════════════════════════════
-- TOTEHM · 06/12/2026 — LE RAYON : mettre en vente une pièce Printful sans ouvrir Supabase
-- ══════════════════════════════════════════════════════════════════════
-- Wah : « une console centrale … choisir le nombre d'unités pour que ça rentre dans la
-- boutique. Là, je suis obligé d'aller dans Supabase et de rentrer moi-même les inputs. »
--
-- Le flux n8n F (listener Printful) pose une pièce neuve à prix 0, 0 unité, hors vente.
-- Ces deux fonctions, réservées à `_boutique_admin`, la mettent en vente depuis /conquer :
--   `cloth_shelf()`      — tout le catalogue, avec ce qui manque pour vendre chaque pièce.
--   `cloth_shelf_set()`  — unités, prix, ordre, en vente. Le serveur refuse une mise en vente
--                          impossible (prix nul, aucune taille, unités ≤ déjà vendues).
-- `claimed` (les pièces vendues) ne s'écrit jamais ici : seul le paiement le compte.
-- ══════════════════════════════════════════════════════════════════════

create or replace function public.cloth_shelf()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare v_uid uuid := auth.uid();
begin
  if not public._boutique_admin(v_uid) then return jsonb_build_object('error', 'forbidden'); end if;
  return jsonb_build_object('pieces', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', s.id, 'title', s.title, 'image_url', s.image_url,
      'price', s.price, 'currency', s.currency,
      'max_pieces', s.max_pieces, 'claimed', s.claimed, 'position', s.position, 'active', s.active,
      'printful', s.printful_product_id is not null,
      'sizes', coalesce((select jsonb_agg(k order by k) from jsonb_object_keys(coalesce(s.printful_variant_map, '{}'::jsonb)) k), '[]'::jsonb),
      'printful_retail', (select max((v->>'retail_price')::numeric) from jsonb_each(coalesce(s.printful_variant_map, '{}'::jsonb)) e(k, v)),
      'fulfillment_days', s.avg_fulfillment_days,
      'created_at', s.created_at
    ) order by s.active desc, s.position, s.created_at desc)
    from public.totehm_cloth_support s), '[]'::jsonb));
end $$;

create or replace function public.cloth_shelf_set(p_id uuid, p_max_pieces integer, p_price numeric, p_position integer, p_active boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); s public.totehm_cloth_support;
begin
  if not public._boutique_admin(v_uid) then return jsonb_build_object('error', 'forbidden'); end if;
  select * into s from public.totehm_cloth_support where id = p_id for update;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  if p_max_pieces is null or p_max_pieces < 0 or p_max_pieces > 100000 then return jsonb_build_object('error', 'bad_units'); end if;
  if p_max_pieces < s.claimed then return jsonb_build_object('error', 'below_sold', 'claimed', s.claimed); end if;
  if p_price is null or p_price < 0 or p_price > 100000 or p_price <> round(p_price, 2) then return jsonb_build_object('error', 'bad_price'); end if;
  if p_position is null or p_position < 0 or p_position > 999 then return jsonb_build_object('error', 'bad_position'); end if;
  if coalesce(p_active, false) then
    if p_price <= 0 then return jsonb_build_object('error', 'no_price'); end if;
    if p_max_pieces <= s.claimed then return jsonb_build_object('error', 'no_units'); end if;
    if not exists (select 1 from jsonb_object_keys(coalesce(s.printful_variant_map, '{}'::jsonb))) then
      return jsonb_build_object('error', 'no_sizes'); end if;
  end if;
  update public.totehm_cloth_support
     set max_pieces = p_max_pieces, price = p_price, position = p_position, active = coalesce(p_active, false)
   where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.cloth_shelf() from public, anon;
revoke all on function public.cloth_shelf_set(uuid, integer, numeric, integer, boolean) from public, anon;
grant execute on function public.cloth_shelf() to authenticated;
grant execute on function public.cloth_shelf_set(uuid, integer, numeric, integer, boolean) to authenticated;
