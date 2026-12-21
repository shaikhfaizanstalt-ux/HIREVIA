-- Combine assessment question SELECT permissions to avoid duplicate permissive policies.
drop policy if exists assessment_questions_admin_only on public.assessment_questions;
drop policy if exists assessment_questions_company_member_select on public.assessment_questions;

create policy assessment_questions_select_scoped
on public.assessment_questions
for select
to authenticated
using (
  is_admin()
  or exists (
    select 1
    from public.assessments a
    where a.id = assessment_questions.assessment_id
      and a.company_id is not null
      and public.is_company_member(a.company_id)
  )
);

create policy assessment_questions_admin_insert
on public.assessment_questions
for insert
to authenticated
with check (is_admin());

create policy assessment_questions_admin_update
on public.assessment_questions
for update
to authenticated
using (is_admin())
with check (is_admin());

create policy assessment_questions_admin_delete
on public.assessment_questions
for delete
to authenticated
using (is_admin());

-- Evaluate the auth UID once per statement rather than once per candidate row.
drop policy if exists assessments_select_scoped on public.assessments;
create policy assessments_select_scoped
on public.assessments
for select
to authenticated
using (
  (is_active = true and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'student' and p.account_status = 'Active'
  ))
  or is_admin()
  or (company_id is not null and public.is_company_member(company_id))
);