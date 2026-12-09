-- Job removal must use the close/deactivate workflow so application history
-- remains available. No browser-authenticated role needs physical DELETE access.
DROP POLICY IF EXISTS jobs_delete_recruiter_or_admin ON public.jobs;
REVOKE DELETE ON TABLE public.jobs FROM PUBLIC, anon, authenticated;
