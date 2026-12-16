# Database authorization cutover migration

Migration: `20261216120000_firebase_profile_identity_authorization.sql`

## What it changes

- Preserves every existing `profiles.id` UUID.
- Preserves all profile, student, recruiter, company, application, assessment, and storage data.
- Updates all public and storage RLS policies that directly use `auth.uid()` to use `public.current_profile_id()`.
- Rewrites custom database functions and procedures that directly use `auth.uid()`, including role/ownership helpers, administrative RPCs, assessment RPCs, and audit triggers.
- Keeps the existing storage convention: first folder segment remains the HIREVIA profile UUID, not the Firebase UID.
- Keeps the mapping table inaccessible to browser roles.

## Important staged-rollout note

The resolver currently supports both:
1. Firebase tokens from project `hirevia-3c9a6`, resolved through `firebase_identity_links`.
2. Existing Supabase Auth tokens through a temporary `auth.uid()` fallback.

This allows a mixed-auth transition after the migration is applied. Do not remove the fallback until all active accounts have been linked and the application has fully switched to Firebase.

## Review before applying

This migration is committed to the feature branch only. It has NOT been applied to the production Supabase database. Before applying it, run it against a disposable Supabase branch/project and run the full authorization regression suite for student, recruiter, and admin accounts, including Storage uploads/downloads and all SECURITY DEFINER RPCs.

## Known prerequisite

The additive mapping migration `20261215120000_add_firebase_identity_bridge.sql` must run first.

## No deployment or billing changes

No Edge Function deployment, database migration application, Firebase billing upgrade, or production change is performed by this commit.
