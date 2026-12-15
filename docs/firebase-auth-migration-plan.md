# Firebase Authentication migration plan

## Chosen architecture

- Firebase Authentication becomes the identity provider.
- Supabase remains the PostgreSQL database, RLS engine, and data API.
- Existing `public.profiles.id` UUIDs remain unchanged.
- A server-managed `public.firebase_identity_links` table maps Firebase string UIDs to existing profile UUIDs.
- `public.current_profile_id()` resolves the current verified Firebase subject to the existing HIREVIA profile UUID.
- Existing Supabase Auth sessions remain temporarily compatible during staged rollout; the fallback is removed after cutover.
- Firebase Auth built-in email verification and password reset are used. No separate SMTP/email provider is part of this migration.

## Security rules

1. Never link accounts based only on a client-supplied email or role.
2. The server must verify the Firebase ID token with Firebase Admin SDK and require `email_verified = true` before linking an existing profile.
3. Linking must reject zero or multiple matching profiles and must never silently merge accounts.
4. Firebase UID mappings are server-managed only; browser roles cannot select or modify them.
5. Firebase custom claim `role: authenticated` is required for Supabase's authenticated database role. Application roles remain in `profiles.role`.
6. Firebase Admin credentials and Supabase service-role credentials must remain server-side.
7. Existing profile UUIDs, student/recruiter/company data, permissions, and records must be preserved.

## Database inventory discovered

RLS policies currently use `auth.uid()` for profile, student, company, membership, notification, report, and college ownership checks. Storage policies also use `auth.uid()` as the first folder segment for student resumes and profile avatars. These policies must be migrated deliberately so storage paths continue to use the existing profile UUID rather than Firebase's string UID.

Database functions using `auth.uid()` include:
- `admin_set_account_status`
- `audit_job_approval_change`
- `audit_organization_verification_change`
- `current_user_role`
- `get_assessment_attempt_review`
- `get_assessment_questions`
- `is_admin`
- `is_company_member`
- `is_company_owner`
- `is_project_owner`
- `is_student_owner`
- `owner_list_profiles`
- `owner_set_platform_admin`
- `populate_report_actor`
- `publish_assessment_with_questions`
- `recruiter_has_application_from_student`
- `submit_assessment_attempt`

The function inventory and policy inventory must be re-run immediately before the cutover migration to catch changes made since this review.

## Stages

1. **Additive bridge (this change):** create the protected mapping table and profile-resolution helper. No existing policy/function is changed.
2. **Server-side identity linking:** implement Firebase Admin token verification, verified-email matching, ambiguity rejection, mapping creation, and secure profile provisioning for new accounts.
3. **Frontend auth adapter:** move login, registration, verification, reset, sign-out, auth state, and reauthentication to Firebase. Configure the Supabase client to send Firebase ID tokens.
4. **Database authorization cutover:** replace ownership checks with `current_profile_id()`, including storage policies and trigger/RPC actor attribution. Keep UUID folder conventions.
5. **Validation and rollout:** run type/build checks, RLS regression tests, role-based browser tests, and existing-account migration tests before production cutover. Remove legacy Supabase Auth fallback only after all accounts are linked and verified.

## Important account migration constraint

Supabase Auth passwords cannot be exported in plaintext into Firebase. Existing users will need a secure first-login linking or password-reset flow. No existing user or profile should be deleted as part of this migration.

## Current status

- Feature branch: `feat/firebase-auth-migration`
- No production database migration has been applied.
- No deployment has been performed.
