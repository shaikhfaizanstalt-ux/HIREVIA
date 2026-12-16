# Frontend Firebase authentication adapter (staged)

The Firebase adapter is deliberately isolated from the current production auth path. Existing HIREVIA users continue to sign in through Supabase Auth until database RLS, provisioning, all app consumers, and deployment configuration are ready.

## Added client capabilities

- Firebase email/password sign-in with mandatory verified-email check.
- Firebase registration and built-in verification email.
- Firebase password-reset email.
- Existing-account linking call to the `firebase-link-account` Supabase Edge Function.
- Firebase password update helper.
- A separate Supabase client that supplies the current Firebase ID token.

## Why the existing auth flow is not switched yet

The current app has Supabase Auth dependencies in AppContext, admin/owner shells, dashboard layout, account settings, callback handling, and other data services. RLS and storage policies still use `auth.uid()`. Switching the shared client now would break authorization and could lock out the live site.

The Firebase signup helper therefore does not create a HIREVIA database profile yet. New-account provisioning is a separate secure step. Existing-account linking is also unavailable until the Edge Function is deployed and its server-only secrets are configured.

## Edge Function gateway setting

The function validates Firebase ID tokens itself with Firebase Admin SDK. When deploying it, set Supabase gateway JWT verification to `false` for this function only; otherwise Supabase's gateway will reject Firebase JWTs before the function can verify them. The function must retain its internal Firebase Admin verification and exact allowed-origin check.

## No-cost constraint

No Firebase Cloud Functions are used. No billing or paid plan is enabled by this change. Supabase Edge Function use remains subject to the project's current free-plan quotas.


## Supabase function gateway JWT setting

Deploy this function with Supabase gateway JWT verification disabled for this function only (`verify_jwt: false`). Firebase ID tokens are not Supabase-issued JWTs, so the gateway cannot validate them. This is safe only because the function itself performs Firebase Admin `verifyIdToken(token, true)`, checks the exact Firebase project issuer/audience, requires `email_verified`, and checks the exact configured frontend origin. Never disable internal token verification.
