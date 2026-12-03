# HIREVIA — Backend & Database Verification Report

**Verification date:** 3 December 2026  
**Supabase project:** `iublrxjhjixalglonfka`

## Executive summary

The remote Supabase database is reachable and contains the expected HIREVIA backend structure. The schema has 13 public tables, RLS is enabled on all 13, 42 policies are present, and 15 foreign-key constraints were inspected.

Basic authenticated-role SELECT and INSERT checks were performed. The SELECT check returned only the signed-in user's own profile. A temporary report INSERT succeeded and was rolled back, so no test row was retained.

**The database verification is substantially complete, but this is not a clean production sign-off.** Outstanding findings include exposed SECURITY DEFINER function permissions, unsynchronized migration history, and missing role-specific test data.

## 1. Supabase configuration

- Project ID: `iublrxjhjixalglonfka`
- Project status previously observed: `ACTIVE_HEALTHY`
- PostgreSQL version previously observed: `17.12.0.002`
- Supabase CLI: `3.5.0`
- Remote database inspection was performed through the connected Supabase integration.
- Local Docker was unavailable; remote inspection did not require it.

## 2. Public tables

The 13 public tables are:

1. `profiles`
2. `colleges`
3. `companies`
4. `students`
5. `jobs`
6. `applications`
7. `assessments`
8. `assessment_questions`
9. `assessment_attempts`
10. `placement_drives`
11. `notifications`
12. `reports`
13. `platform_activities`

RLS is enabled on all 13 tables.

## 3. Foreign-key relationships

15 foreign keys were inspected:

| Child table.column | References |
|---|---|
| `profiles.id` | `auth.users.id` |
| `colleges.profile_id` | `profiles.id` |
| `companies.profile_id` | `profiles.id` |
| `students.profile_id` | `profiles.id` |
| `students.college_id` | `colleges.id` |
| `jobs.company_id` | `companies.id` |
| `applications.job_id` | `jobs.id` |
| `applications.student_id` | `students.id` |
| `assessment_questions.assessment_id` | `assessments.id` |
| `assessment_attempts.assessment_id` | `assessments.id` |
| `assessment_attempts.student_id` | `students.id` |
| `placement_drives.college_id` | `colleges.id` |
| `notifications.recipient_profile_id` | `profiles.id` |
| `reports.reporter_profile_id` | `profiles.id` |
| `platform_activities.actor_profile_id` | `profiles.id` |

`students.college_id` is required (`NOT NULL`), so a student row cannot be created until a real college row exists.

## 4. RLS policy inventory

42 policies were found, all targeting `authenticated`:

| Table | Policies |
|---|---:|
| `profiles` | 4 |
| `colleges` | 4 |
| `companies` | 4 |
| `students` | 4 |
| `jobs` | 4 |
| `applications` | 4 |
| `assessments` | 2 |
| `assessment_questions` | 1 |
| `assessment_attempts` | 2 |
| `placement_drives` | 4 |
| `notifications` | 4 |
| `reports` | 4 |
| `platform_activities` | 1 |
| **Total** | **42** |

The policies scope normal profile/student access to the owner and relevant organization roles, restrict governance actions to admins, and protect assessment answer keys from direct student SELECT.

## 5. Test results

### SELECT — passed (simulated authenticated DB role)

A transaction was run as the `authenticated` database role with the test user's JWT claims:

- `auth.uid()` matched the test user's profile ID.
- Own profile rows visible: **1**.
- Own student rows visible: **0**.
- Visible reports for that user: **0**.

This verifies the tested SELECT predicates in a simulated authenticated database session. It is not a full browser/client sign-in test.

### INSERT — passed (temporary row, rolled back)

A temporary report was inserted as the `authenticated` database role using the same user's JWT claims:

- INSERT succeeded.
- The report actor trigger populated `reporter_profile_id` with the authenticated user's profile ID.
- The transaction was rolled back immediately.
- No test report remains in the database.

This verifies one authenticated INSERT path, not every table or role.

## 6. Current profile and data state

Latest observed counts:

| Table | Rows |
|---|---:|
| `profiles` | 1 |
| `students` | 0 |
| `colleges` | 0 |
| `companies` | 0 |
| `reports` | 0 |
| `platform_activities` | 0 |

The existing Auth user has a matching `profiles` row with role `student`. No linked `students` row exists. No college or company records currently exist.

Do not create fake college/company records to force a student INSERT. A valid college record and real profile workflow are required first.

## 7. Migration status — action required

Local migration files `0001_initial_schema.sql` and `0002_governance_logs.sql` exist. The remote Supabase migration listing returned an empty list; the CLI previously showed local versions `0001` and `0002` with no matching remote entries.

This means migration history is not synchronized. It does **not** prove that the SQL is absent from the database: the live database already contains the tables, policies, functions, and triggers.

Do not blindly run `db push` or migration repair. First compare the full local migration SQL with the live schema and function definitions. Migration repair records history; it does not execute SQL.

## 8. Security and performance findings

The Supabase linter reported:

- **18 SECURITY DEFINER functions callable by `anon`.**
- **18 SECURITY DEFINER functions callable by `authenticated`.**
- Trigger-only functions are exposed for direct execution and should be restricted.
- Some authenticated helper/RPC functions may intentionally need authenticated execution for RLS or client RPC use. Keep only the minimum required grants.
- `public.set_updated_at` has no fixed function-level `search_path`.
- Two tables have multiple permissive SELECT policies: `assessment_attempts` and `assessments`.
- `platform_activities.actor_profile_id` has no covering index.
- 22 indexes were reported unused; with very low row counts, this is not a reason to drop them now.
- Leaked-password protection is disabled in Auth settings.

Recommended next security work:
1. Revoke `EXECUTE` from `anon` on SECURITY DEFINER helpers/RPCs unless a public use case is explicitly required.
2. Revoke client execution from trigger-only functions (`guard_*`, `handle_new_user`, `populate_report_actor`, `rls_auto_enable`, and `set_updated_at`) while preserving trigger/event-trigger operation.
3. Keep authenticated execution only for helper functions required by RLS and RPC functions intended for signed-in clients.
4. Set a safe fixed `search_path` for `set_updated_at`.
5. Re-run the Supabase linter and test the required client RPCs.

**No live security DDL was applied during this verification.** Permission changes should be deployed as a reviewed migration.

## 9. Additional live database object

An event trigger named `ensure_rls` calls `rls_auto_enable()` at `ddl_command_end` and automatically enables RLS on new public tables. This is an extra live object not present in the two local migrations inspected. Preserve and document it; do not remove it during migration cleanup.

## 10. Final task checklist

| Assigned item | Result |
|---|---|
| Review Supabase configuration | Done |
| Verify migration state | Done — mismatch identified; reconciliation remains |
| Check student/recruiter profile tables | Done — tables exist; role-specific data is absent |
| Verify foreign-key relationships | Done — 15 inspected |
| Review RLS policies | Done — 42 inspected |
| Test SELECT | Done — authenticated-role simulation passed |
| Test INSERT | Partially done — report INSERT path passed and rolled back |
| Verify profile creation/data relationships | Done — Auth/profile match; student record missing |
| Document DB structure | Done — this report |

## Overall conclusion

The structural review and basic RLS smoke tests are complete. Report the assigned database verification as **completed with outstanding findings**, not as a clean production sign-off. Remaining work is to reconcile migration history safely, harden function permissions, and run role-specific end-to-end INSERT tests after valid college/recruiter test records and workflows are available.
