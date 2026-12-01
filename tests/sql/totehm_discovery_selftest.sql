-- Every fixture and import is rolled back by the final exception.
DO $test$
declare
  ua uuid:=gen_random_uuid();ub uuid:=gen_random_uuid();uc uuid:=gen_random_uuid();
  pa text:='zzbox_'||left(ua::text,8);pb text:=pa||'_studio';pc text:=pa||'_private';
  ot uuid:=gen_random_uuid();wv uuid:=gen_random_uuid();ww uuid:=gen_random_uuid();rr bigint;
  r jsonb;s jsonb;before_source jsonb;after_source jsonb;first_page jsonb;second_page jsonb;
  fails text[]:='{}';target_o uuid;target_r bigint;target_w uuid;target_v uuid;n integer;
  d30 text:=to_char((now() at time zone 'UTC')::date+30,'YYYY-MM-DD');
begin
  insert into auth.users(id,email) values(ua,pa||'@example.invalid'),(ub,pb||'@example.invalid'),(uc,pc||'@example.invalid');
  insert into public.profiles(id,pseudo) values(ua,pa),(ub,pb),(uc,pc);
  insert into public.totehms(user_id,totehm_visibility,steps) values
    (ua,'members',jsonb_build_array(jsonb_build_object('t','Deep practice','f','daily','rhythm_text','every morning before work','i','focus','is',jsonb_build_array('focus','express'),'o',ot))),
    (ub,'members','[{"t":"Own ritual","f":"weekly","i":"love","is":["love"]}]'),
    (uc,'private','[{"t":"SECRET QUASAR","f":"daily","is":["focus"]}]');
  -- A box is private until its owner opens it to subscribers (20261111090000_creator_box_privacy).
  update public.totehms set audience='subscribers' where user_id=ua;
  insert into public.habit_audience(user_id,habit_text,audience) values(ua,'Deep practice','subscribers');
  insert into public.objectives(id,user_id,text,target_at,"is",i,audience) values(ot,ua,'Build a practice',now()+interval '7 days',array['focus'],'focus','subscribers');
  insert into public.repulsions(user_id,habit_text,obstacle,repulsion,"is",i,audience) values(ua,'','Phone','Put the phone away',array['focus'],'focus','subscribers') returning id into rr;
  insert into public.visions(id,user_id,text,"is",i,audience) values(wv,ua,'A focused life',array['focus'],'focus','subscribers');
  insert into public.wisdom(id,user_id,text,"is",i,audience) values(ww,ua,'Attention is a choice',array['focus'],'focus','subscribers');
  insert into public.objective_habits(user_id,objective_id,habit_text) values(ua,ot,'Deep practice');
  insert into public.objective_visions(user_id,objective_id,vision_id) values(ua,ot,wv);
  insert into public.repulsion_habits(user_id,repulsion_id,habit_text) values(ua,rr,'Deep practice');
  insert into public.repulsion_teachings(user_id,repulsion_id,wisdom_id) values(ua,rr,ww);
  insert into public.teaching_objectives(user_id,wisdom_id,objective_id) values(ua,ww,ot);
  -- 01/12 : on copie UNE box et sa branche du dessous (`totehm_copy_box`, auto-test `copie_selftest.sql`).
  if has_function_privilege('anon','public.totehm_copy_box(text,text,text,jsonb)','execute')
    or has_function_privilege('authenticated','public._totehm_box_index(uuid)','execute')
    or has_table_privilege('authenticated','public.totehm_box_copies','select')
    or not has_function_privilege('anon','public.totehm_discover(text,text,text,text,integer,integer)','execute') then fails:=array_append(fails,'grants');end if;
  perform set_config('request.jwt.claims','{}',true);
  r:=public.totehm_discover(pa);
  if r->'items'->0->>'pseudo' is distinct from pa or (r->'items'->0->>'can_read')::boolean
    or exists(select 1 from jsonb_array_elements(r->'items') x where x->'boxes'<>'null'::jsonb) then fails:=array_append(fails,'names_no_content');end if;
  if exists(select 1 from jsonb_array_elements(r->'items') x where x->>'pseudo'=pc) then fails:=array_append(fails,'private_name');end if;
  first_page:=public.totehm_discover(pa,'names','','',0,1);second_page:=public.totehm_discover(pa,'names','','',1,1);
  if first_page->'items'->0->>'pseudo'=second_page->'items'->0->>'pseudo' or first_page->>'more'<>'true' then fails:=array_append(fails,'pagination');end if;
  if public.totehm_discover('@'||pa)->'items'->0->>'pseudo'<>pa then fails:=array_append(fails,'at_name');end if;
  if public.totehm_discover('https://www.totehm.com/@'||pa)->'items'->0->>'pseudo'<>pa then fails:=array_append(fails,'profile_link');end if;
  if public.totehm_discover('','boxes')->>'why'<>'signin' then fails:=array_append(fails,'anon_boxes');end if;
  if public.totehm_copy_box(pa,'h','Deep practice')->>'why'<>'signin' then fails:=array_append(fails,'anon_import');end if;

  perform set_config('request.jwt.claims',jsonb_build_object('sub',ub,'role','authenticated')::text,true);
  if public.totehm_copy_box(pa,'h','Deep practice')->>'why'<>'access' then fails:=array_append(fails,'unsubscribed_import');end if;
  if jsonb_array_length(public.totehm_discover('Deep practice','boxes')->'items')<>0 then fails:=array_append(fails,'unsubscribed_search');end if;
  if jsonb_array_length(public.totehm_discover('SECRET QUASAR','boxes')->'items')<>0 then fails:=array_append(fails,'private_box_search');end if;
  insert into public.creator_subscriptions(creator_id,fan_id,status) values(ua,ub,'active');
  r:=public.totehm_discover('','subscriptions');
  if r->'items'->0->>'pseudo' is distinct from pa or r->'items'->0->>'can_read' is distinct from 'true' then fails:=array_append(fails,'subscription_list');end if;
  r:=public.totehm_discover('deep PRÁCTICE','boxes','h','focus');
  if r->'items'->0->'boxes'->0->>'text' is distinct from 'Deep practice' then fails:=array_append(fails,'box_text_accent_intention');end if;
  if jsonb_array_length(public.totehm_discover('Deep practice','boxes','h','love')->'items')<>0 then fails:=array_append(fails,'intention_filter');end if;
  if jsonb_array_length(public.totehm_discover('Deep practice','boxes','v')->'items')<>0 then fails:=array_append(fails,'type_filter');end if;
  if not exists(select 1 from jsonb_array_elements(public.totehm_discover(pa||'_studo')->'items') x
    where x->>'pseudo'=pb and x->>'match'='similar') then fails:=array_append(fails,'typo_match');end if;
  if jsonb_array_length(public.totehm_discover('%','boxes')->'items')<>0
    or jsonb_array_length(public.totehm_discover('_','boxes')->'items')<>0 then fails:=array_append(fails,'literal_wildcards');end if;
  update public.totehms set totehm_visibility='private' where user_id=ua;
  r:=public.totehm_discover('','subscriptions');
  if r->'items'->0->>'pseudo' is distinct from pa or r->'items'->0->>'can_read' is distinct from 'false' then fails:=array_append(fails,'private_subscription_visible_without_content');end if;
  if public.totehm_copy_box(pa,'v',wv::text)->>'why' is distinct from 'access' then fails:=array_append(fails,'private_subscription_no_import');end if;
  update public.totehms set totehm_visibility='members' where user_id=ua;
  select steps into before_source from public.totehms where user_id=ua;
  -- La vision emporte son objectif (sous la deadline de l'abonné), sa Habit et sa répulsion ; la MY STORY se copie seule.
  r:=public.totehm_copy_box(pa,'v',wv::text,jsonb_build_object(ot::text,d30));
  if r->>'ok' is distinct from 'true' or (r->>'created')::int<>4 then fails:=array_append(fails,'branch_imported '||r::text);end if;
  r:=public.totehm_copy_box(pa,'w',ww::text);
  if r->>'ok' is distinct from 'true' or (r->>'created')::int<>1 then fails:=array_append(fails,'story_imported '||r::text);end if;
  select steps into s from public.totehms where user_id=ub;
  if jsonb_array_length(s)<>2 or not exists(select 1 from jsonb_array_elements(s) x where x->>'t'='Own ritual') then fails:=array_append(fails,'own_boxes_preserved');end if;
  if not exists(select 1 from jsonb_array_elements(s) x where x->>'t'='Deep practice' and x->'is'='["focus","express"]' and x->>'o'<>ot::text) then fails:=array_append(fails,'habit_content_remapped');end if;
  -- The creator's words travel as the example; TotehmBot follows nothing until the member chooses.
  if not exists(select 1 from jsonb_array_elements(s) x where x->>'t'='Deep practice' and x->>'f' is null and x->>'rhythm_text'='every morning before work') then fails:=array_append(fails,'adopted_words_without_check_in');end if;
  select id into target_o from public.objectives where user_id=ub and text='Build a practice';
  select id into target_r from public.repulsions where user_id=ub and repulsion='Put the phone away';
  select id into target_w from public.wisdom where user_id=ub and text='Attention is a choice';
  select id into target_v from public.visions where user_id=ub and text='A focused life';
  if not exists(select 1 from public.objective_habits where user_id=ub and objective_id=target_o and habit_text='Deep practice')
    or not exists(select 1 from public.repulsion_habits where user_id=ub and repulsion_id=target_r and habit_text='Deep practice')
    or not exists(select 1 from public.objective_visions where user_id=ub and objective_id=target_o and vision_id=target_v)
    or not exists(select 1 from public.repulsion_teachings where user_id=ub and repulsion_id=target_r and wisdom_id=target_w) then fails:=array_append(fails,'four_link_types');end if;
  -- L'ancien lien story → objectif (caché depuis l'échelle) ne se recopie plus.
  if exists(select 1 from public.teaching_objectives where user_id=ub) then fails:=array_append(fails,'no_legacy_story_objective');end if;
  if jsonb_array_length(public.my_box_sources())<>5 then fails:=array_append(fails,'provenance');end if;
  r:=public.totehm_copy_box(pa,'v',wv::text);
  if (r->>'created')::int<>0 or (r->>'reused')::int<>4 then fails:=array_append(fails,'idempotent_retry '||r::text);end if;
  r:=public.totehm_copy_box(pa,'w',gen_random_uuid()::text);
  if r->>'why' is distinct from 'changed' or jsonb_array_length((select steps from public.totehms where user_id=ub))<>2 then fails:=array_append(fails,'invalid_box_atomic');end if;
  select steps into after_source from public.totehms where user_id=ua;
  if after_source<>before_source or (select count(*) from public._totehm_box_index(ua))<>5 then fails:=array_append(fails,'source_unchanged');end if;
  update public.creator_subscriptions set status='canceled' where creator_id=ua and fan_id=ub;
  if public.totehm_copy_box(pa,'h','Deep practice')->>'why'<>'access' then fails:=array_append(fails,'revoked_import');end if;
  if exists(select 1 from jsonb_array_elements(public.totehm_discover('Deep practice','boxes')->'items') x where x->>'pseudo'=pa) then fails:=array_append(fails,'revoked_search');end if;
  if jsonb_array_length(public.my_box_sources())<>5 then fails:=array_append(fails,'copies_stay_own');end if;
  -- Existing content is reused without replacing the member's own wording/rhythm.
  perform set_config('request.jwt.claims',jsonb_build_object('sub',uc,'role','authenticated')::text,true);
  insert into public.creator_subscriptions(creator_id,fan_id,status) values(ua,uc,'active');
  update public.totehms set steps=steps||'[{"t":" DEEP PRACTICE ","f":"weekly","is":["love"]}]'::jsonb where user_id=uc;
  -- Dated like the creator's: the deadline decides the view, so an undated box would be a vision, not this objective.
  insert into public.objectives(user_id,text,target_at,"is",i) values(uc,'BUILD A PRACTICE',now()+interval '30 days',array['love'],'love') returning id into target_o;
  -- L'objectif déjà à moi (même titre, daté) ne demande aucune deadline : il est réutilisé, sa Habit aussi ; seule la répulsion naît.
  r:=public.totehm_copy_box(pa,'t',ot::text);
  if (r->>'created')::int is distinct from 1 or (r->>'reused')::int is distinct from 2 then fails:=array_append(fails,'existing_content_reused '||r::text);end if;
  if not exists(select 1 from public.objective_habits where user_id=uc and objective_id=target_o and habit_text=' DEEP PRACTICE ')
    or not exists(select 1 from public.totehms t cross join lateral jsonb_array_elements(t.steps) x where t.user_id=uc
      and x->>'t'=' DEEP PRACTICE ' and x->>'f'='weekly' and x->'is'='["love"]' and x->>'o'=target_o::text)
    or not exists(select 1 from public.objectives where id=target_o and text='BUILD A PRACTICE' and "is"=array['love']) then fails:=array_append(fails,'existing_content_and_remapped_links');end if;
  if not exists(select 1 from public.repulsion_habits rh join public.repulsions r2 on r2.id=rh.repulsion_id
                 where rh.user_id=uc and rh.habit_text=' DEEP PRACTICE ' and r2.repulsion='Put the phone away') then fails:=array_append(fails,'branch_repulsion_linked');end if;
  -- La MY STORY copiée ensuite retrouve sa répulsion copiée plus tôt (Learned from).
  r:=public.totehm_copy_box(pa,'w',ww::text);
  if (r->>'created')::int is distinct from 1 or not exists(select 1 from public.repulsion_teachings where user_id=uc) then fails:=array_append(fails,'later_story_relinked');end if;
  begin
    perform public.totehm_copy_box(pa,'x','Deep practice');
    fails:=array_append(fails,'unknown_kind_accepted');
  exception when invalid_parameter_value then null;end;
  raise exception 'TOTEHM DISCOVERY SELFTEST (rolled back): FAIL=%',fails;
end $test$;
