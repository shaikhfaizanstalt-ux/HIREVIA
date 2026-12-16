-- Store unverified onboarding data server-side so email verification can
-- complete on any browser/device. Only service_role can access this table.
create table if not exists public.firebase_pending_registrations (
  firebase_uid text primary key,
  email text not null,
  role text not null check (role in ('student', 'recruiter')),
  full_name text not null,
  organization text not null,
  extra text not null default '',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '48 hours'),
  constraint firebase_pending_registrations_uid_nonempty check (length(btrim(firebase_uid)) > 0),
  constraint firebase_pending_registrations_email_format check (email = lower(btrim(email)) and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  constraint firebase_pending_registrations_name_nonempty check (length(btrim(full_name)) > 0),
  constraint firebase_pending_registrations_org_nonempty check (length(btrim(organization)) > 0),
  constraint firebase_pending_registrations_lengths check (
    length(full_name) <= 120 and length(organization) <= 180 and length(extra) <= 180
  )
);

create index if not exists firebase_pending_registrations_expiry_idx
  on public.firebase_pending_registrations (expires_at);

alter table public.firebase_pending_registrations enable row level security;
revoke all on table public.firebase_pending_registrations from public, anon, authenticated;
grant all on table public.firebase_pending_registrations to service_role;

comment on table public.firebase_pending_registrations is
  'Short-lived server-side Firebase onboarding data; accessible only to service_role and expires after 48 hours.';
