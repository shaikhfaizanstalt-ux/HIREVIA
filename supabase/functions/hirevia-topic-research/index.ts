import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { cert, getApps, initializeApp } from "npm:firebase-admin@13.0.2/app";
import { getAuth } from "npm:firebase-admin@13.0.2/auth";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const FIREBASE_PROJECT_ID = "hirevia-3c9a6";
const REQUEST_PLACEHOLDER = "This topic has been requested by a student. An administrator will add and review the learning material before publishing it.";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
}
function getFirebaseAdminAuth() {
  const rawServiceAccount = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_JSON");
  if (!rawServiceAccount) throw new Error("Firebase Admin service account secret is not configured.");
  const serviceAccount = JSON.parse(rawServiceAccount);
  const app = getApps().length ? getApps()[0] : initializeApp({ credential: cert(serviceAccount), projectId: FIREBASE_PROJECT_ID });
  return getAuth(app);
}
async function resolveCallerProfile(token: string, supabaseUrl: string, anonKey: string, adminClient: any) {
  const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (!authError && authData.user) return { profileId: authData.user.id, provider: "supabase" as const };

  let decoded;
  try { decoded = await getFirebaseAdminAuth().verifyIdToken(token, true); } catch { return null; }
  if (decoded.aud !== FIREBASE_PROJECT_ID ||
      decoded.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
      decoded.email_verified !== true || typeof decoded.email !== "string" || !decoded.email.trim()) return null;

  const { data: identityLink, error: linkError } = await adminClient.from("firebase_identity_links")
    .select("profile_id").eq("firebase_uid", decoded.uid).maybeSingle();
  if (linkError) throw new Error("Could not resolve the verified Firebase identity link.");
  if (!identityLink?.profile_id) return null;
  const { data: linkedProfile, error: linkedProfileError } = await adminClient.from("profiles")
    .select("email").eq("id", identityLink.profile_id).maybeSingle();
  if (linkedProfileError) throw new Error("Could not verify the linked Hirevia profile.");
  if (!linkedProfile?.email || linkedProfile.email.trim().toLowerCase() !== decoded.email.trim().toLowerCase()) return null;
  return { profileId: identityLink.profile_id, provider: "firebase" as const };
}
function validContent(body: Record<string, unknown>) {
  const overview = typeof body.overview === "string" ? body.overview.trim() : "";
  const concepts = Array.isArray(body.keyConcepts) ? body.keyConcepts : [];
  const questions = Array.isArray(body.questions) ? body.questions : [];
  const sources = Array.isArray(body.sources) ? body.sources : [];
  const safeConcepts = concepts.filter((item: any) =>
    typeof item?.name === "string" && item.name.trim() && typeof item?.explanation === "string" && item.explanation.trim()).slice(0, 12);
  const safeQuestions = questions.filter((item: any) =>
    typeof item?.question === "string" && item.question.trim() && typeof item?.answer === "string" && item.answer.trim()).slice(0, 20);
  const safeSources = sources.filter((item: any) => {
    if (typeof item?.url !== "string" || typeof item?.title !== "string" || !item.title.trim()) return false;
    try { const url = new URL(item.url); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; }
  }).slice(0, 10);
  if (overview.length < 20 || overview.length > 5000 || safeConcepts.length < 3 || safeQuestions.length < 4 || safeSources.length < 1) return null;
  return { overview, keyConcepts: safeConcepts, questions: safeQuestions, sources: safeSources };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const tokenMatch = (req.headers.get("Authorization") ?? "").match(/^Bearer\s+(.+)$/i);
    if (!tokenMatch) return json({ error: "Sign in is required." }, 401);
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceRoleKey) return json({ error: "The topic service is not configured yet." }, 503);

    const adminClient = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const caller = await resolveCallerProfile(tokenMatch[1], supabaseUrl, anonKey, adminClient);
    if (!caller) return json({ error: "Your session is invalid, expired, or not linked to a Hirevia profile. Please sign in again." }, 401);
    const { data: profile, error: profileError } = await adminClient.from("profiles")
      .select("role, account_status").eq("id", caller.profileId).maybeSingle();
    if (profileError || profile?.account_status !== "Active") return json({ error: "An active HireVia account is required." }, 403);

    const body = await req.json().catch(() => ({}));
    const isStudentRequest = body.action === undefined || body.action === "request";
    const isAdminCreate = body.action === "admin_create";
    if (isStudentRequest && profile?.role !== "student") return json({ error: "Only active student accounts can request topics." }, 403);
    if (isAdminCreate && profile?.role !== "admin") return json({ error: "Only active platform administrators can publish topics." }, 403);
    if (!isStudentRequest && !isAdminCreate) return json({ error: "Unsupported topic action." }, 400);

    const rawName = isStudentRequest ? body.topic : body.topicName;
    const topicName = typeof rawName === "string" ? rawName.trim().replace(/\s+/g, " ").slice(0, 100) : "";
    if (topicName.length < 2) return json({ error: "Enter a topic between 2 and 100 characters." }, 400);
    const slug = slugify(topicName);
    if (!slug) return json({ error: "Enter a valid topic name." }, 400);

    const { data: existing, error: existingError } = await adminClient.from("ai_preparation_topics")
      .select("id, topic_name, status").eq("topic_slug", slug).maybeSingle();
    if (existingError) throw existingError;
    if (existing) return json({
      existing: true, topic: existing,
      message: existing.status === "published" ? "This topic is already in the preparation library."
        : existing.status === "pending_review" ? "This topic has already been requested and is awaiting Admin review."
        : "This topic was previously reviewed. Contact an Admin if it needs to be reconsidered.",
    });

    if (isStudentRequest) {
      const { data: saved, error: saveError } = await adminClient.from("ai_preparation_topics").insert({
        topic_name: topicName, topic_slug: slug, overview: REQUEST_PLACEHOLDER,
        key_concepts: [], questions: [], sources: [], status: "pending_review", created_by: caller.profileId,
      }).select("id, topic_name, status, created_at").single();
      if (saveError) {
        if (saveError.code === "23505") return json({ error: "This topic was just requested. Refresh the library to see its status." }, 409);
        throw saveError;
      }
      return json({ topic: saved, message: "Topic request submitted. The Admin team can now add the learning material." }, 201);
    }

    const content = validContent(body);
    if (!content) return json({ error: "Add an overview, at least 3 concepts, 4 interview questions, and 1 valid source." }, 400);
    const { data: saved, error: saveError } = await adminClient.from("ai_preparation_topics").insert({
      topic_name: topicName, topic_slug: slug, overview: content.overview,
      key_concepts: content.keyConcepts, questions: content.questions, sources: content.sources,
      status: "published", created_by: caller.profileId, reviewed_by: caller.profileId, reviewed_at: new Date().toISOString(),
    }).select("id, topic_name, status, created_at").single();
    if (saveError) {
      if (saveError.code === "23505") return json({ error: "A topic with this name already exists." }, 409);
      throw saveError;
    }
    return json({ topic: saved, message: "Topic created and published to the student library." }, 201);
  } catch (error) {
    console.error("hirevia-topic-research error:", error);
    return json({ error: "The topic request could not be completed. Please try again later." }, 500);
  }
});
