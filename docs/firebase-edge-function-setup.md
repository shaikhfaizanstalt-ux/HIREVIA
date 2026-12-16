# Firebase authentication Edge Function setup

The Firebase migration uses Supabase Edge Functions for server-side token verification, existing-profile linking, and new-account provisioning. No Firebase Cloud Functions or paid Firebase plan is required.

## Required Supabase Edge Function secrets

Configure in the intended test Supabase project first (never commit these values):

- `FIREBASE_SERVICE_ACCOUNT_JSON`: service-account JSON for Firebase project `hirevia-3c9a6`, with permission to verify users and set custom claims.
- `SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role key.
- `APP_ALLOWED_ORIGIN`: exact HIREVIA frontend origin, HTTPS, no wildcard or trailing slash.

Supabase provides `SUPABASE_URL` to deployed Edge Functions.

## Functions

- `firebase-save-pending-registration`: verifies the signed Firebase ID token and saves short-lived onboarding fields against its UID before email verification.
- `firebase-provision-account`: requires a verified Firebase email, loads pending details by Firebase UID, links an exact existing profile or provisions a new student/recruiter profile, and sets the required custom claim.
- `firebase-link-account`: retained for compatibility with the existing-account linking flow; verifies email and links exactly one active matching profile.

## API gateway JWT setting

Set `verify_jwt = false` for these Firebase-token functions only. Firebase ID tokens are not Supabase-issued JWTs, so Supabase's gateway cannot validate them. Each function performs Firebase Admin `verifyIdToken(token, true)`, checks the exact Firebase project issuer/audience, and checks the exact configured frontend origin. The save-pending endpoint intentionally allows `email_verified = false` because it runs before Firebase sends the verification email; it still requires a cryptographically verified, non-revoked Firebase ID token and stores data only under that token's UID. The final provisioning endpoint requires `email_verified = true`.

Never disable internal token verification or gateway JWT verification globally.

## Database migrations

Apply the documented five migrations in order only in a disposable/test project first. The pending registration table has RLS enabled and no browser grants; only `service_role` can access it. Do not apply production DDL as part of this code change.

## Email

Firebase Authentication sends its built-in verification and password-reset emails. It does not automatically send application-specific HIREVIA notifications. No separate email provider is configured in this stage.

## Billing

These workflows use Supabase Edge Functions, not Firebase Cloud Functions. Supabase invocation and compute remain subject to the project's current plan quotas. Do not enable Firebase billing, upgrade a plan, or use paid services as part of this work.

## Deployment

No secrets have been configured and no Edge Function has been deployed. Configure and deploy only after reviewing and testing the migrations and functions in a separate test environment. Keep the production site and database unchanged until the full migration is approved.
