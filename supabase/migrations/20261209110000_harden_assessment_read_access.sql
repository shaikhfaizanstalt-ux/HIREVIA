-- Restrict assessment question and answer-review RPCs to active platform accounts.
-- Suspended profiles must not retain access through an already-open Auth session.

CREATE OR REPLACE FUNCTION public.get_assessment_questions(p_assessment_id uuid)
RETURNS TABLE(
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
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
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
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.profiles p
        JOIN public.students s ON s.profile_id = p.id
        WHERE p.id = auth.uid()
          AND p.role = 'student'
          AND p.account_status = 'Active'
          AND s.account_status = 'Active'
      )
    )
    AND (a.is_active = true OR public.is_admin())
  ORDER BY aq.order_index ASC, aq.created_at ASC;
$function$;

CREATE OR REPLACE FUNCTION public.get_assessment_attempt_review(p_assessment_id uuid)
RETURNS TABLE(
  id uuid,
  question text,
  code_snippet text,
  options text[],
  correct_index integer,
  explanation text,
  topic text,
  order_index integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
  SELECT
    aq.id,
    aq.question,
    aq.code_snippet,
    aq.options,
    aq.correct_index,
    aq.explanation,
    aq.topic,
    aq.order_index
  FROM public.assessment_questions aq
  WHERE aq.assessment_id = p_assessment_id
    AND auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      JOIN public.students s ON s.profile_id = p.id
      JOIN public.assessment_attempts aa ON aa.student_id = s.id
      WHERE p.id = auth.uid()
        AND p.role = 'student'
        AND p.account_status = 'Active'
        AND s.account_status = 'Active'
        AND aa.assessment_id = p_assessment_id
    )
  ORDER BY aq.order_index ASC, aq.created_at ASC;
$function$;

REVOKE ALL ON FUNCTION public.get_assessment_questions(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_assessment_questions(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.get_assessment_attempt_review(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_assessment_attempt_review(uuid) TO authenticated;
