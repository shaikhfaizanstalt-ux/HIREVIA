-- Record job approval decisions in the same transaction as the status change.
-- This prevents a successful decision from being committed without its audit event.
create or replace function public.audit_job_approval_change()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  v_actor_id uuid := auth.uid();
  v_actor_name text;
begin
  if new.approval_status is distinct from old.approval_status
     and new.approval_status in ('Approved', 'Rejected')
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
      new.approval_status || ' job "' || new.title || '" (job ' || new.id || ')'
    );
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_audit_job_approval_change on public.jobs;
create trigger trg_audit_job_approval_change
after update of approval_status on public.jobs
for each row execute function public.audit_job_approval_change();

revoke all on function public.audit_job_approval_change() from public, anon, authenticated;
