# Firebase new-account provisioning

This stage adds a server-verified path for brand-new student and recruiter registrations. It does not change production until the migration and Edge Functions are reviewed and explicitly deployed.

## Cross-device registration flow

1. The browser creates the Firebase Authentication account.
2. The browser sends the Firebase ID token and onboarding fields to `firebase-save-pending-registration`.
3. That Edge Function verifies the Firebase token signature, revocation state, issuer, audience, UID, and email with Firebase Admin. Email verification is not required yet because this is the pre-verification step. The function validates the requested role and field lengths, then stores the details in `public.firebase_pending_registrations`, keyed by Firebase UID.
4. Firebase sends its built-in email-verification message.
5. The user can open the verification link on any browser or device, then sign in with the same Firebase account.
6. The browser calls `firebase-provision-account` with the verified Firebase ID token and no profile/role payload. The function requires `email_verified = true`, reads the pending registration by the token's UID, and rejects expired or mismatched records.
7. The function either links a single exact-email existing HIREVIA profile (without changing its UUID, role, or existing data) or calls `public.provision_firebase_profile` to create the profile and student/recruiter records. It sets Firebase custom claim `role: authenticated` and deletes the pending row after successful linking/provisioning.
8. The browser refreshes its Firebase ID token before using it with the Firebase-authenticated Supabase client.

The requested application role is accepted only during the server-side pending-registration step and is restricted to `student` or `recruiter`. It is stored in `profiles.role`; it does not grant administrator access. Email and UID are derived from the verified Firebase token, not trusted from the browser during final provisioning.

## Pending-registration data lifecycle

- Pending rows are keyed by Firebase UID, not by client-supplied email.
- Rows expire after 48 hours; the provisioning function rejects and deletes an expired row.
- Only the Supabase `service_role` can access the table. Browser roles have no grants and RLS is enabled.
- The row contains only onboarding fields (email, requested role, name, organization, optional extra); no password, Firebase token, or other credential is stored.
- A user who has verified on another device can complete setup because the server retrieves the row using the authenticated Firebase UID.
- Expired registrations must restart the registration process. An orphan Firebase Auth account may need a support-assisted cleanup/retry procedure if its pending row has expired.

## Existing records

If the verified email already belongs to exactly one active HIREVIA profile, the function links the Firebase UID to that profile and preserves its profile UUID, role, and related data. Duplicate, inactive, conflicting, or non-exact matches are rejected; no silent merge occurs.

## Required Supabase migrations

Apply in order only in a disposable/test Supabase project first:

1. `20261215120000_add_firebase_identity_bridge.sql`
2. `20261216120000_firebase_profile_identity_authorization.sql`
3. `20261216143000_provision_firebase_accounts.sql`
4. `20261216150000_detach_profiles_from_supabase_auth.sql`
5. `20261216170000_firebase_pending_registrations.sql`

Do not apply these to production as part of this code change.

## Supabase Edge Function configuration

Configure only in the intended test environment before rollout:

- `FIREBASE_SERVICE_ACCOUNT_JSON`: Firebase service-account JSON for project `hirevia-3c9a6`.
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service-role secret.
- `APP_ALLOWED_ORIGIN`: exact HIREVIA frontend origin, no wildcard or trailing slash.
- Supabase automatically supplies `SUPABASE_URL`.

For each Firebase-token Edge Function below, the Supabase API gateway setting must be `verify_jwt = false` because the request carries a Firebase ID token rather than a Supabase Auth JWT. Each function independently verifies Firebase tokens using Firebase Admin. Never disable internal token verification or change gateway verification globally.

- `firebase-save-pending-registration`
- `firebase-provision-account`
- `firebase-link-account` (legacy existing-account endpoint retained for compatibility)

## Email

Firebase Authentication's built-in verification and password-reset templates are used. Firebase Auth does not automatically send HIREVIA-specific application notifications. No separate email service is introduced in this migration stage.

## Safety / rollout

- Do not run migrations on production until reviewed and approved.
- Do not deploy Edge Functions until secrets, allowed origin, gateway setting, and Firebase Admin credentials are configured.
- No Firebase Cloud Functions, Blaze upgrade, billing enablement, or paid service is required by this design.
- Test student and recruiter signups; verification on a different browser/device; expired pending rows; duplicate submissions; exact existing-profile linking; duplicate/conflicting profiles; unverified email; wrong Firebase project; suspended profiles; concurrent requests; and retry after a successful database transaction but failed custom-claim update.
- Test rollback and recovery in a disposable environment before production rollout.
