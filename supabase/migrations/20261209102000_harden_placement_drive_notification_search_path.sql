-- Keep the placement-drive notification trigger function on a trusted,
-- deterministic search path. The function is SECURITY DEFINER and runs when
-- a college publishes a placement drive.
ALTER FUNCTION public.notify_new_placement_drive()
  SET search_path = pg_catalog, public, pg_temp;

-- Trigger functions are invoked by PostgreSQL triggers; callers must not be
-- able to invoke this SECURITY DEFINER function directly.
REVOKE ALL ON FUNCTION public.notify_new_placement_drive() FROM PUBLIC, anon, authenticated;
