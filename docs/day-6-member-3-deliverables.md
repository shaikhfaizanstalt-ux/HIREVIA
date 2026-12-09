# HireVia Day 6 — Member 3 Deliverables
Date: 7 December 2026
Branch: main

## 1. Interview preparation question bank

A reusable starter question bank has been added at `src/data/interviewQuestionBank.ts`.
It contains 32 reviewed items: 8 Technical, 8 HR, 8 Aptitude & Reasoning, and 8 Programming. Each item has an ID, title, category, difficulty, question, answer, and optional explanation.

The collection is intentionally an interview-preparation study bank, not a timed quiz. HR answers are model structures/examples and should be personalized truthfully by each candidate.

### Coverage
- Technical: OOP, DBMS, C vs C++, SQL joins, REST/HTTP, ACID transactions, indexes, processes and threads.
- HR: self-introduction, strengths, selection rationale, teamwork challenge (STAR), career goals, receiving feedback, managing conflict, development areas.
- Aptitude & Reasoning: percentages, ratios, time and work, number series, logical ordering, weighted averages, probability, relative speed.
- Programming: variables/data types, loops, arrays, palindrome checks, binary search, Big-O, recursion, linked-list cycle detection.

## 2. Interview preparation module specification

### Existing product surface
The student navigation already contains **Assessments** at `/student/assessments`. That feature is a timed multiple-choice assessment runner with attempts and topic performance. The new interview-preparation experience should be a distinct study mode and should not replace or duplicate the timed assessment runner.

### Recommended MVP experience
1. Add a student navigation entry named **Interview Prep** and route `/student/interview-prep`.
2. Landing view: four category cards — Technical, HR, Aptitude & Reasoning, and Programming — with question counts.
3. Browse view: searchable/filterable question list; filters for category and difficulty (Beginner, Intermediate, Advanced).
4. Study view: show title, category, difficulty, question, and answer. Keep answer collapsed behind “Show answer” initially so learners can practise recall.
5. Navigation: Previous / Next controls, disabled at list boundaries; preserve the selected category and difficulty while navigating.
6. Progress: show “Question n of N” and a progress bar for the current filtered set. Persist reviewed question IDs and bookmarks per student record ID in Supabase, with account-scoped browser storage as a local fallback. Do not count merely opening a question as completion.
7. Empty states: explain when no questions match selected filters and provide a clear reset action.
8. Accessibility: keyboard-operable controls, visible focus, semantic headings, and answer text that works with screen readers.

### Suggested data contract
Use the `InterviewQuestion` and `INTERVIEW_QUESTION_BANK` exports in the new data file. Keep content static for the MVP; avoid a database migration until content editing, analytics, or cross-device progress requires persistence. If progress is later persisted, store it keyed to the authenticated profile ID and enforce ownership with RLS.

### Future scope: mock interviews
- Timed topic-specific sessions with a configurable number of questions.
- Randomized questions and difficulty mix.
- Record answers as text/audio only with explicit consent.
- Rubric-based feedback (structure, relevance, clarity, correctness), clearly labelled as practice feedback rather than a hiring decision.
- Attempt history, weak-topic recommendations, and optional company/role-specific question sets.

## 3. Admin functionality inspection and verification

### Existing system inspected
- Existing admin routes and UI are present: `/admin/*`, Admin Dashboard, Recruiters, Colleges, Job Approvals, Users, Assessments, Analytics.
- `AdminShell` calls `supabase.auth.getUser()`, then reads the matching `profiles.role`; non-admin or signed-out users are redirected to `/login`.
- The app context's admin queue loader additionally checks the authenticated user ID, profile role, and `account_status = 'Active'`.
- Recruiter/company verification UI exists and calls `toggleCompanyVerified`, which checks the app session role and updates `companies.verified` in Supabase.
- Job approval UI exists and calls `setJobApproval`; for an authenticated admin session it updates `jobs.approval_status`, `is_active`, and `rejection_reason` in Supabase.
- Database inspection shows RLS enabled on the inspected public tables. Company update policy requires `is_admin()` or company ownership; job update policy requires `is_admin()` or company ownership. Profile insert policy explicitly limits self-registration to student, recruiter, or college roles, not admin.

### Verification outcome
This was a repository and database configuration review, not a live browser test using admin credentials. No production approval/verification actions were triggered.

| Check | Result | Evidence / limitation |
|---|---|---|
| Admin login | Partially verified | Login uses Supabase password auth and checks profile role against the selected role; no credentialed browser sign-in performed. |
| Admin route access | Code-verified | AdminShell verifies Supabase user and profile role before rendering. |
| Recruiter verification | Code + policy inspected | UI action updates `companies.verified`; live action not executed. |
| Company approval | Partially verified | Existing company verification is the current approval control; there is no separately named company-approval workflow in the inspected admin screen. |
| Job approval | Code + policy inspected | UI writes approval status and active state to Supabase; live action not executed. |
| Unauthorized admin access | Partially verified | UI gate and RLS admin predicates exist. A real student-session negative test was not run. |
| Admin action audit | Needs fix/verification | Job approval path updates the job row but does not insert a durable `platform_activities` audit event. Prior user testing also found no matching persisted admin activity entry. |

### Admin issues found
- **High — account suspension helper is local-only.** `setAccountStatus` updates React state and a local activity feed; it does not persist company/student/college account status to Supabase. The recruiter admin screen exposes Suspend/Activate through this helper. This can show a success toast while the database remains unchanged.
- **High — admin job decisions lack durable audit records.** The Supabase branch of `setJobApproval` updates the job but does not insert a `platform_activities` row. This matches the earlier reported inability to trace who approved/rejected the test jobs.
- **Medium — admin route gate does not check account status.** `AdminShell` checks role but not `account_status`; the context queue loader does check Active status. Ensure the route gate and backend policies consistently deny suspended admins. Database RLS remains the security boundary.
- **Medium — company approval terminology is unclear.** The current action is recruiter/company verification (`companies.verified`), not a separate company approval state. Product labels and expected workflow should be agreed with the backend/product owners before adding another status.

## 4. Quality assurance report

### Scope and method
Reviewed main-branch React routes, auth/context code, student/recruiter/admin navigation, selected admin action handlers, Supabase table definitions, RLS policies, and Supabase security/performance findings. This is static/code and database-configuration QA. Registration, sign-in, logout, profile editing, and dashboard navigation were not exercised in a real browser session; no test accounts or production data were modified.

### Checks
| Area | Status | Notes |
|---|---|---|
| Student registration | Code inspected; runtime not tested | Supabase signUp path; confirmation may be required. |
| Recruiter registration | Code inspected; runtime not tested | Uses same Supabase signUp path; role metadata supplied by client, profile provisioning must be verified server-side. |
| Login / logout | Code inspected; runtime not tested | Password sign-in, profile lookup by auth user ID, role mismatch signs out; logout calls Supabase signOut. |
| Student dashboard | Not runtime tested | Student shell route exists. |
| Recruiter dashboard | Not runtime tested | Recruiter shell route exists. |
| Profile functionality | Not runtime tested | Student/recruiter profile paths exist; save handlers require end-to-end validation. |
| Navigation | Code inspected | Student, recruiter, and admin shells define role-specific routes/nav. |
| Role-based access | Partially verified | AdminShell checks profile role; DB RLS policies inspected. Test direct URL access with a student account. |
| Supabase connections | Configuration inspected | Supabase client imported in app context; live network/auth workflow not exercised. |

### Bugs / risks
1. **High — Suspend/Activate is not persisted.** Steps: sign in as admin; open Admin → Recruiters; click Suspend for an active company. Expected: company account status updates in Supabase and access is revoked. Actual: `setAccountStatus` only changes in-memory state and local activity; no Supabase update is sent.
2. **High — Job approval/rejection audit trail is not durable.** Steps: sign in as admin; approve or reject a pending job; inspect `platform_activities` for an event tied to the acting admin. Expected: immutable/persisted actor, action, target, timestamp. Actual: authenticated Supabase code updates the job row only; no activity insert is made in this handler.
3. **Medium — Admin route guard omits account status.** Steps: suspend an admin profile, retain an authenticated session, and navigate directly to `/admin`. Expected: suspended admin is denied. Actual: AdminShell's route-level check only tests role; other context logic checks Active, so behavior is inconsistent and needs a runtime test.
4. **Medium — Registration provisioning needs an end-to-end check.** Steps: register a new student and recruiter with email confirmation enabled; confirm email; sign in; inspect profile and role-specific row. Expected: one correctly linked profile and student/company record, with recruiter unverified by default. Actual: client registration calls Supabase Auth signUp; provisioning is not proven by the frontend call alone.
5. **Medium — Admin recruiter list may rely on stale in-memory state after action.** Steps: change company verification, refresh the admin screen, and compare status with Supabase. Expected: database and UI remain consistent. Actual: handler writes Supabase and updates React state, but a fresh reload test was not performed.

### Supabase advisor findings
The project's warning-level checks include: multiple RLS policies on several tables, repeated per-row evaluation of auth helper calls in policies, and SECURITY DEFINER functions callable by authenticated users. These are advisory findings requiring review of each function's intended exposure; do not blindly revoke functions used by the application. The mutable search_path warning for `public.set_updated_at` should also be reviewed.

## 5. Completed tasks
- Inspected existing student assessment feature to avoid duplicating it.
- Added a structured 15-question interview question bank in TypeScript.
- Defined the Interview Prep MVP, navigation, filtering, answer reveal, navigation, progress, accessibility, and mock-interview roadmap.
- Inspected existing admin routes, recruiter verification, job approval handlers, relevant RLS policies, and Supabase advisor findings.
- Documented QA scope, untested flows, findings, severity, and next actions.

## 6. Remaining work for Day 7
1. Frontend: implement and integrate `/student/interview-prep` using the new question bank; add category, difficulty, search, answer reveal, navigation, and progress.
2. Backend: make account suspension/activation persist through an admin-authorized Supabase update/RPC; confirm RLS and audit it.
3. Backend: add durable audit logging for company verification and job approval/rejection, recording actor profile ID, action, target, and timestamp.
4. Security: make AdminShell deny suspended admin accounts and confirm the same restriction in RLS/server-side checks.
5. QA: run a browser test matrix with dedicated student, recruiter, and admin accounts, including direct URL access and negative permission tests.
6. Registration: verify Auth confirmation, profile creation, and linked student/company row provisioning for both roles.
7. Run `npm run lint` and `npm run build` in the project environment; those commands were not available through the GitHub connector in this review.


## 7. Day 7 implementation update — 7 December 2026

The following implementation work has now been committed to `main`:

- **Interview Prep UI implemented:** added `src/pages/student/StudentInterviewPrep.tsx`, registered `/student/interview-prep`, and added the Interview Prep student navigation item. It includes category and difficulty filters, text search, question selection, answer reveal, previous/next controls, reviewed-question markers, and progress by category and overall.
- **Progress persistence:** reviewed question IDs are saved in browser local storage. This is deliberately device/browser-local for this MVP; it is not yet synced to a profile or across devices.
- **Account suspension/activation persistence:** the admin helper now confirms the current Supabase user and active admin profile, updates the target student/company/college account status in Supabase, synchronizes linked profile account status (and recruiter membership profiles), and records an admin activity event. If audit logging or linked-profile synchronization fails, the UI reports that explicitly rather than claiming full success.
- **Job decision audit:** successful Supabase-backed approve/reject actions now insert a `platform_activities` row containing the acting admin profile ID and a target-specific action string.
- **Organization verification audit:** recruiter/company and college verify/unverify actions now also write durable activity events.
- **Suspended-account route protection:** both `AdminShell` and the shared `DashboardLayout` now require `profiles.account_status = 'Active'` in addition to the matching role. The app session restore path also rejects inactive profiles.

### Updated verification status

These changes were committed, and the existing GitHub Actions CI workflow was observed starting for the latest main-branch commit. The CI result must be checked before treating type-check/build as passed. No browser session was driven and no production account was suspended, verified, or job approval changed as part of this implementation.

The audit records use the existing `platform_activities` table and its existing admin-only RLS policy; no database schema migration was required. The table stores the target identifier inside the action text because the existing schema has no dedicated target-type/target-ID columns.

### Remaining user-run website tests

1. Sign in as a student and open **Interview Prep**. Try all three categories, each difficulty, search, reveal answers, Previous/Next, and mark/unmark reviewed. Refresh and confirm progress remains in the same browser.
2. Sign in as an admin and suspend a test recruiter/company. Confirm both the organization `account_status` and linked `profiles.account_status` become `Suspended`; confirm that account is denied on refresh. Then reactivate it.
3. Repeat the suspend/reactivate check for a test student and college account if available.
4. Approve and reject test jobs; inspect `platform_activities` and confirm the admin actor, action, target ID, and timestamp are recorded.
5. Verify/unverify a test company and college; confirm corresponding activity records.
6. Try opening `/admin` with a student account and try opening another role's route directly. Each should redirect to login.
7. Complete student/recruiter registration, email confirmation, login/logout, and profile-save checks with dedicated test accounts.

### Known remaining limitations / items not changed

- Browser-local Interview Prep progress does not follow a user to another device/browser and can be cleared with browser storage.
- Suspending an account updates its profile status, so route access is denied on the next workspace check/refresh; an already-open session is not forcibly revoked remotely by this client-side change.
- Existing Supabase advisor warnings about SECURITY DEFINER function execution, mutable search_path, and overlapping/per-row RLS policies remain. They were not modified because several functions are used by current application authorization and assessment workflows; blanket revocation could break or weaken the application.
- Registration provisioning and live negative-permission tests still require real browser sessions and test accounts.


## 8. Member 3 task completion update — 8 December 2026

### Question bank expansion
- Expanded the bank from 15 to **32 questions**.
- Added the required fourth category, **Programming**.
- Current live Supabase question counts:
  - Technical: 8
  - HR: 8
  - Aptitude & Reasoning: 8
  - Programming: 8
- Every question has an answer; each has an explanation/tip.
- All three difficulty levels are represented across the question bank.
- Added migration `20261208093000_member_3_interview_question_bank_expansion.sql`, which expands the category constraint and inserts the additional 17 questions.
- The migration was applied successfully to the connected HireVia Supabase project. A verification query confirmed 32 active questions and the four expected categories.

### Per-student progress
- The existing Member 2 migration created `student_interview_progress` and `student_interview_bookmarks`, each linked to a `students.id` with unique (student_id, question_id) constraints.
- RLS policies restrict student reads/writes to the owning student record; admins can read. The Interview Prep page loads progress/bookmarks using the signed-in profile's linked student ID and persists review/bookmark changes to these tables.
- Browser fallback keys are also suffixed with the authenticated profile ID, preventing two signed-in student profiles in the same browser from sharing local progress.
- **Code/database implementation is complete; a real two-account browser switch test remains for Tirth.** Use two different student accounts, mark different questions in each, sign out/in between them, and verify each account sees only its own progress.

### Admin verification workflow — user-run test
Tirth reported that the Recruiters page navigation and all action buttons work. He successfully tested Verify, Revoke Verify, Suspend, and Activate; after refreshing, the status changes remained correct. The UI displayed the confirmation that the account was suspended and linked sign-in access was updated. This is recorded as a user-confirmed browser test, not an automated browser test.

### Interview Prep interface — user-run test
Tirth reported that the Interview Prep interface was working perfectly during his test of the initial version. The expanded Programming category and 32-question bank have now been deployed to the database and code; the updated live interface should be refreshed and checked once more.

### Remaining manual verification
1. Refresh the live Interview Prep page and confirm all four categories appear, including Programming, with eight questions each.
2. Verify all difficulty filters and a sample answer/explanation in each category.
3. Use two separate student accounts to prove progress/bookmarks remain isolated after switching accounts and signing back in.
4. Continue admin checks only if required beyond the assigned recruiter verification workflow (the Recruiters workflow has been user-tested and passed).
5. Capture any new UI/data mismatch as a bug with reproduction steps and screenshot.

### Current bug report disposition
- Previously identified account suspension persistence issue: implementation updated to write organization/student/college account status and linked profile status to Supabase; Tirth's recruiter suspend/reactivate browser test passed.
- Previously identified missing durable job decision audit: implementation now writes platform activity records for successful Supabase-backed job decisions. Live approve/reject audit verification remains untested.
- Previously identified missing verification audit: implementation writes platform activity records for company and college verification changes. Live activity-record verification remains untested.
- Interview Prep progress isolation: implementation is keyed to student IDs in Supabase and profile IDs in local fallback; two-account end-to-end verification remains pending.
- No new bug was reported during Tirth's recruiter workflow and initial Interview Prep tests.
