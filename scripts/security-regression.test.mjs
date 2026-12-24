import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = async (name) =>
  (await readFile(new URL(`../supabase/migrations/${name}`, import.meta.url), 'utf8'))
    .replace(/\s+/g, ' ')
    .toLowerCase();

test('new applications are checked against the job CGPA and publication rules', async () => {
  const sql = await migration('20261209043000_enforce_job_minimum_cgpa_on_application.sql');
  assert.match(sql, /create policy applications_insert_student_only/);
  assert.match(sql, /to authenticated with check/);
  assert.match(sql, /is_student_owner\(student_id\)/);
  assert.match(sql, /coalesce\(s\.cgpa, 0\) >= coalesce\(j\.min_cgpa, 0\)/);
  assert.match(sql, /j\.approval_status = 'approved'/);
  assert.match(sql, /j\.is_active = true/);
  assert.match(sql, /j\.deadline >= current_date/);
});

test('job approval audit is written by an atomic trigger, not a client follow-up', async () => {
  const sql = await migration('20261209050100_audit_job_approval_decisions_atomically.sql');
  assert.match(sql, /security definer set search_path = pg_catalog, public, auth, pg_temp/);
  assert.match(sql, /after update of approval_status on public\.jobs/);
  assert.match(sql, /insert into public\.platform_activities/);
  assert.match(sql, /revoke all on function public\.audit_job_approval_change\(\) from public, anon, authenticated/);
});

test('organization verification is audited and assessment publishing is admin-only and atomic', async () => {
  const sql = await migration('20261209050000_atomic_governance_and_assessment_publish.sql');
  assert.match(sql, /security definer set search_path = pg_catalog, public, auth, pg_temp/);
  assert.match(sql, /after update of verified on public\.companies/);
  assert.match(sql, /after update of verified on public\.colleges/);
  assert.match(sql, /insert into public\.platform_activities/);
  assert.match(sql, /if auth\.uid\(\) is null or not public\.is_admin\(\)/);
  assert.match(sql, /at least one assessment question is required/);
  assert.match(sql, /insert into public\.assessments/);
  assert.match(sql, /insert into public\.assessment_questions/);
  assert.match(sql, /revoke all on function public\.publish_assessment_with_questions\(jsonb, jsonb\) from public, anon/);
  assert.match(sql, /grant execute on function public\.publish_assessment_with_questions\(jsonb, jsonb\) to authenticated/);
});

test('placement-drive notification SECURITY DEFINER function has a pinned path and no direct client execute grant', async () => {
  const sql = await migration('20261209102000_harden_placement_drive_notification_search_path.sql');
  assert.match(sql, /alter function public\.notify_new_placement_drive\(\) set search_path = pg_catalog, public, pg_temp/);
  assert.match(sql, /revoke all on function public\.notify_new_placement_drive\(\) from public, anon, authenticated/);
});


test('assessment read RPCs require an active student or active admin and active student review ownership', async () => {
  const sql = await migration('20261209110000_harden_assessment_read_access.sql');
  assert.match(sql, /create or replace function public\.get_assessment_questions/);
  assert.match(sql, /p\.role = 'student'/);
  assert.match(sql, /p\.account_status = 'active'/);
  assert.match(sql, /s\.account_status = 'active'/);
  assert.match(sql, /public\.is_admin\(\)/);
  assert.match(sql, /create or replace function public\.get_assessment_attempt_review/);
  assert.match(sql, /join public\.assessment_attempts aa on aa\.student_id = s\.id/);
  assert.match(sql, /aa\.assessment_id = p_assessment_id/);
  assert.match(sql, /revoke all on function public\.get_assessment_questions\(uuid\) from public, anon/);
  assert.match(sql, /revoke all on function public\.get_assessment_attempt_review\(uuid\) from public, anon/);
});


test('auth signup provisioning rejects duplicate ownership and creates recruiter memberships safely', async () => {
  const sql = await migration('20261209120000_reconcile_auth_signup_provisioning.sql');
  assert.match(sql, /requested_role in \('student', 'recruiter', 'college'\)/);
  assert.match(sql, /a student record already uses this email address/);
  assert.match(sql, /pg_advisory_xact_lock\(hashtextextended\(normalized_org, 0\)\)/);
  assert.match(sql, /regexp_replace\(lower\(btrim\(c\.name\)\), '\[\^a-z0-9\]\+', '', 'g'\) = normalized_org/);
  assert.match(sql, /values\(matched_company_id, new\.id, 'owner'\)/);
  assert.match(sql, /values\(matched_company_id, new\.id, 'recruiter'\)/);
  assert.match(sql, /this institution is already linked to another college account/);
  assert.match(sql, /revoke all on function public\.handle_new_user\(\) from public, anon, authenticated/);
});


test('recruiter memberships grant scoped company, job, application, and drive access', async () => {
  const sql = await migration('20261209130000_enable_recruiter_company_memberships.sql');
  assert.match(sql, /create or replace function public\.is_company_member/);
  assert.match(sql, /cm\.profile_id = auth\.uid\(\)/);
  assert.match(sql, /cm\.membership_role in \('owner', 'recruiter'\)/);
  assert.match(sql, /p\.role = 'recruiter'/);
  assert.match(sql, /p\.account_status = 'active'/);
  assert.match(sql, /c\.account_status = 'active'/);
  assert.match(sql, /public\.is_company_member\(j\.company_id\)/);
  assert.match(sql, /join public\.company_memberships cm on cm\.company_id = j\.company_id/);
  assert.match(sql, /create policy companies_select_authenticated/);
  assert.match(sql, /create policy jobs_insert_recruiter_or_admin/);
  assert.match(sql, /create policy jobs_update_recruiter_or_admin/);
  assert.match(sql, /create policy applications_update_recruiter_or_admin/);
  assert.match(sql, /create policy placement_drives_select_scoped/);
  assert.match(sql, /s\.account_status = 'active'/);
});

test('company profile edits target the company row loaded through recruiter membership', async () => {
  const service = await readFile(new URL('../src/services/companyService.ts', import.meta.url), 'utf8');
  const context = await readFile(new URL('../src/context/AppContext.tsx', import.meta.url), 'utf8');
  assert.match(service, /updateOwnCompanyProfile\(companyId: string/);
  assert.match(service, /\.eq\('id', companyId\)/);
  assert.match(context, /updateOwnCompanyProfile\(liveCompany\.id, dbPatch\)/);
});


test('recruiter members can read pending and approved jobs for their own company', async () => {
  const sql = await migration('20261209131000_allow_recruiter_members_to_read_company_jobs.sql');
  assert.match(sql, /create policy jobs_select_scoped/);
  assert.match(sql, /public\.is_company_member\(company_id\)/);
  assert.match(sql, /approval_status = 'approved' and is_active = true/);
});


test('non-admin company, college, and student users cannot reassign Auth ownership links', async () => {
  const sql = await migration('20261209140000_protect_domain_profile_ownership_links.sql');
  assert.match(sql, /create or replace function public\.guard_org_governance_fields/);
  assert.match(sql, /new\.profile_id := old\.profile_id/);
  assert.match(sql, /new\.verified := old\.verified/);
  assert.match(sql, /new\.account_status := old\.account_status/);
  assert.match(sql, /create or replace function public\.guard_student_governance_fields/);
  assert.match(sql, /new\.eligible_for_drives := old\.eligible_for_drives/);
  assert.match(sql, /new\.college_id := old\.college_id/);
  assert.match(sql, /revoke all on function public\.guard_org_governance_fields\(\) from public, anon, authenticated/);
  assert.match(sql, /revoke all on function public\.guard_student_governance_fields\(\) from public, anon, authenticated/);
});


test('authenticated recipients can only update the notification read flag', async () => {
  const sql = await migration('20261209150000_limit_notification_updates_to_read_flag.sql');
  assert.match(sql, /revoke update on table public\.notifications from public, anon, authenticated/);
  assert.match(sql, /grant update \(read\) on table public\.notifications to authenticated/);
  const context = await readFile(new URL('../src/context/AppContext.tsx', import.meta.url), 'utf8');
  assert.equal((context.match(/\.update\(\{ read: true \}\)/g) || []).length, 2);
});


test('job deletion is disabled for browser clients to preserve application history', async () => {
  const sql = await migration('20261209160000_preserve_job_application_history.sql');
  assert.match(sql, /drop policy if exists jobs_delete_recruiter_or_admin/);
  assert.match(sql, /revoke delete on table public\.jobs from public, anon, authenticated/);
  const context = await readFile(new URL('../src/context/AppContext.tsx', import.meta.url), 'utf8');
  assert.match(context, /closeRecruiterJob\(jobId, liveCompany\.id\)/);
  assert.match(context, /Job posting closed\. Existing application history was retained\./);
});


test('students cannot self-edit verified academic fields; admin workflow owns updates', async () => {
  const sql = await migration('20261209170000_lock_student_academic_eligibility_fields.sql');
  assert.match(sql, /new\.department := old\.department/);
  assert.match(sql, /new\.graduation_year := old\.graduation_year/);
  assert.match(sql, /new\.cgpa := old\.cgpa/);
  assert.match(sql, /public\.is_college_owner\(old\.college_id\)/);
  const context = await readFile(new URL('../src/context/AppContext.tsx', import.meta.url), 'utf8');
  assert.match(context, /Only an administrator can update verified academic records/);
  assert.match(context, /session\.role !== 'admin'/);
  assert.match(context, /updateStudentAcademicRecord/);
  const studentPage = await readFile(new URL('../src/pages/student/StudentProfile.tsx', import.meta.url), 'utf8');
  assert.match(studentPage, /Verified Academic Record/);
  assert.doesNotMatch(studentPage, /setCgpa|setDepartment|setGraduationYear/);
  assert.doesNotMatch(context, /college coordinator/);
});

test('company interview prep is recruiter-owned, directly published, and isolated by company', async () => {
  const sql = await migration('20261221100000_company_owned_interview_prep.sql');
  assert.match(sql, /create table if not exists public\.interview_prep_assessments/);
  assert.match(sql, /create table if not exists public\.interview_prep_questions/);
  assert.match(sql, /status text not null default 'approved'/);
  assert.match(sql, /public\.is_company_member\(company_id\)/);
  assert.match(sql, /created_by = \(select public\.current_profile_id\(\)\)/);
  assert.match(sql, /public\.is_admin\(\)/);
  assert.match(sql, /status = 'approved'/);
  assert.match(sql, /create table if not exists public\.student_interview_prep_progress/);
  assert.match(sql, /create table if not exists public\.student_interview_prep_bookmarks/);
  assert.match(sql, /public\.is_student_owner\(student_id\)/);
  assert.match(sql, /create or replace function public\.submit_company_interview_prep/);
  assert.match(sql, /security invoker/);
  assert.match(sql, /jsonb_array_length\(p_questions\) < 1/);
  assert.match(sql, /grant execute on function public\.submit_company_interview_prep/);
  assert.doesNotMatch(sql, /pending_review/);
  assert.match(sql, /'approved', public\.current_profile_id\(\)/);
  assert.match(sql, /alter table public\.interview_prep_assessments enable row level security/);
  assert.match(sql, /alter table public\.interview_prep_questions enable row level security/);
});
