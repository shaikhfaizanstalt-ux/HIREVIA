# HireVia Preparation Topic Library

## What this release does
- Students can browse the approved preparation topic library.
- Students can request a missing topic without relying on Gemini or another AI provider.
- Duplicate requests are prevented by a unique topic slug.
- Active Admins can create and publish topics manually.
- Active Admins can complete pending student requests by adding an overview, key concepts, interview questions, and source links, then publishing or rejecting the request.
- Published topics are available to all students; each student can see their own pending requests.
- Server-side identity verification supports existing Supabase Auth sessions and the staged Firebase identity bridge.

## Student workflow
1. Open Student → AI Preparation (the route and menu label remain for compatibility).
2. Search the approved topic library.
3. If a topic is missing, submit a request.
4. The request appears as pending until an Admin publishes or rejects it.

## Admin workflow
1. Open Admin → AI Topic Review.
2. Use **Add topic manually** to create and publish a topic, or open a student request.
3. Add an overview (at least 20 characters), at least 3 concepts, at least 4 interview questions with answers, and at least 1 HTTP(S) source.
4. Publish the topic. It becomes visible to students immediately.

Editor formats:
- Concepts: one per line as `Name: explanation`.
- Questions: one per line as `Question | answer`.
- Sources: one per line as `Title | https://example.com`.

## Backend and security
The `hirevia-topic-research` Edge Function now handles two actions:
- `request`: requires an active Student profile and creates a pending request.
- `admin_create`: requires an active Admin profile and creates a published topic.

The function verifies callers server-side. Supabase Auth tokens are checked with Supabase Auth. Firebase ID tokens are verified server-side with Firebase Admin and resolved through `firebase_identity_links`. Service-role and Firebase service-account credentials remain server-side only.

No Gemini API key, paid AI subscription, new database table, or additional database migration is required for this workflow. The existing `ai_preparation_topics` table and Admin update policy are reused. The migration filename in GitHub is aligned to the version already recorded in Supabase: `20261219155343_add_ai_preparation_topics.sql`.

## Scope boundary
AI-generated research is not part of the active topic-request path. It may be reconsidered later as an optional Admin productivity tool, but it must not block student requests, topic creation, or access to published material. This feature does not train a model or promise instant content for every request; Admin review remains the quality-control step.
