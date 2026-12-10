-- Remove College Cell accounts/workflows while preserving the college directory
-- and student-to-college references used for student identity verification.

DROP TRIGGER IF EXISTS trg_notify_new_placement_drive ON public.placement_drives;
DROP TRIGGER IF EXISTS trg_placement_drives_updated_at ON public.placement_drives;
DROP TABLE IF EXISTS public.placement_drives;
DROP FUNCTION IF EXISTS public.notify_new_placement_drive();

DROP POLICY IF EXISTS students_select_scoped ON public.students;
CREATE POLICY students_select_scoped ON public.students FOR SELECT TO authenticated
USING (profile_id = auth.uid() OR public.recruiter_has_application_from_student(id) OR public.is_admin());

DROP POLICY IF EXISTS students_update_scoped ON public.students;
CREATE POLICY students_update_scoped ON public.students FOR UPDATE TO authenticated
USING (public.is_student_owner(id) OR public.is_admin())
WITH CHECK (public.is_student_owner(id) OR public.is_admin());

DROP POLICY IF EXISTS applications_select_scoped ON public.applications;
CREATE POLICY applications_select_scoped ON public.applications FOR SELECT TO authenticated
USING (public.is_student_owner(student_id) OR public.is_job_owner(job_id) OR public.is_admin());

DROP POLICY IF EXISTS assessment_attempts_select_scoped ON public.assessment_attempts;
CREATE POLICY assessment_attempts_select_scoped ON public.assessment_attempts FOR SELECT TO authenticated
USING (public.is_student_owner(student_id) OR public.is_admin());

CREATE OR REPLACE FUNCTION public.guard_student_governance_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = 'pg_catalog', 'public', 'auth', 'pg_temp'
AS $function$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.profile_id := OLD.profile_id;
    NEW.account_status := OLD.account_status;
    NEW.eligible_for_drives := OLD.eligible_for_drives;
    NEW.placement_status := OLD.placement_status;
    NEW.college_id := OLD.college_id;
    NEW.department := OLD.department;
    NEW.graduation_year := OLD.graduation_year;
    NEW.cgpa := OLD.cgpa;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_guard_college_governance ON public.colleges;
DROP POLICY IF EXISTS colleges_select_authenticated ON public.colleges;
DROP POLICY IF EXISTS colleges_public_directory_select ON public.colleges;
DROP POLICY IF EXISTS colleges_insert_owner_or_admin ON public.colleges;
DROP POLICY IF EXISTS colleges_update_owner_or_admin ON public.colleges;
DROP POLICY IF EXISTS colleges_delete_admin_only ON public.colleges;

CREATE POLICY colleges_select_verified_or_admin ON public.colleges FOR SELECT TO authenticated
USING (
  (verified = true AND account_status = 'Active')
  OR public.is_admin()
  OR EXISTS (SELECT 1 FROM public.students s WHERE s.college_id = colleges.id AND s.profile_id = auth.uid())
);
CREATE POLICY colleges_admin_insert ON public.colleges FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY colleges_admin_update ON public.colleges FOR UPDATE TO authenticated
USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY colleges_admin_delete ON public.colleges FOR DELETE TO authenticated USING (public.is_admin());

ALTER TABLE public.colleges
  DROP COLUMN IF EXISTS profile_id,
  DROP COLUMN IF EXISTS coordinator_name,
  DROP COLUMN IF EXISTS coordinator_email,
  DROP COLUMN IF EXISTS established_year;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('student', 'recruiter', 'admin'));

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_recipient_role_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_recipient_role_check
  CHECK (recipient_role IN ('student', 'recruiter', 'admin'));

ALTER TABLE public.platform_activities DROP CONSTRAINT IF EXISTS platform_activities_role_check;
ALTER TABLE public.platform_activities ADD CONSTRAINT platform_activities_role_check
  CHECK (role IN ('student', 'recruiter', 'admin'));

ALTER TABLE public.project_admin_assignments DROP CONSTRAINT IF EXISTS project_admin_assignments_previous_role_check;
ALTER TABLE public.project_admin_assignments ADD CONSTRAINT project_admin_assignments_previous_role_check
  CHECK (previous_role IN ('student', 'recruiter'));

DROP POLICY IF EXISTS profiles_insert_self_non_admin ON public.profiles;
CREATE POLICY profiles_insert_self_non_admin ON public.profiles FOR INSERT TO authenticated
WITH CHECK (id = auth.uid() AND role IN ('student', 'recruiter') AND account_status = 'Active');

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path = 'pg_catalog', 'public', 'pg_temp'
AS $function$
DECLARE
  requested_role text;
  safe_role text;
  full_name_value text;
  organization_value text;
  extra_value text;
  matched_college_id uuid;
  matched_company_id uuid;
  company_initials text;
  normalized_org text;
BEGIN
  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'student');
  safe_role := CASE WHEN requested_role IN ('student', 'recruiter') THEN requested_role ELSE 'student' END;
  full_name_value := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'Hirevia User'
  );
  organization_value := nullif(btrim(new.raw_user_meta_data ->> 'organization'), '');
  extra_value := nullif(btrim(new.raw_user_meta_data ->> 'additional_info'), '');

  INSERT INTO public.profiles(id, role, full_name, email, account_status)
  VALUES(new.id, safe_role, full_name_value, new.email, 'Active')
  ON CONFLICT(id) DO NOTHING;

  IF safe_role = 'student' THEN
    IF EXISTS (
      SELECT 1 FROM public.students s
      WHERE lower(btrim(s.email)) = lower(btrim(new.email))
        AND s.profile_id IS DISTINCT FROM new.id
    ) THEN
      RAISE EXCEPTION USING errcode = '23505',
        message = 'A student record already uses this email address. Please contact HireVia support to resolve the existing record.';
    END IF;

    SELECT c.id INTO matched_college_id
    FROM public.colleges c
    WHERE organization_value IS NOT NULL
      AND regexp_replace(lower(btrim(c.name)), '[^a-z0-9]+', '', 'g')
        = regexp_replace(lower(organization_value), '[^a-z0-9]+', '', 'g')
    ORDER BY c.verified DESC, c.created_at ASC
    LIMIT 1;

    INSERT INTO public.students (
      profile_id, college_id, name, email, department,
      graduation_year, cgpa, eligible_for_drives, account_status
    )
    VALUES (
      new.id, matched_college_id, full_name_value, new.email,
      coalesce(extra_value, 'Not provided'), null, null, false, 'Active'
    )
    ON CONFLICT(profile_id) DO NOTHING;

  ELSIF safe_role = 'recruiter' THEN
    normalized_org := regexp_replace(lower(coalesce(organization_value, '')), '[^a-z0-9]+', '', 'g');
    IF normalized_org = '' THEN
      RAISE EXCEPTION USING errcode = '22023', message = 'Please provide your company name.';
    END IF;

    PERFORM pg_advisory_xact_lock(hashtextextended(normalized_org, 0));
    SELECT c.id INTO matched_company_id
    FROM public.companies c
    WHERE regexp_replace(lower(btrim(c.name)), '[^a-z0-9]+', '', 'g') = normalized_org
    ORDER BY c.verified DESC, c.created_at ASC
    LIMIT 1;

    IF matched_company_id IS NULL THEN
      company_initials := upper(left(
        regexp_replace(coalesce(organization_value, 'Company'), '[^A-Za-z0-9]', '', 'g'), 3
      ));
      INSERT INTO public.companies (
        profile_id, name, initials, industry, location, website, size,
        description, recruiter_name, recruiter_email, verified, account_status
      )
      VALUES (
        new.id, organization_value, coalesce(nullif(company_initials, ''), 'CO'),
        coalesce(extra_value, 'Not provided'), 'Not provided', '',
        'Not provided', '', full_name_value, new.email, false, 'Active'
      )
      RETURNING id INTO matched_company_id;

      INSERT INTO public.company_memberships(company_id, profile_id, membership_role)
      VALUES(matched_company_id, new.id, 'owner')
      ON CONFLICT(profile_id) DO NOTHING;
    ELSE
      INSERT INTO public.company_memberships(company_id, profile_id, membership_role)
      VALUES(matched_company_id, new.id, 'recruiter')
      ON CONFLICT(profile_id) DO NOTHING;

      UPDATE public.companies
      SET recruiter_name = coalesce(nullif(recruiter_name, ''), full_name_value),
          recruiter_email = coalesce(nullif(recruiter_email, ''), new.email),
          updated_at = now()
      WHERE id = matched_company_id;
    END IF;
  END IF;

  RETURN new;
END;
$function$;

DROP TRIGGER IF EXISTS hirevia_reject_college_cell_signup ON auth.users;
DROP FUNCTION IF EXISTS public.reject_college_cell_signup();

CREATE OR REPLACE FUNCTION public.admin_set_account_status(p_entity text, p_record_id uuid, p_status text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = 'pg_catalog', 'public', 'pg_temp'
AS $function$
DECLARE
  actor_id uuid := auth.uid();
  actor_name text;
  admin_role text;
  admin_status text;
  target_name text;
  target_profile_id uuid;
  affected_profile_ids uuid[] := array[]::uuid[];
  audit_action text;
BEGIN
  IF actor_id IS NULL THEN
    RAISE EXCEPTION USING errcode = '42501', message = 'Authentication is required.';
  END IF;

  SELECT role, account_status, full_name INTO admin_role, admin_status, actor_name
  FROM public.profiles WHERE id = actor_id;

  IF admin_role IS DISTINCT FROM 'admin' OR admin_status IS DISTINCT FROM 'Active' THEN
    RAISE EXCEPTION USING errcode = '42501', message = 'An active platform administrator is required.';
  END IF;
  IF p_status NOT IN ('Active', 'Suspended') THEN
    RAISE EXCEPTION USING errcode = '22023', message = 'Unsupported account status.';
  END IF;

  IF p_entity = 'student' THEN
    UPDATE public.students SET account_status = p_status, updated_at = now()
    WHERE id = p_record_id RETURNING name, profile_id INTO target_name, target_profile_id;
  ELSIF p_entity = 'company' THEN
    UPDATE public.companies SET account_status = p_status, updated_at = now()
    WHERE id = p_record_id RETURNING name, profile_id INTO target_name, target_profile_id;
    SELECT coalesce(array_agg(cm.profile_id), array[]::uuid[]) INTO affected_profile_ids
    FROM public.company_memberships cm WHERE cm.company_id = p_record_id;
  ELSE
    RAISE EXCEPTION USING errcode = '22023', message = 'Unsupported account entity.';
  END IF;

  IF target_name IS NULL THEN
    RAISE EXCEPTION USING errcode = 'P0002', message = 'Account record was not found.';
  END IF;
  IF target_profile_id IS NOT NULL THEN
    affected_profile_ids := array_append(affected_profile_ids, target_profile_id);
  END IF;
  IF cardinality(affected_profile_ids) > 0 THEN
    UPDATE public.profiles SET account_status = p_status, updated_at = now()
    WHERE id = ANY(affected_profile_ids);
  END IF;

  audit_action := format('%s %s account "%s" (record %s)',
    CASE WHEN p_status = 'Suspended' THEN 'Suspended' ELSE 'Activated' END,
    p_entity, target_name, p_record_id);
  INSERT INTO public.platform_activities(actor_profile_id, actor, role, action)
  VALUES(actor_id, coalesce(actor_name, 'Platform Admin'), 'admin', audit_action);

  RETURN jsonb_build_object(
    'entity', p_entity, 'record_id', p_record_id, 'name', target_name,
    'account_status', p_status, 'affected_profiles', cardinality(affected_profile_ids),
    'action', audit_action
  );
END;
$function$;

DO $migration$
DECLARE
  function_definition text;
BEGIN
  SELECT pg_get_functiondef('public.owner_set_platform_admin(uuid,boolean)'::regprocedure)
  INTO function_definition;
  function_definition := replace(
    function_definition,
    $$('student', 'recruiter', 'college')$$,
    $$('student', 'recruiter')$$
  );
  EXECUTE function_definition;
END;
$migration$;

DROP FUNCTION IF EXISTS public.is_student_college_owner(uuid);
DROP FUNCTION IF EXISTS public.is_college_owner(uuid);
