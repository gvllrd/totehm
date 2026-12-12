-- Emergency stop. Leave webhook settlement enabled for already-paid sessions.
begin;
update public.artworks
   set paper_primary_open = false, paper_resale_open = false
 where slug = 'totehmpaper';
commit;
