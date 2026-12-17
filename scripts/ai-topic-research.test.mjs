import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('AI topic research requires a valid active Student session', () => {
  const source = read('../supabase/functions/hirevia-topic-research/index.ts');
  assert.match(source, /authClient\.auth\.getUser\(token\)/);
  assert.match(source, /profile\?\.role !== "student"/);
  assert.match(source, /profile\.account_status !== "Active"/);
});

test('AI topic research requires grounded sources and Admin approval', () => {
  const source = read('../supabase/functions/hirevia-topic-research/index.ts');
  const migration = read('../supabase/migrations/20261216090000_add_ai_preparation_topics.sql');
  assert.match(source, /groundingMetadata/);
  assert.match(source, /sources\.length === 0/);
  assert.match(source, /status: "pending_review"/);
  assert.match(migration, /status in \('pending_review', 'published', 'rejected'\)/);
  assert.match(migration, /Active platform admins can review AI topics/);
});

test('AI topic review and student routes are registered', () => {
  const studentShell = read('../src/pages/student/StudentShell.tsx');
  const adminShell = read('../src/pages/admin/AdminShell.tsx');
  assert.match(studentShell, /ai-preparation/);
  assert.match(adminShell, /ai-topic-review/);
});
