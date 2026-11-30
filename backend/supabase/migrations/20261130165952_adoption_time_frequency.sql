-- [COM] ══ L'ADOPTION ET LE TIME FREQUENCY ═══════════════════════════════════════════════
-- Wah (29/11) : le Time Frequency = les MOTS du membre ; l'option `f` = ce que TotehmBot suit.
-- Une Habit adoptée chez un créateur arrive avec SES MOTS (l'exemple, que l'abonné réécrit) et SANS
-- option : TotehmBot ne la suit qu'après le choix de l'abonné. Avant, l'option du créateur était
-- copiée et ses mots perdus — le bot interrogeait l'abonné au rythme d'un autre.
-- Seule la ligne qui bâtit l'Habit neuve change ; une Habit déjà à moi n'est jamais touchée.
-- Même procédé que `20261119191000` : la définition en service est relue, le fragment remplacé UNE
-- fois, et la migration s'arrête si la fonction a changé entre-temps.
do $mig$
declare d0 text; d text; n int;
begin
  d0 := pg_get_functiondef('public.totehm_import_boxes(text,jsonb)'::regprocedure);
  n := (select count(*) from regexp_matches(d0, $re$'f',v_step->>'f',\s*'i',v_is\[1\],'is',to_jsonb\(v_is\),'o',null\)$re$, 'g'));
  if n <> 1 then raise exception 'totehm_import_boxes a changé : % fragment(s) trouvé(s)', n; end if;
  d := regexp_replace(d0,
    $re$'f',v_step->>'f',(\s*)'i',v_is\[1\],'is',to_jsonb\(v_is\),'o',null\)$re$,
    $new$'f',null,\1'i',v_is[1],'is',to_jsonb(v_is),'o',null)||case when jsonb_typeof(v_step->'rhythm_text')='string' and btrim(v_step->>'rhythm_text')<>'' then jsonb_build_object('rhythm_text',left(btrim(v_step->>'rhythm_text'),500)) else '{}'::jsonb end$new$);
  execute d;
end $mig$;
