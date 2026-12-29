-- LE PAPER À 500 €, EN 777 EXEMPLAIRES SIGNÉS (coffret numérique).
-- ⚠️ UN PRIX : à appliquer sur le oui du fondateur, dans le même temps que la mise en ligne des pages — elles n'acceptent que ce prix.
-- La vente reste fermée : `release/paper_open_primary.sql` l'ouvre à part. Les numéros déjà attribués ne bougent pas.
do $$
declare a public.artworks%rowtype;
begin
  select * into strict a from public.artworks where slug = 'totehmpaper' for update;
  if a.paper_primary_open or a.paper_resale_open then
    raise exception 'Paper price unchanged: close the sale first';
  end if;
  if exists (select 1 from public.art_reservations where artwork_id = a.id) then
    raise exception 'Paper price unchanged: a pending checkout must be settled first';
  end if;
  if a.edition_sold >= 777 then
    raise exception 'Paper edition unchanged: % numbers are already assigned', a.edition_sold;
  end if;
  update public.artworks set price_cents = 50000, currency = 'eur', edition_total = 777 where id = a.id;
end $$;
