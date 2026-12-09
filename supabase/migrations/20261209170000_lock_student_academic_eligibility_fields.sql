-- CGPA, department, and graduation year determine placement eligibility.
-- Only an active college owner or platform admin may change these verified fields.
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
      NEW.department := OLD.department;
      NEW.graduation_year := OLD.graduation_year;
      NEW.cgpa := OLD.cgpa;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.guard_student_governance_fields() FROM PUBLIC, anon, authenticated;
