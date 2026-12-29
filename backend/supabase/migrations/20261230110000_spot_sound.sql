-- Every place has its mood: the author of a spot names, in one word, the sound that plays there. Same readers as its comment.
alter table public.spot_plans add column if not exists sound text
  constraint spot_plans_sound_check check (sound is null or (char_length(sound) between 2 and 40 and sound !~ '[[:cntrl:]]'));

do $$
declare body text; wrote text;
begin
  body := pg_get_functiondef('public._spot_view(public.spot_plans,uuid)'::regprocedure);
  wrote := replace(body, '''comment'', p.comment,', '''comment'', p.comment,' || chr(10) || '    ''sound'', p.sound,');
  if wrote = body then raise exception '_spot_view not found'; end if;
  execute wrote;
end $$;

create or replace function public.spot_sound_set(p_spot uuid, p_sound text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); word text := nullif(btrim(regexp_replace(coalesce(p_sound, ''), '\s+', ' ', 'g')), '');
begin
  if member is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  if word is not null and (char_length(word) not between 2 and 40 or word ~ '[[:cntrl:]]') then
    return jsonb_build_object('ok', false, 'why', 'sound'); end if;
  update public.spot_plans set sound = word where spot_id = p_spot and user_id = member;
  if not found then return jsonb_build_object('ok', false, 'why', 'not_mine'); end if;
  return jsonb_build_object('ok', true, 'sound', word);
end $$;
revoke all on function public.spot_sound_set(uuid, text) from public, anon;
grant execute on function public.spot_sound_set(uuid, text) to authenticated;
