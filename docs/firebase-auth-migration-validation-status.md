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

1. **Registration continuation across browsers/devices:** onboarding metadata for a newly registered account is currently held in browser localStorage until email verification. If the verification link is opened on a different browser/device, the verified Firebase user will not have that metadata, and the existing-account linking endpoint cannot provision a brand-new profile. Implement a server-side pending-registration handoff (or an equally secure cross-device mechanism) before production rollout.
2. Apply the four documented database migrations only in a disposable/test Supabase project first, then test RLS ownership, storage paths, existing-account linking, new student/recruiter provisioning, and rollback/recovery. No test project has been created by this work.
3. Test actual Firebase verification and password-reset emails with test accounts and confirm authorized domains/action URL settings.
4. Test student, recruiter, admin, suspended account, duplicate email, and conflicting UID/profile cases using real test accounts.
5. Confirm the deployment environment has the Firebase public config values and Supabase Edge Function secrets. Configure only the two migration functions with gateway JWT verification disabled; each function still performs Firebase Admin token verification internally.

## Production safety

- No production database migrations have been applied.
- No Supabase Edge Functions have been deployed.
- No Firebase secrets or service-account keys have been added to Supabase.
- No Vercel deployment has been performed.
- No billing plan has been changed or paid service enabled.

The migration is **CI/type-check ready, not production-ready** until the remaining blockers above are resolved.
