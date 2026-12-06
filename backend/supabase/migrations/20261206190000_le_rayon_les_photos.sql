-- ══════════════════════════════════════════════════════════════════════
-- TOTEHM · 06/12/2026 — LE RAYON, LES PHOTOS D'UNE PIÈCE
-- ══════════════════════════════════════════════════════════════════════
-- Wah : « un défilement horizontal pour les produits, et un défilement vertical pour
-- afficher les autres images du produit ». La vue Cloth sait déjà le faire : elle lit les
-- images du dossier de la pièce (`totehm-cloth-support/<storage_folder>/`, rangées par nom).
-- Aucune pièce n'en avait, faute de pouvoir les poser ailleurs que dans Supabase.
--
-- Un administrateur (`_boutique_admin`) peut désormais, depuis /conquer · The shelf, ENVOYER,
-- RENOMMER (choisir la première) et SUPPRIMER une image au premier niveau du dossier d'une
-- pièce — jamais dans `print/`, jamais un autre fichier qu'une image. La lecture reste publique.
-- `cloth_shelf` rend le dossier et le nombre de photos ; une pièce se vend avec une photo
-- de son dossier OU un lien de photo.
-- ══════════════════════════════════════════════════════════════════════

create or replace function public._boutique_admin_me()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$ select public._boutique_admin(auth.uid()); $$;

create or replace function public._cloth_photos(p_folder text)
returns integer
language sql
stable
security definer
set search_path to 'public', 'storage'
as $$
  select count(*)::int from storage.objects o
   where p_folder is not null and o.bucket_id = 'totehm-cloth-support'
     and o.name like p_folder || '/%' and o.name not like p_folder || '/%/%'
     and o.name ~* '\.(png|jpe?g|webp)$';
$$;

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
      'folder', s.storage_folder, 'photos', public._cloth_photos(s.storage_folder),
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
    if v_img is null and public._cloth_photos(s.storage_folder) = 0 then return jsonb_build_object('error', 'no_image'); end if;
    if not exists (select 1 from jsonb_object_keys(coalesce(s.printful_variant_map, '{}'::jsonb))) then
      return jsonb_build_object('error', 'no_sizes'); end if;
  end if;
  update public.totehm_cloth_support
     set title = v_title, details = v_details, image_url = v_img,
         max_pieces = p_max_pieces, price = p_price, position = p_position, active = coalesce(p_active, false),
         storage_folder = coalesce(storage_folder, 'piece-' || id::text)
   where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- Les images d'une pièce : premier niveau du dossier, une image, un administrateur.
drop policy if exists "cloth support admin insert" on storage.objects;
drop policy if exists "cloth support admin update" on storage.objects;
drop policy if exists "cloth support admin delete" on storage.objects;
create policy "cloth support admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'totehm-cloth-support' and array_length(storage.foldername(name), 1) = 1
              and name ~* '\.(png|jpe?g|webp)$' and public._boutique_admin_me());
create policy "cloth support admin update" on storage.objects for update to authenticated
  using (bucket_id = 'totehm-cloth-support' and array_length(storage.foldername(name), 1) = 1
         and name ~* '\.(png|jpe?g|webp)$' and public._boutique_admin_me())
  with check (bucket_id = 'totehm-cloth-support' and array_length(storage.foldername(name), 1) = 1
              and name ~* '\.(png|jpe?g|webp)$' and public._boutique_admin_me());
create policy "cloth support admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'totehm-cloth-support' and array_length(storage.foldername(name), 1) = 1
         and name ~* '\.(png|jpe?g|webp)$' and public._boutique_admin_me());

revoke all on function public._boutique_admin_me() from public, anon;
revoke all on function public._cloth_photos(text) from public, anon, authenticated;
revoke all on function public.cloth_shelf() from public, anon;
revoke all on function public.cloth_shelf_set(uuid, text, text, text, integer, numeric, integer, boolean) from public, anon;
grant execute on function public._boutique_admin_me() to authenticated;
grant execute on function public.cloth_shelf() to authenticated;
grant execute on function public.cloth_shelf_set(uuid, text, text, text, integer, numeric, integer, boolean) to authenticated;
