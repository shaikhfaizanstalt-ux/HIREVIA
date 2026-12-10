DO $migration$
DECLARE
  function_definition text;
BEGIN
  SELECT pg_get_functiondef('public.handle_new_user()'::regprocedure)
    INTO function_definition;

  function_definition := replace(
    function_definition,
    $old$requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'student');
  safe_role := CASE WHEN requested_role IN ('student', 'recruiter') THEN requested_role ELSE 'student' END;$old$,
    $new$requested_role := lower(coalesce(new.raw_user_meta_data ->> 'role', 'student'));
  IF requested_role NOT IN ('student', 'recruiter') THEN
    RAISE EXCEPTION USING
      errcode = '22023',
      message = 'Only Student and Recruiter registration is supported.';
  END IF;
  safe_role := requested_role;$new$
  );

  IF function_definition NOT LIKE '%Only Student and Recruiter registration is supported.%' THEN
    RAISE EXCEPTION 'Could not safely update handle_new_user role validation.';
  END IF;

  EXECUTE function_definition;
END;
$migration$;