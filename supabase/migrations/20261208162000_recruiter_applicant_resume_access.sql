-- Recruiters may view a private resume only when the student has applied
-- to a job owned by that recruiter's company.
drop policy if exists recruiters_read_applicant_resumes on storage.objects;
create policy recruiters_read_applicant_resumes
on storage.objects
for select
to authenticated
using (
  bucket_id = 'student-resumes'
  and exists (
    select 1
    from public.students s
    where s.profile_id::text = (storage.foldername(name))[1]
      and public.recruiter_has_application_from_student(s.id)
  )
);
