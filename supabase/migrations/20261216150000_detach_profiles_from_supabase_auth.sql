-- Firebase no longer creates a corresponding auth.users row.
-- Keep every existing profile UUID and dependent record, but remove the
-- obsolete FK that required each profile UUID to exist in Supabase Auth.
-- Firebase UID -> profile UUID ownership is enforced by
-- public.firebase_identity_links and public.current_profile_id() instead.

DO $migration$
DECLARE
  fk record;
BEGIN
  FOR fk IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class tbl ON tbl.oid = con.conrelid
    JOIN pg_namespace ns ON ns.oid = tbl.relnamespace
    JOIN pg_class ref_tbl ON ref_tbl.oid = con.confrelid
    JOIN pg_namespace ref_ns ON ref_ns.oid = ref_tbl.relnamespace
    WHERE ns.nspname = 'public'
      AND tbl.relname = 'profiles'
      AND con.contype = 'f'
      AND ref_ns.nspname = 'auth'
      AND ref_tbl.relname = 'users'
      AND con.conkey = ARRAY[
        (SELECT attnum FROM pg_attribute
         WHERE attrelid = tbl.oid AND attname = 'id' AND NOT attisdropped)
      ]::smallint[]
  LOOP
    EXECUTE format('ALTER TABLE public.profiles DROP CONSTRAINT %I', fk.conname);
  END LOOP;
END;
$migration$;

COMMENT ON COLUMN public.profiles.id IS
  'Stable HIREVIA profile UUID. Auth identity is managed by Supabase Auth during transition or public.firebase_identity_links after Firebase linking.';
