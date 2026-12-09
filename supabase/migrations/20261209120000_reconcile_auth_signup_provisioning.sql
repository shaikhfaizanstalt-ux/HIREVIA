-- Keep the live Auth signup provisioning behavior reproducible from the repository.
-- This migration runs after company_memberships is created.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $function$
DECLARE
  requested_role text;
  safe_role text;
  full_name_value text;
  organization_value text;
  extra_value text;
  matched_college_id uuid;
  matched_college_profile_id uuid;
  matched_company_id uuid;
  company_initials text;
  normalized_org text;
BEGIN
  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'student');
  safe_role := case
    when requested_role in ('student', 'recruiter', 'college') then requested_role
    else 'student'
  end;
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
      SELECT 1
      FROM public.students s
      WHERE lower(btrim(s.email)) = lower(btrim(new.email))
        AND s.profile_id IS DISTINCT FROM new.id
    ) THEN
      RAISE EXCEPTION USING
        errcode = '23505',
        message = 'A student record already uses this email address. Please contact HireVia support to resolve the existing record.';
    END IF;

    SELECT c.id INTO matched_college_id
    FROM public.colleges c
    WHERE organization_value IS NOT NULL
      AND regexp_replace(lower(btrim(c.name)), '[^a-z0-9]+', '', 'g')
        = regexp_replace(lower(organization_value), '[^a-z0-9]+', '', 'g')
    ORDER BY c.verified DESC, c.created_at ASC
    LIMIT 1;

    INSERT INTO public.students(
      profile_id, college_id, name, email, department,
      graduation_year, cgpa, eligible_for_drives, account_status
    )
    VALUES(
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

    -- Reuse only exact normalized company-name matches.
    SELECT c.id INTO matched_company_id
    FROM public.companies c
    WHERE regexp_replace(lower(btrim(c.name)), '[^a-z0-9]+', '', 'g') = normalized_org
    ORDER BY c.verified DESC, c.created_at ASC
    LIMIT 1;

    IF matched_company_id IS NULL THEN
      company_initials := upper(left(
        regexp_replace(coalesce(organization_value, 'Company'), '[^A-Za-z0-9]', '', 'g'),
        3
      ));
      INSERT INTO public.companies(
        profile_id, name, initials, industry, location, website, size,
        description, recruiter_name, recruiter_email, verified, account_status
      )
      VALUES(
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

  ELSIF safe_role = 'college' THEN
    SELECT c.id, c.profile_id
    INTO matched_college_id, matched_college_profile_id
    FROM public.colleges c
    WHERE organization_value IS NOT NULL
      AND regexp_replace(lower(btrim(c.name)), '[^a-z0-9]+', '', 'g')
        = regexp_replace(lower(organization_value), '[^a-z0-9]+', '', 'g')
    ORDER BY c.created_at ASC
    LIMIT 1;

    IF matched_college_id IS NOT NULL THEN
      IF matched_college_profile_id IS NOT NULL
         AND matched_college_profile_id <> new.id THEN
        RAISE EXCEPTION USING
          errcode = '23505',
          message = 'This institution is already linked to another college account. Please contact HireVia support.';
      END IF;

      UPDATE public.colleges
      SET profile_id = new.id,
          coordinator_name = full_name_value,
          coordinator_email = new.email,
          location = coalesce(extra_value, location),
          updated_at = now()
      WHERE id = matched_college_id;
    ELSE
      INSERT INTO public.colleges(
        profile_id, name, short_name, location, coordinator_name,
        coordinator_email, established_year, departments, verified, account_status
      )
      VALUES(
        new.id, coalesce(organization_value, 'Institution pending'),
        left(coalesce(organization_value, 'Institution'), 40),
        coalesce(extra_value, 'Location pending'), full_name_value, new.email,
        null, array[]::text[], false, 'Active'
      )
      ON CONFLICT(profile_id) DO NOTHING;
    END IF;
  END IF;

  RETURN new;
END;
$function$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
