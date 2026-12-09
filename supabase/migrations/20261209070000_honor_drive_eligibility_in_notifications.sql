-- Notify only active, drive-eligible student accounts about new placement drives.
-- The eligibility flag is controlled by the student's college/admin and must
-- be honored by the notification trigger as well as the UI.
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
  join public.profiles p on p.id = s.profile_id
  where s.college_id = new.college_id
    and s.profile_id is not null
    and s.account_status = 'Active'
    and p.role = 'student'
    and p.account_status = 'Active'
    and s.eligible_for_drives is true
    and coalesce(s.cgpa, 0) >= coalesce(new.min_cgpa, 0)
    and (
      coalesce(cardinality(new.eligible_departments), 0) = 0
      or s.department = any(new.eligible_departments)
    );
  return new;
end;
$function$;

revoke all on function public.notify_new_placement_drive() from public, anon, authenticated;
