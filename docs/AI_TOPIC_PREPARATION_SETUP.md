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
4. Deploy the `hirevia-topic-research` Edge Function from this repository.

The function also expects the standard Supabase Edge Function environment values. It validates the caller's Supabase Auth JWT and checks the active Student role before performing research. The service-role key is used only inside the Edge Function and must never be exposed to the frontend.

## Database

Apply migration:
`supabase/migrations/20261216090000_add_ai_preparation_topics.sql`

The table has RLS enabled. Students can read published topics and their own requests. Active Admins can read all topics and update review status. Inserts are performed by the authenticated Edge Function only.

## Authentication note

The current HireVia application runtime still uses Supabase Auth in `src/context/AppContext.tsx` and `src/lib/supabase.ts`. The Firebase configuration file currently present in the repository is malformed and is not wired into the app's authentication flow. This feature therefore uses the existing verified Supabase session for authorization; it does not assume Firebase Auth has been migrated.

## Quality and safety boundaries

- AI research is a draft, not authoritative truth.
- Sources are stored and shown to the Admin.
- The function refuses to save a result if Google Search grounding returns no source URLs or if the generated content fails basic structure checks.
- Admin approval is mandatory.
- This version does not execute generated code, auto-publish content, or train/fine-tune a model.
