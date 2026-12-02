-- Hirevia Initial PostgreSQL Schema & Row Level Security (RLS)
-- Target: Supabase PostgreSQL
-- Note: Do not execute automatically without reviewing environment & auth triggers.

-- ============================================================================
-- 1. EXTENSIONS & HELPER FUNCTIONS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Automatically keep updated_at current on every UPDATE
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- 2.1 Profiles (1:1 with auth.users)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'student'
    CHECK (role IN ('student', 'recruiter', 'college', 'admin')),
  full_name text NOT NULL,
  email text NOT NULL UNIQUE,
  account_status text NOT NULL DEFAULT 'Active'
    CHECK (account_status IN ('Active', 'Suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.2 Colleges
CREATE TABLE public.colleges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  short_name text NOT NULL,
  location text NOT NULL,
  coordinator_name text NOT NULL,
  coordinator_email text NOT NULL,
  established_year integer NOT NULL
    CHECK (established_year >= 1800 AND established_year <= 2100),
  departments text[] NOT NULL DEFAULT '{}',
  verified boolean NOT NULL DEFAULT false,
  account_status text NOT NULL DEFAULT 'Active'
    CHECK (account_status IN ('Active', 'Suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.3 Companies (Recruiter Organizations)
CREATE TABLE public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  initials text NOT NULL,
  industry text NOT NULL,
  location text NOT NULL,
  website text NOT NULL,
  size text NOT NULL,
  description text NOT NULL DEFAULT '',
  recruiter_name text NOT NULL,
  recruiter_email text NOT NULL,
  verified boolean NOT NULL DEFAULT false,
  account_status text NOT NULL DEFAULT 'Active'
    CHECK (account_status IN ('Active', 'Suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.4 Students
CREATE TABLE public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  college_id uuid NOT NULL REFERENCES public.colleges(id) ON DELETE RESTRICT,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text NOT NULL DEFAULT '',
  department text NOT NULL,
  graduation_year integer NOT NULL
    CHECK (graduation_year >= 2000 AND graduation_year <= 2100),
  cgpa numeric(4, 2) NOT NULL
    CHECK (cgpa >= 0 AND cgpa <= 10),
  avatar_url text,
  headline text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  education jsonb NOT NULL DEFAULT '[]'::jsonb,
  technical_skills text[] NOT NULL DEFAULT '{}',
  soft_skills text[] NOT NULL DEFAULT '{}',
  resume_file_name text NOT NULL DEFAULT '',
  resume_updated_at timestamptz,
  placement_status text NOT NULL DEFAULT 'Preparing'
    CHECK (placement_status IN ('Preparing', 'Interviewing', 'Placed')),
  eligible_for_drives boolean NOT NULL DEFAULT true,
  account_status text NOT NULL DEFAULT 'Active'
    CHECK (account_status IN ('Active', 'Suspended')),
  skill_progress jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.5 Jobs
CREATE TABLE public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  type text NOT NULL CHECK (type IN ('Full-Time', 'Internship')),
  work_mode text NOT NULL CHECK (work_mode IN ('Remote', 'Hybrid', 'On-site')),
  location text NOT NULL,
  compensation text NOT NULL,
  required_skills text[] NOT NULL DEFAULT '{}',
  eligibility_criteria text NOT NULL,
  min_cgpa numeric(4, 2) NOT NULL DEFAULT 0
    CHECK (min_cgpa >= 0 AND min_cgpa <= 10),
  deadline date NOT NULL,
  posted_at date NOT NULL DEFAULT CURRENT_DATE,
  description text NOT NULL,
  responsibilities text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT false,
  approval_status text NOT NULL DEFAULT 'Pending'
    CHECK (approval_status IN ('Approved', 'Pending', 'Rejected')),
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.6 Applications
CREATE TABLE public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  applied_at date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'Applied'
    CHECK (
      status IN (
        'Applied',
        'Under Review',
        'Shortlisted',
        'Interview Scheduled',
        'Selected',
        'Rejected'
      )
    ),
  cover_note text NOT NULL DEFAULT '',
  interview_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT applications_job_student_unique UNIQUE (job_id, student_id)
);

-- 2.7 Assessments
CREATE TABLE public.assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL
    CHECK (category IN ('Aptitude', 'Technical MCQ', 'Programming')),
  difficulty text NOT NULL
    CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  description text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.8 Assessment Questions (correct_index & explanation protected from direct student SELECT)
CREATE TABLE public.assessment_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  question text NOT NULL,
  code_snippet text,
  options text[] NOT NULL CHECK (array_length(options, 1) >= 2),
  correct_index integer NOT NULL
    CHECK (correct_index >= 0 AND correct_index < array_length(options, 1)),
  explanation text NOT NULL,
  topic text NOT NULL,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.9 Assessment Attempts
CREATE TABLE public.assessment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  score integer NOT NULL CHECK (score >= 0),
  total_questions integer NOT NULL CHECK (total_questions > 0),
  time_taken_seconds integer NOT NULL CHECK (time_taken_seconds >= 0),
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  topic_breakdown jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT assessment_attempts_score_lte_total CHECK (score <= total_questions)
);

-- 2.10 Placement Drives
CREATE TABLE public.placement_drives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  college_id uuid NOT NULL REFERENCES public.colleges(id) ON DELETE CASCADE,
  title text NOT NULL,
  drive_date date NOT NULL,
  company_ids uuid[] NOT NULL DEFAULT '{}',
  eligible_departments text[] NOT NULL DEFAULT '{}',
  min_cgpa numeric(4, 2) NOT NULL DEFAULT 0
    CHECK (min_cgpa >= 0 AND min_cgpa <= 10),
  status text NOT NULL DEFAULT 'Upcoming'
    CHECK (status IN ('Upcoming', 'Active', 'Completed')),
  registered_student_ids uuid[] NOT NULL DEFAULT '{}',
  shortlisted_count integer NOT NULL DEFAULT 0 CHECK (shortlisted_count >= 0),
  selected_count integer NOT NULL DEFAULT 0 CHECK (selected_count >= 0),
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2.11 Notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_role text NOT NULL
    CHECK (recipient_role IN ('student', 'recruiter', 'college', 'admin')),
  title text NOT NULL,
  message text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  category text NOT NULL
    CHECK (category IN ('application', 'assessment', 'drive', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. INDEXES
-- ============================================================================

CREATE INDEX idx_profiles_role ON public.profiles(role);

CREATE INDEX idx_colleges_profile_id ON public.colleges(profile_id);
CREATE INDEX idx_colleges_verified ON public.colleges(verified);

CREATE INDEX idx_companies_profile_id ON public.companies(profile_id);
CREATE INDEX idx_companies_verified ON public.companies(verified);

CREATE INDEX idx_students_profile_id ON public.students(profile_id);
CREATE INDEX idx_students_college_id ON public.students(college_id);
CREATE INDEX idx_students_placement_status ON public.students(placement_status);

CREATE INDEX idx_jobs_company_id ON public.jobs(company_id);
CREATE INDEX idx_jobs_approval_active ON public.jobs(approval_status, is_active);
CREATE INDEX idx_jobs_deadline ON public.jobs(deadline);

CREATE INDEX idx_applications_job_id ON public.applications(job_id);
CREATE INDEX idx_applications_student_id ON public.applications(student_id);
CREATE INDEX idx_applications_status ON public.applications(status);

CREATE INDEX idx_assessment_questions_assessment_id ON public.assessment_questions(assessment_id, order_index);

CREATE INDEX idx_assessment_attempts_student_id ON public.assessment_attempts(student_id);
CREATE INDEX idx_assessment_attempts_assessment_id ON public.assessment_attempts(assessment_id);

CREATE INDEX idx_placement_drives_college_id ON public.placement_drives(college_id);
CREATE INDEX idx_placement_drives_status ON public.placement_drives(status);

CREATE INDEX idx_notifications_recipient_unread ON public.notifications(recipient_profile_id, read, created_at DESC);

-- ============================================================================
-- 4. UPDATED_AT TRIGGERS
-- ============================================================================

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_colleges_updated_at
  BEFORE UPDATE ON public.colleges
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_jobs_updated_at
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_assessments_updated_at
  BEFORE UPDATE ON public.assessments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_assessment_questions_updated_at
  BEFORE UPDATE ON public.assessment_questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_assessment_attempts_updated_at
  BEFORE UPDATE ON public.assessment_attempts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_placement_drives_updated_at
  BEFORE UPDATE ON public.placement_drives
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_notifications_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 5. SECURITY DEFINER ROLE & OWNERSHIP HELPERS (NON-RECURSIVE RLS)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = auth.uid()
    AND account_status = 'Active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND account_status = 'Active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_student_owner(p_student_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.students s
    JOIN public.profiles p ON p.id = s.profile_id
    WHERE s.id = p_student_id
      AND s.profile_id = auth.uid()
      AND s.account_status = 'Active'
      AND p.account_status = 'Active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_college_owner(p_college_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.colleges c
    JOIN public.profiles p ON p.id = c.profile_id
    WHERE c.id = p_college_id
      AND c.profile_id = auth.uid()
      AND c.account_status = 'Active'
      AND p.account_status = 'Active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_company_owner(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.companies comp
    JOIN public.profiles p ON p.id = comp.profile_id
    WHERE comp.id = p_company_id
      AND comp.profile_id = auth.uid()
      AND comp.account_status = 'Active'
      AND p.account_status = 'Active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_job_owner(p_job_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.jobs j
    JOIN public.companies comp ON comp.id = j.company_id
    JOIN public.profiles p ON p.id = comp.profile_id
    WHERE j.id = p_job_id
      AND comp.profile_id = auth.uid()
      AND comp.account_status = 'Active'
      AND p.account_status = 'Active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_student_college_owner(p_student_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.students s
    JOIN public.colleges c ON c.id = s.college_id
    JOIN public.profiles p ON p.id = c.profile_id
    WHERE s.id = p_student_id
      AND c.profile_id = auth.uid()
      AND c.account_status = 'Active'
      AND p.account_status = 'Active'
  );
$$;

CREATE OR REPLACE FUNCTION public.recruiter_has_application_from_student(p_student_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.applications app
    JOIN public.jobs j ON j.id = app.job_id
    JOIN public.companies comp ON comp.id = j.company_id
    JOIN public.profiles p ON p.id = comp.profile_id
    WHERE app.student_id = p_student_id
      AND comp.profile_id = auth.uid()
      AND comp.account_status = 'Active'
      AND p.account_status = 'Active'
  );
$$;

-- ============================================================================
-- 6. PRIVILEGE-ESCALATION GUARDS & AUTH SIGNUP TRIGGER
-- ============================================================================

-- Auto-create profile on auth.users signup; NEVER allow self-assigned 'admin'
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
  safe_role text;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data ->> 'role', 'student');
  IF requested_role IN ('student', 'recruiter', 'college') THEN
    safe_role := requested_role;
  ELSE
    safe_role := 'student';
  END IF;

  INSERT INTO public.profiles (id, role, full_name, email, account_status)
  VALUES (
    NEW.id,
    safe_role,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1)),
    NEW.email,
    'Active'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent non-admin users from changing their own role or account_status
CREATE OR REPLACE FUNCTION public.guard_profile_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.role := OLD.role;
    NEW.account_status := OLD.account_status;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_profile_updates
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_updates();

-- Prevent non-admin users from self-verifying or unsuspending colleges/companies
CREATE OR REPLACE FUNCTION public.guard_org_governance_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.verified := OLD.verified;
    NEW.account_status := OLD.account_status;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_college_governance
  BEFORE UPDATE ON public.colleges
  FOR EACH ROW EXECUTE FUNCTION public.guard_org_governance_fields();

CREATE TRIGGER trg_guard_company_governance
  BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.guard_org_governance_fields();

-- Prevent recruiters from self-approving jobs
CREATE OR REPLACE FUNCTION public.guard_job_approval_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.approval_status := 'Pending';
      NEW.is_active := false;
      NEW.rejection_reason := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      NEW.approval_status := OLD.approval_status;
      NEW.rejection_reason := OLD.rejection_reason;
      IF OLD.approval_status <> 'Approved' THEN
        NEW.is_active := false;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_job_approval
  BEFORE INSERT OR UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.guard_job_approval_fields();

-- Prevent students from modifying college- or admin-governed fields on their record
CREATE OR REPLACE FUNCTION public.guard_student_governance_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.account_status := OLD.account_status;
    IF NOT public.is_college_owner(OLD.college_id) THEN
      NEW.eligible_for_drives := OLD.eligible_for_drives;
      NEW.placement_status := OLD.placement_status;
      NEW.college_id := OLD.college_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_student_governance
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.guard_student_governance_fields();

-- Prevent recruiters from altering immutable application fields (job_id, student_id, cover_note, applied_at)
CREATE OR REPLACE FUNCTION public.guard_application_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    NEW.job_id := OLD.job_id;
    NEW.student_id := OLD.student_id;
    NEW.applied_at := OLD.applied_at;
    NEW.cover_note := OLD.cover_note;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_guard_application_updates
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.guard_application_updates();

-- ============================================================================
-- 7. SECURE ASSESSMENT RPCs (NO ANSWER-KEY EXPOSURE TO STUDENTS)
-- ============================================================================

-- Fetch assessment questions WITHOUT correct_index or explanation
CREATE OR REPLACE FUNCTION public.get_assessment_questions(p_assessment_id uuid)
RETURNS TABLE (
  id uuid,
  assessment_id uuid,
  question text,
  code_snippet text,
  options text[],
  topic text,
  order_index integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    aq.id,
    aq.assessment_id,
    aq.question,
    aq.code_snippet,
    aq.options,
    aq.topic,
    aq.order_index
  FROM public.assessment_questions aq
  JOIN public.assessments a ON a.id = aq.assessment_id
  WHERE aq.assessment_id = p_assessment_id
    AND auth.uid() IS NOT NULL
    AND (a.is_active = true OR public.is_admin())
  ORDER BY aq.order_index ASC, aq.created_at ASC;
$$;

-- Server-side assessment grading and attempt recording
CREATE OR REPLACE FUNCTION public.submit_assessment_attempt(
  p_assessment_id uuid,
  p_answers jsonb,
  p_time_taken_seconds integer
)
RETURNS public.assessment_attempts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student_id uuid;
  v_total_questions integer := 0;
  v_score integer := 0;
  v_topic_breakdown jsonb := '[]'::jsonb;
  v_attempt public.assessment_attempts;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_time_taken_seconds IS NULL OR p_time_taken_seconds < 0 THEN
    RAISE EXCEPTION 'time_taken_seconds must be non-negative';
  END IF;

  IF p_answers IS NOT NULL AND jsonb_typeof(p_answers) <> 'object' THEN
    RAISE EXCEPTION 'p_answers must be a JSON object mapping question IDs to option indices';
  END IF;

  SELECT s.id INTO v_student_id
  FROM public.students s
  JOIN public.profiles p ON p.id = s.profile_id
  WHERE s.profile_id = auth.uid()
    AND s.account_status = 'Active'
    AND p.account_status = 'Active'
  LIMIT 1;

  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Active student profile not found for current user';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.assessments a
    WHERE a.id = p_assessment_id
      AND a.is_active = true
  ) THEN
    RAISE EXCEPTION 'Assessment not found or inactive';
  END IF;

  WITH graded AS (
    SELECT
      aq.id,
      aq.topic,
      aq.correct_index,
      CASE
        WHEN (p_answers ->> aq.id::text) ~ '^-?\d+$'
          AND (p_answers ->> aq.id::text)::integer = aq.correct_index
        THEN 1
        ELSE 0
      END AS is_correct
    FROM public.assessment_questions aq
    WHERE aq.assessment_id = p_assessment_id
  ),
  by_topic AS (
    SELECT
      topic,
      SUM(is_correct)::integer AS correct,
      COUNT(*)::integer AS total
    FROM graded
    GROUP BY topic
    ORDER BY topic
  )
  SELECT
    (SELECT COUNT(*)::integer FROM graded),
    (SELECT COALESCE(SUM(is_correct), 0)::integer FROM graded),
    COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'topic', topic,
            'correct', correct,
            'total', total
          )
        )
        FROM by_topic
      ),
      '[]'::jsonb
    )
  INTO v_total_questions, v_score, v_topic_breakdown;

  IF v_total_questions = 0 THEN
    RAISE EXCEPTION 'Assessment has no questions';
  END IF;

  INSERT INTO public.assessment_attempts (
    assessment_id,
    student_id,
    score,
    total_questions,
    time_taken_seconds,
    answers,
    topic_breakdown
  )
  VALUES (
    p_assessment_id,
    v_student_id,
    v_score,
    v_total_questions,
    p_time_taken_seconds,
    COALESCE(p_answers, '{}'::jsonb),
    v_topic_breakdown
  )
  RETURNING * INTO v_attempt;

  RETURN v_attempt;
END;
$$;

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placement_drives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- 8.1 profiles
CREATE POLICY profiles_select_own_or_admin
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY profiles_insert_self_non_admin
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    id = auth.uid()
    AND role IN ('student', 'recruiter', 'college')
    AND account_status = 'Active'
  );

CREATE POLICY profiles_update_own_or_admin
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((id = auth.uid() AND account_status = 'Active') OR public.is_admin())
  WITH CHECK ((id = auth.uid() AND account_status = 'Active') OR public.is_admin());

CREATE POLICY profiles_delete_admin_only
  ON public.profiles FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8.2 colleges
CREATE POLICY colleges_select_authenticated
  ON public.colleges FOR SELECT
  TO authenticated
  USING (
    (verified = true AND account_status = 'Active')
    OR profile_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY colleges_insert_owner_or_admin
  ON public.colleges FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      profile_id = auth.uid()
      AND public.current_user_role() = 'college'
      AND verified = false
      AND account_status = 'Active'
    )
    OR public.is_admin()
  );

CREATE POLICY colleges_update_owner_or_admin
  ON public.colleges FOR UPDATE
  TO authenticated
  USING (public.is_college_owner(id) OR public.is_admin())
  WITH CHECK (public.is_college_owner(id) OR public.is_admin());

CREATE POLICY colleges_delete_admin_only
  ON public.colleges FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8.3 companies
CREATE POLICY companies_select_authenticated
  ON public.companies FOR SELECT
  TO authenticated
  USING (
    (verified = true AND account_status = 'Active')
    OR profile_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY companies_insert_owner_or_admin
  ON public.companies FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      profile_id = auth.uid()
      AND public.current_user_role() = 'recruiter'
      AND verified = false
      AND account_status = 'Active'
    )
    OR public.is_admin()
  );

CREATE POLICY companies_update_owner_or_admin
  ON public.companies FOR UPDATE
  TO authenticated
  USING (public.is_company_owner(id) OR public.is_admin())
  WITH CHECK (public.is_company_owner(id) OR public.is_admin());

CREATE POLICY companies_delete_admin_only
  ON public.companies FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8.4 students (uses non-recursive SECURITY DEFINER helpers)
CREATE POLICY students_select_scoped
  ON public.students FOR SELECT
  TO authenticated
  USING (
    profile_id = auth.uid()
    OR public.is_college_owner(college_id)
    OR public.recruiter_has_application_from_student(id)
    OR public.is_admin()
  );

CREATE POLICY students_insert_self_or_admin
  ON public.students FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      profile_id = auth.uid()
      AND public.current_user_role() = 'student'
      AND account_status = 'Active'
    )
    OR public.is_admin()
  );

CREATE POLICY students_update_scoped
  ON public.students FOR UPDATE
  TO authenticated
  USING (
    public.is_student_owner(id)
    OR public.is_college_owner(college_id)
    OR public.is_admin()
  )
  WITH CHECK (
    public.is_student_owner(id)
    OR public.is_college_owner(college_id)
    OR public.is_admin()
  );

CREATE POLICY students_delete_admin_only
  ON public.students FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8.5 jobs
CREATE POLICY jobs_select_scoped
  ON public.jobs FOR SELECT
  TO authenticated
  USING (
    (approval_status = 'Approved' AND is_active = true)
    OR public.is_company_owner(company_id)
    OR public.is_admin()
  );

CREATE POLICY jobs_insert_recruiter_or_admin
  ON public.jobs FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_company_owner(company_id)
    OR public.is_admin()
  );

CREATE POLICY jobs_update_recruiter_or_admin
  ON public.jobs FOR UPDATE
  TO authenticated
  USING (public.is_company_owner(company_id) OR public.is_admin())
  WITH CHECK (public.is_company_owner(company_id) OR public.is_admin());

CREATE POLICY jobs_delete_recruiter_or_admin
  ON public.jobs FOR DELETE
  TO authenticated
  USING (public.is_company_owner(company_id) OR public.is_admin());

-- 8.6 applications (uses non-recursive SECURITY DEFINER helpers)
CREATE POLICY applications_select_scoped
  ON public.applications FOR SELECT
  TO authenticated
  USING (
    public.is_student_owner(student_id)
    OR public.is_job_owner(job_id)
    OR public.is_student_college_owner(student_id)
    OR public.is_admin()
  );

CREATE POLICY applications_insert_student_only
  ON public.applications FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_student_owner(student_id)
    AND EXISTS (
      SELECT 1
      FROM public.jobs j
      WHERE j.id = applications.job_id
        AND j.approval_status = 'Approved'
        AND j.is_active = true
        AND j.deadline >= CURRENT_DATE
    )
  );

CREATE POLICY applications_update_recruiter_or_admin
  ON public.applications FOR UPDATE
  TO authenticated
  USING (public.is_job_owner(job_id) OR public.is_admin())
  WITH CHECK (public.is_job_owner(job_id) OR public.is_admin());

CREATE POLICY applications_delete_student_or_admin
  ON public.applications FOR DELETE
  TO authenticated
  USING (public.is_student_owner(student_id) OR public.is_admin());

-- 8.7 assessments & assessment_questions
CREATE POLICY assessments_select_active_or_admin
  ON public.assessments FOR SELECT
  TO authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY assessments_admin_write
  ON public.assessments FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Direct SELECT on assessment_questions is restricted to Admins only.
-- Students fetch questions without correct_index/explanation via get_assessment_questions().
CREATE POLICY assessment_questions_admin_only
  ON public.assessment_questions FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 8.8 assessment_attempts (Students insert via submit_assessment_attempt() RPC)
CREATE POLICY assessment_attempts_select_scoped
  ON public.assessment_attempts FOR SELECT
  TO authenticated
  USING (
    public.is_student_owner(student_id)
    OR public.is_student_college_owner(student_id)
    OR public.is_admin()
  );

CREATE POLICY assessment_attempts_admin_write
  ON public.assessment_attempts FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 8.9 placement_drives
CREATE POLICY placement_drives_select_scoped
  ON public.placement_drives FOR SELECT
  TO authenticated
  USING (
    public.is_college_owner(college_id)
    OR EXISTS (
      SELECT 1
      FROM public.students s
      WHERE s.college_id = placement_drives.college_id
        AND s.profile_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.companies comp
      WHERE comp.profile_id = auth.uid()
        AND comp.id = ANY(placement_drives.company_ids)
    )
    OR public.is_admin()
  );

CREATE POLICY placement_drives_insert_college_or_admin
  ON public.placement_drives FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_college_owner(college_id)
    OR public.is_admin()
  );

CREATE POLICY placement_drives_update_college_or_admin
  ON public.placement_drives FOR UPDATE
  TO authenticated
  USING (public.is_college_owner(college_id) OR public.is_admin())
  WITH CHECK (public.is_college_owner(college_id) OR public.is_admin());

CREATE POLICY placement_drives_delete_college_or_admin
  ON public.placement_drives FOR DELETE
  TO authenticated
  USING (public.is_college_owner(college_id) OR public.is_admin());

-- 8.10 notifications
CREATE POLICY notifications_select_recipient_or_admin
  ON public.notifications FOR SELECT
  TO authenticated
  USING (recipient_profile_id = auth.uid() OR public.is_admin());

CREATE POLICY notifications_update_recipient_or_admin
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (recipient_profile_id = auth.uid() OR public.is_admin())
  WITH CHECK (recipient_profile_id = auth.uid() OR public.is_admin());

CREATE POLICY notifications_insert_admin_only
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY notifications_delete_admin_only
  ON public.notifications FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ============================================================================
-- 9. EXPLICIT GRANTS & FUNCTION PERMISSIONS
-- ============================================================================

GRANT USAGE ON SCHEMA public TO authenticated;

REVOKE ALL ON FUNCTION public.get_assessment_questions(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_assessment_questions(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.submit_assessment_attempt(uuid, jsonb, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_assessment_attempt(uuid, jsonb, integer) TO authenticated;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.is_student_owner(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_student_owner(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.is_college_owner(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_college_owner(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.is_company_owner(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_company_owner(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.is_job_owner(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_job_owner(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.is_student_college_owner(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_student_college_owner(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.recruiter_has_application_from_student(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.recruiter_has_application_from_student(uuid) TO authenticated;
