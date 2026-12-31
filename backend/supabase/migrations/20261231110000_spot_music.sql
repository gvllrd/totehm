-- The music that plays in a spot: next to its word (`sound`), the link its author chose. Anyone who can read the spot can play it there.
alter table public.spot_plans add column if not exists music text
  constraint spot_plans_music_check check (music is null or (char_length(music) <= 300
    and music ~ '^https://(open\.spotify\.com|(www\.|m\.|music\.)?youtube\.com|youtu\.be|(www\.|m\.)?soundcloud\.com)/[^[:space:]<>"'']+$'));

do $$
declare body text; wrote text;
begin
  body := pg_get_functiondef('public._spot_view(public.spot_plans,uuid)'::regprocedure);
  wrote := replace(body, '''sound'', p.sound,', '''sound'', p.sound,' || chr(10) || '    ''music'', p.music,');
  if wrote = body then raise exception '_spot_view not found'; end if;
  execute wrote;
end $$;

create or replace function public.spot_music_set(p_spot uuid, p_music text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare member uuid := auth.uid(); link text := nullif(btrim(coalesce(p_music, '')), '');
begin
  if member is null then return jsonb_build_object('ok', false, 'why', 'signin'); end if;
  begin
    update public.spot_plans set music = link where spot_id = p_spot and user_id = member;
  exception when check_violation then return jsonb_build_object('ok', false, 'why', 'music'); end;
  if not found then return jsonb_build_object('ok', false, 'why', 'not_mine'); end if;
  return jsonb_build_object('ok', true, 'music', link);
end $$;
revoke all on function public.spot_music_set(uuid, text) from public, anon;
grant execute on function public.spot_music_set(uuid, text) to authenticated;
