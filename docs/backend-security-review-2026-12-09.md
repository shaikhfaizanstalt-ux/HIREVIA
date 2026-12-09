# HireVia — Backend Security & Release Readiness Review

**Review date:** 9 December 2026  
**Repository:** `shaikhfaizanstalt-ux/HIREVIA`  
**Supabase project:** `hire via backend`  
**Scope:** Supabase authorization, SECURITY DEFINER functions, assessment access, regression coverage, CI, and remaining release dependencies.

## Verified implementation state

- All 19 public tables have Row Level Security enabled.
- All 29 public SECURITY DEFINER functions have an explicit, pinned search path. No unpinned public SECURITY DEFINER function was found.
- Anonymous execution is revoked for the inspected public SECURITY DEFINER functions.
- Trigger-only SECURITY DEFINER functions are not directly executable by authenticated clients.
- The application submission policy checks student ownership, job approval, active status, deadline, and the job's minimum CGPA.
- Job approval and organization verification audit events are written by database triggers in the same transaction as the governance change.
- Account suspension/activation is performed by the active-admin-only `admin_set_account_status` RPC, including linked profile updates and an audit event.
- Assessment publishing inserts the assessment and its questions atomically and validates the caller as an active administrator.
- Placement-drive notification trigger has a pinned search path and no direct client execute grant.
- Assessment question and answer-review RPCs now require an active student (or active admin for question preview); answer review additionally requires an assessment attempt by that active student.

## Assessment read-access hardening

Migration `20261209110000_harden_assessment_read_access.sql` was applied to Supabase (recorded migration version `20261209104158`).

A transaction-scoped database regression check used a temporary assessment and question, then rolled back all fixture data. It verified:
1. An active student can read questions for an active assessment.
2. A suspended student record cannot read those questions.
3. A suspended auth profile cannot read those questions.

No assessment, question, user, or attempt data was retained or modified by this test.

## Automated validation

The repository now includes `npm test`, using Node's built-in test runner, and CI runs it before type-checking and the production build.

The security regression suite covers:
- CGPA and job publication eligibility on application insertion.
- Atomic job approval audit logging.
- Atomic organization verification audit logging.
- Active-admin-only atomic assessment publishing.
- Hardened placement-drive notification trigger execution.
- Active-account requirements for assessment question and answer-review RPCs.

Latest merged main commit: `85df09a5dcb3c9a3cb7640a50e17d0843df1d36f`.  
Post-merge GitHub Actions run **#48234277183** completed successfully: dependency installation, security regression tests, TypeScript check, and production build all passed.

## Current Supabase advisor findings

The current security advisor still reports the following items:

| Finding | Assessment | Action |
|---|---|---|
| `project_admin_assignments` has RLS enabled with no policies | Intentional deny-by-default. The table is only accessed by owner-validated SECURITY DEFINER governance RPCs. | Keep direct table access blocked; do not add a broad policy just to silence the informational warning. |
| 16 SECURITY DEFINER functions executable by authenticated users | These are application RPCs and RLS helper functions. The exposed functions validate the caller or return only caller-scoped results; trigger-only functions are revoked. | Retain only the documented RPC/helper grants and continue reviewing function bodies whenever changed. |
| Leaked-password protection disabled | Supabase advisor confirms the setting remains disabled. | Enable when the project's plan/settings support it. No plan change was made. |

The performance advisor also lists eight indexes as unused in the current database workload snapshot. They were not removed: a low-traffic project/test database is not sufficient evidence that indexes are unnecessary for production queries.

## Release items not completed by repository/database work

These require external access, credentials, or real user/browser testing and are not represented as complete:

1. **Deployment:** intentionally not performed. Member 1 is responsible for the final Vercel deployment after all project tasks are complete.
2. **Email delivery:** custom SMTP configuration and verified sender-domain credentials must be supplied through Supabase's secure settings; no credentials were requested or committed.
3. **End-to-end workflows:** signup confirmation, login/logout, student/recruiter/college/admin journeys, resume access, application decisions, and assessment submission still need browser testing with approved accounts.
4. **Responsive/accessibility verification:** test 375 px, 768 px, and 1440 px viewports; keyboard navigation, screen reader behavior, and WCAG contrast still require manual/assistive-technology validation.
5. **College runtime authorization test:** the database currently has no college-role profile to use for a real account-scoped runtime simulation. The college policies were inspected, but a real college account flow remains to be tested.
6. **Leaked-password protection:** pending eligible Supabase plan/settings support.

## Deployment boundary

No Vercel deployment or deployment retry was initiated during this work. The production release remains with Member 1, as agreed by the project team.
