-- Private resume storage for HireVia students.
-- Every object is stored under the authenticated profile UUID folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('student-resumes', 'student-resumes', false, 5242880, array['application/pdf'])
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['application/pdf'];

drop policy if exists "Students upload their own resumes" on storage.objects;
create policy "Students upload their own resumes"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'student-resumes'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Students read their own resumes" on storage.objects;
create policy "Students read their own resumes"
on storage.objects for select to authenticated
using (
  bucket_id = 'student-resumes'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Students delete their own resumes" on storage.objects;
create policy "Students delete their own resumes"
on storage.objects for delete to authenticated
using (
  bucket_id = 'student-resumes'
  and (storage.foldername(name))[1] = auth.uid()::text
);