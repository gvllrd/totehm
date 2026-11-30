-- [COM+CLUB+SPACE+BOUTIQUE] ══ L'ÉCHELLE · 2 · UNE BOX PARTOUT ══════════════════════════════════════════
-- Règle n° 1 : la box Habit est la MÊME partout. Depuis l'échelle (30/11), son WHY = ses objectifs DATÉS ; la
-- vision est au-dessus de l'objectif, jamais une sous-box directe de la Habit. Trois lecteurs la composent encore
-- avec tout objectif lié, anciennes visions directes comprises :
--   `_space_habit_box`   la box Habit de figher.club et de totehm.space ;
--   `spot_habit_context` la box Habit d'un spot qu'on publie ;
--   `_box_matter`        la box Habit d'une pièce imprimée (higher.boutique).
-- Chacun reçoit `o.target_at is not null` dans le filtre de ses objectifs. Les anciens liens restent en base.
-- Même procédé que `20261130165952` : la définition en service est relue, le fragment remplacé UNE fois, et la
-- migration s'arrête si une fonction a changé entre-temps.
do $mig$
declare f text; d text; n int;
  motif constant text := $re$(coalesce\(o\.status,\s*'active'\)\s+not\s+in\s+\('achieved',\s*'abandoned',\s*'converted'\)\s+and\s+)(\(o\.id::text\s*=\s*(p_step|v_s)->>'o')$re$;
begin
  foreach f in array array['public._space_habit_box(uuid,jsonb)', 'public.spot_habit_context(text)', 'public._box_matter(uuid,text,text)'] loop
    d := pg_get_functiondef(f::regprocedure);
    n := (select count(*) from regexp_matches(d, motif, 'g'));
    if n <> 1 then raise exception '% a changé : % fragment(s)', f, n; end if;
    execute regexp_replace(d, motif, '\1o.target_at is not null and \2');
  end loop;
end $mig$;
