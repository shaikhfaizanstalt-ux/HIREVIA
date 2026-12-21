-- Allow recruiter-owned company assessments while preserving platform-admin assessments.
alter table public.assessments
  add column if not exists company_id uuid references public.companies(id) on delete set null;

create index if not exists assessments_company_id_created_at_idx
  on public.assessments (company_id, created_at desc);

-- Students can see active assessments. Recruiters can see all assessments for
-- companies they belong to (including paused ones); admins retain full access.
drop policy if exists assessments_select_active_or_admin on public.assessments;
create policy assessments_select_scoped
on public.assessments
for select
to authenticated
using (
  (is_active = true and exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'student' and p.account_status = 'Active'
  ))
  or is_admin()
  or (company_id is not null and public.is_company_member(company_id))
);

drop policy if exists assessments_admin_insert on public.assessments;
create policy assessments_insert_admin_or_company_member
on public.assessments
for insert
to authenticated
with check (
  is_admin()
  or (company_id is not null and public.is_company_member(company_id))
);

drop policy if exists assessments_admin_update on public.assessments;
create policy assessments_update_admin_or_company_member
on public.assessments
for update
to authenticated
using (
  is_admin()
  or (company_id is not null and public.is_company_member(company_id))
)
with check (
  is_admin()
  or (company_id is not null and public.is_company_member(company_id))
);

drop policy if exists assessments_admin_delete on public.assessments;
create policy assessments_delete_admin_or_company_member
on public.assessments
for delete
to authenticated
using (
  is_admin()
  or (company_id is not null and public.is_company_member(company_id))
);

-- Recruiters can load/manage questions only for their own company's assessments.
-- Students continue to receive sanitized questions through the existing RPC.
drop policy if exists assessment_questions_company_member_select on public.assessment_questions;
create policy assessment_questions_company_member_select
on public.assessment_questions
for select
to authenticated
using (
  exists (
    select 1
    from public.assessments a
    where a.id = assessment_questions.assessment_id
      and a.company_id is not null
      and public.is_company_member(a.company_id)
  )
);

-- New signature: company ownership is checked in the database, never trusted
-- solely from the browser. The original two-argument admin RPC remains admin-only.
create or replace function public.publish_assessment_with_questions(
  p_assessment jsonb,
  p_questions jsonb,
  p_company_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  v_assessment public.assessments;
  v_questions jsonb;
  v_user_role text;
begin
  if auth.uid() is null then
    raise exception 'An authenticated account is required to publish assessments'
      using errcode = '42501';
  end if;

  select p.role into v_user_role
  from public.profiles p
  where p.id = auth.uid()
    and p.account_status = 'Active';

  if v_user_role is null then
    raise exception 'An active HireVia account is required'
      using errcode = '42501';
  end if;

  if v_user_role = 'admin' then
    if not public.is_admin() then
      raise exception 'Active administrator permissions are required'
        using errcode = '42501';
    end if;
  elsif v_user_role = 'recruiter' then
    if p_company_id is null or not public.is_company_member(p_company_id) then
      raise exception 'Recruiters may publish assessments only for their own active company'
        using errcode = '42501';
    end if;
  else
    raise exception 'Only recruiters and platform administrators can publish assessments'
      using errcode = '42501';
  end if;

  if p_assessment is null or jsonb_typeof(p_assessment) <> 'object' then
    raise exception 'Assessment payload must be a JSON object';
  end if;

  if nullif(trim(p_assessment->>'title'), '') is null then
    raise exception 'Assessment title is required';
  end if;

  if p_questions is null or jsonb_typeof(p_questions) <> 'array'
     or jsonb_array_length(p_questions) = 0 then
    raise exception 'At least one assessment question is required';
  end if;

  insert into public.assessments (
    company_id, title, category, difficulty, duration_minutes, description, is_active
  ) values (
    p_company_id,
    trim(p_assessment->>'title'),
    p_assessment->>'category',
    p_assessment->>'difficulty',
    (p_assessment->>'duration_minutes')::integer,
    coalesce(p_assessment->>'description', ''),
    coalesce((p_assessment->>'is_active')::boolean, false)
  )
  returning * into v_assessment;

  insert into public.assessment_questions (
    assessment_id, question, code_snippet, options, correct_index,
    explanation, topic, order_index, question_type, sample_answer
  )
  select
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
  from jsonb_to_recordset(p_questions) as q(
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

  select coalesce(jsonb_agg(to_jsonb(aq) order by aq.order_index, aq.created_at), '[]'::jsonb)
  into v_questions
  from public.assessment_questions aq
  where aq.assessment_id = v_assessment.id;

  return jsonb_build_object(
    'assessment', to_jsonb(v_assessment),
    'questions', v_questions
  );
end;
$function$;

revoke all on function public.publish_assessment_with_questions(jsonb, jsonb, uuid) from public, anon;
grant execute on function public.publish_assessment_with_questions(jsonb, jsonb, uuid) to authenticated;


-- Expose only the public company ID/name needed to label active assessments.
-- This avoids granting students access to private recruiter/company profile fields.
create or replace function public.get_assessment_company_names()
returns table (company_id uuid, company_name text)
language sql
stable
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
  select distinct c.id, c.name
  from public.assessments a
  join public.companies c on c.id = a.company_id
  where a.is_active = true
    and c.account_status = 'Active'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'student' and p.account_status = 'Active'
    )
  order by c.name;
$function$;

revoke all on function public.get_assessment_company_names() from public, anon;
grant execute on function public.get_assessment_company_names() to authenticated;
