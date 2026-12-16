# HIREVIA local Supabase migration testing (Windows)

This guide runs HIREVIA's database migrations against a disposable Supabase stack on your own computer. It does not connect to or change the hosted production database.

## Safety rules

- Stay on the Git branch `feat/firebase-auth-migration`.
- Do **not** run `supabase link`, `supabase db push`, `supabase db reset --linked`, or `supabase functions deploy`.
- For this test, use only `npx supabase` commands shown below. The repo already includes the Supabase CLI as a development dependency.
- Never paste Firebase service-account JSON, Supabase service-role keys, or production database passwords into chat or commit them to Git.
- Local Supabase uses Docker containers and local default credentials. Keep it on your own machine; do not expose it to the internet.

## 1. Prepare your computer

1. Install Docker Desktop for Windows from the official Docker site: https://docs.docker.com/desktop/setup/install/windows-install/
2. Start Docker Desktop and wait until it reports that the engine is running.
3. Open the HIREVIA repository in VS Code.
4. In the VS Code terminal, confirm the branch:

   ```powershell
   git branch --show-current
   ```

   It must print `feat/firebase-auth-migration`. If not, switch to it:

   ```powershell
   git switch feat/firebase-auth-migration
   git pull
   ```

5. Install the repository dependencies if needed:

   ```powershell
   npm ci
   ```

6. Confirm the bundled CLI is available:

   ```powershell
   npx supabase --version
   npx supabase --help
   ```

## 2. Start the local Supabase stack

From the HIREVIA repository root:

```powershell
npx supabase start
```

The first run downloads Docker images and may take several minutes. When it finishes, it prints local URLs and credentials. The local Studio normally runs at `http://127.0.0.1:54323`; the local database normally listens on `127.0.0.1:54322`.

Check status:

```powershell
npx supabase status
```

## 3. Apply the complete migration chain locally

**This command resets only the local Supabase database** and replays every migration in `supabase/migrations`. It deletes local database data, which is expected for this disposable test.

```powershell
npx supabase db reset
```

Do not add `--linked` or `--db-url`. If the command fails, stop and save the full terminal output. Do not try the same migration against the hosted project.

## 4. Run the repository checks

In a second terminal (or after the migration reset completes):

```powershell
npm test
npm run lint
npm run build
```

These checks complement, but do not replace, the database migration execution.

## 5. Inspect the local schema

Open local Supabase Studio at `http://127.0.0.1:54323`. In its SQL Editor, run this read-only verification query:

```sql
select
  to_regclass('public.firebase_identity_links') as identity_bridge_table,
  to_regclass('public.firebase_pending_registrations') as pending_registration_table,
  to_regprocedure('public.current_profile_id()') as profile_identity_resolver,
  to_regprocedure('public.provision_firebase_profile(text,text,text,text,text,jsonb)') as provisioning_rpc;
```

All four columns should return non-null values.

Then run:

```sql
select count(*) as remaining_direct_auth_uid_policies
from pg_policies
where schemaname in ('public', 'storage')
  and (
    coalesce(qual, '') ~* 'auth\\s*\\.\\s*uid\\s*\\('
    or coalesce(with_check, '') ~* 'auth\\s*\\.\\s*uid\\s*\\('
  );
```

Expected result: `0`. This checks policy expressions only; the migration itself also validates its rewrite.

## 6. Stop the local stack when finished

```powershell
npx supabase stop
```

This stops local containers while preserving their local data. You can restart later with `npx supabase start`.

## What to send back if anything fails

Send the complete error text from the terminal, plus the command that produced it. Do not send secret values. We will fix the migration locally before any discussion of production rollout.

## What this local test does not prove

- It does not test Firebase sign-in against real Firebase users.
- It does not validate Firebase Admin credentials or the live Firebase project's email templates.
- It does not replace role-based end-to-end tests with student, recruiter, and admin accounts.
- It does not change the hosted HIREVIA database, deploy Edge Functions, or deploy the website.

Official references:
- Supabase local development: https://supabase.com/docs/guides/local-development/cli-workflows
- Supabase CLI installation and Docker setup: https://supabase.com/docs/guides/local-development/cli/getting-started
