CREATE OR REPLACE FUNCTION public.get_assessment_company_names()
RETURNS TABLE(company_id uuid, company_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
AS $$
  SELECT DISTINCT c.id, c.name
  FROM public.assessments a
  JOIN public.companies c ON c.id = a.company_id
  WHERE a.is_active = true
    AND c.account_status = 'Active'
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = public.current_profile_id()
        AND p.role = 'student'
        AND p.account_status = 'Active'
    )
  ORDER BY c.name;
$$;