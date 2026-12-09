-- Keep assessment answer keys server-side. Students fetch question prompts through
-- the existing get_assessment_questions RPC and receive answer keys only after
-- completing an attempt for that assessment.
drop policy if exists assessment_questions_select_active_or_admin on public.assessment_questions;
drop policy if exists assessment_attempts_insert_student_own on public.assessment_attempts;

create or replace function public.get_assessment_attempt_review(p_assessment_id uuid)
returns table (
  id uuid,
  question text,
  code_snippet text,
  options text[],
  correct_index integer,
  explanation text,
  topic text,
  order_index integer
)
language sql
stable
security definer
set search_path = public, pg_temp
as $function$
  select
    aq.id,
    aq.question,
    aq.code_snippet,
    aq.options,
    aq.correct_index,
    aq.explanation,
    aq.topic,
    aq.order_index
  from public.assessment_questions aq
  where aq.assessment_id = p_assessment_id
    and auth.uid() is not null
    and exists (
      select 1
      from public.assessment_attempts aa
      join public.students s on s.id = aa.student_id
      where aa.assessment_id = p_assessment_id
        and s.profile_id = auth.uid()
    )
  order by aq.order_index asc, aq.created_at asc;
$function$;

revoke all on function public.get_assessment_attempt_review(uuid) from public;
grant execute on function public.get_assessment_attempt_review(uuid) to authenticated;
