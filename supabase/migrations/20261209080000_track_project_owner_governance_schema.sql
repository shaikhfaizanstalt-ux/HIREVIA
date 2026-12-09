-- Track the project-owner governance schema and its privileged admin-management RPC.
-- The singleton owner_profile_id is environment-specific and is intentionally
-- provisioned separately; never hard-code an auth/profile UUID in migrations.

create table if not exists public.project_governance (
  singleton boolean primary key default true check (singleton = true),
  owner_profile_id uuid not null references public.profiles(id) on delete restrict,
  updated_at timestamptz not null default now()
);

create index if not exists idx_project_governance_owner_profile_id
  on public.project_governance (owner_profile_id);

create table if not exists public.project_admin_assignments (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  previous_role text not null
    check (previous_role in ('student', 'recruiter', 'college')),
  assigned_at timestamptz not null default now()
);

alter table public.project_governance enable row level security;
alter table public.project_admin_assignments enable row level security;

drop policy if exists project_governance_read_authenticated
  on public.project_governance;
create policy project_governance_read_authenticated
  on public.project_governance
  for select
  to authenticated
  using (true);

-- The assignment ledger is intentionally inaccessible to browser sessions.
revoke all on table public.project_governance from public, anon, authenticated;
grant select on table public.project_governance to authenticated;
grant all on table public.project_governance to service_role;

revoke all on table public.project_admin_assignments from public, anon, authenticated;
grant all on table public.project_admin_assignments to service_role;

drop trigger if exists trg_project_governance_updated_at on public.project_governance;
create trigger trg_project_governance_updated_at
  before update on public.project_governance
  for each row execute function public.set_updated_at();

create or replace function public.is_project_owner()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
  select exists (
    select 1
    from public.project_governance
    where singleton = true
      and owner_profile_id = auth.uid()
  );
$function$;

revoke all on function public.is_project_owner() from public, anon;
grant execute on function public.is_project_owner() to authenticated;

create or replace function public.guard_profile_updates()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  owner_id uuid;
begin
  select owner_profile_id into owner_id
  from public.project_governance
  where singleton = true;

  if not public.is_admin() then
    if not public.is_project_owner() or old.id = owner_id then
      new.role := old.role;
    end if;
    new.account_status := old.account_status;
  end if;
  return new;
end;
$function$;

revoke all on function public.guard_profile_updates() from public, anon, authenticated;

create or replace function public.owner_set_platform_admin(
  target_profile_id uuid,
  make_admin boolean
)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  v_owner_id uuid;
  v_current_role text;
  v_restore_role text;
begin
  if auth.uid() is null or public.is_project_owner() is not true then
    raise exception 'Only the project owner can manage platform administrators.';
  end if;

  select g.owner_profile_id into v_owner_id
  from public.project_governance g
  where g.singleton = true;

  if target_profile_id is null or target_profile_id = v_owner_id then
    raise exception 'The Project Owner account cannot be changed.';
  end if;

  select lower(trim(p.role)) into v_current_role
  from public.profiles p
  where p.id = target_profile_id
  for update;

  if v_current_role is null then
    raise exception 'Account not found or account role is empty.';
  end if;

  if make_admin is true then
    if v_current_role = 'admin' then
      raise exception 'This account is already an administrator.';
    end if;

    if v_current_role not in ('student', 'recruiter', 'college') then
      raise exception 'This account role cannot be promoted: %', v_current_role;
    end if;

    insert into public.project_admin_assignments as existing
      (profile_id, previous_role, assigned_at)
    values (target_profile_id, v_current_role, now())
    on conflict (profile_id) do update
      set previous_role = excluded.previous_role,
          assigned_at = excluded.assigned_at;

    update public.profiles p
    set role = 'admin'
    where p.id = target_profile_id;

  elsif make_admin is false then
    if v_current_role <> 'admin' then
      raise exception 'This account is not currently an administrator (current role: %).', v_current_role;
    end if;

    select a.previous_role into v_restore_role
    from public.project_admin_assignments a
    where a.profile_id = target_profile_id
    for update;

    if v_restore_role is null or v_restore_role not in ('student', 'recruiter', 'college') then
      raise exception 'No valid original role is recorded for this administrator. No change was made.';
    end if;

    update public.profiles p
    set role = v_restore_role
    where p.id = target_profile_id;

    delete from public.project_admin_assignments a
    where a.profile_id = target_profile_id;
  else
    raise exception 'Invalid admin action.';
  end if;
end;
$function$;

revoke all on function public.owner_set_platform_admin(uuid, boolean) from public, anon;
grant execute on function public.owner_set_platform_admin(uuid, boolean) to authenticated;

-- The existing owner row is preserved by this migration. On a fresh project,
-- provision it once after the designated owner profile exists (see docs).
