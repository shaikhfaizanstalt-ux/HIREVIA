-- Correct the storage-object reference in the recruiter resume policy.
-- The folder path must come from storage.objects.name, not students.name.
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
    where s.profile_id::text = (storage.foldername(storage.objects.name))[1]
      and public.recruiter_has_application_from_student(s.id)
  )
);
