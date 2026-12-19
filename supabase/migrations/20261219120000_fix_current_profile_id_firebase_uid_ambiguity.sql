-- Fix PL/pgSQL name ambiguity between the Firebase UID local variable
-- and firebase_identity_links.firebase_uid during RLS profile lookups.

create or replace function public.current_profile_id()
returns uuid
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth, pg_temp
as $function$
declare
  claims jsonb := auth.jwt();
  v_firebase_uid text;
  profile_uuid uuid;
begin
  if claims ->> 'iss' = 'https://securetoken.google.com/hirevia-3c9a6' then
    if claims ->> 'role' is distinct from 'authenticated' then
      return null;
    end if;

    v_firebase_uid := claims ->> 'sub';
    if v_firebase_uid is null or length(v_firebase_uid) = 0 then
      return null;
    end if;

    select link.profile_id
      into profile_uuid
      from public.firebase_identity_links as link
     where link.firebase_uid = v_firebase_uid;

    return profile_uuid;
  end if;

  -- Preserve the temporary compatibility path for existing Supabase sessions.
  return auth.uid();
end;
$function$;

revoke all on function public.current_profile_id() from public;
grant execute on function public.current_profile_id() to authenticated, service_role;
