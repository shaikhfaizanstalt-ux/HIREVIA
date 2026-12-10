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
  const sql = await migration('20261209050000_audit_job_approval_decisions_atomically.sql');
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


test('students cannot self-edit verified CGPA, department, graduation year, or college affiliation', async () => {
  const sql = await migration('20261209170000_lock_student_academic_eligibility_fields.sql');
  assert.match(sql, /new\.department := old\.department/);
  assert.match(sql, /new\.graduation_year := old\.graduation_year/);
  assert.match(sql, /new\.cgpa := old\.cgpa/);
  assert.match(sql, /public\.is_college_owner\(old\.college_id\)/);
  const context = await readFile(new URL('../src/context/AppContext.tsx', import.meta.url), 'utf8');
  assert.match(context, /Academic records are maintained by your college coordinator/);
  assert.match(context, /updateStudentAcademicRecord/);
  const studentPage = await readFile(new URL('../src/pages/student/StudentProfile.tsx', import.meta.url), 'utf8');
  assert.match(studentPage, /Verified Academic Record/);
  assert.doesNotMatch(studentPage, /setCgpa|setDepartment|setGraduationYear/);
  const collegePage = await readFile(new URL('../src/pages/college/CollegeStudents.tsx', import.meta.url), 'utf8');
  assert.match(collegePage, /Save verified record/);
});


test('college coordinators can edit institution profile fields without changing admin governance fields', async () => {
  const service = await readFile(new URL('../src/services/collegeService.ts', import.meta.url), 'utf8');
  const context = await readFile(new URL('../src/context/AppContext.tsx', import.meta.url), 'utf8');
  const shell = await readFile(new URL('../src/pages/college/CollegeShell.tsx', import.meta.url), 'utf8');
  const profile = await readFile(new URL('../src/pages/college/CollegeProfileSettings.tsx', import.meta.url), 'utf8');
  const sql = await migration('0001_initial_schema.sql');
  assert.match(service.toLowerCase(), /updateowncollegeprofile/);
  assert.match(service.toLowerCase(), /\.eq\('id', collegeid\)/);
  assert.match(context.toLowerCase(), /session\?\.role !== 'college'/);
  assert.match(context.toLowerCase(), /updateowncollegeprofile\(livecollege\.id, dbpatch\)/);
  assert.match(shell.toLowerCase(), /collegeprofilesettings/);
  assert.match(profile.toLowerCase(), /save college profile/);
  assert.match(sql, /create policy colleges_update_owner_or_admin/);
  assert.match(sql, /public\.is_college_owner\(id\) or public\.is_admin\(\)/);
});

test('students can load only their institution placement drives and see eligibility status', async () => {
  const context = await readFile(new URL('../src/context/AppContext.tsx', import.meta.url), 'utf8');
  const studentPage = await readFile(new URL('../src/pages/student/StudentPlacementDrives.tsx', import.meta.url), 'utf8');
  const shell = await readFile(new URL('../src/pages/student/StudentShell.tsx', import.meta.url), 'utf8');
  const sql = await migration('0001_initial_schema.sql');
  const notifications = await migration('20261209070000_honor_drive_eligibility_in_notifications.sql');
  assert.match(context.toLowerCase(), /if \(isstudent\) \{[\s\S]*?add\('drives'/);
  assert.match(studentPage.toLowerCase(), /drive\.collegeid === activestudent\.collegeid/);
  assert.match(studentPage.toLowerCase(), /eligiblefordrives/);
  assert.match(studentPage.toLowerCase(), /drive\.eligibledepartments\.includes/);
  assert.match(studentPage.toLowerCase(), /activestudent\.cgpa < drive\.mincgpa/);
  assert.match(shell.toLowerCase(), /studentplacementdrives/);
  assert.match(sql, /s\.college_id = placement_drives\.college_id/);
  assert.match(notifications, /s\.eligible_for_drives is true/);
});

test('college dashboard and reports use institution cohort data instead of seeded demo analytics', async () => {
  const dashboard = await readFile(new URL('../src/pages/college/CollegeDashboard.tsx', import.meta.url), 'utf8');
  const reports = await readFile(new URL('../src/pages/college/CollegeReports.tsx', import.meta.url), 'utf8');
  assert.match(dashboard.toLowerCase(), /cohortapplications/);
  assert.match(dashboard.toLowerCase(), /monthlyplacementseries/);
  assert.match(dashboard.toLowerCase(), /collegedrives\.map/);
  assert.doesNotMatch(dashboard, /MONTHLY_PLACEMENT_SERIES/);
  assert.match(reports.toLowerCase(), /collegestudentids/);
  assert.match(reports.toLowerCase(), /collegeapplications/);
  assert.doesNotMatch(reports, /MONTHLY_PLACEMENT_SERIES/);
});

test('workspace records synchronize from database events with a polling fallback', async () => {
  const context = await readFile(new URL('../src/context/AppContext.tsx', import.meta.url), 'utf8');
  assert.match(context, /postgres_changes/);
  assert.match(context, /table: 'students'/);
  assert.match(context, /table: 'placement_drives'/);
  assert.match(context, /table: 'applications'/);
  assert.match(context, /table: 'notifications'/);
  assert.match(context, /setInterval\(\(\) => \{ void refreshSyncedData\(\); \}, 30000\)/);
});
