-- ══════════════════════════════════════════════════════════════════════
-- TOTEHM · 06/12/2026 — LE RAYON, TOUT DEPUIS LA CONSOLE
-- ══════════════════════════════════════════════════════════════════════
-- Wah : « il faut que je n'aie rien à faire depuis Supabase … et si j'ai envie de
-- supprimer un article, que je puisse le faire. »
--
-- `cloth_shelf_set` prend aussi le nom, la description et la photo (ce que Wah corrigeait
-- à la main) ; `cloth_shelf_delete` retire une pièce. Une pièce déjà liée à une commande
-- (même un brouillon) ne se supprime JAMAIS : sa ligne porte le prix payé et le suivi —
-- elle se retire de la vente. Ce que Printful remplit (tailles, zone d'impression, dossier)
-- reste à Printful. Supprimée ici mais pas chez Printful, la pièce revient à sa prochaine
-- mise à jour Printful : on la supprime aussi là-bas.
-- ══════════════════════════════════════════════════════════════════════

drop function if exists public.cloth_shelf_set(uuid, integer, numeric, integer, boolean);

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
      'id', s.id, 'title', s.title, 'details', s.details, 'image_url', s.image_url,
      'price', s.price, 'currency', s.currency,
      'max_pieces', s.max_pieces, 'claimed', s.claimed, 'position', s.position, 'active', s.active,
      'printful', s.printful_product_id is not null,
      'sizes', coalesce((select jsonb_agg(k order by k) from jsonb_object_keys(coalesce(s.printful_variant_map, '{}'::jsonb)) k), '[]'::jsonb),
      'printful_retail', (select max((v->>'retail_price')::numeric) from jsonb_each(coalesce(s.printful_variant_map, '{}'::jsonb)) e(k, v)),
      'orders', (select count(*) from public.totehm_clothes c where c.garment_id = s.id),
      'fulfillment_days', s.avg_fulfillment_days,
      'created_at', s.created_at
    ) order by s.active desc, s.position, s.created_at desc)
    from public.totehm_cloth_support s), '[]'::jsonb));
end $$;

create or replace function public.cloth_shelf_set(p_id uuid, p_title text, p_details text, p_image_url text,
  p_max_pieces integer, p_price numeric, p_position integer, p_active boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path to 'public'
as $$
declare v_uid uuid := auth.uid(); s public.totehm_cloth_support;
  v_title text := nullif(btrim(p_title), ''); v_details text := nullif(btrim(p_details), ''); v_img text := nullif(btrim(p_image_url), '');
begin
  if not public._boutique_admin(v_uid) then return jsonb_build_object('error', 'forbidden'); end if;
  select * into s from public.totehm_cloth_support where id = p_id for update;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  if v_title is null or length(v_title) > 120 then return jsonb_build_object('error', 'bad_title'); end if;
  if length(coalesce(v_details, '')) > 4000 then return jsonb_build_object('error', 'bad_details'); end if;
  if v_img is not null and (v_img !~ '^https://[^\s"''<>]+$' or length(v_img) > 1000) then return jsonb_build_object('error', 'bad_image'); end if;
  if p_max_pieces is null or p_max_pieces < 0 or p_max_pieces > 100000 then return jsonb_build_object('error', 'bad_units'); end if;
  if p_max_pieces < s.claimed then return jsonb_build_object('error', 'below_sold', 'claimed', s.claimed); end if;
  if p_price is null or p_price < 0 or p_price > 100000 or p_price <> round(p_price, 2) then return jsonb_build_object('error', 'bad_price'); end if;
  if p_position is null or p_position < 0 or p_position > 999 then return jsonb_build_object('error', 'bad_position'); end if;
  if coalesce(p_active, false) then
    if p_price <= 0 then return jsonb_build_object('error', 'no_price'); end if;
    if p_max_pieces <= s.claimed then return jsonb_build_object('error', 'no_units'); end if;
    if v_img is null then return jsonb_build_object('error', 'no_image'); end if;
    if not exists (select 1 from jsonb_object_keys(coalesce(s.printful_variant_map, '{}'::jsonb))) then
      return jsonb_build_object('error', 'no_sizes'); end if;
  end if;
  update public.totehm_cloth_support
     set title = v_title, details = v_details, image_url = v_img,
         max_pieces = p_max_pieces, price = p_price, position = p_position, active = coalesce(p_active, false)
   where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.cloth_shelf_delete(p_id uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path to 'public'
as $$
declare v_uid uuid := auth.uid();
begin
  if not public._boutique_admin(v_uid) then return jsonb_build_object('error', 'forbidden'); end if;
  perform 1 from public.totehm_cloth_support where id = p_id for update;
  if not found then return jsonb_build_object('error', 'not_found'); end if;
  if exists (select 1 from public.totehm_clothes where garment_id = p_id) then
    return jsonb_build_object('error', 'has_orders'); end if;
  delete from public.totehm_cloth_support where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.cloth_shelf() from public, anon;
revoke all on function public.cloth_shelf_set(uuid, text, text, text, integer, numeric, integer, boolean) from public, anon;
revoke all on function public.cloth_shelf_delete(uuid) from public, anon;
grant execute on function public.cloth_shelf() to authenticated;
grant execute on function public.cloth_shelf_set(uuid, text, text, text, integer, numeric, integer, boolean) to authenticated;
grant execute on function public.cloth_shelf_delete(uuid) to authenticated;
