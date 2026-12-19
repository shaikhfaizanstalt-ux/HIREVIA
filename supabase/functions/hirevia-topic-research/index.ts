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

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);
}

function parseModelJson(text: string) {
  const cleaned = text.trim().replace(/^\x60{3}(?:json)?\s*/i, "").replace(/\s*\x60{3}$/, "");
  return JSON.parse(cleaned);
}

function getFirebaseAdminAuth() {
  const rawServiceAccount = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_JSON");
  if (!rawServiceAccount) {
    throw new Error("Firebase Admin service account secret is not configured.");
  }

  const serviceAccount = JSON.parse(rawServiceAccount);
  const app = getApps().length
    ? getApps()[0]
    : initializeApp({
        credential: cert(serviceAccount),
        projectId: FIREBASE_PROJECT_ID,
      });

  return getAuth(app);
}

async function resolveCallerProfile(
  token: string,
  supabaseUrl: string,
  anonKey: string,
  adminClient: ReturnType<typeof createClient>,
): Promise<{ profileId: string; provider: "supabase" | "firebase" } | null> {
  // Keep the existing Supabase Auth path working during the staged migration.
  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (!authError && authData.user) {
    return { profileId: authData.user.id, provider: "supabase" };
  }

  // Firebase ID tokens are verified server-side. The browser's claims are
  // never trusted for role or profile authorization.
  let decoded;
  try {
    decoded = await getFirebaseAdminAuth().verifyIdToken(token, true);
  } catch {
    return null;
  }

  if (
    decoded.aud !== FIREBASE_PROJECT_ID ||
    decoded.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}` ||
    decoded.email_verified !== true ||
    typeof decoded.email !== "string" ||
    !decoded.email.trim()
  ) {
    return null;
  }

  const { data: identityLink, error: linkError } = await adminClient
    .from("firebase_identity_links")
    .select("profile_id")
    .eq("firebase_uid", decoded.uid)
    .maybeSingle();

  if (linkError) {
    throw new Error("Could not resolve the verified Firebase identity link.");
  }
  if (!identityLink?.profile_id) return null;

  const { data: linkedProfile, error: linkedProfileError } = await adminClient
    .from("profiles")
    .select("email")
    .eq("id", identityLink.profile_id)
    .maybeSingle();

  if (linkedProfileError) {
    throw new Error("Could not verify the linked Hirevia profile.");
  }
  if (
    !linkedProfile?.email ||
    linkedProfile.email.trim().toLowerCase() !== decoded.email.trim().toLowerCase()
  ) {
    return null;
  }

  return { profileId: identityLink.profile_id, provider: "firebase" };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    const authorization = req.headers.get("Authorization") ?? "";
    const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
    if (!tokenMatch) return json({ error: "Sign in is required." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      console.error("Missing Supabase Edge Function environment configuration.");
      return json({ error: "The AI preparation service is not configured yet." }, 503);
    }
    if (!geminiApiKey) {
      return json({ error: "AI research is not enabled yet. The administrator must configure the Gemini API key." }, 503);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const caller = await resolveCallerProfile(tokenMatch[1], supabaseUrl, anonKey, adminClient);
    if (!caller) {
      return json({ error: "Your session is invalid, expired, or not linked to a Hirevia profile. Please sign in again." }, 401);
    }

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("role, account_status")
      .eq("id", caller.profileId)
      .maybeSingle();
    if (profileError || profile?.role !== "student" || profile.account_status !== "Active") {
      return json({ error: "Only active student accounts can request AI research." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const topic = typeof body.topic === "string" ? body.topic.trim().replace(/\s+/g, " ") : "";
    if (topic.length < 2 || topic.length > 100) return json({ error: "Enter a topic between 2 and 100 characters." }, 400);
    const slug = slugify(topic);
    if (!slug) return json({ error: "Enter a valid topic name." }, 400);

    const { data: existing, error: existingError } = await adminClient
      .from("ai_preparation_topics").select("id, topic_name, status").eq("topic_slug", slug).maybeSingle();
    if (existingError) throw existingError;
    if (existing) {
      return json({
        existing: true,
        topic: existing,
        message: existing.status === "published"
          ? "This topic is already available. Open it from the preparation library."
          : "This topic has already been submitted and is awaiting Admin review.",
      });
    }

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { count, error: countError } = await adminClient
      .from("ai_preparation_topics").select("id", { count: "exact", head: true })
      .eq("created_by", caller.profileId).gte("created_at", since);
    if (countError) throw countError;
    if ((count ?? 0) >= 3) return json({ error: "You have reached the limit of 3 new topic research requests per 24 hours." }, 429);

    const prompt = "Research the interview-preparation topic: \"" + topic + "\".\n\n" +
      "Use Google Search to consult current, reputable documentation and educational sources. Create original, concise learning material; do not copy passages from sources. Focus on concepts useful for student job interviews.\n\n" +
      "Return ONLY valid JSON with this exact shape: " +
      '{"topicName":"clear topic title","overview":"2-5 paragraph student-friendly overview","keyConcepts":[{"name":"concept","explanation":"original concise explanation"}],"questions":[{"question":"interview question","answer":"accurate original model answer","difficulty":"Beginner|Intermediate|Advanced","category":"Technical|HR|Aptitude & Reasoning|Programming"}]}' +
      "\nInclude 5-8 key concepts and 6-8 high-quality interview questions with answers. Avoid trivia, duplicates, unsupported claims, and questions requiring code execution. If ambiguous, state the assumed meaning in the overview.";

    const modelResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(geminiApiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          tools: [{ google_search: {} }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 6000 },
        }),
      },
    );
    if (!modelResponse.ok) {
      const detail = await modelResponse.text();
      console.error("Gemini request failed:", modelResponse.status, detail.slice(0, 1000));
      return json({ error: "The research provider could not complete this request. Please try again later." }, 502);
    }

    const modelResult = await modelResponse.json();
    const responseText = modelResult?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text ?? "").join("\n") ?? "";
    if (!responseText) return json({ error: "The AI returned an empty research result. Please try again." }, 502);

    const generated = parseModelJson(responseText);
    const groundingChunks = modelResult?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sources = groundingChunks
      .map((chunk: { web?: { uri?: string; title?: string } }) => chunk.web)
      .filter((web: { uri?: string } | undefined) => Boolean(web?.uri))
      .map((web: { uri: string; title?: string }) => ({ url: web.uri, title: web.title ?? web.uri }))
      .filter((source: { url: string }, index: number, all: { url: string }[]) => all.findIndex((item) => item.url === source.url) === index)
      .slice(0, 10);

    if (sources.length === 0) return json({ error: "The research provider did not return verifiable web sources. No topic was saved; please try again." }, 502);
    if (typeof generated.topicName !== "string" || typeof generated.overview !== "string" ||
        !Array.isArray(generated.keyConcepts) || !Array.isArray(generated.questions)) {
      return json({ error: "The AI returned an incomplete topic structure. No topic was saved." }, 502);
    }

    const keyConcepts = generated.keyConcepts.slice(0, 12).filter((item: any) =>
      typeof item?.name === "string" && typeof item?.explanation === "string");
    const questions = generated.questions.slice(0, 10).filter((item: any) =>
      typeof item?.question === "string" && typeof item?.answer === "string");
    if (keyConcepts.length < 3 || questions.length < 4 || generated.overview.length < 40) {
      return json({ error: "The generated material did not meet the minimum quality checks. No topic was saved." }, 502);
    }

    const { data: saved, error: saveError } = await adminClient.from("ai_preparation_topics").insert({
      topic_name: generated.topicName.slice(0, 100),
      topic_slug: slug,
      overview: generated.overview.slice(0, 5000),
      key_concepts: keyConcepts,
      questions,
      sources,
      status: "pending_review",
      created_by: caller.profileId,
    }).select("id, topic_name, status, created_at").single();

    if (saveError) {
      if (saveError.code === "23505") return json({ error: "This topic was just requested by someone else. Refresh your preparation library." }, 409);
      throw saveError;
    }
    return json({ topic: saved, message: "Research completed. The topic is waiting for Admin review before students can use it." }, 201);
  } catch (error) {
    console.error("hirevia-topic-research error:", error);
    return json({ error: "Something went wrong while researching this topic. Please try again later." }, 500);
  }
});
