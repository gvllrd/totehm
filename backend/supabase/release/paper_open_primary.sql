-- Ouvre la vente primaire du TOTEHM Paper, et rien d'autre : ni la revente, ni le prix, ni le tirage.
-- À lancer sur le oui du fondateur, une fois la liste de ../PAPER_RELEASE.md au complet et PAPER_STRIPE_MODE=live posé.
-- Le moindre écart arrête tout sans rien changer. Refermer : ../rollback/paper_close_sales.sql
begin;
do $open$
declare a public.artworks%rowtype; v_last integer;
begin
  select * into strict a from public.artworks where slug = 'totehmpaper' for update;
  select coalesce(max(edition_no), 0) into v_last from public.art_editions where artwork_id = a.id;
  if (a.price_cents, a.currency, a.edition_total) is distinct from (30000, 'eur', 777000) then
    raise exception 'Paper not opened: price, currency or edition is not the approved one (% %, %)', a.price_cents, a.currency, a.edition_total;
  end if;
  if a.edition_sold < v_last then
    raise exception 'Paper not opened: the counter (%) is behind the numbers already assigned (%)', a.edition_sold, v_last;
  end if;
  if a.edition_sold >= a.edition_total then
    raise exception 'Paper not opened: nothing left to sell';
  end if;
  if a.paper_resale_open then
    raise exception 'Paper not opened: resale has its own approval and must stay closed';
  end if;
  if exists (select 1 from public.art_reservations where artwork_id = a.id) then
    raise exception 'Paper not opened: a pending checkout must be settled first';
  end if;
  update public.artworks set paper_primary_open = true where id = a.id;
end
$open$;
select public.paper_quote();
commit;
