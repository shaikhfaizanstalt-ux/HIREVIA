-- Recruiter members must be able to read their company's pending and approved jobs.
DROP POLICY IF EXISTS jobs_select_scoped ON public.jobs;
CREATE POLICY jobs_select_scoped
ON public.jobs
FOR SELECT
TO authenticated
USING (
  (approval_status = 'Approved' AND is_active = true)
  OR public.is_company_member(company_id)
  OR public.is_admin()
);
