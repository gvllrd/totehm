-- LA COPIE D'UNE BOX EMPORTE SA BRANCHE (Wah, 01/12/2026 : « quand l'utilisateur copie une box, copier toutes les
-- liaisons qui s'y trouvent, c'est-à-dire les mini-box » · « fais tout ça et uniformise le tout »).
-- Le comment se transmet, le pourquoi reste à chacun : on copie ce qui est EN DESSOUS dans l'échelle.
--   une vision   → ses objectifs, leurs Habits, leurs répulsions
--   un objectif  → ses Habits, leurs répulsions        (sa vision reste chez le créateur)
--   une Habit    → ses répulsions                       (ses objectifs restent chez le créateur)
--   une répulsion, une MY STORY → elle seule            (une leçon de vie se lit, elle ne se copie pas)
-- Rien de privé ne voyage (`_totehm_box_index`). Un objectif CRÉÉ par la copie demande la deadline de l'abonné
-- (jamais celle du créateur) : sans elle, rien n'est écrit et la réponse dit lesquels (`why:'deadline'`).
-- Les liens se refont entre les boxes copiées chez le même créateur, dans le respect de l'échelle.
-- La box copiée garde sa provenance (`totehm_box_copies`) : `my_box_sources` rend « from @créateur » et, tant que
-- l'abonnement court et que sa box est ouverte, les médias du créateur — jamais une copie de fichier.

-- ── 1 · le cœur : copier une liste de boxes lisibles, sous la deadline de l'abonné ──
create or replace function public._totehm_copy_boxes(p_source uuid, p_selection jsonb, p_deadlines jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_me uuid := auth.uid(); v_pseudo text;
  v_src jsonb; v_mine jsonb; v_titres jsonb; v_items jsonb; v_batch jsonb; v_item jsonb;
  v_kind text; v_key text; v_target text; v_title text; v_is text[]; v_norm text; v_raw text; v_when timestamptz;
  v_habit_boxes jsonb; v_src_habit_boxes jsonb; v_step jsonb; v_map jsonb := '{}'::jsonb; v_hab_cibles text[] := '{}';
  v_need jsonb := '[]'::jsonb; v_dates jsonb := '{}'::jsonb; v_counts jsonb := '{}'::jsonb;
  v_created integer := 0; v_reused integer := 0; c record;
begin
  if v_me is null then return jsonb_build_object('ok',false,'why','signin'); end if;
  select p.pseudo into v_pseudo from public.profiles p where p.id = p_source;
  if p_source is null or v_pseudo is null or p_source = v_me or not coalesce(public._shared_with_me(p_source),false) then
    return jsonb_build_object('ok',false,'why','access');
  end if;
  if jsonb_typeof(p_selection) is distinct from 'array' or jsonb_array_length(p_selection) not between 1 and 200 then
    raise exception 'choose between one and two hundred boxes' using errcode='22023';
  end if;
  if jsonb_typeof(coalesce(p_deadlines,'{}'::jsonb)) is distinct from 'object' then
    raise exception 'deadlines are an object' using errcode='22023';
  end if;

  -- Une copie à la fois par membre ; tout ce qui suit lit l'état sous ce verrou.
  perform pg_advisory_xact_lock(hashtextextended('totehm-import:'||v_me::text,0));

  -- Les boxes lisibles du créateur, lues UNE fois. Un seul élément illisible refuse TOUT, avant la moindre écriture.
  select coalesce(jsonb_object_agg(b.kind||':'||b.box_key, jsonb_build_object('t',b.title,'is',to_jsonb(b.intentions))),'{}'::jsonb)
    into v_src from public._totehm_box_index(p_source) b;
  select coalesce(jsonb_agg(x.v order by x.o),'[]'::jsonb) into v_items from (
    select distinct on (e.v->>'kind', e.v->>'key') e.v, e.o
      from jsonb_array_elements(p_selection) with ordinality e(v,o)
     order by e.v->>'kind', e.v->>'key', e.o) x;
  if exists (select 1 from jsonb_array_elements(v_items) x
              where coalesce(x->>'kind','') not in ('h','t','r','w','v') or btrim(coalesce(x->>'key','')) = ''
                 or not (v_src ? ((x->>'kind')||':'||(x->>'key')))) then
    return jsonb_build_object('ok',false,'why','changed');
  end if;
  select coalesce(jsonb_object_agg((x->>'kind')||':'||(x->>'key'), true),'{}'::jsonb) into v_batch
    from jsonb_array_elements(v_items) x;

  -- Les miennes, lues UNE fois : par clé, et par titre normalisé (la plus petite clé gagne, comme avant).
  select coalesce(jsonb_object_agg(b.kind||':'||b.box_key, true),'{}'::jsonb),
         coalesce(jsonb_object_agg(b.kind||'|'||public._totehm_search_text(b.title), b.box_key order by b.box_key desc),'{}'::jsonb)
    into v_mine, v_titres from public._totehm_box_index(v_me) b;

  -- Avant d'écrire : chaque objectif qui sera CRÉÉ a-t-il la deadline de l'abonné ? (une date, aujourd'hui au plus tôt)
  for v_item in select x from jsonb_array_elements(v_items) x where x->>'kind' = 't' loop
    v_key := v_item->>'key'; v_target := null;
    select bc.target_key into v_target from public.totehm_box_copies bc
     where bc.owner_id = v_me and bc.source_id = p_source and bc.kind = 't' and bc.source_key = v_key;
    if v_target is not null and not (v_mine ? ('t:'||v_target)) then v_target := null; end if;
    if v_target is null then
      v_target := v_titres->>('t|'||public._totehm_search_text(v_src->('t:'||v_key)->>'t'));
    end if;
    if v_target is null then
      v_raw := btrim(coalesce(p_deadlines->>v_key,'')); v_when := null;
      if v_raw ~ '^(19|2\d)\d\d-\d\d-\d\d' then
        begin v_when := (left(v_raw,10)::date)::timestamp at time zone 'UTC';
        exception when others then v_when := null; end;
      end if;
      if v_when is null or v_when < ((now() at time zone 'UTC')::date)::timestamp at time zone 'UTC' then
        v_need := v_need || jsonb_build_array(jsonb_build_object('key', v_key, 'text', v_src->('t:'||v_key)->>'t'));
      else
        v_dates := v_dates || jsonb_build_object(v_key, v_when);
      end if;
    end if;
  end loop;
  if jsonb_array_length(v_need) > 0 then
    return jsonb_build_object('ok',false,'why','deadline','need',v_need);
  end if;

  insert into public.totehms(user_id,habits) values(v_me,'[]') on conflict(user_id) do nothing;
  select coalesce(habits,'[]'::jsonb) into v_habit_boxes from public.totehms where user_id = v_me for update;
  select coalesce(habits,'[]'::jsonb) into v_src_habit_boxes from public.totehms where user_id = p_source;

  for v_item in select x from jsonb_array_elements(v_items) x loop
    v_kind := v_item->>'kind'; v_key := v_item->>'key';
    v_title := v_src->(v_kind||':'||v_key)->>'t';
    v_is := array(select jsonb_array_elements_text(coalesce(v_src->(v_kind||':'||v_key)->'is','[]'::jsonb)));
    v_norm := public._totehm_search_text(v_title);
    v_target := null;
    select bc.target_key into v_target from public.totehm_box_copies bc
     where bc.owner_id = v_me and bc.source_id = p_source and bc.kind = v_kind and bc.source_key = v_key;
    if v_target is not null and not (v_mine ? (v_kind||':'||v_target)) then v_target := null; end if;
    -- Une box identique déjà à moi est RÉUTILISÉE : jamais ses mots, ses intentions ni sa date ne sont remplacés.
    if v_target is null then v_target := v_titres->>(v_kind||'|'||v_norm); end if;
    if v_target is not null then
      v_reused := v_reused + 1;
    else
      case v_kind
      when 'h' then
        select s into v_step from jsonb_array_elements(v_src_habit_boxes) s where s->>'t' = v_key limit 1;
        -- Seul le contenu de la box voyage : ni identifiant, ni lieu, ni statistique, ni historique. Les MOTS du
        -- Time Frequency arrivent comme exemple, sans option : TotehmBot ne suit rien avant le choix de l'abonné.
        v_habit_boxes := v_habit_boxes || jsonb_build_array(jsonb_build_object('t',v_title,'f',null,
          'i',v_is[1],'is',to_jsonb(v_is),'o',null)
          || case when jsonb_typeof(v_step->'rhythm_text') = 'string' and btrim(v_step->>'rhythm_text') <> ''
               then jsonb_build_object('rhythm_text', left(btrim(v_step->>'rhythm_text'),500)) else '{}'::jsonb end);
        v_target := v_title;
      when 't' then
        insert into public.objectives(user_id,text,target_at,"is",i)
        values (v_me, v_title, (v_dates->>v_key)::timestamptz, v_is, v_is[1])
        returning id::text into v_target;
      when 'r' then
        insert into public.repulsions(user_id,habit_text,obstacle,repulsion,"is",i)
        select v_me,'',r.obstacle,v_title,v_is,v_is[1] from public.repulsions r
         where r.user_id = p_source and r.id::text = v_key
        returning id::text into v_target;
      when 'w' then
        insert into public.stories(user_id,text,"is",i) values (v_me,v_title,v_is,v_is[1]) returning id::text into v_target;
      when 'v' then
        insert into public.visions(user_id,text,"is",i) values (v_me,v_title,v_is,v_is[1]) returning id::text into v_target;
      end case;
      if v_target is null then raise exception 'source box changed' using errcode='40001'; end if;
      v_created := v_created + 1;
      v_mine := v_mine || jsonb_build_object(v_kind||':'||v_target, true);
      v_titres := v_titres || jsonb_build_object(v_kind||'|'||v_norm, v_target);
    end if;
    if v_kind = 'h' then v_hab_cibles := array_append(v_hab_cibles, v_target); end if;
    v_counts := jsonb_set(v_counts, array[v_kind], to_jsonb(coalesce((v_counts->>v_kind)::int,0)+1), true);
    v_map := jsonb_set(v_map, array[v_kind], coalesce(v_map->v_kind,'{}'::jsonb) || jsonb_build_object(v_key, v_target), true);
    insert into public.totehm_box_copies(owner_id,source_id,source_pseudo,kind,source_key,target_key)
      values (v_me,p_source,v_pseudo,v_kind,v_key,v_target)
      on conflict (owner_id,source_id,kind,source_key) do update set target_key = excluded.target_key;
  end loop;

  -- Les boxes déjà copiées chez ce créateur rejoignent la carte : un lien entre une box de CETTE copie et une box
  -- copiée plus tôt se refait aussi. Deux anciennes copies seules ne se relient jamais d'elles-mêmes (le membre a pu
  -- défaire ce lien chez lui).
  for c in select bc.kind, bc.source_key, bc.target_key from public.totehm_box_copies bc
            where bc.owner_id = v_me and bc.source_id = p_source loop
    if not coalesce((v_map->c.kind) ? c.source_key, false) and v_mine ? (c.kind||':'||c.target_key) then
      v_map := jsonb_set(v_map, array[c.kind], coalesce(v_map->c.kind,'{}'::jsonb) || jsonb_build_object(c.source_key, c.target_key), true);
    end if;
  end loop;

  -- L'échelle tient : une Habit ne sert qu'un objectif DATÉ et actif ; un objectif daté mène à une vision.
  insert into public.objective_habits(user_id,objective_id,habit_text)
  select v_me,(v_map->'t'->>l.oid)::uuid,v_map->'h'->>l.habit from (
    select oh.objective_id::text as oid, oh.habit_text as habit from public.objective_habits oh where oh.user_id = p_source
    union select s->>'o', s->>'t' from jsonb_array_elements(v_src_habit_boxes) s where nullif(s->>'o','') is not null
  ) l
  where v_map->'t' ? l.oid and v_map->'h' ? l.habit
    and (v_batch ? ('t:'||l.oid) or v_batch ? ('h:'||l.habit))
    and exists (select 1 from public.objectives o where o.user_id = v_me and o.id::text = v_map->'t'->>l.oid
                  and o.target_at is not null and coalesce(o.status,'active') not in ('achieved','abandoned','converted'))
  on conflict do nothing;
  insert into public.repulsion_habits(user_id,repulsion_id,habit_text)
  select v_me,(v_map->'r'->>l.rid)::bigint,v_map->'h'->>l.habit from (
    select rh.repulsion_id::text as rid, rh.habit_text as habit from public.repulsion_habits rh where rh.user_id = p_source
    union select r.id::text, r.habit_text from public.repulsions r where r.user_id = p_source and nullif(r.habit_text,'') is not null
  ) l
  where v_map->'r' ? l.rid and v_map->'h' ? l.habit
    and (v_batch ? ('r:'||l.rid) or v_batch ? ('h:'||l.habit))
  on conflict do nothing;
  insert into public.objective_visions(user_id,objective_id,vision_id)
  select v_me,(v_map->'t'->>ov.objective_id::text)::uuid,(v_map->'v'->>ov.vision_id::text)::uuid
    from public.objective_visions ov
   where ov.user_id = p_source and v_map->'t' ? ov.objective_id::text and v_map->'v' ? ov.vision_id::text
     and (v_batch ? ('t:'||ov.objective_id::text) or v_batch ? ('v:'||ov.vision_id::text))
     and exists (select 1 from public.objectives o where o.user_id = v_me and o.id::text = v_map->'t'->>ov.objective_id::text
                   and o.target_at is not null and coalesce(o.status,'active') not in ('achieved','abandoned','converted'))
     and exists (select 1 from public.visions vv where vv.user_id = v_me and vv.id::text = v_map->'v'->>ov.vision_id::text)
  on conflict do nothing;
  insert into public.repulsion_stories(user_id,repulsion_id,story_id)
  select v_me,(v_map->'r'->>rs.repulsion_id::text)::bigint,(v_map->'w'->>rs.story_id::text)::uuid
    from public.repulsion_stories rs
   where rs.user_id = p_source and v_map->'r' ? rs.repulsion_id::text and v_map->'w' ? rs.story_id::text
     and (v_batch ? ('r:'||rs.repulsion_id::text) or v_batch ? ('w:'||rs.story_id::text))
  on conflict do nothing;

  -- `habits[].o` = le premier objectif d'une Habit de CETTE copie qui n'en a pas ; la jonction reste la vérité.
  select coalesce(jsonb_agg(case when s->>'t' = any(v_hab_cibles) and nullif(s->>'o','') is null
      then jsonb_set(s,'{o}',coalesce((select to_jsonb(oh.objective_id::text) from public.objective_habits oh
             where oh.user_id = v_me and oh.habit_text = s->>'t' order by oh.created_at, oh.objective_id limit 1),'null'::jsonb),true)
      else s end order by ord),'[]'::jsonb)
    into v_habit_boxes from jsonb_array_elements(v_habit_boxes) with ordinality x(s,ord);
  update public.totehms set habits = v_habit_boxes, updated_at = now() where user_id = v_me;
  return jsonb_build_object('ok',true,'created',v_created,'reused',v_reused,'total',v_created+v_reused,'kinds',v_counts);
end
$function$;

-- ── 2 · le geste du membre : UNE box et sa branche du dessous ──
create or replace function public.totehm_copy_box(p_pseudo text, p_kind text, p_key text, p_deadlines jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_me uuid := auth.uid(); v_source uuid; v_root boolean;
  v_h text[]; v_t text[]; v_r text[]; v_bt text[] := '{}'; v_bh text[] := '{}'; v_br text[] := '{}';
  v_src_habit_boxes jsonb; v_sel jsonb;
begin
  if v_me is null then return jsonb_build_object('ok',false,'why','signin'); end if;
  if p_kind is null or p_kind not in ('h','t','r','w','v') or btrim(coalesce(p_key,'')) = '' then
    raise exception 'choose a box' using errcode='22023';
  end if;
  select p.id into v_source from public.profiles p where lower(p.pseudo) = lower(btrim(coalesce(p_pseudo,''))) limit 1;
  if v_source is null or v_source = v_me or not coalesce(public._shared_with_me(v_source),false) then
    return jsonb_build_object('ok',false,'why','access');
  end if;
  select coalesce(array_agg(b.box_key) filter (where b.kind = 'h'),'{}'),
         coalesce(array_agg(b.box_key) filter (where b.kind = 't'),'{}'),
         coalesce(array_agg(b.box_key) filter (where b.kind = 'r'),'{}'),
         coalesce(bool_or(b.kind = p_kind and b.box_key = p_key),false)
    into v_h, v_t, v_r, v_root from public._totehm_box_index(v_source) b;
  if not v_root then return jsonb_build_object('ok',false,'why','changed'); end if;
  select coalesce(t.habits,'[]'::jsonb) into v_src_habit_boxes from public.totehms t where t.user_id = v_source;
  v_src_habit_boxes := coalesce(v_src_habit_boxes,'[]'::jsonb);

  -- Les objectifs d'une vision : ceux qui y MÈNENT, datés et lisibles.
  if p_kind = 'v' then
    v_bt := array(select distinct ov.objective_id::text from public.objective_visions ov
                   where ov.user_id = v_source and ov.vision_id::text = p_key and ov.objective_id::text = any(v_t));
  elsif p_kind = 't' then v_bt := array[p_key];
  end if;
  -- Les Habits de ces objectifs, dans l'ORDRE du créateur.
  if p_kind = 'h' then v_bh := array[p_key];
  elsif p_kind in ('t','v') then
    v_bh := array(
      select s->>'t' from jsonb_array_elements(v_src_habit_boxes) with ordinality e(s,o)
       where s->>'t' = any(v_h) and s->>'t' in (
         select oh.habit_text from public.objective_habits oh where oh.user_id = v_source and oh.objective_id::text = any(v_bt)
         union select x->>'t' from jsonb_array_elements(v_src_habit_boxes) x where x->>'o' = any(v_bt))
       order by e.o);
  end if;
  -- Les répulsions de ces Habits.
  if p_kind = 'r' then v_br := array[p_key];
  elsif p_kind in ('h','t','v') then
    v_br := array(
      select r.id::text from public.repulsions r
       where r.user_id = v_source and r.id::text = any(v_r) and (
         r.habit_text = any(v_bh)
         or exists (select 1 from public.repulsion_habits rh where rh.user_id = v_source and rh.repulsion_id = r.id and rh.habit_text = any(v_bh)))
       order by r.created_at, r.id);
  end if;

  v_sel := (case when p_kind in ('v','w') then jsonb_build_array(jsonb_build_object('kind',p_kind,'key',p_key)) else '[]'::jsonb end)
    || coalesce((select jsonb_agg(jsonb_build_object('kind','t','key',x) order by o) from unnest(v_bt) with ordinality u(x,o)),'[]'::jsonb)
    || coalesce((select jsonb_agg(jsonb_build_object('kind','h','key',x) order by o) from unnest(v_bh) with ordinality u(x,o)),'[]'::jsonb)
    || coalesce((select jsonb_agg(jsonb_build_object('kind','r','key',x) order by o) from unnest(v_br) with ordinality u(x,o)),'[]'::jsonb);
  if jsonb_array_length(v_sel) > 200 then return jsonb_build_object('ok',false,'why','too_big'); end if;
  return public._totehm_copy_boxes(v_source, v_sel, coalesce(p_deadlines,'{}'::jsonb));
end
$function$;

-- ── 3 · l'ancien geste (une liste de références) passe par le même cœur, le temps que la page change ──
create or replace function public.totehm_import_boxes(p_pseudo text, p_selection jsonb)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare v_source uuid;
begin
  if auth.uid() is null then return jsonb_build_object('ok',false,'why','signin'); end if;
  select p.id into v_source from public.profiles p where lower(p.pseudo) = lower(btrim(coalesce(p_pseudo,''))) limit 1;
  if v_source is null then return jsonb_build_object('ok',false,'why','access'); end if;
  return public._totehm_copy_boxes(v_source, p_selection, '{}'::jsonb);
end
$function$;

-- ── 4 · la provenance : « from @créateur », et ses médias tant que sa box m'est ouverte ──
create or replace function public.my_box_sources()
returns jsonb
language sql
stable
security definer
set search_path to ''
as $function$
  select coalesce(jsonb_agg(jsonb_build_object(
           'kind', c.kind, 'key', c.target_key, 'pseudo', p.pseudo, 'open', s.ouverte,
           'medias', case when s.ouverte then coalesce((
               select jsonb_agg(jsonb_build_object('id',m.id,'path',m.path,'mime',m.mime,'name',m.name,'created_at',m.created_at)
                        order by m.created_at desc)
                 from (select x.* from public.element_media x
                        where x.user_id = c.source_id and x.removed_at is null
                          and x.kind = case c.kind when 't' then 'o' else c.kind end and x.ref = c.source_key
                        order by x.created_at desc limit 24) m),'[]'::jsonb)
             else '[]'::jsonb end)
         order by c.created_at),'[]'::jsonb)
    from public.totehm_box_copies c
    join public.profiles p on p.id = c.source_id
    cross join lateral (select coalesce(public._shared_with_me(c.source_id),false)
                           and coalesce(public._box_shared(c.source_id, public._box_audience(c.source_id, c.kind, c.source_key)),false)
                           and coalesce(public._element_ok(c.source_id, case c.kind when 't' then 'o' else c.kind end, c.source_key),false)
                           as ouverte) s
   where c.owner_id = auth.uid()
     and public._element_ok(c.owner_id, case c.kind when 't' then 'o' else c.kind end, c.target_key);
$function$;

-- ── 5 · renommer une Habit garde sa provenance, des deux côtés ──
create or replace function public.habit_rename_links(p_old text, p_new text)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare v_uid uuid:=auth.uid();
begin
  if v_uid is null or p_old is null or p_new is null or p_old=p_new then return false; end if;
  update public.repulsions set habit_text=p_new where user_id=v_uid and habit_text=p_old;
  update public.repulsion_habits set habit_text=p_new where user_id=v_uid and habit_text=p_old;
  update public.objective_habits set habit_text=p_new where user_id=v_uid and habit_text=p_old;
  delete from public.habit_spots where user_id=v_uid and habit_text=p_new;
  update public.habit_spots set habit_text=p_new where user_id=v_uid and habit_text=p_old;
  delete from public.habit_audience where user_id=v_uid and habit_text=p_new;
  update public.habit_audience set habit_text=p_new where user_id=v_uid and habit_text=p_old;
  update public.habit_outcomes set habit_text=p_new where user_id=v_uid and habit_text=p_old;
  update public.pushes set habit_text=p_new where user_id=v_uid and habit_text=p_old;
  -- 01/12 : ma Habit copiée garde « from @créateur » ; la Habit d'un créateur renommée garde ses copies.
  update public.totehm_box_copies set target_key=p_new where owner_id=v_uid and kind='h' and target_key=p_old;
  delete from public.totehm_box_copies d where d.source_id=v_uid and d.kind='h' and d.source_key=p_new
     and exists (select 1 from public.totehm_box_copies o where o.owner_id=d.owner_id and o.source_id=v_uid and o.kind='h' and o.source_key=p_old);
  update public.totehm_box_copies set source_key=p_new where source_id=v_uid and kind='h' and source_key=p_old;
  return true;
end $function$;

-- Effacer son TOTEHM efface ses provenances : `totehm_box_copies.owner_id` → `profiles` ON DELETE CASCADE ; une
-- provenance dont le créateur n'a plus de profil ne se lit plus (`my_box_sources` joint `profiles`).
comment on table public.totehm_box_copies is
  '[COM] la provenance d''une box copiée chez un créateur (la box et sa branche du dessous) : « from @créateur » et ses médias tant que l''abonnement court';

-- Les droits, APRÈS le dernier create.
revoke all on function public._totehm_copy_boxes(uuid,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public._totehm_copy_boxes(uuid,jsonb,jsonb) to service_role;
revoke all on function public.totehm_copy_box(text,text,text,jsonb) from public, anon;
grant execute on function public.totehm_copy_box(text,text,text,jsonb) to authenticated, service_role;
