# HireVia AI Preparation — setup and operating notes

## What this first release does

- A signed-in, active Student can request research for a topic not already in the library.
- Gemini 2.5 Flash uses Google Search grounding to research the topic and return original study notes, key concepts, interview questions, and source URLs.
- New material is saved as `pending_review`; it is not visible in the student library until an active Admin approves it.
- Students can see their own pending requests and all published topics.
- Active Admins can inspect the generated content and sources, then publish or reject it.
- Each student is limited to 3 new research requests per rolling 24-hour period.
- Duplicate topic slugs are rejected/reused rather than creating duplicate library entries.

## Required secret

Set `GEMINI_API_KEY` as a Supabase Edge Function secret. Never put this key in Vite environment variables, browser code, GitHub, or the database.

Supabase Dashboard:
1. Open the HireVia project.
2. Go to Edge Functions → Secrets.
3. Add `GEMINI_API_KEY` with a Google AI Studio API key.
4. Add `FIREBASE_SERVICE_ACCOUNT_JSON` as a Supabase Edge Function secret when enabling the Firebase-authenticated path. Use the service-account JSON for the existing `hirevia-3c9a6` Firebase project; never commit it.
5. Deploy the `hirevia-topic-research` Edge Function from this repository. Its `verify_jwt = false` setting is intentional: the handler verifies Supabase Auth and Firebase tokens itself, because the Edge Functions gateway's default JWT check only accepts Supabase-signed JWTs.

The function also expects the standard Supabase Edge Function environment values. During the staged authentication migration, it supports both existing Supabase Auth sessions and Firebase ID tokens. Supabase Auth tokens are checked with Supabase Auth; Firebase tokens are verified server-side with Firebase Admin, then resolved through the server-managed `firebase_identity_links` table. In both cases, the function loads the linked HireVia profile and checks that it is an active Student before performing research. The service-role key and Firebase service-account JSON are used only inside the Edge Function and must never be exposed to the frontend.

## Database

Apply migration:
`supabase/migrations/20261216090000_add_ai_preparation_topics.sql`

The table has RLS enabled. Students can read published topics and their own requests. Active Admins can read all topics and update review status. Inserts are performed by the authenticated Edge Function only.

## Authentication note

The current `main` branch remains on its existing authentication setup until the Firebase migration is reviewed, tested, and deployed. The AI Edge Function is being made compatible with both providers so the feature does not need to be rewritten during cutover. For Firebase requests, the Firebase third-party integration and the identity-bridge migrations (including `firebase_identity_links` and `current_profile_id()`) must be deployed before Firebase-authenticated AI requests can work. Do not apply those migrations to production as part of this AI PR.

## Quality and safety boundaries

- AI research is a draft, not authoritative truth.
- Sources are stored and shown to the Admin.
- The function refuses to save a result if Google Search grounding returns no source URLs or if the generated content fails basic structure checks.
- Admin approval is mandatory.
- This version does not execute generated code, auto-publish content, or train/fine-tune a model.
