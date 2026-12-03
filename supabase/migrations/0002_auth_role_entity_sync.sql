-- Keep auth profiles and role-specific organization records in sync.
-- Safe to run after 0001_initial_schema.sql.

ALTER TABLE public.students
  ALTER COLUMN college_id DROP NOT NULL,
  ALTER COLUMN graduation_year DROP NOT NULL,
  ALTER COLUMN cgpa DROP NOT NULL;

ALTER TABLE public.colleges
  ALTER COLUMN coordinator_name DROP NOT NULL,
  ALTER COLUMN coordinator_email DROP NOT NULL,
  ALTER COLUMN established_year DROP NOT NULL;

DROP POLICY IF EXISTS colleges_public_directory_select ON public.colleges;
CREATE POLICY colleges_public_directory_select
  ON public.colleges FOR SELECT
  TO anon, authenticated
  USING (profile_id IS NULL AND verified = false AND account_status = 'Active');

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  requested_role text;
  safe_role text;
  full_name_value text;
  organization_value text;
  extra_value text;
  matched_college_id uuid;
  matched_college_profile_id uuid;
  company_initials text;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data ->> 'role', 'student');
  safe_role := CASE
    WHEN requested_role IN ('student', 'recruiter', 'college') THEN requested_role
    ELSE 'student'
  END;
  full_name_value := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    split_part(COALESCE(NEW.email, ''), '@', 1),
    'Hirevia User'
  );
  organization_value := NULLIF(btrim(NEW.raw_user_meta_data ->> 'organization'), '');
  extra_value := NULLIF(btrim(NEW.raw_user_meta_data ->> 'additional_info'), '');

  INSERT INTO public.profiles (id, role, full_name, email, account_status)
  VALUES (NEW.id, safe_role, full_name_value, NEW.email, 'Active')
  ON CONFLICT (id) DO NOTHING;

  IF safe_role = 'student' THEN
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
      NEW.id, matched_college_id, full_name_value, NEW.email,
      COALESCE(extra_value, 'Not provided'),
      NULL, NULL, false, 'Active'
    )
    ON CONFLICT (profile_id) DO NOTHING;

  ELSIF safe_role = 'recruiter' THEN
    SELECT COALESCE(string_agg(left(word, 1), '' ORDER BY ord), 'CO')
      INTO company_initials
    FROM unnest(regexp_split_to_array(COALESCE(organization_value, 'Company'), '\\s+'))
      WITH ORDINALITY AS words(word, ord)
    WHERE word <> '' AND ord <= 3;

    INSERT INTO public.companies (
      profile_id, name, initials, industry, location, website, size,
      description, recruiter_name, recruiter_email, verified, account_status
    )
    VALUES (
      NEW.id,
      COALESCE(organization_value, 'Organization pending'),
      upper(COALESCE(NULLIF(company_initials, ''), 'CO')),
      COALESCE(extra_value, 'Not provided'),
      'Not provided',
      '',
      'Not provided',
      '',
      full_name_value,
      NEW.email,
      false,
      'Active'
    )
    ON CONFLICT (profile_id) DO NOTHING;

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
      IF matched_college_profile_id IS NULL OR matched_college_profile_id = NEW.id THEN
        UPDATE public.colleges
        SET profile_id = NEW.id,
            coordinator_name = full_name_value,
            coordinator_email = NEW.email,
            location = COALESCE(extra_value, location),
            updated_at = now()
        WHERE id = matched_college_id;
      END IF;
    ELSE
      INSERT INTO public.colleges (
        profile_id, name, short_name, location,
        coordinator_name, coordinator_email, established_year,
        departments, verified, account_status
      )
      VALUES (
        NEW.id,
        COALESCE(organization_value, 'Institution pending'),
        left(COALESCE(organization_value, 'Institution'), 40),
        COALESCE(extra_value, 'Location pending'),
        full_name_value,
        NEW.email,
        NULL,
        ARRAY[]::text[],
        false,
        'Active'
      )
      ON CONFLICT (profile_id) DO NOTHING;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Backfill role-specific rows for accounts created before this migration.
INSERT INTO public.students (
  profile_id, college_id, name, email, department,
  graduation_year, cgpa, eligible_for_drives, account_status
)
SELECT
  p.id,
  c.id,
  p.full_name,
  p.email,
  COALESCE(NULLIF(btrim(u.raw_user_meta_data ->> 'additional_info'), ''), 'Not provided'),
  NULL,
  NULL,
  false,
  'Active'
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
LEFT JOIN LATERAL (
  SELECT c0.id
  FROM public.colleges c0
  WHERE regexp_replace(lower(btrim(c0.name)), '[^a-z0-9]+', '', 'g')
      = regexp_replace(lower(COALESCE(u.raw_user_meta_data ->> 'organization', '')), '[^a-z0-9]+', '', 'g')
  ORDER BY c0.verified DESC, c0.created_at ASC
  LIMIT 1
) c ON true
WHERE p.role = 'student'
ON CONFLICT (profile_id) DO NOTHING;

INSERT INTO public.companies (
  profile_id, name, initials, industry, location, website, size,
  description, recruiter_name, recruiter_email, verified, account_status
)
SELECT
  p.id,
  COALESCE(NULLIF(btrim(u.raw_user_meta_data ->> 'organization'), ''), 'Organization pending'),
  'CO',
  COALESCE(NULLIF(btrim(u.raw_user_meta_data ->> 'additional_info'), ''), 'Not provided'),
  'Not provided',
  '',
  'Not provided',
  '',
  p.full_name,
  p.email,
  false,
  'Active'
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
WHERE p.role = 'recruiter'
ON CONFLICT (profile_id) DO NOTHING;

DO $backfill_colleges$
DECLARE
  r record;
  existing_college_id uuid;
  existing_profile_id uuid;
BEGIN
  FOR r IN
    SELECT p.id, p.full_name, p.email,
           u.raw_user_meta_data ->> 'organization' AS organization,
           u.raw_user_meta_data ->> 'additional_info' AS additional_info
    FROM public.profiles p
    JOIN auth.users u ON u.id = p.id
    WHERE p.role = 'college'
  LOOP
    SELECT c.id, c.profile_id
      INTO existing_college_id, existing_profile_id
    FROM public.colleges c
    WHERE regexp_replace(lower(btrim(c.name)), '[^a-z0-9]+', '', 'g')
        = regexp_replace(lower(COALESCE(r.organization, '')), '[^a-z0-9]+', '', 'g')
    ORDER BY c.created_at ASC
    LIMIT 1;

    IF existing_college_id IS NOT NULL THEN
      IF existing_profile_id IS NULL OR existing_profile_id = r.id THEN
        UPDATE public.colleges
        SET profile_id = r.id,
            coordinator_name = r.full_name,
            coordinator_email = r.email,
            location = COALESCE(NULLIF(btrim(r.additional_info), ''), location),
            updated_at = now()
        WHERE id = existing_college_id;
      END IF;
    ELSE
      INSERT INTO public.colleges (
        profile_id, name, short_name, location,
        coordinator_name, coordinator_email, established_year,
        departments, verified, account_status
      )
      VALUES (
        r.id,
        COALESCE(NULLIF(btrim(r.organization), ''), 'Institution pending'),
        left(COALESCE(NULLIF(btrim(r.organization), ''), 'Institution'), 40),
        COALESCE(NULLIF(btrim(r.additional_info), ''), 'Location pending'),
        r.full_name,
        r.email,
        NULL,
        ARRAY[]::text[],
        false,
        'Active'
      )
      ON CONFLICT (profile_id) DO NOTHING;
    END IF;
  END LOOP;
END;
$backfill_colleges$;
