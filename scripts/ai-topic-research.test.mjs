import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('topic requests are authenticated and restricted to active students', () => {
  const source = read('../supabase/functions/hirevia-topic-research/index.ts');
  assert.match(source, /authClient\.auth\.getUser\(token\)/);
  assert.match(source, /profile\?\.role !== "student"/);
  assert.match(source, /profile\??\.account_status !== "Active"/);
  assert.match(source, /body\.action === "request"/);
  assert.match(source, /status: "pending_review"/);
  assert.match(source, /created_by: caller\.profileId/);
});

test('Admins can create published topics without an AI provider', () => {
  const source = read('../supabase/functions/hirevia-topic-research/index.ts');
  assert.match(source, /body\.action === "admin_create"/);
  assert.match(source, /profile\?\.role !== "admin"/);
  assert.match(source, /status: "published"/);
  assert.match(source, /reviewed_by: caller\.profileId/);
  assert.match(source, /safeConcepts\.length < 3/);
  assert.match(source, /safeQuestions\.length < 4/);
  assert.match(source, /safeSources\.length < 1/);
  assert.doesNotMatch(source, /GEMINI_API_KEY/);
  assert.doesNotMatch(source, /generativelanguage\.googleapis\.com/);
});

test('Student requests and Admin publishing use the existing topic table', () => {
  const migration = read('../supabase/migrations/20261219155343_add_ai_preparation_topics.sql');
  const student = read('../src/pages/student/StudentAIPreparation.tsx');
  const admin = read('../src/pages/admin/AdminAITopicReview.tsx');
  assert.match(migration, /Active platform admins can review AI topics/);
  assert.match(student, /action: 'request'/);
  assert.match(student, /status === 'published'/);
  assert.match(admin, /action: 'admin_create'/);
  assert.match(admin, /reviewed_by: adminProfileId/);
  assert.match(admin, /status: 'published'/);
});

test('Student and Admin topic routes remain registered', () => {
  const studentShell = read('../src/pages/student/StudentShell.tsx');
  const adminShell = read('../src/pages/admin/AdminShell.tsx');
  assert.match(studentShell, /ai-preparation/);
  assert.match(adminShell, /ai-topic-review/);
});

test('Firebase identities are verified server-side before resolving a HireVia profile', () => {
  const source = read('../supabase/functions/hirevia-topic-research/index.ts');
  const config = read('../supabase/config.toml');
  assert.match(source, /verifyIdToken\(token, true\)/);
  assert.match(source, /firebase_identity_links/);
  assert.match(source, /FIREBASE_SERVICE_ACCOUNT_JSON/);
  assert.match(source, /decoded\.email_verified !== true/);
  assert.match(config, /\[functions\.hirevia-topic-research\][\s\S]*verify_jwt = false/);
});

test('Admin topic review uses the app profile identity, not Supabase Auth-only getUser', () => {
  const review = read('../src/pages/admin/AdminAITopicReview.tsx');
  const shell = read('../src/pages/admin/AdminShell.tsx');
  assert.match(review, /session\?\.role === 'admin' \? session\.userId/);
  assert.match(review, /reviewed_by: adminProfileId/);
  assert.match(shell, /session\.userId/);
  assert.doesNotMatch(review, /supabase\.auth\.getUser/);
  assert.doesNotMatch(shell, /supabase\.auth\.getUser/);
});
