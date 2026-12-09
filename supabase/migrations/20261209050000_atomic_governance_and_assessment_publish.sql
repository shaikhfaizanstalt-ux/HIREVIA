-- Make organization verification and assessment publishing atomic.
-- Organization verification audit events are written in the same transaction as the update.
create or replace function public.audit_organization_verification_change()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  v_actor_id uuid := auth.uid();
  v_actor_name text;
  v_entity text := case when tg_table_name = 'companies' then 'company' else 'college' end;
begin
  if new.verified is distinct from old.verified
     and public.is_admin()
     and v_actor_id is not null then
    select p.full_name into v_actor_name
    from public.profiles p
    where p.id = v_actor_id;

    insert into public.platform_activities (
      actor_profile_id, actor, role, action
    ) values (
      v_actor_id,
      coalesce(v_actor_name, 'Platform admin'),
      'admin',
      case when new.verified then 'Verified ' else 'Revoked verification for ' end
        || v_entity || ' "' || new.name || '" (record ' || new.id || ')'
    );
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_audit_company_verification on public.companies;
create trigger trg_audit_company_verification
after update of verified on public.companies
for each row execute function public.audit_organization_verification_change();

drop trigger if exists trg_audit_college_verification on public.colleges;
create trigger trg_audit_college_verification
after update of verified on public.colleges
for each row execute function public.audit_organization_verification_change();

revoke all on function public.audit_organization_verification_change() from public, anon, authenticated;

-- Publish the assessment and all questions in one transaction.
create or replace function public.publish_assessment_with_questions(p_assessment jsonb, p_questions jsonb)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  v_assessment public.assessments;
  v_questions jsonb;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only an authenticated platform administrator can publish assessments'
      using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.account_status = 'Active' and p.role = 'admin'
  ) then
    raise exception 'An active administrator account is required'
      using errcode = '42501';
  end if;

  if p_assessment is null or jsonb_typeof(p_assessment) <> 'object' then
    raise exception 'Assessment payload must be a JSON object';
  end if;

  if p_questions is null or jsonb_typeof(p_questions) <> 'array'
     or jsonb_array_length(p_questions) = 0 then
    raise exception 'At least one assessment question is required';
  end if;

  insert into public.assessments (
    title, category, difficulty, duration_minutes, description, is_active
  ) values (
    p_assessment->>'title',
    p_assessment->>'category',
    p_assessment->>'difficulty',
    (p_assessment->>'duration_minutes')::integer,
    p_assessment->>'description',
    coalesce((p_assessment->>'is_active')::boolean, false)
  )
  returning * into v_assessment;

  insert into public.assessment_questions (
    assessment_id, question, code_snippet, options, correct_index,
    explanation, topic, order_index
  )
  select
    v_assessment.id,
    q.question,
    q.code_snippet,
    q.options,
    q.correct_index,
    q.explanation,
    q.topic,
    coalesce(q.order_index, 0)
  from jsonb_to_recordset(p_questions) as q(
    question text,
    code_snippet text,
    options text[],
    correct_index integer,
    explanation text,
    topic text,
    order_index integer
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

revoke all on function public.publish_assessment_with_questions(jsonb, jsonb) from public, anon;
grant execute on function public.publish_assessment_with_questions(jsonb, jsonb) to authenticated;
