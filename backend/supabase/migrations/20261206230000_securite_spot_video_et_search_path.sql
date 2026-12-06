-- ══════════════════════════════════════════════════════════════════════
-- TOTEHM · 06/12/2026 — PASSE SÉCURITÉ (Wah : « carte blanche sur amélioration du code et sécurité »)
-- ══════════════════════════════════════════════════════════════════════
-- 1 · `spot_video(uuid)` était exécutable SANS COMPTE et rendait, pour n'importe quel spot actif, son
--     `video_url` en cache — un lien Telegram qui PORTE le jeton du bot — sans regarder l'audience du spot.
--     La fonction Edge `spot-video` est retirée (410) ; sa lecture revient au serveur seul.
--     Mesuré avant : 0 spot avec vidéo Telegram, 0 lien en cache, aucune page appelante.
-- 2 · `_totehm_habits_sync` (déclencheur) n'avait pas de `search_path` fixé (avis Supabase 0011).
-- ══════════════════════════════════════════════════════════════════════

revoke all on function public.spot_video(uuid) from public, anon, authenticated;
grant execute on function public.spot_video(uuid) to service_role;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p
            where p.pronamespace = 'public'::regnamespace and p.proname = '_totehm_habits_sync'
  loop
    execute format('alter function %s set search_path = public', f);
  end loop;
end $$;
