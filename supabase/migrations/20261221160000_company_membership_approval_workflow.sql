-- Secure recruiter access to existing companies through owner/admin approval.
-- New companies still receive their first recruiter as owner. Existing companies
-- never grant membership merely because a registrant knows the company name.

create table if not exists public.company_join_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  requester_profile_id uuid not null references public.profiles(id) on delete cascade,
  requester_message text,
  status text not null default 'Pending'
    check (status in ('Pending', 'Approved', 'Rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint company_join_requests_message_length
    check (requester_message is null or length(requester_message) <= 500)
);

create unique index if not exists company_join_requests_one_pending_per_pair
  on public.company_join_requests(company_id, requester_profile_id)
  where status = 'Pending';

create index if not exists company_join_requests_company_status_created
  on public.company_join_requests(company_id, status, created_at desc);

create index if not exists company_join_requests_requester_created
  on public.company_join_requests(requester_profile_id, created_at desc);

alter table public.company_join_requests enable row level security;

drop policy if exists company_join_requests_select_participants on public.company_join_requests;
create policy company_join_requests_select_participants
on public.company_join_requests
for select
to authenticated
using (
  requester_profile_id = public.current_profile_id()
  or public.is_admin()
  or exists (
    select 1
    from public.company_memberships cm
    where cm.company_id = company_join_requests.company_id
      and cm.profile_id = public.current_profile_id()
      and cm.membership_role = 'owner'
  )
  or exists (
    select 1
    from public.companies c
    where c.id = company_join_requests.company_id
      and c.profile_id = public.current_profile_id()
  )
);

revoke all on public.company_join_requests from anon, authenticated;
grant select on public.company_join_requests to authenticated;

create or replace function public.request_company_join(
  p_company_id uuid,
  p_message text default null
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  v_actor_id uuid := public.current_profile_id();
  v_actor_role text;
  v_actor_status text;
  v_company_status text;
  v_request_id uuid;
begin
  if v_actor_id is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;

  select p.role, p.account_status
    into v_actor_role, v_actor_status
    from public.profiles p
   where p.id = v_actor_id;

  if v_actor_role is distinct from 'recruiter'
     or v_actor_status is distinct from 'Active' then
    raise exception using errcode = '42501', message = 'An active recruiter account is required.';
  end if;

  if p_company_id is null then
    raise exception using errcode = '22023', message = 'A company must be selected.';
  end if;
  if length(coalesce(p_message, '')) > 500 then
    raise exception using errcode = '22023', message = 'The request message is too long.';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(p_company_id::text || ':' || v_actor_id::text, 3)
  );

  select c.account_status
    into v_company_status
    from public.companies c
   where c.id = p_company_id
   for share;

  if not found or v_company_status is distinct from 'Active' then
    raise exception using errcode = 'P0002', message = 'The company was not found or is inactive.';
  end if;

  if exists (
    select 1 from public.company_memberships cm
    where cm.company_id = p_company_id and cm.profile_id = v_actor_id
  ) then
    raise exception using errcode = '23505', message = 'You are already a member of this company.';
  end if;

  select r.id into v_request_id
    from public.company_join_requests r
   where r.company_id = p_company_id
     and r.requester_profile_id = v_actor_id
     and r.status = 'Pending'
   limit 1;

  if v_request_id is not null then
    return v_request_id;
  end if;

  insert into public.company_join_requests(
    company_id, requester_profile_id, requester_message
  ) values (
    p_company_id, v_actor_id, nullif(btrim(coalesce(p_message, '')), '')
  )
  returning id into v_request_id;

  return v_request_id;
end;
$function$;

create or replace function public.review_company_join_request(
  p_request_id uuid,
  p_decision text,
  p_rejection_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  v_actor_id uuid := public.current_profile_id();
  v_actor_name text;
  v_actor_role text;
  v_actor_status text;
  v_request public.company_join_requests%rowtype;
  v_company_name text;
  v_requester_name text;
  v_requester_role text;
  v_requester_status text;
  v_is_owner boolean;
  v_action text;
begin
  if v_actor_id is null then
    raise exception using errcode = '42501', message = 'Authentication is required.';
  end if;
  if p_decision not in ('Approved', 'Rejected') then
    raise exception using errcode = '22023', message = 'Decision must be Approved or Rejected.';
  end if;
  if length(coalesce(p_rejection_reason, '')) > 500 then
    raise exception using errcode = '22023', message = 'The rejection reason is too long.';
  end if;

  select p.role, p.account_status, p.full_name
    into v_actor_role, v_actor_status, v_actor_name
    from public.profiles p
   where p.id = v_actor_id;

  if v_actor_status is distinct from 'Active'
     or (v_actor_role is distinct from 'admin' and v_actor_role is distinct from 'recruiter') then
    raise exception using errcode = '42501', message = 'An active company owner or platform administrator is required.';
  end if;

  select r.* into v_request
    from public.company_join_requests r
   where r.id = p_request_id
   for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'The company join request was not found.';
  end if;
  if v_request.status <> 'Pending' then
    raise exception using errcode = '23514', message = 'This company join request has already been reviewed.';
  end if;
  if v_request.requester_profile_id = v_actor_id then
    raise exception using errcode = '42501', message = 'You cannot review your own join request.';
  end if;

  select exists (
    select 1
      from public.company_memberships cm
     where cm.company_id = v_request.company_id
       and cm.profile_id = v_actor_id
       and cm.membership_role = 'owner'
  ) or exists (
    select 1
      from public.companies c
     where c.id = v_request.company_id
       and c.profile_id = v_actor_id
  )
  into v_is_owner;

  if v_actor_role <> 'admin' and not coalesce(v_is_owner, false) then
    raise exception using errcode = '42501', message = 'Only this company owner or an active platform administrator can review the request.';
  end if;

  select c.name into v_company_name
    from public.companies c
   where c.id = v_request.company_id
     and c.account_status = 'Active'
   for update;

  if v_company_name is null then
    raise exception using errcode = '42501', message = 'The company is inactive or unavailable.';
  end if;

  select p.full_name, p.role, p.account_status
    into v_requester_name, v_requester_role, v_requester_status
    from public.profiles p
   where p.id = v_request.requester_profile_id;

  if v_requester_role is distinct from 'recruiter'
     or v_requester_status is distinct from 'Active' then
    raise exception using errcode = '42501', message = 'The requesting recruiter account is inactive or invalid.';
  end if;

  if p_decision = 'Approved' then
    if exists (
      select 1 from public.company_memberships cm
      where cm.profile_id = v_request.requester_profile_id
    ) then
      raise exception using errcode = '23505', message = 'This recruiter already belongs to a company.';
    end if;

    insert into public.company_memberships(company_id, profile_id, membership_role)
    values (v_request.company_id, v_request.requester_profile_id, 'recruiter');
  end if;

  update public.company_join_requests
     set status = p_decision,
         reviewed_by = v_actor_id,
         reviewed_at = now()
   where id = v_request.id;

  v_action := format(
    '%s recruiter join request for "%s" from "%s" (request %s)%s',
    p_decision,
    v_company_name,
    coalesce(v_requester_name, 'Recruiter'),
    v_request.id,
    case
      when p_decision = 'Rejected' and nullif(btrim(coalesce(p_rejection_reason, '')), '') is not null
      then ': ' || btrim(p_rejection_reason)
      else ''
    end
  );

  insert into public.platform_activities(actor_profile_id, actor, role, action)
  values (v_actor_id, coalesce(v_actor_name, 'Platform reviewer'), v_actor_role, v_action);

  return jsonb_build_object(
    'request_id', v_request.id,
    'status', p_decision,
    'company_id', v_request.company_id,
    'requester_profile_id', v_request.requester_profile_id,
    'action', v_action
  );
end;
$function$;

revoke all on function public.request_company_join(uuid, text) from public, anon;
grant execute on function public.request_company_join(uuid, text) to authenticated;

revoke all on function public.review_company_join_request(uuid, text, text) from public, anon;
grant execute on function public.review_company_join_request(uuid, text, text) to authenticated;

-- Replace only the existing-company branch in Firebase provisioning. New companies
-- continue to be created with the registering recruiter as owner.
do $migration$
declare
  v_definition text;
  v_updated text;
  v_old text := $old$
    else
      insert into public.company_memberships(company_id, profile_id, membership_role)
      values (matched_company_id, new_profile_id, 'recruiter');

      update public.companies
         set recruiter_name = coalesce(nullif(recruiter_name, ''), safe_name),
             recruiter_email = coalesce(nullif(recruiter_email, ''), normalized_email),
             updated_at = now()
       where id = matched_company_id;
    end if;
$old$;
  v_new text := $new$
    else
      insert into public.company_join_requests(
        company_id, requester_profile_id, requester_message
      ) values (
        matched_company_id, new_profile_id, null
      );
    end if;
$new$;
begin
  select pg_get_functiondef(
    'public.provision_firebase_profile(text,text,text,text,text,text)'::regprocedure
  ) into v_definition;
  v_definition := replace(v_definition, E'\r\n', E'\n');
  v_old := replace(v_old, E'\r\n', E'\n');
  v_new := replace(v_new, E'\r\n', E'\n');
  v_updated := replace(v_definition, v_old, v_new);

  if v_updated = v_definition then
    raise exception 'Could not safely update provision_firebase_profile: expected existing-company branch was not found.';
  end if;

  execute v_updated;
end;
$migration$;
