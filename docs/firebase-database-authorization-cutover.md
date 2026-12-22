# Database authorization cutover migration

Migration: `20261216120000_firebase_profile_identity_authorization.sql`

## What it changes

- Preserves every existing `profiles.id` UUID.
- Preserves all profile, student, recruiter, company, application, assessment, and storage data.
- Updates all public and storage RLS policies that directly use `auth.uid()` to use `public.current_profile_id()`.
- Rewrites 17 application routines that directly use `auth.uid()`, including role/ownership helpers, administrative RPCs, assessment RPCs, and audit triggers. The migration explicitly excludes the `auth` schema so the platform's own `auth.uid()` function is never rewritten.
- Keeps the existing storage convention: first folder segment remains the HIREVIA profile UUID, not the Firebase UID.
- Keeps the mapping table inaccessible to browser roles.

## Important staged-rollout note

The resolver currently supports both:
1. Firebase tokens from project `hirevia-3c9a6`, resolved through `firebase_identity_links`.
2. Existing Supabase Auth tokens through a temporary `auth.uid()` fallback.

This allows a mixed-auth transition after the migration is applied. Do not remove the fallback until all active accounts have been linked and the application has fully switched to Firebase.

## Review before applying

This migration is committed to the feature branch only. It has NOT been applied to the production Supabase database. Before applying it, run it against a disposable Supabase branch/project and run the full authorization regression suite for student, recruiter, and admin accounts, including Storage uploads/downloads and all SECURITY DEFINER RPCs.

## Required migration order

Apply these migrations in timestamp order in a disposable test project first:

1. `20261215120000_add_firebase_identity_bridge.sql` — creates the protected Firebase UID mapping and resolver.
2. `20261216120000_firebase_profile_identity_authorization.sql` — updates RLS policies and custom routines to resolve Firebase UIDs to the stable HIREVIA profile UUID.
3. `20261216143000_provision_firebase_accounts.sql` — adds the service-role-only account provisioning RPC.
4. `20261216150000_detach_profiles_from_supabase_auth.sql` — removes the `profiles.id -> auth.users.id` foreign key while preserving all existing profile UUIDs and dependent records. This is necessary because new Firebase users do not have corresponding Supabase Auth rows. The live schema was inspected read-only and the FK was confirmed as `profiles_id_fkey`.
5. `20261216170000_firebase_pending_registrations.sql` — adds the service-role-only, 48-hour pending-registration store used for cross-device email verification.

Do not call either Edge Function until all four migrations have been applied successfully in the target test environment. The FK removal is an intentional identity-provider decoupling; do not attempt to restore the FK while Firebase-only profiles exist.

## No deployment or billing changes

No Edge Function deployment, database migration application, Firebase billing upgrade, or production change is performed by this commit.


## Read-only migration compatibility checks (2026-12-16)

Against the connected production schema, read-only catalog queries confirmed:

- 19 public/storage RLS policies are candidates for the ownership resolver rewrite.
- 17 application routines are candidates for rewrite after explicitly excluding the `auth` schema and the resolver itself.
- Simulated text replacement on those 17 definitions leaves zero `auth.uid()` references and introduces `public.current_profile_id()` in every candidate.
- The platform `auth.uid()` routine is excluded from the rewrite candidate set.
- The live `profiles.id -> auth.users.id` foreign key exists and matches the migration's targeted single-column FK filter.
- The required profile, student, company and company-membership columns used by the provisioning RPC exist in the live schema.

These are catalog/read-only compatibility checks, not an execution test. No DDL or data changes were run against production. A disposable database remains required to validate actual migration execution, policies, triggers, RPCs, and storage behavior.
