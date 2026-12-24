CREATE OR REPLACE FUNCTION public.publish_assessment_with_questions(
  p_assessment jsonb,
  p_questions jsonb,
  p_company_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
AS $$
DECLARE
  v_assessment public.assessments;
  v_questions jsonb;
  v_user_role text;
BEGIN
  IF public.current_profile_id() IS NULL THEN
    RAISE EXCEPTION 'An authenticated account is required to publish assessments'
      USING errcode = '42501';
  END IF;

  SELECT p.role INTO v_user_role
  FROM public.profiles p
  WHERE p.id = public.current_profile_id()
    AND p.account_status = 'Active';

  IF v_user_role IS NULL THEN
    RAISE EXCEPTION 'An active HireVia account is required'
      USING errcode = '42501';
  END IF;

  IF v_user_role = 'admin' THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Active administrator permissions are required'
        USING errcode = '42501';
    END IF;
  ELSIF v_user_role = 'recruiter' THEN
    IF p_company_id IS NULL OR NOT public.is_company_member(p_company_id) THEN
      RAISE EXCEPTION 'Recruiters may publish assessments only for their own active company'
        USING errcode = '42501';
    END IF;
  ELSE
    RAISE EXCEPTION 'Only recruiters and platform administrators can publish assessments'
      USING errcode = '42501';
  END IF;

  IF p_assessment IS NULL OR jsonb_typeof(p_assessment) <> 'object' THEN
    RAISE EXCEPTION 'Assessment payload must be a JSON object';
  END IF;

  IF nullif(trim(p_assessment->>'title'), '') IS NULL THEN
    RAISE EXCEPTION 'Assessment title is required';
  END IF;

  IF p_questions IS NULL OR jsonb_typeof(p_questions) <> 'array'
     OR jsonb_array_length(p_questions) = 0 THEN
    RAISE EXCEPTION 'At least one assessment question is required';
  END IF;

  INSERT INTO public.assessments (
    company_id, title, category, difficulty, duration_minutes, description, is_active
  ) VALUES (
    p_company_id,
    trim(p_assessment->>'title'),
    p_assessment->>'category',
    p_assessment->>'difficulty',
    (p_assessment->>'duration_minutes')::integer,
    coalesce(p_assessment->>'description', ''),
    coalesce((p_assessment->>'is_active')::boolean, false)
  )
  RETURNING * INTO v_assessment;

  INSERT INTO public.assessment_questions (
    assessment_id, question, code_snippet, options, correct_index,
    explanation, topic, order_index, question_type, sample_answer
  )
  SELECT
    v_assessment.id,
    q.question,
    q.code_snippet,
    q.options,
    q.correct_index,
    coalesce(q.explanation, ''),
    coalesce(q.topic, 'General'),
    coalesce(q.order_index, 0),
    coalesce(q.question_type, 'multiple_choice'),
    q.sample_answer
  FROM jsonb_to_recordset(p_questions) AS q(
    question text,
    code_snippet text,
    options text[],
    correct_index integer,
    explanation text,
    topic text,
    order_index integer,
    question_type text,
    sample_answer text
  );

  SELECT coalesce(
    jsonb_agg(to_jsonb(aq) ORDER BY aq.order_index, aq.created_at),
    '[]'::jsonb
  )
  INTO v_questions
  FROM public.assessment_questions aq
  WHERE aq.assessment_id = v_assessment.id;

  RETURN jsonb_build_object(
    'assessment', to_jsonb(v_assessment),
    'questions', v_questions
  );
END;
$$;