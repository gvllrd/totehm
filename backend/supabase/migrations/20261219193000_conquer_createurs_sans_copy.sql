-- ═══════════════════════════════════════════════════════════════════════
-- TOTEHM · 19/12/2026 — CONQUER : COPY SORT DE LA VENTE
-- ═══════════════════════════════════════════════════════════════════════
-- Wah : « Copy, c'est bof de ouf, même la fonctionnalité en tant que telle ».
-- Les emails créateurs ne vendent plus COPY ni le TotehmBot qui l'accompagnait.
-- Reste l'argument : Higher GPT, l'autocoach des coachs.
-- La fonctionnalité elle-même ne bouge pas ici : sa suite est l'arbitrage de Wah.
-- ═══════════════════════════════════════════════════════════════════════

update public.outreach_templates
   set body = replace(body,
         'Tes subscribers ne font pas que regarder. Ils copient une de tes Habits dans leur propre TOTEHM, avec leur échéance, et TotehmBot leur demande s''ils sont dessus. Higher GPT, l''autocoach des coachs',
         'Tes subscribers ne font pas que regarder. Higher GPT, l''autocoach des coachs'),
       updated_at = now()
 where slug in ('creator_first', 'creator_grind_first', 'creator_mode_first', 'creator_educateur_first');
