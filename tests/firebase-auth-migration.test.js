import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const bridge = read('../supabase/migrations/20261215120000_add_firebase_identity_bridge.sql');
const rewrite = read('../supabase/migrations/20261216120000_firebase_profile_identity_authorization.sql');
const provision = read('../supabase/migrations/20261216143000_provision_firebase_accounts.sql');
const detach = read('../supabase/migrations/20261216150000_detach_profiles_from_supabase_auth.sql');
const pending = read('../supabase/migrations/20261216170000_firebase_pending_registrations.sql');
const config = read('../supabase/config.toml');
const savePending = read('../supabase/functions/firebase-save-pending-registration/index.ts');
const provisionFunction = read('../supabase/functions/firebase-provision-account/index.ts');

test('Firebase identity bridge preserves stable profile UUIDs and protects mappings', () => {
  assert.match(bridge, /firebase_uid text primary key/);
  assert.match(bridge, /profile_id uuid not null unique\s+references public\.profiles\(id\)/);
  assert.match(bridge, /enable row level security/i);
  assert.match(bridge, /revoke all on table public\.firebase_identity_links from anon, authenticated/i);
  assert.match(bridge, /claims ->> 'iss' = 'https:\/\/securetoken\.google\.com\/hirevia-3c9a6'/);
  assert.match(bridge, /claims ->> 'role' is distinct from 'authenticated'/);
});

test('identity rewrite excludes platform auth schema and resolver function', () => {
  assert.match(rewrite, /n\.nspname NOT IN \('pg_catalog', 'information_schema', 'extensions', 'auth'\)/);
  assert.match(rewrite, /p\.proname = 'current_profile_id'/);
  assert.match(rewrite, /public\.current_profile_id\(\)/);
  assert.match(rewrite, /ALTER POLICY/);
  assert.match(rewrite, /remaining_count > 0/);
});

test('new account provisioning is service-role-only and restricted to student/recruiter', () => {
  assert.match(provision, /lower\(coalesce\(p_role, ''\)\) not in \('student', 'recruiter'\)/i);
  assert.match(provision, /pg_advisory_xact_lock/);
  assert.match(provision, /insert into public\.firebase_identity_links/);
  assert.match(provision, /from public, anon, authenticated/i);
  assert.match(provision, /to service_role/i);
});

test('profiles auth foreign key removal does not delete or recreate profile records', () => {
  assert.match(detach, /ALTER TABLE public\.profiles DROP CONSTRAINT/i);
  assert.doesNotMatch(detach, /DELETE FROM public\.profiles/i);
  assert.doesNotMatch(detach, /TRUNCATE/i);
});

test('pending registrations are private, short-lived and server-managed', () => {
  assert.match(pending, /firebase_uid text primary key/i);
  assert.match(pending, /interval '48 hours'/i);
  assert.match(pending, /enable row level security/i);
  assert.match(pending, /revoke all on table public\.firebase_pending_registrations from public, anon, authenticated/i);
  assert.match(savePending, /verifyIdToken\(bearer, true\)/);
  assert.match(savePending, /firebase_pending_registrations/);
  assert.match(provisionFunction, /email_verified !== true/);
  assert.match(provisionFunction, /\.eq\("firebase_uid", decoded\.uid\)/);
  assert.match(provisionFunction, /\.delete\(\)\.eq\("firebase_uid", decoded\.uid\)/);
});

test('Firebase token Edge Functions have per-function gateway JWT settings', () => {
  for (const name of ['firebase-link-account', 'firebase-provision-account', 'firebase-save-pending-registration']) {
    assert.match(config, new RegExp('\\[functions\\.' + name + '\\][\\s\\S]*?verify_jwt = false'));
  }
});
