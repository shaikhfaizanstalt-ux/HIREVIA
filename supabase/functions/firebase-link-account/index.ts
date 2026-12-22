import { cert, getApps, initializeApp } from "npm:firebase-admin@13.0.2/app";
import { getAuth } from "npm:firebase-admin@13.0.2/auth";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ALLOWED_ORIGIN") ?? "",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function getAdminAuth() {
  const rawServiceAccount = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_JSON");
  if (!rawServiceAccount) throw new Error("Firebase Admin service account secret is not configured.");

  const serviceAccount = JSON.parse(rawServiceAccount);
  const app = getApps().length
    ? getApps()[0]
    : initializeApp({ credential: cert(serviceAccount) });

  return getAuth(app);
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin");
  const allowedOrigin = Deno.env.get("APP_ALLOWED_ORIGIN");
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin === allowedOrigin ? origin : "" } });
  }
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);
  if (!allowedOrigin || origin !== allowedOrigin) return jsonResponse({ error: "Origin not allowed." }, 403);

  try {
    const authorization = request.headers.get("Authorization") ?? "";
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) return jsonResponse({ error: "A Firebase ID token is required." }, 401);

    const firebaseAuth = getAdminAuth();
    const decoded = await firebaseAuth.verifyIdToken(match[1], true);
    if (decoded.aud !== "hirevia-3c9a6" || decoded.iss !== "https://securetoken.google.com/hirevia-3c9a6") {
      return jsonResponse({ error: "The token was not issued for the configured Hirevia Firebase project." }, 401);
    }
    if (decoded.email_verified !== true || typeof decoded.email !== "string" || !decoded.email.trim()) {
      return jsonResponse({ error: "Verify your email address before linking your Hirevia account." }, 403);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) throw new Error("Supabase server secrets are not configured.");

    const adminDb = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const normalizedEmail = decoded.email.trim().toLowerCase();
    const { data: profiles, error: profileError } = await adminDb
      .from("profiles")
      .select("id, email, role, account_status")
      .ilike("email", normalizedEmail)
      .limit(3);

    if (profileError) throw new Error("Could not safely look up the existing Hirevia profile.");
    if (!profiles || profiles.length === 0) {
      return jsonResponse({ error: "No existing Hirevia profile matches this verified email. New-account registration is not enabled by this linking endpoint." }, 404);
    }
    if (profiles.length !== 1) {
      return jsonResponse({ error: "More than one Hirevia profile matches this email. Contact support; no account was linked." }, 409);
    }

    const profile = profiles[0];
    if ((profile.email ?? "").trim().toLowerCase() !== normalizedEmail) {
      return jsonResponse({ error: "The email match is not exact. Contact support; no account was linked." }, 409);
    }
    if (profile.account_status !== "Active") {
      return jsonResponse({ error: "This Hirevia account is inactive or suspended." }, 403);
    }

    const { data: existingByUid, error: uidLookupError } = await adminDb
      .from("firebase_identity_links")
      .select("profile_id")
      .eq("firebase_uid", decoded.uid)
      .maybeSingle();
    if (uidLookupError) throw new Error("Could not verify the existing Firebase account link.");
    if (existingByUid && existingByUid.profile_id !== profile.id) {
      return jsonResponse({ error: "This Firebase account is already linked to a different Hirevia profile." }, 409);
    }

    const { data: existingByProfile, error: profileLookupError } = await adminDb
      .from("firebase_identity_links")
      .select("firebase_uid")
      .eq("profile_id", profile.id)
      .maybeSingle();
    if (profileLookupError) throw new Error("Could not verify whether this Hirevia profile is already linked.");
    if (existingByProfile && existingByProfile.firebase_uid !== decoded.uid) {
      return jsonResponse({ error: "This Hirevia profile is already linked to another Firebase account. Contact support." }, 409);
    }

    if (!existingByUid) {
      const { error: insertError } = await adminDb
        .from("firebase_identity_links")
        .insert({ firebase_uid: decoded.uid, profile_id: profile.id });
      if (insertError) {
        // A concurrent request may have created the exact same mapping.
        const { data: racedLink } = await adminDb
          .from("firebase_identity_links")
          .select("profile_id")
          .eq("firebase_uid", decoded.uid)
          .maybeSingle();
        if (racedLink?.profile_id !== profile.id) {
          return jsonResponse({ error: "The account link could not be created safely. Please retry or contact support." }, 409);
        }
      }
    }

    // Supabase's Firebase third-party auth integration requires the
    // authenticated Postgres role claim. Preserve any other custom claims.
    const user = await firebaseAuth.getUser(decoded.uid);
    const claims = { ...(user.customClaims ?? {}), role: "authenticated" };
    await firebaseAuth.setCustomUserClaims(decoded.uid, claims);

    return jsonResponse({
      linked: true,
      profileId: profile.id,
      profileRole: profile.role,
      refreshFirebaseToken: true,
    });
  } catch (error) {
    console.error("firebase-link-account failed", error);
    return jsonResponse({ error: "Account linking failed safely. Please try again or contact support." }, 500);
  }
});
