-- Secure Firebase-only new-account provisioning.
-- Called exclusively by the Firebase-verifying Supabase Edge Function using service_role.

create or replace function public.provision_firebase_profile(
  p_firebase_uid text,
  p_email text,
  p_role text,
  p_full_name text,
  p_organization text,
  p_extra text
)
returns table(profile_id uuid, profile_role text)
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $function$
declare
  normalized_email text;
  normalized_org text;
  safe_name text;
  safe_org text;
  safe_extra text;
  new_profile_id uuid;
  matched_college_id uuid;
  matched_company_id uuid;
  company_initials text;
  existing_link public.firebase_identity_links%rowtype;
  existing_email text;
  existing_status text;
begin
  if p_firebase_uid is null or length(btrim(p_firebase_uid)) = 0 then
    raise exception using errcode = '22023', message = 'Firebase UID is required.';
  end if;
  normalized_email := lower(btrim(coalesce(p_email, '')));
  if normalized_email = '' or normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception using errcode = '22023', message = 'A valid verified email is required.';
  end if;
  if lower(coalesce(p_role, '')) not in ('student', 'recruiter') then
    raise exception using errcode = '22023', message = 'Only Student and Recruiter registration is supported.';
  end if;
  safe_name := nullif(btrim(coalesce(p_full_name, '')), '');
  safe_org := nullif(btrim(coalesce(p_organization, '')), '');
  safe_extra := nullif(btrim(coalesce(p_extra, '')), '');
  if safe_name is null or safe_org is null then
    raise exception using errcode = '22023', message = 'Name and organization are required.';
  end if;
  if length(safe_name) > 120 or length(safe_org) > 180 or length(coalesce(safe_extra, '')) > 180 then
    raise exception using errcode = '22023', message = 'One or more registration fields are too long.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(normalized_email, 1));
  perform pg_advisory_xact_lock(hashtextextended(p_firebase_uid, 2));

  select * into existing_link
    from public.firebase_identity_links l
   where l.firebase_uid = p_firebase_uid;

  if found then
    select p.id, p.role, p.email, p.account_status
      into profile_id, profile_role, existing_email, existing_status
      from public.profiles p where p.id = existing_link.profile_id;
    if profile_id is null then
      raise exception using errcode = '23503', message = 'Existing Firebase identity mapping is invalid.';
    end if;
    if lower(btrim(coalesce(existing_email, ''))) <> normalized_email then
      raise exception using errcode = '23505', message = 'This Firebase identity is already linked to a different email.';
    end if;
    if existing_status is distinct from 'Active' then
      raise exception using errcode = '42501', message = 'This Hirevia account is inactive.';
    end if;
    if profile_role is distinct from lower(p_role) then
      raise exception using errcode = '23514', message = 'The existing Hirevia account role does not match this registration.';
    end if;
    return next;
    return;
  end if;

  if exists (
    select 1 from public.firebase_identity_links l
    where l.profile_id in (select p.id from public.profiles p
                           where lower(btrim(p.email)) = normalized_email)
  ) then
    raise exception using errcode = '23505', message = 'This email is already linked to a Firebase identity.';
  end if;

  if (select count(*) from public.profiles p where lower(btrim(p.email)) = normalized_email) > 0
     or exists (select 1 from public.students s where lower(btrim(s.email)) = normalized_email) then
    raise exception using errcode = '23505', message = 'An existing Hirevia record uses this email. Use the existing-account linking process or contact support.';
  end if;

  new_profile_id := gen_random_uuid();
  insert into public.profiles(id, role, full_name, email, account_status)
  values (new_profile_id, lower(p_role), safe_name, normalized_email, 'Active');

  if lower(p_role) = 'student' then
    select c.id into matched_college_id
      from public.colleges c
     where regexp_replace(lower(btrim(c.name)), '[^a-z0-9]+', '', 'g')
         = regexp_replace(lower(safe_org), '[^a-z0-9]+', '', 'g')
     order by c.verified desc, c.created_at asc
     limit 1;

    insert into public.students(
      profile_id, college_id, name, email, department,
      graduation_year, cgpa, eligible_for_drives, account_status
    ) values (
      new_profile_id, matched_college_id, safe_name, normalized_email,
      coalesce(safe_extra, 'Not provided'), null, null, false, 'Active'
    );
  else
    normalized_org := regexp_replace(lower(safe_org), '[^a-z0-9]+', '', 'g');
    if normalized_org = '' then
      raise exception using errcode = '22023', message = 'Please provide a valid company name.';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(normalized_org, 0));

    select c.id into matched_company_id
      from public.companies c
     where regexp_replace(lower(btrim(c.name)), '[^a-z0-9]+', '', 'g') = normalized_org
     order by c.verified desc, c.created_at asc
     limit 1;

    if matched_company_id is null then
      company_initials := upper(left(regexp_replace(safe_org, '[^A-Za-z0-9]', '', 'g'), 3));
      insert into public.companies(
        profile_id, name, initials, industry, location, website, size,
        description, recruiter_name, recruiter_email, verified, account_status
      ) values (
        new_profile_id, safe_org, coalesce(nullif(company_initials, ''), 'CO'),
        coalesce(safe_extra, 'Not provided'), 'Not provided', '', 'Not provided',
        '', safe_name, normalized_email, false, 'Active'
      ) returning id into matched_company_id;

      insert into public.company_memberships(company_id, profile_id, membership_role)
      values (matched_company_id, new_profile_id, 'owner');
    else
      insert into public.company_memberships(company_id, profile_id, membership_role)
      values (matched_company_id, new_profile_id, 'recruiter');

      update public.companies
         set recruiter_name = coalesce(nullif(recruiter_name, ''), safe_name),
             recruiter_email = coalesce(nullif(recruiter_email, ''), normalized_email),
             updated_at = now()
       where id = matched_company_id;
    end if;
  end if;

  insert into public.firebase_identity_links(firebase_uid, profile_id)
  values (p_firebase_uid, new_profile_id);

  profile_id := new_profile_id;
  profile_role := lower(p_role);
  return next;
end;
$function$;

revoke all on function public.provision_firebase_profile(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.provision_firebase_profile(text, text, text, text, text, text) to service_role;
