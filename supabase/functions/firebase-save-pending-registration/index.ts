import { cert, getApps, initializeApp } from "npm:firebase-admin@13.0.2/app";
import { getAuth } from "npm:firebase-admin@13.0.2/auth";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigin = Deno.env.get("APP_ALLOWED_ORIGIN") ?? "";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function respond(body: Record<string, unknown>, status = 200, origin = "") {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin, "Content-Type": "application/json" },
  });
}

function adminAuth() {
  const raw = Deno.env.get("FIREBASE_SERVICE_ACCOUNT_JSON");
  if (!raw) throw new Error("Firebase Admin credentials are not configured.");
  const credential = JSON.parse(raw);
  const app = getApps().length ? getApps()[0] : initializeApp({ credential: cert(credential) });
  return getAuth(app);
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin") ?? "";
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin === allowedOrigin ? origin : "" } });
  }
  if (request.method !== "POST") return respond({ error: "Method not allowed." }, 405, origin);
  if (!allowedOrigin || origin !== allowedOrigin) return respond({ error: "Origin not allowed." }, 403, origin);

  try {
    const bearer = request.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!bearer) return respond({ error: "A Firebase ID token is required." }, 401, origin);
    const decoded = await adminAuth().verifyIdToken(bearer, true);
    if (decoded.aud !== "hirevia-3c9a6" || decoded.iss !== "https://securetoken.google.com/hirevia-3c9a6") {
      return respond({ error: "Invalid Firebase project token." }, 401, origin);
    }
    if (typeof decoded.email !== "string" || !decoded.email.trim()) {
      return respond({ error: "A verified Firebase email identity is required." }, 400, origin);
    }

    const body = await request.json().catch(() => ({}));
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return respond({ error: "Invalid registration details." }, 400, origin);
    }
    const email = decoded.email.trim().toLowerCase();
    if (typeof body.email !== "string" || body.email.trim().toLowerCase() !== email ||
        !["student", "recruiter"].includes(body.role) ||
        typeof body.name !== "string" || typeof body.organization !== "string" ||
        (body.extra !== undefined && typeof body.extra !== "string") ||
        !body.name.trim() || !body.organization.trim() ||
        body.name.trim().length > 120 || body.organization.trim().length > 180 ||
        (body.extra ?? "").trim().length > 180) {
      return respond({ error: "Please provide a valid email, role, name, and organization." }, 400, origin);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) throw new Error("Supabase server credentials are not configured.");
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

    const { data: linked, error: linkError } = await db
      .from("firebase_identity_links").select("profile_id").eq("firebase_uid", decoded.uid).maybeSingle();
    if (linkError) throw linkError;
    if (linked) return respond({ error: "This Firebase account is already linked to a Hirevia profile." }, 409, origin);

    // Opportunistically purge expired onboarding rows without requiring a paid
    // scheduler/cron service. The operation is safe because this function uses
    // the service role and expiry is checked again during final provisioning.
    const { error: cleanupError } = await db
      .from("firebase_pending_registrations")
      .delete()
      .lt("expires_at", new Date().toISOString());
    if (cleanupError) throw cleanupError;

    const pending = {
      firebase_uid: decoded.uid,
      email,
      role: body.role,
      full_name: body.name.trim(),
      organization: body.organization.trim(),
      extra: (body.extra ?? "").trim(),
      expires_at: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    };
    const { error: saveError } = await db
      .from("firebase_pending_registrations")
      .upsert(pending, { onConflict: "firebase_uid" });
    if (saveError) throw saveError;

    return respond({ saved: true, expiresInHours: 48 }, 200, origin);
  } catch (error) {
    console.error("firebase-save-pending-registration failed", error);
    return respond({ error: "Registration details could not be saved securely. Please retry." }, 500, origin);
  }
});
