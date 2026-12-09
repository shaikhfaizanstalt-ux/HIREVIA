-- Track the recruiter-to-company membership table in migrations so a clean
-- environment has the same schema as the connected project.
create table if not exists public.company_memberships (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  membership_role text not null default 'recruiter'
    check (membership_role in ('owner', 'recruiter')),
  created_at timestamptz not null default now(),
  constraint company_memberships_company_id_profile_id_key
    unique (company_id, profile_id),
  constraint company_memberships_profile_id_key
    unique (profile_id)
);

create unique index if not exists company_memberships_company_id_profile_id_key
  on public.company_memberships (company_id, profile_id);
create unique index if not exists company_memberships_profile_id_key
  on public.company_memberships (profile_id);

alter table public.company_memberships enable row level security;

drop policy if exists company_memberships_select_self_or_admin
  on public.company_memberships;
create policy company_memberships_select_self_or_admin
  on public.company_memberships
  for select
  to authenticated
  using (profile_id = (select auth.uid()) or public.is_admin());

-- Memberships are read-only from client sessions. Provisioning is handled by
-- trusted administrative/server-side workflows, not arbitrary browser writes.
revoke all on table public.company_memberships from public, anon, authenticated;
grant select on table public.company_memberships to authenticated;
grant all on table public.company_memberships to service_role;

-- Backfill the canonical company owner as a membership for existing recruiters.
insert into public.company_memberships (company_id, profile_id, membership_role)
select c.id, c.profile_id, 'owner'
from public.companies c
where c.profile_id is not null
on conflict (profile_id) do nothing;
