-- Firebase identity authorization cutover.
-- Existing profile UUIDs and storage folder paths remain unchanged.
-- This migration rewrites auth.uid() ownership checks to the trusted mapping
-- helper, preserving all policy names, commands, roles, and predicates.

DO $migration$
DECLARE
  policy_row record;
  using_expr text;
  check_expr text;
  alter_sql text;
BEGIN
  FOR policy_row IN
    SELECT
      ns.nspname AS schema_name,
      tbl.relname AS table_name,
      pol.polname AS policy_name,
      pg_get_expr(pol.polqual, pol.polrelid) AS using_expression,
      pg_get_expr(pol.polwithcheck, pol.polrelid) AS check_expression
    FROM pg_policy pol
    JOIN pg_class tbl ON tbl.oid = pol.polrelid
    JOIN pg_namespace ns ON ns.oid = tbl.relnamespace
    WHERE ns.nspname IN ('public', 'storage')
      AND (
        coalesce(pg_get_expr(pol.polqual, pol.polrelid), '') ILIKE '%auth.uid()%'
        OR coalesce(pg_get_expr(pol.polwithcheck, pol.polrelid), '') ILIKE '%auth.uid()%'
      )
  LOOP
    using_expr := CASE
      WHEN policy_row.using_expression IS NULL THEN NULL
      ELSE replace(policy_row.using_expression, 'auth.uid()', 'public.current_profile_id()')
    END;
    check_expr := CASE
      WHEN policy_row.check_expression IS NULL THEN NULL
      ELSE replace(policy_row.check_expression, 'auth.uid()', 'public.current_profile_id()')
    END;

    alter_sql := format(
      'ALTER POLICY %I ON %I.%I',
      policy_row.policy_name,
      policy_row.schema_name,
      policy_row.table_name
    );
    IF using_expr IS NOT NULL THEN
      alter_sql := alter_sql || format(' USING (%s)', using_expr);
    END IF;
    IF check_expr IS NOT NULL THEN
      alter_sql := alter_sql || format(' WITH CHECK (%s)', check_expr);
    END IF;
    EXECUTE alter_sql;
  END LOOP;
END;
$migration$;

-- Update application functions, including SECURITY DEFINER RPCs and audit
-- triggers, so actor/profile ownership uses the same resolved UUID.
-- Exclude the resolver itself because it intentionally retains auth.uid()
-- as a temporary Supabase Auth compatibility path.
DO $migration$
DECLARE
  function_row record;
  updated_definition text;
BEGIN
  FOR function_row IN
    SELECT
      p.oid,
      n.nspname AS schema_name,
      p.proname AS function_name,
      pg_get_functiondef(p.oid) AS definition
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE p.prokind IN ('f', 'p')
      AND n.nspname NOT IN ('pg_catalog', 'information_schema', 'extensions', 'auth')
      AND NOT (n.nspname = 'public' AND p.proname = 'current_profile_id')
      AND pg_get_functiondef(p.oid) ILIKE '%auth.uid()%'
      AND NOT EXISTS (
        SELECT 1
        FROM pg_depend dep
        JOIN pg_extension ext ON ext.oid = dep.refobjid
        WHERE dep.classid = 'pg_proc'::regclass
          AND dep.objid = p.oid
          AND dep.refclassid = 'pg_extension'::regclass
          AND dep.deptype = 'e'
      )
  LOOP
    updated_definition := replace(
      function_row.definition,
      'auth.uid()',
      'public.current_profile_id()'
    );
    IF updated_definition IS DISTINCT FROM function_row.definition THEN
      EXECUTE updated_definition;
    END IF;
  END LOOP;
END;
$migration$;

-- Assert no direct auth.uid() ownership checks remain in public/storage RLS.
DO $validation$
DECLARE
  remaining_count integer;
BEGIN
  SELECT count(*) INTO remaining_count
  FROM pg_policy pol
  JOIN pg_class tbl ON tbl.oid = pol.polrelid
  JOIN pg_namespace ns ON ns.oid = tbl.relnamespace
  WHERE ns.nspname IN ('public', 'storage')
    AND (
      coalesce(pg_get_expr(pol.polqual, pol.polrelid), '') ILIKE '%auth.uid()%'
      OR coalesce(pg_get_expr(pol.polwithcheck, pol.polrelid), '') ILIKE '%auth.uid()%'
    );

  IF remaining_count > 0 THEN
    RAISE EXCEPTION 'Firebase auth cutover incomplete: % RLS policies still reference auth.uid()', remaining_count;
  END IF;
END;
$validation$;

-- Ensure the browser cannot access the server-managed identity mapping.
REVOKE ALL ON TABLE public.firebase_identity_links FROM anon, authenticated;
GRANT ALL ON TABLE public.firebase_identity_links TO service_role;
