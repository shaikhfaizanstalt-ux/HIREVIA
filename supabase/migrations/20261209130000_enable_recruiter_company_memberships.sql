-- Make the recruiter memberships created during signup effective across the
-- recruiter workspace. Previously, the UI loaded a member's company, but RLS
-- still recognized only companies.profile_id (the original owner).

CREATE OR REPLACE FUNCTION public.is_company_member(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.company_memberships cm
    JOIN public.profiles p ON p.id = cm.profile_id
    JOIN public.companies c ON c.id = cm.company_id
    WHERE cm.company_id = p_company_id
      AND cm.profile_id = auth.uid()
      AND cm.membership_role IN ('owner', 'recruiter')
      AND p.role = 'recruiter'
      AND p.account_status = 'Active'
      AND c.account_status = 'Active'
  );
$function$;

REVOKE ALL ON FUNCTION public.is_company_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_company_member(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.is_job_owner(p_job_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.jobs j
    WHERE j.id = p_job_id
      AND public.is_company_member(j.company_id)
  );
$function$;

REVOKE ALL ON FUNCTION public.is_job_owner(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_job_owner(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.recruiter_has_application_from_student(p_student_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.applications app
    JOIN public.jobs j ON j.id = app.job_id
    JOIN public.company_memberships cm ON cm.company_id = j.company_id
    JOIN public.profiles p ON p.id = cm.profile_id
    JOIN public.companies comp ON comp.id = cm.company_id
    WHERE app.student_id = p_student_id
      AND cm.profile_id = auth.uid()
      AND cm.membership_role IN ('owner', 'recruiter')
      AND p.role = 'recruiter'
      AND p.account_status = 'Active'
      AND comp.account_status = 'Active'
  );
$function$;

REVOKE ALL ON FUNCTION public.recruiter_has_application_from_student(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.recruiter_has_application_from_student(uuid) TO authenticated;

DROP POLICY IF EXISTS companies_select_authenticated ON public.companies;
CREATE POLICY companies_select_authenticated
ON public.companies
FOR SELECT
TO authenticated
USING (
  (verified = true AND account_status = 'Active')
  OR profile_id = (SELECT auth.uid())
  OR public.is_company_member(id)
  OR public.is_admin()
);

DROP POLICY IF EXISTS companies_update_owner_or_admin ON public.companies;
CREATE POLICY companies_update_owner_or_admin
ON public.companies
FOR UPDATE
TO authenticated
USING (public.is_company_member(id) OR public.is_admin())
WITH CHECK (public.is_company_member(id) OR public.is_admin());

DROP POLICY IF EXISTS jobs_insert_recruiter_or_admin ON public.jobs;
CREATE POLICY jobs_insert_recruiter_or_admin
ON public.jobs
FOR INSERT
TO authenticated
WITH CHECK (public.is_company_member(company_id) OR public.is_admin());

DROP POLICY IF EXISTS jobs_update_recruiter_or_admin ON public.jobs;
CREATE POLICY jobs_update_recruiter_or_admin
ON public.jobs
FOR UPDATE
TO authenticated
USING (public.is_company_member(company_id) OR public.is_admin())
WITH CHECK (public.is_company_member(company_id) OR public.is_admin());

DROP POLICY IF EXISTS jobs_delete_recruiter_or_admin ON public.jobs;
CREATE POLICY jobs_delete_recruiter_or_admin
ON public.jobs
FOR DELETE
TO authenticated
USING (public.is_company_member(company_id) OR public.is_admin());

DROP POLICY IF EXISTS applications_select_scoped ON public.applications;
CREATE POLICY applications_select_scoped
ON public.applications
FOR SELECT
TO authenticated
USING (
  public.is_student_owner(student_id)
  OR public.is_job_owner(job_id)
  OR public.is_student_college_owner(student_id)
  OR public.is_admin()
);

DROP POLICY IF EXISTS applications_update_recruiter_or_admin ON public.applications;
CREATE POLICY applications_update_recruiter_or_admin
ON public.applications
FOR UPDATE
TO authenticated
USING (public.is_job_owner(job_id) OR public.is_admin())
WITH CHECK (public.is_job_owner(job_id) OR public.is_admin());

DROP POLICY IF EXISTS placement_drives_select_scoped ON public.placement_drives;
CREATE POLICY placement_drives_select_scoped
ON public.placement_drives
FOR SELECT
TO authenticated
USING (
  public.is_college_owner(college_id)
  OR EXISTS (
    SELECT 1
    FROM public.students s
    JOIN public.profiles p ON p.id = s.profile_id
    WHERE s.college_id = placement_drives.college_id
      AND s.profile_id = (SELECT auth.uid())
      AND s.account_status = 'Active'
      AND p.role = 'student'
      AND p.account_status = 'Active'
  )
  OR EXISTS (
    SELECT 1
    FROM unnest(placement_drives.company_ids) AS linked_company_id
    WHERE public.is_company_member(linked_company_id)
  )
  OR public.is_admin()
);
