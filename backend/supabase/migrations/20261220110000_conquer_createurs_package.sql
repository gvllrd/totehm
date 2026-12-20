-- ═══════════════════════════════════════════════════════════════════════
-- TOTEHM · 20/12/2026 — CONQUER : LES EMAILS CRÉATEURS EN PACKAGE
-- ═══════════════════════════════════════════════════════════════════════
-- Wah : « un package : ton TOTEHM comme processor, Higher GPT sous ton processor (pour ses subscribers) et avec les
-- spots. Une offre plus visuelle et compréhensible » · « un spot peut rester dans le temps (passé ou futur) ».
-- Le même ordre que /monetize : le processeur → Higher GPT qui tourne dessus → les Spots qui en sortent et restent
-- → un abonnement. « Une story disparaît en 24 h. Un spot reste. »
-- Les quatre premiers emails partagent le cœur ; seuls l'accroche et une fin de phrase changent par profil.
-- ═══════════════════════════════════════════════════════════════════════

do $$
declare
  sys    text := E'tes Visions, tes Objectives datés, tes Habits, tes Repulsions, ta Story, et ton contenu secret, réservé à tes subscribers. Tout s''écrit jour après jour : un livre digital vivant.';
  gpt    text := E'Higher GPT tourne dessus. C''est l''autocoach des coachs : il te coache, et dans le ChatGPT de tes subscribers il s''appuie sur ton TOTEHM pour leur préparer le prochain pas.';
  reste  text := E'Une story disparaît en 24 h. Un spot reste, passé ou à venir.';
  offre  text := E'Un seul abonnement annuel, avec tout dedans. Tu fixes le prix, tu gardes {{creator_share}} % du prix hors TVA, et tu coupes un accès quand tu veux. Ton lien totehm.com/@ton-nom se met en bio : c''est la porte par laquelle tes fans entrent dans ton écosystème.';
  proj   text := E'Avec {{proj_members}} subscribers à {{annual_price}} €/an, c''est environ {{proj_net}} € par an pour toi.';
  fin    text := E'Ça te parle ? Réponds à ce mail, je te montre en 10 minutes.\n\nWah, fondateur de TOTEHM\nhttps://www.totehm.com/monetize\n\n{{sender_footer}}\nNe plus recevoir ces emails : {{stop_link}}';
begin
  update public.outreach_templates set updated_at = now(), body = concat_ws(E'\n\n', '{{first_name}},',
    E'{{followers}} abonnés sur {{platform}}, ~{{avg_views}} vues par vidéo : c''est l''algo qui décide qui te voit. Il te manque l''endroit pour ce que tu ne montres nulle part : comment tu tiens.',
    'Ton TOTEHM, c''est le processeur : ' || sys,
    gpt || ' Ils ne te suivent plus : ils avancent comme toi.',
    'Tes spots en sont la sortie, dans le monde réel : en live, en silence ou à plusieurs. ' || reste,
    offre, proj, fin)
  where slug = 'creator_first';

  update public.outreach_templates set updated_at = now(), body = concat_ws(E'\n\n', '{{first_name}},',
    E'{{followers}} abonnés sur {{platform}} regardent ta discipline, ~{{avg_views}} vues par vidéo. Très peu la tiennent. Il te manque l''endroit où ils la pratiquent avec toi.',
    'Ton TOTEHM, c''est le processeur de ta discipline : ' || sys,
    gpt || ' Ils ne te suivent plus : ils avancent comme toi.',
    'Tes spots en sont la sortie : là où tu t''entraînes, en live, en silence ou à plusieurs. ' || reste,
    offre, proj, fin)
  where slug = 'creator_grind_first';

  update public.outreach_templates set updated_at = now(), body = concat_ws(E'\n\n', '{{first_name}},',
    E'{{followers}} abonnés sur {{platform}} regardent ce que tu portes, ~{{avg_views}} vues par vidéo. Presque aucun ne sait pourquoi tu le portes, ni comment tu tiens.',
    'Ton TOTEHM, c''est le processeur derrière ton style : ' || sys,
    gpt || ' Ils ne suivent plus une tenue : ils suivent une trajectoire.',
    'Tes spots en sont la sortie, là où tu vis ce que ton TOTEHM décrit : en live, en silence ou à plusieurs. ' || reste,
    offre, proj, fin)
  where slug = 'creator_mode_first';

  update public.outreach_templates set updated_at = now(), body = concat_ws(E'\n\n', '{{first_name}},',
    E'Tu donnes ta méthode à {{followers}} abonnés sur {{platform}}, ~{{avg_views}} vues par vidéo, et c''est l''algo qui décide ce que ça te rapporte. Il te manque l''endroit où ta méthode s''applique vraiment.',
    'Ton TOTEHM, c''est le processeur de ta méthode : ' || sys,
    gpt || ' Ils n''écoutent plus ta méthode : ils l''appliquent.',
    'Tes spots en sont la sortie, là où tu l''appliques : en live, en silence ou à plusieurs. ' || reste,
    offre, proj, fin)
  where slug = 'creator_educateur_first';
end $$;
