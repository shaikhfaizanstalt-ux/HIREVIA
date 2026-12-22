# HIREVIA Firebase Authentication Migration

Status: preparation branch. Production authentication, database policies, secrets, and data have not been changed.

## Target architecture

- Firebase Authentication owns registration, sign-in, sign-out, email verification, and password-reset emails.
- Firebase's built-in email templates are used; no separate SMTP/email provider is required for verification or password resets.
- Supabase remains the PostgreSQL database, Storage, and Data API.
- The frontend supplies Firebase ID tokens to the Supabase client through its `accessToken` callback.
- Existing HIREVIA profile, student, recruiter/company, application, assessment, and notification records must remain intact.

## Identity compatibility

HIREVIA uses UUID profile IDs throughout its schema, while Firebase UIDs are strings. The migration uses a protected mapping table rather than assuming the Firebase UID is the profile UUID:

- `public.firebase_identity_links.firebase_uid` stores the Firebase UID.
- `public.firebase_identity_links.profile_id` stores the corresponding existing HIREVIA UUID from `public.profiles.id`.
- `public.current_profile_id()` resolves the Firebase JWT subject through this mapping and returns the HIREVIA profile UUID. Existing Supabase Auth sessions retain a temporary compatibility path during the staged migration.
- RLS policies and application database functions are updated to use `public.current_profile_id()` where they previously relied on `auth.uid()`.
- The mapping table is not readable or writable by browser roles; only trusted server-side service-role code can manage it.

Never authorize access using an email address or user-editable Firebase profile metadata. Application roles continue to come from the protected `public.profiles.role` record. Public registration is restricted to `student` and `recruiter`; users cannot self-register as `admin`.

## Existing-account linking

The current linking endpoint supports a verified Firebase user linking to exactly one active existing HIREVIA profile with the same normalized email:

1. The Edge Function verifies the Firebase ID token, including revocation, issuer, audience, and verified email.
2. It looks up an exact email match in `public.profiles` and rejects missing, duplicate, inactive, or mismatched records.
3. It checks that neither the Firebase UID nor the profile is already linked to a different identity.
4. It inserts the server-managed Firebase UID to profile UUID mapping.
5. It sets the Firebase custom claim `role: 'authenticated'` required for Supabase Data API access. Application authorization still uses the database profile role.

A bulk migration of all existing Supabase Auth users into Firebase is not implemented by these Edge Functions. Any bulk migration must be a separately reviewed, trusted migration process with reconciliation and rollback planning. Never delete Supabase Auth users or profile data as part of this preparation work.

## New-account registration and provisioning

The current frontend registration flow creates the Firebase Authentication user, stores short-lived onboarding details through a token-verified Edge Function, and sends Firebase's built-in verification email. Final provisioning occurs only after the email is verified:

1. `firebase-save-pending-registration` verifies the Firebase ID token and saves validated onboarding fields against that token's UID. The pending row expires after 48 hours and is accessible only to the service role.
2. The user verifies their email and returns to HIREVIA.
3. `firebase-provision-account` verifies the token and verified email, then loads pending details by Firebase UID. The client cannot choose the final profile UUID or supply trusted role/profile data at this stage.
4. The server calls the narrowly scoped `provision_firebase_profile` database function. It generates the HIREVIA profile UUID, creates the student or recruiter/company records, and inserts the Firebase UID to profile UUID mapping transactionally.
5. The Edge Function sets the Firebase custom claim `role: 'authenticated'`, removes the pending registration row, and returns the new profile ID and role.

The Firebase UID and HIREVIA profile UUID are distinct identifiers connected by the protected mapping table. The server does not create the Firebase Auth user or return a Firebase custom token in this implementation.

## Edge Function security and secrets

- The three Firebase-token Edge Functions have gateway `verify_jwt = false` because Firebase ID tokens are not Supabase-issued JWTs. Each handler performs Firebase Admin `verifyIdToken(token, true)` validation and checks the configured project issuer/audience.
- Each handler checks the exact configured frontend origin. CORS origin checks are not a substitute for token authentication.
- `FIREBASE_SERVICE_ACCOUNT_JSON`, `SUPABASE_SERVICE_ROLE_KEY`, and `APP_ALLOWED_ORIGIN` are server-side secrets/configuration. Never commit them or expose them through `VITE_*` variables.
- Input validation, verified-token checks, and short-lived pending records are implemented. Firebase App Check and explicit per-UID/IP rate limiting are not currently implemented and remain additional abuse-hardening work before a public production rollout.
- Do not disable JWT verification globally or expose service-role credentials to the browser.

## Required Firebase email settings

In Firebase Console > Authentication > Templates, configure:
- Email address verification
- Password reset

Ensure the approved HIREVIA callback origin is included in Firebase authorized domains and that the verification/reset continue URLs point to the intended application domain. Firebase's built-in Auth emails do not automatically send custom placement/application notifications.

## Local validation and production acceptance gates

Already validated on the feature branch:
- Local Supabase stack started and all 35 migrations applied successfully.
- Firebase identity tables/functions were confirmed in the local database.
- Node regression suite passed (20/20).
- Frontend TypeScript check passed.
- Production frontend build passed.
- GitHub Actions CI passed, including Deno type-checks for all three Firebase Edge Functions.

Still required before production cutover:
- Run the complete Firebase Auth flow against a dedicated test Firebase project/account and a disposable test Supabase project.
- Verify registration, pending-registration persistence, cross-device email verification, final provisioning, login, logout, session restore, password reset, existing-account linking, admin access, suspended-account blocking, and role-specific RLS.
- Verify Storage authorization and critical RPCs/triggers under Firebase-issued tokens.
- Reconcile existing accounts and agree on a rollback plan before any production identity cutover.
- Add abuse controls such as App Check and rate limiting before public launch.
- Keep production database and authentication unchanged until the full migration is reviewed and approved.

Member 1 handles Vercel deployment. This backend migration work does not itself require a Vercel deployment.

## Billing

Do not enable Firebase billing, upgrade a plan, or add paid services as part of this work. Firebase built-in verification/reset email and Supabase Edge Functions are used within their applicable plan quotas.
