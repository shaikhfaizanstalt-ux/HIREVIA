DROP POLICY IF EXISTS colleges_select_verified_or_admin ON public.colleges;
CREATE POLICY colleges_select_verified_or_admin ON public.colleges FOR SELECT TO authenticated
USING (
  (verified = true AND account_status = 'Active')
  OR (SELECT public.is_admin())
  OR EXISTS (
    SELECT 1 FROM public.students s
    WHERE s.college_id = colleges.id
      AND s.profile_id = (SELECT auth.uid())
  )
);

DROP POLICY IF EXISTS profiles_insert_self_non_admin ON public.profiles;
CREATE POLICY profiles_insert_self_non_admin ON public.profiles FOR INSERT TO authenticated
WITH CHECK (
  id = (SELECT auth.uid())
  AND role IN ('student', 'recruiter')
  AND account_status = 'Active'
);

DROP POLICY IF EXISTS students_select_scoped ON public.students;
CREATE POLICY students_select_scoped ON public.students FOR SELECT TO authenticated
USING (
  profile_id = (SELECT auth.uid())
  OR public.recruiter_has_application_from_student(id)
  OR (SELECT public.is_admin())
);