# HireVia — Backend Security & Release Readiness Review

**Review date:** 9 December 2026  
**Repository:** `shaikhfaizanstalt-ux/HIREVIA`  
**Supabase project:** `hire via backend`  
**Scope:** database authorization, authentication provisioning, recruiter/college workflows, assessment access, data integrity, automated checks, and deployment readiness.

## Final verified database posture

- All **19 of 19 public tables** have Row Level Security enabled.
- All **30 public SECURITY DEFINER functions** have an explicit pinned `search_path`; none are missing one.
- Anonymous execution is revoked for the reviewed SECURITY DEFINER functions. Trigger-only functions are not directly executable by browser roles.
- The Supabase security advisor flags 17 authenticated-callable SECURITY DEFINER functions. These are intentional application RPCs and policy helpers (including active-admin governance RPCs and caller-scoped read helpers); their caller checks and return scope were reviewed. This warning is not treated as a blanket reason to revoke required application RPC access.
- `project_admin_assignments` remains deny-by-default with RLS enabled and no direct policies. Access is through owner-validated governance functions.
- Leaked-password protection remains disabled in Supabase Auth and is an outstanding dashboard/plan configuration item.

## Security and workflow improvements merged to main

1. **Application eligibility:** application insertion checks student ownership, active/approved job state, deadline, and minimum CGPA at database level.
2. **Atomic governance audit:** job approval and organization verification audit events are written by database triggers in the same transaction as the governance change.
3. **Atomic assessment publishing:** assessment plus question creation is handled by one active-admin-validated RPC.
4. **Assessment read protection:** question access requires an active student or active admin; answer review requires an active student with an attempt for that assessment.
5. **Signup provisioning history:** the live Auth signup trigger is represented in migration history; it allowlists roles, rejects duplicate student email/college ownership, serializes normalized company matching, and provisions recruiter memberships.
6. **Recruiter memberships:** active recruiter members receive appropriately scoped company, job, applicant, application, and linked placement-drive access. Suspended recruiter profiles lose that access. Company profile edits target the actual member-linked company.
7. **Immutable ownership links:** non-admin users cannot reassign company, college, or student Auth profile ownership links.
8. **Notification integrity:** authenticated recipients can update only the `notifications.read` column; they cannot rewrite notification text or recipient identity.
9. **Application history retention:** browser roles cannot physically delete job rows (which would cascade-delete application history). The recruiter workflow closes/deactivates job postings instead.
10. **Verified academic eligibility:** students cannot self-edit CGPA, department, graduation year, or college affiliation. An authorized college owner or admin can correct verified academic fields.
11. **Placement-drive notifications:** the notification trigger has a pinned search path and no direct browser execution grant.
12. **Database typings:** `src/types/database.ts` is synchronized with the live Supabase schema and application RPC signatures.

## Live database regression checks

All tests below used synthetic users/records inside explicit transactions and ended with `ROLLBACK`; test fixtures were not retained.

- Assessment access: active student can read active assessment questions; suspended student row and suspended profile are denied.
- Signup provisioning: recruiter owner/member roles are provisioned; self-selected admin metadata is downgraded; duplicate student email and duplicate college ownership are rejected.
- Recruiter membership RLS: member can read/update its company, create/read pending jobs, read applicant/application records, update application status, and read a linked placement drive. After suspending the member, those access paths are denied.
- Ownership integrity: recruiter member cannot replace the company owner; college owner cannot replace the college owner; college owner cannot reassign a student's Auth profile.
- Notification integrity: recipient can set `read=true`; an attempt to change notification title fails with insufficient privilege.
- Job history: verified anonymous and authenticated roles have no physical DELETE privilege on `public.jobs`.
- Academic integrity: synthetic college owner can read their own student and correct CGPA/department/graduation year; the student then attempts to overwrite those fields and the trigger preserves the college-verified values.

## Automated validation

The repository uses Node's built-in test runner. CI executes:
- `npm test` — **13 security regression tests passed**.
- `npm run lint` — TypeScript check passed.
- `npm run build` — production Vite build passed.

Latest merged main commit: `c939482e42e6bf235aa30c8cac60dd5e3a10eeb4`.  
Post-merge GitHub Actions run **#48236658316** completed successfully.

## Supabase advisor findings still visible

| Finding | Current assessment |
|---|---|
| `project_admin_assignments` has RLS but no policies | Intentional deny-by-default; owner-only RPC access is retained. |
| 17 authenticated-callable SECURITY DEFINER functions | Required application RPCs and authorization helpers; keep grants narrow and continue reviewing function bodies. |
| Leaked-password protection disabled | Enable in Supabase Auth settings when available for the project/plan. |
| Eight indexes reported unused | Not removed. The current workload snapshot is too small to conclude they are unnecessary in production. |

## Remaining release checks

These items need external configuration, credentials, or human browser/assistive-technology testing and are not claimed complete:

1. **Vercel deployment:** not performed by this work. Member 1 owns the final deployment after all development tasks are complete.
2. **SMTP/email delivery:** configure a verified sender domain and SMTP credentials in Supabase's secure settings.
3. **Real-account end-to-end testing:** signup confirmation, login/logout, student/recruiter/college/admin journeys, resume upload/download, application decisions, assessment submission, and notification delivery.
4. **Responsive/accessibility testing:** manually verify 375 px, 768 px, and 1440 px layouts, keyboard-only navigation, screen-reader behavior, and contrast.
5. **Leaked-password protection:** enable in the Supabase Auth settings if supported by the project's plan.


## Supabase migration-history note

The live Supabase project has the reviewed schema changes applied, but its remote migration history is not yet a clean one-to-one mirror of the repository's migration filenames. Several older remote migration records do not have matching source migration files, and some tracked migration filenames use timestamps that differ from the version IDs recorded by Supabase when the migrations were applied through the connected database workflow.

**Do not run `supabase db push` against this project until the historical baseline is reconciled.** A future migration-maintenance task should create a verified baseline or reconcile the remote migration history with the source directory, then test a clean database bootstrap. This does not block the agreed Vercel-only frontend deployment because the current Supabase database already has the changes applied; it is a safeguard against accidental duplicate/incorrect migration execution later.

## Deployment boundary

No Vercel deployment or deployment retry was initiated. Production release remains assigned to Member 1, as agreed by the team.
