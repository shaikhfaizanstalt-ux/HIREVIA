-- Company-owned interview preparation content published directly by authorized company recruiters.
-- Existing interview_questions and student tracking tables remain untouched.

create table if not exists public.interview_prep_assessments (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 120),
  category text not null check (category in ('Technical', 'Programming', 'Aptitude & Reasoning', 'HR')),
  description text not null default '',
  status text not null default 'approved'
    check (status in ('approved', 'rejected')),
  created_by uuid not null references public.profiles(id) on delete restrict,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists interview_prep_assessments_company_status_idx
  on public.interview_prep_assessments(company_id, status, category, created_at desc);

create table if not exists public.interview_prep_questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.interview_prep_assessments(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 160),
  question text not null check (char_length(btrim(question)) between 5 and 5000),
  answer text not null check (char_length(btrim(answer)) between 2 and 10000),
  explanation text not null default '',
  difficulty text not null check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now()
);

create index if not exists interview_prep_questions_assessment_order_idx
  on public.interview_prep_questions(assessment_id, sort_order, created_at);

create table if not exists public.student_interview_prep_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  question_id uuid not null references public.interview_prep_questions(id) on delete cascade,
  reviewed_at timestamptz not null default now(),
  unique(student_id, question_id)
);

create table if not exists public.student_interview_prep_bookmarks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  question_id uuid not null references public.interview_prep_questions(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(student_id, question_id)
);

alter table public.interview_prep_assessments enable row level security;
alter table public.interview_prep_questions enable row level security;
alter table public.student_interview_prep_progress enable row level security;
alter table public.student_interview_prep_bookmarks enable row level security;

drop policy if exists interview_prep_assessments_read_scoped on public.interview_prep_assessments;
create policy interview_prep_assessments_read_scoped
on public.interview_prep_assessments for select to authenticated
using (
  public.is_admin()
  or public.is_company_member(company_id)
  or (
    status = 'approved'
    and exists (
      select 1 from public.companies c
      where c.id = company_id and c.verified = true and c.account_status = 'Active'
    )
  )
);

drop policy if exists interview_prep_assessments_recruiter_insert on public.interview_prep_assessments;
create policy interview_prep_assessments_recruiter_insert
on public.interview_prep_assessments for insert to authenticated
with check (
  status = 'approved'
  and created_by = (select public.current_profile_id())
  and public.is_company_member(company_id)
);

drop policy if exists interview_prep_assessments_recruiter_update on public.interview_prep_assessments;
create policy interview_prep_assessments_recruiter_update
on public.interview_prep_assessments for update to authenticated
using (public.is_company_member(company_id) and created_by = (select public.current_profile_id()) and status = 'approved')
with check (
  public.is_company_member(company_id)
  and status = 'approved'
  and created_by = (select public.current_profile_id())
  and reviewed_by is null
);

drop policy if exists interview_prep_assessments_recruiter_delete on public.interview_prep_assessments;
create policy interview_prep_assessments_recruiter_delete
on public.interview_prep_assessments for delete to authenticated
using (public.is_company_member(company_id) and created_by = (select public.current_profile_id()) and status = 'approved');

drop policy if exists interview_prep_assessments_admin_update on public.interview_prep_assessments;
create policy interview_prep_assessments_admin_update
on public.interview_prep_assessments for update to authenticated
using (public.is_admin()) with check (public.is_admin());

drop policy if exists interview_prep_questions_read_scoped on public.interview_prep_questions;
create policy interview_prep_questions_read_scoped
on public.interview_prep_questions for select to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.interview_prep_assessments a
    where a.id = assessment_id
      and (
        public.is_company_member(a.company_id)
        or (
          a.status = 'approved'
          and exists (
            select 1 from public.companies c
            where c.id = a.company_id and c.verified = true and c.account_status = 'Active'
          )
        )
      )
  )
);

drop policy if exists interview_prep_questions_recruiter_insert on public.interview_prep_questions;
create policy interview_prep_questions_recruiter_insert
on public.interview_prep_questions for insert to authenticated
with check (
  exists (
    select 1 from public.interview_prep_assessments a
    where a.id = assessment_id and a.status = 'approved'
      and public.is_company_member(a.company_id)
      and a.created_by = (select public.current_profile_id())
  )
);

drop policy if exists interview_prep_questions_recruiter_update on public.interview_prep_questions;
create policy interview_prep_questions_recruiter_update
on public.interview_prep_questions for update to authenticated
using (
  exists (
    select 1 from public.interview_prep_assessments a
    where a.id = assessment_id and a.status = 'approved'
      and public.is_company_member(a.company_id)
      and a.created_by = (select public.current_profile_id())
  )
)
with check (
  exists (
    select 1 from public.interview_prep_assessments a
    where a.id = assessment_id and a.status = 'approved'
      and public.is_company_member(a.company_id)
      and a.created_by = (select public.current_profile_id())
  )
);

drop policy if exists interview_prep_questions_recruiter_delete on public.interview_prep_questions;
create policy interview_prep_questions_recruiter_delete
on public.interview_prep_questions for delete to authenticated
using (
  exists (
    select 1 from public.interview_prep_assessments a
    where a.id = assessment_id and a.status = 'approved'
      and public.is_company_member(a.company_id)
      and a.created_by = (select public.current_profile_id())
  )
);

drop policy if exists interview_prep_questions_admin_all on public.interview_prep_questions;
create policy interview_prep_questions_admin_all
on public.interview_prep_questions for all to authenticated
using (public.is_admin()) with check (public.is_admin());

drop policy if exists student_interview_prep_progress_select_own on public.student_interview_prep_progress;
create policy student_interview_prep_progress_select_own
on public.student_interview_prep_progress for select to authenticated
using (public.is_student_owner(student_id) or public.is_admin());

drop policy if exists student_interview_prep_progress_insert_own on public.student_interview_prep_progress;
create policy student_interview_prep_progress_insert_own
on public.student_interview_prep_progress for insert to authenticated
with check (
  public.is_student_owner(student_id)
  and exists (
    select 1
    from public.interview_prep_questions q
    join public.interview_prep_assessments a on a.id = q.assessment_id
    join public.companies c on c.id = a.company_id
    where q.id = question_id and a.status = 'approved'
      and c.verified = true and c.account_status = 'Active'
  )
);

drop policy if exists student_interview_prep_progress_delete_own on public.student_interview_prep_progress;
create policy student_interview_prep_progress_delete_own
on public.student_interview_prep_progress for delete to authenticated
using (public.is_student_owner(student_id));

drop policy if exists student_interview_prep_bookmarks_select_own on public.student_interview_prep_bookmarks;
create policy student_interview_prep_bookmarks_select_own
on public.student_interview_prep_bookmarks for select to authenticated
using (public.is_student_owner(student_id) or public.is_admin());

drop policy if exists student_interview_prep_bookmarks_insert_own on public.student_interview_prep_bookmarks;
create policy student_interview_prep_bookmarks_insert_own
on public.student_interview_prep_bookmarks for insert to authenticated
with check (
  public.is_student_owner(student_id)
  and exists (
    select 1
    from public.interview_prep_questions q
    join public.interview_prep_assessments a on a.id = q.assessment_id
    join public.companies c on c.id = a.company_id
    where q.id = question_id and a.status = 'approved'
      and c.verified = true and c.account_status = 'Active'
  )
);

drop policy if exists student_interview_prep_bookmarks_delete_own on public.student_interview_prep_bookmarks;
create policy student_interview_prep_bookmarks_delete_own
on public.student_interview_prep_bookmarks for delete to authenticated
using (public.is_student_owner(student_id));

grant select, insert, update, delete on public.interview_prep_assessments to authenticated;
grant select, insert, update, delete on public.interview_prep_questions to authenticated;
grant select, insert, delete on public.student_interview_prep_progress to authenticated;
grant select, insert, delete on public.student_interview_prep_bookmarks to authenticated;


-- Create the assessment and all of its questions in one transaction. This is
-- SECURITY INVOKER so the same company-membership RLS policies remain enforced.
create or replace function public.submit_company_interview_prep(
  p_company_id uuid,
  p_title text,
  p_category text,
  p_description text,
  p_questions jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_assessment_id uuid;
begin
  if public.current_profile_id() is null or not public.is_company_member(p_company_id) then
    raise exception 'You are not authorized to submit interview preparation for this company.';
  end if;
  if p_questions is null or jsonb_typeof(p_questions) <> 'array'
     or jsonb_array_length(p_questions) < 1 or jsonb_array_length(p_questions) > 50 then
    raise exception 'Add between 1 and 50 questions.';
  end if;

  insert into public.interview_prep_assessments
    (company_id, title, category, description, status, created_by)
  values
    (p_company_id, btrim(p_title), p_category, coalesce(btrim(p_description), ''),
     'approved', public.current_profile_id())
  returning id into v_assessment_id;

  insert into public.interview_prep_questions
    (assessment_id, title, question, answer, explanation, difficulty, sort_order)
  select
    v_assessment_id, btrim(q.title), btrim(q.question), btrim(q.answer),
    coalesce(btrim(q.explanation), ''), q.difficulty, q.sort_order
  from jsonb_to_recordset(p_questions) as q(
    title text, question text, answer text, explanation text,
    difficulty text, sort_order integer
  );

  return v_assessment_id;
end;
$$;

revoke all on function public.submit_company_interview_prep(uuid, text, text, text, jsonb) from public, anon;
grant execute on function public.submit_company_interview_prep(uuid, text, text, text, jsonb) to authenticated;

comment on table public.interview_prep_assessments is
  'Company-owned interview preparation assessments. Authorized company recruiters publish directly for student visibility.';
