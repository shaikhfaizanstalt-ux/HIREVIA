# Firebase account-linking Edge Function

This function is intentionally limited to linking an already-existing HIREVIA profile. It does not create accounts, change roles, or alter profile data.

## Required Supabase Edge Function secrets

Set these in the Supabase project's Edge Function secrets (never in Vite variables or Git):

- `FIREBASE_SERVICE_ACCOUNT_JSON`: JSON for a service account belonging to Firebase project `hirevia-3c9a6`, with permission to verify users and set Firebase custom claims.
- `SUPABASE_SERVICE_ROLE_KEY`: the project's service-role key.
- `APP_ALLOWED_ORIGIN`: the exact HIREVIA frontend origin, e.g. the production HTTPS origin (no wildcard).

Supabase provides `SUPABASE_URL` to deployed Edge Functions.

## Flow

1. The user signs into Firebase and completes Firebase email verification.
2. The frontend sends the Firebase ID token as a Bearer token to this function.
3. Firebase Admin verifies the token, project audience/issuer, revocation state, and verified email.
4. The function requires exactly one existing profile with an exact normalized email match and Active account status.
5. It creates the UID-to-existing-profile UUID mapping. Existing links to another profile or Firebase UID are rejected.
6. It sets Firebase custom claim `role: authenticated` while preserving other custom claims.
7. The frontend must force-refresh the Firebase ID token before using it with Supabase.

## Free-tier / billing notes

This uses a Supabase Edge Function, not Firebase Cloud Functions. It does not require enabling Firebase billing. Invocation and compute remain subject to the Supabase plan's current free quotas. Do not upgrade or enable paid usage as part of this work.

## Deploy/configuration is deliberately not performed here

The function has not been deployed and no secrets have been configured. A project owner must add secrets and deploy after reviewing the code. Do not commit service-account JSON or service-role keys.

## Security boundary

- Never trust client-provided email or role values.
- Firebase Admin verification is authoritative.
- New-account provisioning is deliberately not included yet; it requires a separate role-safe flow based on the existing signup trigger behavior.
- Database RLS/storage policies still need a separate, comprehensive cutover to `current_profile_id()` before Firebase-only access can work.


## Supabase function gateway JWT setting

Deploy this function with Supabase gateway JWT verification disabled for this function only (`verify_jwt: false`). Firebase ID tokens are not Supabase-issued JWTs, so the gateway cannot validate them. This is safe only because the function itself performs Firebase Admin `verifyIdToken(token, true)`, checks the exact Firebase project issuer/audience, requires `email_verified`, and checks the exact configured frontend origin. Never disable internal token verification.
