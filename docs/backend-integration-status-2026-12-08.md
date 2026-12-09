# HireVia Backend Integration Status

**Updated:** 8 December 2026  
**Scope:** Supabase-backed application workflows, auth/session handling, service boundaries, database security, and CI validation.

## Implemented in this pass

- Added authenticated role guards for Student, Recruiter, College, and Admin workspaces. The separate Project Owner route retains its dedicated owner RPC permission check.
- Added an auth-restoration readiness state so protected routes wait for Supabase session/profile resolution before redirecting.
- Centralized authentication calls in `src/services/authService.ts`.
- Added domain service modules for student profiles, verified college directory/placement drives, company profiles, jobs, applications, assessments, and governance.
- Routed core context operations through the domain services: job creation/update/close, student applications/status/withdrawal, assessment submission/publishing/visibility, company profile updates, college drive creation, and governance actions.
- Added a verified-college selector to the student profile and made the Auth email read-only because changing the email requires a separate Auth confirmation workflow.
- Removed prototype-state localStorage persistence and stopped seeding mock dashboard records into the live application context. Workspace data is loaded from Supabase; workspace state is cleared on sign-out.
- Made Interview Prep progress and bookmarks database-backed only, with UI rollback when writes fail.
- Added `admin_set_account_status`, a SECURITY DEFINER RPC that checks the active admin identity and atomically updates the target account, linked profile access, and audit activity.

## Database posture

- 19 of 19 public tables have RLS enabled.
- 26 of 26 public SECURITY DEFINER functions have the fixed `pg_catalog, public, pg_temp` search path.
- The new `admin_set_account_status` RPC is executable by authenticated users only; it validates the caller as an active admin internally.
- The latest Supabase performance warning audit returned no findings.
- The latest security warning audit returned:
  - Leaked-password protection disabled (current project is on the Free plan; this Auth setting requires an eligible higher plan).
  - Authenticated execution warnings for 15 SECURITY DEFINER functions. These grants are intentional for protected RLS helpers, owner governance, assessment workflows, and the new admin-only account status RPC; each must retain its own internal authorization checks.
- Registration provisioning is handled by the existing `handle_new_user` trigger. A current integrity query found no student, recruiter, or college profiles missing their corresponding role records.

## Verification

- GitHub Actions CI run #115 completed successfully.
- `npm ci`, `npm run lint` (TypeScript), and `npm run build` all passed on the latest commit checked during this pass.
- Supabase migration `admin_set_account_status_atomic` applied successfully.
- No destructive data migration or fabricated test user was used.

## Remaining external / live-validation items

1. **Vercel deployment:** GitHub's Vercel status reports: `Git author sumIT-cmd91 must have access to the project on Vercel to create deployments.` This is not a TypeScript/build failure. The Vercel team owner must invite GitHub user `sumIT-cmd91` to the `AIUSER6` Vercel team/project, or deployment commits must be authored by an identity already authorized on that Vercel project. The connected tools cannot change Vercel team membership.
2. **Email delivery:** Supabase Auth previously returned `429 over_email_send_rate_limit`. A custom SMTP provider is not configured. SMTP provider credentials and verified sender-domain settings must be entered securely in Supabase; no secrets should be committed to the repository or pasted into chat.
3. **End-to-end browser tests:** Real sign-in, signup confirmation, and role-specific user journeys still need to be exercised with approved test accounts. CI proves type-check/build, not authenticated browser behavior.
4. **Leaked-password protection:** Enable it after upgrading to a Supabase plan that supports the setting.
5. **Accessibility and responsive QA:** Run real viewport and assistive-technology checks as recorded in the Member 3 UI/UX report.

## Important boundary

The backend implementation is materially further along, but it is not declared fully production-signed-off until Vercel deployment is unblocked, SMTP is configured, and real authenticated workflows are browser-tested.
