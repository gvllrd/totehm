-- LES STYLES ARTISTIQUES (Wah, 07/12 : « j'en ai pas… trouve-moi ces fameux styles »).
-- Les six styles Streetwear n'étaient que des NOMS sur des pastilles factices (SVG en data:, recette vide) :
-- n8n B ne recevait que le nom. Ils deviennent six styles RÉELS, nés de l'univers TOTEHM (la calçada de
-- Lisbonne, la perforation du Higher, le mur de New York la nuit, l'estampe, le riso, le plan d'une vision),
-- avec ce qu'ils SONT (`system_prompt_prefix`), ce qu'ils REFUSENT (`negative_prompt`) et la phrase de la LOUPE.
-- Les six styles Hand Painting gardent leur recette et reçoivent leur phrase.
-- Les lignes sont MISES À JOUR par leur id : `totehm_clothes` et `luxury_quotes` y pointent.
-- Les aperçus (`image_url`) viennent ensuite de `style-preview`, avec la MÊME recette que n8n B.
-- Le corail reste SACRÉ (le nom du membre, l'art de Wah) : aucun style ne le demande.

update public.artistic_styles s set
  name = v.name, description = v.descr,
  system_prompt_prefix = coalesce(v.est, s.system_prompt_prefix),
  negative_prompt = coalesce(v.refuse, s.negative_prompt)
from (values
  ('70d74aaf-a768-4bf0-8c52-0ba638f31670'::uuid, 'Calçada',
   'Lisbon''s black and white stone paving: your story laid out stone by stone, like the streets that carry it.',
   'Portuguese calçada mosaic: the motif is built only from small hand-cut limestone and basalt cubes, black and off-white stone, flowing wave and rope patterns around one central symbol, visible joints between the stones, flat and graphic, seen from directly above, a silhouette readable from across the street',
   'perspective view, buildings, people, azulejo tiles, colour gradients, glossy 3d render, photorealistic street scene'),
  ('feb35dd7-21d9-41c7-86ea-2a04bdd51eb4'::uuid, 'Linocut Stack',
   'A hand-carved print: the symbols of your box stacked into one figure, every cut of the blade left visible.',
   'linocut relief print, the symbols stacked vertically into one monumental figure, bold gouge marks and carved white lines, two inks only, a deep ink and one accent, on raw paper, imperfect hand-pulled ink coverage, strong vertical composition',
   'smooth digital shading, gradients, photorealism, hairline detail, more than two colours'),
  ('067cc25d-7c1c-4f2d-9174-7bf24905e31d'::uuid, 'Perforation',
   'Your image punched through paper, hole by hole — the same perforations as Higher.',
   'an image built entirely from round perforations of varying size, like a halftone punched through thick paper, light passing through the holes, one symbolic figure emerging from the pattern, deep navy ground with off-white and one cool accent, precise grid, minimal graphic design',
   'random noise, glitter, gradients, photographic detail, 3d render, coral, orange'),
  ('3069dc32-8d3c-4be4-bb7d-29fec85ba5cd'::uuid, 'Stencil Night',
   'Layered stencils and spray paint on a city wall, after midnight.',
   'multi-layer stencil street art, sharp cut stencil edges, spray paint overspray haze and a few drips, three flat spray colours over dark concrete texture, one high-contrast central figure, urban night energy, hand-made imperfections',
   'brand names, graffiti tags, letters, photorealism, clean vector look, cartoon'),
  ('251c6f67-8bfe-4590-86f2-e64ba9b4d581'::uuid, 'Riso Drift',
   'Two inks that never quite align: a risograph print, with its grain and its warmth.',
   'two-colour risograph print, slight misregistration between the colour layers, visible grain and overprint where the inks overlap, flat bold shapes, a playful but strong composition, soft paper texture, a palette of exactly two inks',
   'gradients, glossy finish, photorealism, more than two inks, fine detail'),
  ('7c7a6923-adac-4596-a9a8-8a6bdd857933'::uuid, 'Blueprint',
   'Your ambition drawn as a technical plan: the lines, the arcs, the build of a vision.',
   'architectural blueprint drawing, fine white construction lines on deep blue drafting paper, the central symbol drawn as an engineered object in elevation and section, dimension lines without any figures, compass arcs, a faint grid, precise and calm, paper texture',
   'numbers, letters, labels, colour fills, photorealism, perspective rendering'),
  -- Hand Painting : la recette reste (null = la sienne), la loupe parle.
  ('1da6b752-9599-44af-a048-2d7b347cd090'::uuid, 'Ink Line',
   'One line of ink that never leaves the leather: your story in a single, unbroken gesture.', null::text, null::text),
  ('607de08d-6420-41da-93db-485d577ff5bd'::uuid, 'Gold Leaf',
   'Gold laid by hand over a deep matte ground — the patience of a restorer, on your piece.', null, null),
  ('ff7ab97c-670d-4c85-84d1-553b53222897'::uuid, 'Oil Portrait',
   'Thin glazes and deep shadows: an old-master oil painting, made directly on your piece.', null, null),
  ('d2916049-6ea1-4f34-aac9-3f482c7b8474'::uuid, 'Abstract Flow',
   'Fields of colour that meet and break: a gallery abstraction painted by hand.', null, null),
  ('c9841671-0d86-4645-b2e9-837258047d47'::uuid, 'Botanical',
   'A naturalist''s plate: fine lines and muted washes, as precise as a scientific study.', null, null),
  ('52199bac-5d04-4cee-af9f-fcade32c6e75'::uuid, 'Monogram Void',
   'One bold painted shape and a lot of space: restraint as a signature.', null, null)
) as v(id, name, descr, est, refuse)
where s.id = v.id;

-- L'opérateur peut demander un aperçu : `select public.edge_call('style-preview', '{"style_id":"…"}')`.
create or replace function public.edge_call(p_fn text, p_body jsonb default '{}'::jsonb)
returns bigint
language plpgsql
security definer
set search_path to 'public, extensions, net'
as $function$
declare
  v_token text;
  v_req   bigint;
begin
  if p_fn not in ('bot-tick', 'agenda-ingest', 'health', 'style-preview') then
    raise exception 'edge_call: fonction non autorisee (%)', p_fn;
  end if;
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.edge_tokens(token, purpose) values (v_token, p_fn);
  select net.http_post(
    url     := 'https://abujjbkbbiumxrokozph.supabase.co/functions/v1/' || p_fn,
    headers := jsonb_build_object('Content-Type', 'application/json',
                                  'x-tick-token', v_token),
    body    := coalesce(p_body, '{}'::jsonb),
    timeout_milliseconds := 55000
  ) into v_req;
  return v_req;
end $function$;
