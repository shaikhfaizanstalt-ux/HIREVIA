# HIREVIA — Day 2 QA Report

**Date:** 3 December 2026  
**Milestone:** Authentication, registration, database verification, and initial QA

## Scope

This report consolidates the authentication implementation review, the teammate's Supabase database verification report, and the available Vercel deployment evidence. It does not claim a full end-to-end browser test where a real user sign-in or registration was not performed.

## Results

| Check | Result | Evidence / notes |
|---|---|---|
| Supabase project reachable | PASS | Connected Supabase project reported ACTIVE_HEALTHY. |
| Public schema and RLS inventory | PASS WITH FINDINGS | 13 public tables; RLS enabled on all 13; 42 policies and 15 foreign keys inspected. |
| Auth user/profile relationship | PARTIAL | One existing student Auth user has a matching `profiles` row. |
| Authenticated SELECT smoke test | PASS (simulated DB role) | Test user could see one own profile; no own student row or report rows. This is not a browser sign-in test. |
| Authenticated INSERT smoke test | PASS (single path) | Temporary report insert succeeded and was rolled back. No test row retained. |
| Login implementation | CODE REVIEW PASS | Uses Supabase `signInWithPassword`, checks profile role, and returns useful errors. |
| Registration implementation | CODE REVIEW PASS | Uses Supabase `signUp`, sends role/name metadata, and requests email confirmation back to the originating app URL. |
| Session restore / logout | CODE REVIEW PASS | Restores profile from Supabase session and signs out through Supabase Auth. |
| Vercel auth preview build | PASS | Auth branch deployment reached READY. |
| Browser/client login and signup | NOT VERIFIED | Requires a human test with a valid account; no credentials were used by this review. |
| Student/recruiter/college role-specific rows | BLOCKED / NOT PRESENT | Current database has zero students, colleges, and companies. The existing profile is student-only. |
| Migration history | ACTION REQUIRED | Local migrations 0001 and 0002 exist, but remote migration history is empty. Do not run `db push` or repair blindly. |
| Security linter | ACTION REQUIRED | 18 SECURITY DEFINER functions callable by anon/authenticated, mutable search_path on `set_updated_at`, and leaked-password protection disabled. |

## Code review notes

- Normal login now calls Supabase Auth rather than treating local demo state as a real account.
- The selected workspace role is checked against the role stored in `profiles`.
- Registration creates the Auth user and relies on the live `handle_new_user` trigger to create the `profiles` row.
- The current signup form does not yet collect the structured fields needed to create all role-specific rows.
- `students.college_id` is NOT NULL and references `colleges.id`; no college record currently exists. Do not insert fake college data to force student-row creation.
- The dashboard state still initializes from prototype mock data/localStorage. Authentication being real does not yet make dashboard records live database records.
- Demo workspace shortcuts are prototype/demo behaviour and must not be confused with real Supabase authentication.

## Required follow-up

1. Perform a real browser login using the existing test account and confirm the correct role dashboard opens.
2. Test signup and email confirmation using approved test accounts for each supported role.
3. Decide the legitimate college onboarding/selection workflow before creating student rows.
4. Implement and test role-specific profile provisioning for students, recruiters, and colleges after that workflow is agreed.
5. Reconcile migration history only after comparing the complete local migration SQL with the live schema.
6. Review SECURITY DEFINER grants function-by-function; preserve trigger/event-trigger operation and required authenticated RPCs.
7. Enable leaked-password protection and set a safe fixed search_path for `public.set_updated_at`.
8. Keep auth and branding changes out of production until the end-to-end checks and code review are complete.

## Overall status

**Day 2 is substantially implemented, but not fully signed off.** The database structure and basic authenticated-role smoke tests are documented; the Supabase Auth integration is implemented and has a READY preview deployment. Final completion still requires real browser/client authentication tests, role-specific onboarding decisions and data, and remediation/review of the database security and migration findings.
