-- Enforce each approved job's minimum CGPA at the database boundary.
-- Existing applications are retained; this only blocks new ineligible submissions.
drop policy if exists applications_insert_student_only on public.applications;

create policy applications_insert_student_only
on public.applications
for insert
to authenticated
with check (
  is_student_owner(student_id)
  and exists (
    select 1
    from public.students s
    join public.jobs j on j.id = applications.job_id
    where s.id = applications.student_id
      and coalesce(s.cgpa, 0) >= coalesce(j.min_cgpa, 0)
      and j.approval_status = 'Approved'
      and j.is_active = true
      and j.deadline >= current_date
  )
);
