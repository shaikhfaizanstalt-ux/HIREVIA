# Firebase Auth Migration — Validation Status

Updated: 2026-12-16

## Automated validation

GitHub Actions CI run 217 completed successfully on commit
`3917297bc3e76ccb7bb3a56686e1dfef8bcd4c1b`.

- Node.js 24.12.0 dependency installation: passed.
- Existing database security regression suite: 14/14 passed.
- Frontend TypeScript check: passed.
- Vite production bundle: passed.
- Deno type-check for `firebase-link-account`: passed.
- Deno type-check for `firebase-provision-account`: passed.
- Deno npm dependency resolution is configured in the root `deno.json`.

## Security review notes

- Firebase ID tokens are verified server-side with Firebase Admin, including revocation checks, project issuer/audience, and verified email.
- The browser does not receive service-role credentials or direct write access to Firebase identity mappings.
- Existing profiles are linked only after exact normalized email matching and conflict checks.
- Existing profile UUIDs and associated records are intended to remain stable.
- The provisioning RPC is service-role-only and now checks existing mappings for active status, email consistency, and role consistency before returning idempotently.
- No Firebase Cloud Functions or paid Firebase services are used.

## Remaining blockers before rollout

1. Apply the five documented database migrations only in a disposable/test Supabase project first, then test RLS ownership, storage paths, existing-account linking, new student/recruiter provisioning, and rollback/recovery. No test project has been created by this work.
2. Test actual Firebase verification and password-reset emails with test accounts and confirm authorized domains/action URL settings.
3. Test student, recruiter, admin, suspended account, duplicate email, expired pending registration, cross-device verification, and conflicting UID/profile cases using real test accounts.
4. Confirm the deployment environment has the Firebase public config values and Supabase Edge Function secrets. Configure the three Firebase-token functions with gateway JWT verification disabled individually; each function still performs Firebase Admin token verification internally.

## Production safety

- No production database migrations have been applied.
- No Supabase Edge Functions have been deployed.
- No Firebase secrets or service-account keys have been added to Supabase.
- No Vercel deployment has been performed.
- No billing plan has been changed or paid service enabled.

The migration is **CI/type-check ready, not production-ready** until the remaining blockers above are resolved.


## Cross-device registration fix completed (2026-12-16)

- Added `firebase_pending_registrations`, a service-role-only table with a 48-hour expiry.
- Added `firebase-save-pending-registration`; it verifies the signed Firebase token and stores only onboarding fields against the Firebase UID before email verification.
- Updated `firebase-provision-account` to require a verified email, retrieve pending details by UID, and provision or link without trusting client-supplied role/profile data.
- Updated the frontend to save pending details server-side and invoke provisioning with an empty body after verified sign-in. No localStorage registration handoff is needed.
- Updated the Deno CI checks to type-check all three Firebase Edge Functions.
- GitHub Actions CI run #226 passed on commit `4f93c37b3b78fb8a731928c6a2c92358a03d3a7f`: 14/14 database regression tests, frontend type-check, Vite build, and all three Edge Function type-checks.

The cross-device implementation is code-complete and CI-validated. It has not been exercised against a live disposable Supabase/Firebase test environment yet.
