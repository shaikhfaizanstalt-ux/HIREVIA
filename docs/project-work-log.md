# HIREVIA — Project Work Log

This document records the HIREVIA work discussed, implemented, inspected, or tested during the project sessions. It distinguishes repository changes from Supabase-side work and from issues that still need verification.

## Repository

- Repository: `shaikhfaizanstalt-ux/HIREVIA`
- Base branch: `main`
- Work-record branch: `feature/hirevia-work-and-fixes`
- Live deployment: https://hirevia-new.vercel.app

This branch was created from the current `main`. It therefore includes the code already committed to `main`, plus this work log. It does not copy unmerged work from other feature branches.

## Code changes present on main

### 1. Prevent students from changing their own application status

- Removed the student-side “Next Stage” demo action from `src/pages/student/StudentApplications.tsx`.
- Removed the demo status-advance handler and its unused imports/context values.
- This prevents the student application tracker from presenting a control that lets a student advance their own application.
- Repository commit: `2fc4339f80c76b598d03e0acaf6621f14bd5db91` — `fix: prevent students changing application status`.
- Status: implemented in the repository; the specific UI bug is considered fixed in this commit. Backend authorization should still be checked independently.

### 2. Application status and tracker improvements

The current main-branch history also contains:
- Refreshing the signed-in student's application list when the tab regains focus and every 30 seconds, so recruiter status changes appear without a manual reload.
- Correcting the recruiter status update call to respect the interview-date column type.
- Handling asynchronous application status updates.

These changes are present in the main-branch commit history.

### 3. Blank-screen runtime fix

- The deployed site previously displayed a blank screen because the React app context provider referenced an undefined `loginAsRole` value.
- Removed the invalid `loginAsRole` reference from the provider value in `src/context/AppContext.tsx`.
- The user subsequently confirmed that the website loaded and worked again.
- Status: user-confirmed recovery.

### 4. Supabase authentication integration inspected

The current application context was inspected and showed Supabase Auth flows:
- Password sign-in through `supabase.auth.signInWithPassword`.
- Registration through `supabase.auth.signUp`.
- Session initialization through `supabase.auth.getSession()` and `onAuthStateChange`.
- Profile lookup by Supabase user ID and role-specific profile loading.
- Expected-role checking during login, with sign-out on role mismatch.
- Sign-out through Supabase Auth.

Older authentication/demo code and old bug reports should not automatically be treated as current defects; retest against the current deployed application and current code before reopening them.

## Supabase-side work and data checks

These are backend actions or observations, not source-code changes in this Git branch.

### 1. Timestamp handling

- Inspected `profiles.created_at`, `profiles.updated_at`, and the shared `set_updated_at()` trigger function.
- Changed the defaults for `profiles.created_at` and `profiles.updated_at` to `clock_timestamp()`.
- Updated `set_updated_at()` to assign `clock_timestamp()` to `NEW.updated_at`.
- The shared trigger also applies to the students table where attached.
- Verified stored values for the test student account `tirthgandhi1210@gmail.com`: the database values were stored as UTC instants and corresponded to Indian Standard Time after adding 5 hours 30 minutes.
- Important: PostgreSQL `timestamptz` stores an absolute instant; the UTC offset shown by a SQL editor is a display conversion. These trigger/default changes do not, by themselves, force every Supabase dashboard table grid to render timestamps in IST.
- Status: timestamp write/update behavior was checked; consistent IST display across every Supabase table remains a separate presentation/configuration task and must be verified table by table.

### 2. Job record testing

Two test job records were inspected in Supabase:
- `new job (2:50)`
- `new job (2:51)`

The inspected records showed the final approval states as Rejected and Approved respectively. Their timestamps were interpreted in IST for the test review. No job data was changed by the inspection.

### 3. Admin approval/rejection audit investigation

- The user tested approval of `new job (2:51)` and rejection of `new job (2:50)` using the admin account.
- The job records reflected the resulting statuses.
- A lookup in `public.platform_activities` for activity rows associated with that admin profile did not return matching approval/rejection events.
- Status: possible audit-log defect; not fully confirmed. Inspect the activity-writing code, policies, and table schema before deciding whether events are missing or merely stored under a different actor identifier/action format.

## Bug tracking

The following lists preserve the two separate bug lists maintained during testing. “Historical” means the issue was reported in an earlier version or code path and must be retested before being treated as a current production defect.

### List 1 — Main HIREVIA Bug List

| # | Issue | Priority | Current assessment |
|---|---|---|---|
| 1 | Student could advance their own application using “Next Stage” | Critical | Fixed in main commit `2fc4339`; retest deployed UI and backend authorization |
| 2 | Student application flow may allow applications despite not meeting the job's minimum CGPA | High | Previously identified; recheck current client and backend enforcement |
| 3 | Signing into an older account reportedly loaded the most recently registered account's data | Critical | Historical auth issue from older local/demo flow; retest with separate Supabase accounts |
| 4 | Login reportedly accepted any password of at least six characters | Critical | Historical auth issue from older local/demo flow; verify current Supabase Auth behavior |
| 5 | Demo login reportedly bypassed authentication | High | Historical auth issue; verify current UI and deployed build |
| 6 | Registration reportedly did not create/store a password credential | Critical | Historical auth issue; current Supabase sign-up flow was later inspected |
| 7 | Login reportedly did not perform an actual account lookup | Critical | Historical auth issue; current Supabase sign-in/profile lookup was later inspected |
| 8 | Admin job approval/rejection may not be written to the activity log | High | Needs investigation; final job statuses were visible, but matching activity rows were not found in the inspected query |

### List 2 — Remaining Authentication Bugs

| # | Issue | Priority | Current assessment |
|---|---|---|---|
| 1 | User could choose their own role at login, including Admin | Critical | Historical issue from older auth page; retest current role selection and server-side role enforcement |
| 2 | Login session was trusted from localStorage without backend verification | Critical | Historical issue from older auth state; current Supabase session initialization was later inspected; retest deployed behavior |

## Testing notes and follow-up

- The user confirmed the blank-screen website issue was resolved after the undefined provider reference was removed.
- The user tested account registration/sign-in flows with separate accounts and reported account/session behavior that led to the historical authentication bug list.
- The user tested job creation, editing, approval, and rejection using test records.
- The user requested IST timestamps across tables; database timestamp writes were adjusted and spot-checked, but a universal IST table-display result has not been established.
- Do not mark any “needs investigation” or “historical—retest” issue as fixed without a current reproducible test and code/backend verification.

## Scope of this branch

This branch contains the current `main` history plus this documentation file. Supabase database changes are not automatically included in Git history. If the backend SQL changes need reproducible deployment history, prepare and review a proper Supabase migration separately before applying it to another environment.
