-- ═══════════════════════════════════════════════════════════════════════
-- TOTEHM · 19/12/2026 — CONQUER : UNE OFFRE, L'ACCÈS À L'ÉCOSYSTÈME
-- ═══════════════════════════════════════════════════════════════════════
-- Wah : « juste une offre… l'accès à l'univers de La Menace avec toutes les
-- fonctionnalités ». Le produit dit déjà ECOSYSTEM (`/@nom` : « Enter N's
-- ecosystem », « Your year inside N's ecosystem ») : un mot = une chose.
--   · le paragraphe de l'offre dit : un seul abonnement, tout est dedans ;
--   · le lien des emails mène à /monetize (une offre, trois écrans), plus à
--     l'accueil où l'influenceur tombe sur tout l'écosystème TOTEHM.
-- ═══════════════════════════════════════════════════════════════════════

update public.outreach_templates
   set body = replace(body,
         'Tu fixes ton prix annuel et tu gardes {{creator_share}} % du prix hors TVA. Tu choisis quand tes spots passent en live, en silence ou à plusieurs, et tu coupes un accès quand tu veux. Ton lien totehm.com/@ton-nom se met en bio.',
         'Un seul abonnement annuel : l''accès à ton écosystème, avec tout dedans. Tu fixes le prix et tu gardes {{creator_share}} % du prix hors TVA. Tu choisis quand tes spots passent en live, en silence ou à plusieurs, et tu coupes un accès quand tu veux. Ton lien totehm.com/@ton-nom se met en bio : c''est la porte par laquelle tes fans entrent dans ton écosystème.'),
       updated_at = now()
 where slug in ('creator_first', 'creator_grind_first', 'creator_mode_first', 'creator_educateur_first');

update public.outreach_templates
   set body = replace(body, E'https://www.totehm.com\n', E'https://www.totehm.com/monetize\n'),
       updated_at = now()
 where slug like 'creator\_%';
