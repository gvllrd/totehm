-- La LOUPE d'un style (§ 5.2, Wah 03/12) : « le détail d'un style à la demande, par une touche PS2 ».
-- La page lisait `artistic_styles.description`, qui n'existait pas : PostgREST répondait 42703 et la
-- vue Style restait VIDE en production. La colonne existe maintenant ; tant qu'elle est nulle, la page
-- dit sa phrase de repli. `system_prompt_prefix` et `negative_prompt` restent au serveur : la recette
-- artistique ne part jamais dans une page.
alter table public.artistic_styles add column if not exists description text;
comment on column public.artistic_styles.description is
  'Ce que la LOUPE montre au membre dans higher.boutique. Une phrase, sans recette ni prompt.';

-- `lancement_fermer_les_portes` (16/11) accorde les colonnes UNE PAR UNE sur `artistic_styles` : les
-- prompts restent au serveur. Une colonne neuve n'est donc lisible par personne tant qu'elle n'est pas
-- nommée ici — c'est ce qui rendait la vue Style VIDE (42501). Elle ne dit rien d'une recette.
grant select (description) on public.artistic_styles to anon, authenticated;
