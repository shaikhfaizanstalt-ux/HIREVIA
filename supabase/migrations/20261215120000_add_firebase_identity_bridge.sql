-- Additive identity bridge for Firebase Authentication.
-- This migration intentionally does not rewrite existing RLS policies or
-- auth.uid()-dependent functions. Those changes belong in a separately tested
-- cutover migration after the application and provisioning flow are ready.

create table if not exists public.firebase_identity_links (
  firebase_uid text primary key,
  profile_id uuid not null unique
    references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint firebase_identity_links_uid_nonempty
    check (length(btrim(firebase_uid)) > 0)
);

comment on table public.firebase_identity_links is
  'Server-managed mapping from verified Firebase Auth UID to the existing HIREVIA profiles UUID.';

alter table public.firebase_identity_links enable row level security;

-- No browser role can read or mutate identity mappings directly.
revoke all on table public.firebase_identity_links from anon, authenticated;
grant all on table public.firebase_identity_links to service_role;

create or replace function public.current_profile_id()
returns uuid
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  claims jsonb := auth.jwt();
  firebase_uid text;
  profile_uuid uuid;
begin
  -- Firebase ID tokens for this project must have the configured issuer.
  if claims ->> 'iss' = 'https://securetoken.google.com/hirevia-3c9a6' then
    if claims ->> 'role' is distinct from 'authenticated' then
      return null;
    end if;

    firebase_uid := claims ->> 'sub';
    if firebase_uid is null or length(firebase_uid) = 0 then
      return null;
    end if;

    select link.profile_id
      into profile_uuid
      from public.firebase_identity_links as link
     where link.firebase_uid = firebase_uid;

    return profile_uuid;
  end if;

  -- Temporary compatibility path for existing Supabase Auth sessions during
  -- the staged migration. Remove only after the Firebase cutover is complete.
  return auth.uid();
end;
$function$;

revoke all on function public.current_profile_id() from public;
grant execute on function public.current_profile_id() to authenticated, service_role;
