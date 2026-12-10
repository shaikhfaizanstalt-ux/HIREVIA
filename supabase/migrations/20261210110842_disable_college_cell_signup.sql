-- HireVia is no longer accepting College Cell accounts.
-- Existing institution records and student education references are intentionally preserved.
CREATE OR REPLACE FUNCTION public.reject_college_cell_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  requested_role text;
BEGIN
  requested_role := lower(coalesce(NEW.raw_user_meta_data ->> 'role', 'student'));
  IF requested_role = 'college' THEN
    RAISE EXCEPTION USING
      errcode = '22023',
      message = 'College Cell registration is no longer supported. Register as a Student or Recruiter instead.';
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.reject_college_cell_signup() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS hirevia_reject_college_cell_signup ON auth.users;
CREATE TRIGGER hirevia_reject_college_cell_signup
BEFORE INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.reject_college_cell_signup();
