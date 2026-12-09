-- Allow students to read questions belonging to active practice assessments
-- and submit attempts only for their own student record.
drop policy if exists assessment_questions_select_active_or_admin on public.assessment_questions;
create policy assessment_questions_select_active_or_admin
on public.assessment_questions
for select
to authenticated
using (
  is_admin()
  or exists (
    select 1
    from public.assessments a
    where a.id = assessment_questions.assessment_id
      and a.is_active = true
  )
);

drop policy if exists assessment_attempts_insert_student_own on public.assessment_attempts;
create policy assessment_attempts_insert_student_own
on public.assessment_attempts
for insert
to authenticated
with check (
  is_student_owner(student_id)
  and exists (
    select 1
    from public.assessments a
    where a.id = assessment_attempts.assessment_id
      and a.is_active = true
  )
);
