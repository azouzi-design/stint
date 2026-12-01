-- Stint: cheaper sync.
--
-- 1. Removed rows become tombstones (`removed_at` set) instead of being deleted. Removals then reach the
--    user's other apps as ordinary UPDATEs, which realtime can filter by user. (Postgres DELETE events
--    can't be filtered: listening to them sends every user's deletes to every connected app.)
-- 2. Apps catch up by asking only for rows changed since they last synced (`updated_at`), instead of
--    reloading the whole account. Tombstones are what tell them a row was removed meanwhile.
-- 3. Tombstones older than 90 days are purged nightly. Apps away for more than 30 days reload everything
--    (see BOOKMARK_MAX_AGE_MS in prototype/lib/sync.ts), so none of them misses a purged removal.

do $$
declare t text;
begin
  foreach t in array array['projects', 'routine_rules', 'items'] loop
    execute format('alter table public.%I add column removed_at timestamptz', t); -- null = live
    execute format('create index %I on public.%I (user_id, updated_at)', t || '_user_updated', t);
  end loop;
end $$;

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'purge-removed-rows',
  '17 3 * * *', -- every night, 03:17 UTC
  $$
    delete from public.items where removed_at < now() - interval '90 days';
    delete from public.routine_rules where removed_at < now() - interval '90 days';
    delete from public.projects where removed_at < now() - interval '90 days';
  $$
);
