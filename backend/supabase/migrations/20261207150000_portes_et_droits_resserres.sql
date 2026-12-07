-- ══════════════════════════════════════════════════════════════════════
-- TOTEHM · 07/12/2026 — LES PORTES ET LES DROITS, RESSERRÉS
-- ══════════════════════════════════════════════════════════════════════
-- Wah : « des connexions qui marchent parfaitement sur les quatre sites, et la sécurité au top partout ».
--
-- 1 · `outreach_apply` (la candidature d'une galerie ou d'un artiste) était exécutable SANS COMPTE, en direct :
--     on contournait la fonction Edge `atelier` (son pot de miel, son relais). Seule `atelier` l'appelle, avec la
--     clé de service : la page passe toujours par elle.
-- 2 · Trois fonctions de DÉCLENCHEUR (`archive_chapter_version`, `log_objective_event`, `repulsion_seed_link`)
--     restaient exécutables par `anon` et `authenticated` (avis Supabase 0028/0029). Un déclencheur n'a pas besoin
--     de ce droit pour s'exécuter : on le retire.
-- 3 · `sso_name_tries` (les essais de connexion par le nom, IP hachée) ne garde que sept jours : un tri chaque nuit.
-- ══════════════════════════════════════════════════════════════════════

revoke all on function public.outreach_apply(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.outreach_apply(text, text, text, text, text, text) to service_role;

revoke all on function public.archive_chapter_version() from public, anon, authenticated;
revoke all on function public.log_objective_event() from public, anon, authenticated;
revoke all on function public.repulsion_seed_link() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'sso_name_tries_purge';
select cron.schedule('sso_name_tries_purge', '17 3 * * *',
  $$delete from public.sso_name_tries where created_at < now() - interval '7 days'$$);
