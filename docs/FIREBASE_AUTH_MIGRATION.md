# HIREVIA Firebase Authentication Migration

Status: preparation branch; production authentication and database policies are unchanged.

## Target architecture

- Firebase Authentication owns user registration, sign-in, sign-out, email verification, and password-reset emails.
- Firebase Authentication's built-in email templates are used for verification and password reset. No separate SMTP/email provider is part of this migration.
- Supabase remains the PostgreSQL database, Storage, and Data API.
- Supabase access is authorized with Firebase ID tokens through the Supabase client's `accessToken` callback.
- Existing HIREVIA profile, student, recruiter/company, application, assessment, and notification records must remain intact.

## Identity compatibility requirement

HIREVIA currently uses UUID profile IDs throughout its schema and many RLS policies/functions call `auth.uid()`. Firebase's default UID is a string. Supabase's Firebase third-party-auth integration documents using `auth.jwt()->>'sub'` for non-UUID Firebase UIDs; simply switching the client token would break existing UUID-based ownership checks.

The migration therefore must preserve the existing UUID identity:
- For an existing profile, the Firebase Auth UID must be exactly the existing `profiles.id`.
- New Firebase accounts must receive a server-generated UUID as their Firebase UID before the matching Supabase profile and role-specific record are provisioned.
- The client must never choose an arbitrary role, profile ID, company membership, or admin privilege. Server-side provisioning must validate allowed public roles (`student` and `recruiter`) and never allow public registration as `admin`.

This keeps existing foreign keys and `auth.uid()`-based RLS semantics compatible. Do not change RLS policies to trust email addresses or user-editable Firebase profile metadata.

## Existing-account migration

Firebase currently has no HIREVIA accounts. Before cutover:
1. Read the existing Supabase Auth users and public profiles using a trusted server-side migration script.
2. For each valid existing profile, create a Firebase Auth user with UID = `profiles.id`, preserving the email and display name.
3. Copy the existing email-verification state only when the Supabase Auth record confirms it.
4. Set the Firebase custom claim `role: 'authenticated'` for Supabase Data API access. Application roles continue to come from the protected `public.profiles.role` record.
5. Existing users will need to set a Firebase password using Firebase's password-reset flow; existing Supabase passwords are not readable and must not be copied as plaintext.
6. Reconcile duplicate emails, missing profiles, suspended users, and any auth/profile mismatches before enabling the Firebase-only sign-in flow.

Never delete Supabase Auth users or profile data as part of the first migration. Keep a rollback window and a verified account mapping report.

## New-account provisioning

A trusted server-side Firebase Admin endpoint is required to:
1. Validate the registration request and enforce allowed roles.
2. Generate a UUID and create the Firebase Auth user with that exact UID.
3. Set the `role: 'authenticated'` custom claim.
4. Create the matching Supabase profile and student/company membership records atomically through a narrowly scoped database provisioning function.
5. Return a Firebase custom token; the browser signs in with it and requests Firebase's built-in email-verification email.

Do not implement this using a client-generated Firebase UID or by allowing the browser to insert arbitrary privileged profile records. The server endpoint must be protected against abuse (Firebase App Check, input validation, and rate limiting) and its Admin/service credentials must remain server-side secrets.

## Required Firebase email settings

In Firebase Console > Authentication > Templates, configure:
- Email address verification
- Password reset

Set the authorized domains and action URL/continue URL to the approved HIREVIA domains. Firebase's built-in Auth emails cover verification and password reset; they do not automatically send custom placement/application notification emails.

## Cutover and acceptance gates

- Verify Firebase third-party integration is enabled for project `hirevia-3c9a6` in the Supabase project.
- Verify Firebase ID tokens include `role: 'authenticated'` and are accepted by Supabase.
- Keep Supabase Auth enabled during the migration/rollback period; do not delete users or disable legacy auth until all roles and flows pass.
- Verify login, logout, session restore, email verification, password reset, student registration, recruiter registration, admin access, suspended-account blocking, and role-specific RLS.
- Verify all critical existing RLS helpers/RPCs/triggers continue to resolve the same UUID profile ID.
- Run typecheck, tests, production build, and security regression tests.
- Member 1 handles Vercel deployment. This branch is not deployed by this migration work.

## Required secrets (server only)

The Firebase Admin service account credentials and Supabase service-role/secret key must be configured as server-side secrets for the provisioning/migration service. They must never be committed or exposed through `VITE_*` variables.
