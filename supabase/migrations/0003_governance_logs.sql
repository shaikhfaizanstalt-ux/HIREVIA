-- Hirevia Governance & Audit Logs Migration
-- Adds reports and platform_activities tables with strict RLS policies.

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- 1.1 Moderation Reports
CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_type text NOT NULL
    CHECK (target_type IN ('Job Posting', 'Recruiter Profile', 'Student Profile')),
  target_id uuid,
  target_name text NOT NULL,
  reported_by text NOT NULL DEFAULT '',
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'Open'
    CHECK (status IN ('Open', 'Resolved', 'Dismissed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.2 Platform Activity Audit Feed
CREATE TABLE public.platform_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor text NOT NULL,
  role text NOT NULL
    CHECK (role IN ('student', 'recruiter', 'college', 'admin')),
  action text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. INDEXES & TRIGGERS
-- ============================================================================

CREATE INDEX idx_reports_status ON public.reports(status, created_at DESC);
CREATE INDEX idx_reports_reporter_profile_id ON public.reports(reporter_profile_id);

CREATE INDEX idx_platform_activities_created_at ON public.platform_activities(created_at DESC);
CREATE INDEX idx_platform_activities_role ON public.platform_activities(role);

CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Derive reported_by and reporter_profile_id from the authenticated user's profile
CREATE OR REPLACE FUNCTION public.populate_report_actor()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    SELECT p.full_name INTO v_full_name
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.account_status = 'Active'
    LIMIT 1;

    IF v_full_name IS NULL THEN
      RAISE EXCEPTION 'Active user profile not found';
    END IF;

    NEW.reporter_profile_id := auth.uid();
    NEW.reported_by := v_full_name;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_populate_report_actor
  BEFORE INSERT ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.populate_report_actor();

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_activities ENABLE ROW LEVEL SECURITY;

-- 3.1 reports: Authenticated users can submit 'Open' reports and view their own;
-- Admins can view, resolve/dismiss, and manage all reports.
CREATE POLICY reports_select_own_or_admin
  ON public.reports FOR SELECT
  TO authenticated
  USING (reporter_profile_id = auth.uid() OR public.is_admin());

CREATE POLICY reports_insert_authenticated_open
  ON public.reports FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      reporter_profile_id = auth.uid()
      AND status = 'Open'
      AND public.current_user_role() IS NOT NULL
    )
    OR public.is_admin()
  );

CREATE POLICY reports_update_admin_only
  ON public.reports FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY reports_delete_admin_only
  ON public.reports FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 3.2 platform_activities: Admin-only direct read/write (system triggers/RPCs use SECURITY DEFINER)
CREATE POLICY platform_activities_admin_only
  ON public.platform_activities FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
