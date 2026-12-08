-- Generate recipient-scoped in-app notifications for real application, job-review,
-- and placement-drive events. Trigger functions are not directly callable by API users.

create or replace function public.notify_application_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_student_profile_id uuid;
  v_student_name text;
  v_company_profile_id uuid;
  v_company_name text;
  v_job_title text;
begin
  select s.profile_id, s.name, c.profile_id, c.name, j.title
    into v_student_profile_id, v_student_name, v_company_profile_id, v_company_name, v_job_title
  from public.students s
  join public.jobs j on j.id = new.job_id
  join public.companies c on c.id = j.company_id
  where s.id = new.student_id;

  if tg_op = 'INSERT' then
    if v_student_profile_id is not null then
      insert into public.notifications (recipient_profile_id, recipient_role, title, message, category)
      values (
        v_student_profile_id,
        'student',
        'Application submitted',
        'Your application for ' || coalesce(v_job_title, 'the role') || ' at ' || coalesce(v_company_name, 'the company') || ' was received.',
        'application'
      );
    end if;

    if v_company_profile_id is not null then
      insert into public.notifications (recipient_profile_id, recipient_role, title, message, category)
      values (
        v_company_profile_id,
        'recruiter',
        'New job application',
        coalesce(v_student_name, 'A student') || ' applied for ' || coalesce(v_job_title, 'your job posting') || '.',
        'application'
      );
    end if;
  elsif new.status is distinct from old.status and v_student_profile_id is not null then
    insert into public.notifications (recipient_profile_id, recipient_role, title, message, category)
    values (
      v_student_profile_id,
      'student',
      'Application status updated',
      coalesce(v_company_name, 'The recruiter') || ' updated your application for ' || coalesce(v_job_title, 'the role') || ' to ' || new.status || '.',
      'application'
    );
  end if;

  return new;
end;
$function$;

revoke all on function public.notify_application_change() from public, anon, authenticated;

drop trigger if exists trg_notify_application_change on public.applications;
create trigger trg_notify_application_change
after insert or update of status on public.applications
for each row execute function public.notify_application_change();


create or replace function public.notify_job_approval_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_company_profile_id uuid;
begin
  if new.approval_status is distinct from old.approval_status
     and new.approval_status in ('Approved', 'Rejected') then
    select c.profile_id into v_company_profile_id
    from public.companies c
    where c.id = new.company_id;

    if v_company_profile_id is not null then
      insert into public.notifications (recipient_profile_id, recipient_role, title, message, category)
      values (
        v_company_profile_id,
        'recruiter',
        'Job review completed',
        'Your posting "' || new.title || '" was ' || lower(new.approval_status) || ' by HireVia administration.',
        'admin'
      );
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function public.notify_job_approval_change() from public, anon, authenticated;

drop trigger if exists trg_notify_job_approval_change on public.jobs;
create trigger trg_notify_job_approval_change
after update of approval_status on public.jobs
for each row execute function public.notify_job_approval_change();


create or replace function public.notify_new_placement_drive()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
begin
  insert into public.notifications (recipient_profile_id, recipient_role, title, message, category)
  select
    s.profile_id,
    'student',
    'New placement drive',
    'Your college announced "' || new.title || '" for ' || new.drive_date::text || '.',
    'drive'
  from public.students s
  where s.college_id = new.college_id
    and s.profile_id is not null
    and s.account_status = 'Active'
    and coalesce(s.cgpa, 0) >= coalesce(new.min_cgpa, 0)
    and (
      coalesce(cardinality(new.eligible_departments), 0) = 0
      or s.department = any(new.eligible_departments)
    );
  return new;
end;
$function$;

revoke all on function public.notify_new_placement_drive() from public, anon, authenticated;

drop trigger if exists trg_notify_new_placement_drive on public.placement_drives;
create trigger trg_notify_new_placement_drive
after insert on public.placement_drives
for each row execute function public.notify_new_placement_drive();
