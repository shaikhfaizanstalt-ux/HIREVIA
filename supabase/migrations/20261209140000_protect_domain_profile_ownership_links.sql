-- Protect the Auth-to-domain ownership links from client-side reassignment.
-- Recruiters now have membership-based company access, so company.profile_id
-- must remain an administrator-managed canonical owner reference.

CREATE OR REPLACE FUNCTION public.guard_org_governance_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.profile_id := OLD.profile_id;
    NEW.verified := OLD.verified;
    NEW.account_status := OLD.account_status;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.guard_org_governance_fields() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.guard_student_governance_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.profile_id := OLD.profile_id;
    NEW.account_status := OLD.account_status;

    IF NOT public.is_college_owner(OLD.college_id) THEN
      NEW.eligible_for_drives := OLD.eligible_for_drives;
      NEW.placement_status := OLD.placement_status;
      NEW.college_id := OLD.college_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.guard_student_governance_fields() FROM PUBLIC, anon, authenticated;
