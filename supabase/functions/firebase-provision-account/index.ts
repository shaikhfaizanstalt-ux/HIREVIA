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

    const auth = adminAuth();
    const decoded = await auth.verifyIdToken(bearer, true);
    if (decoded.aud !== "hirevia-3c9a6" || decoded.iss !== "https://securetoken.google.com/hirevia-3c9a6") {
      return respond({ error: "Invalid Firebase project token." }, 401, origin);
    }
    if (decoded.email_verified !== true || typeof decoded.email !== "string" || !decoded.email.trim()) {
      return respond({ error: "Verify your email address before completing registration." }, 403, origin);
    }

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return respond({ error: "Invalid registration details." }, 400, origin);
    }
    const { email, role, name, organization, extra = "" } = body;
    if (typeof email !== "string" || email.trim().toLowerCase() !== decoded.email.trim().toLowerCase() ||
        !["student", "recruiter"].includes(role) ||
        typeof name !== "string" || typeof organization !== "string" ||
        typeof extra !== "string" || !name.trim() || !organization.trim() ||
        name.length > 120 || organization.length > 180 || extra.length > 180) {
      return respond({ error: "Please provide a valid role, name, and organization." }, 400, origin);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) throw new Error("Supabase server credentials are not configured.");
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

    // Preserve existing HireVia accounts: a verified Firebase identity with
    // the same exact normalized email is linked to its existing profile rather
    // than creating a duplicate student/recruiter record.
    const normalizedEmail = decoded.email.trim().toLowerCase();
    const { data: existingProfiles, error: profileLookupError } = await db
      .from("profiles")
      .select("id, role, account_status, email")
      .ilike("email", normalizedEmail);
    if (profileLookupError) throw profileLookupError;
    if ((existingProfiles ?? []).length > 1) {
      return respond({ error: "More than one Hirevia profile matches this email. Contact support; no accounts were merged." }, 409, origin);
    }

    if ((existingProfiles ?? []).length === 1) {
      const existing = existingProfiles![0];
      if (existing.email?.trim().toLowerCase() !== normalizedEmail) {
        return respond({ error: "The existing account email does not match exactly. Contact support." }, 409, origin);
      }
      if (existing.account_status !== "Active") {
        return respond({ error: "This Hirevia account is inactive. Contact a platform administrator." }, 403, origin);
      }
      const { data: uidLink, error: uidLookupError } = await db
        .from("firebase_identity_links").select("profile_id").eq("firebase_uid", decoded.uid).maybeSingle();
      if (uidLookupError) throw uidLookupError;
      if (uidLink && uidLink.profile_id !== existing.id) {
        return respond({ error: "This Firebase account is already linked to a different Hirevia profile." }, 409, origin);
      }
      const { data: profileLink, error: linkLookupError } = await db
        .from("firebase_identity_links").select("firebase_uid").eq("profile_id", existing.id).maybeSingle();
      if (linkLookupError) throw linkLookupError;
      if (profileLink && profileLink.firebase_uid !== decoded.uid) {
        return respond({ error: "This Hirevia profile is already linked to a different Firebase account." }, 409, origin);
      }
      if (!uidLink && !profileLink) {
        const { error: insertLinkError } = await db.from("firebase_identity_links").insert({
          firebase_uid: decoded.uid,
          profile_id: existing.id,
        });
        if (insertLinkError) throw insertLinkError;
      }
      const existingUser = await auth.getUser(decoded.uid);
      await auth.setCustomUserClaims(decoded.uid, { ...(existingUser.customClaims ?? {}), role: "authenticated" });
      return respond({
        created: true,
        linkedExisting: true,
        profileId: existing.id,
        profileRole: existing.role,
        refreshFirebaseToken: true,
      }, 200, origin);
    }

    const { data, error } = await db.rpc("provision_firebase_profile", {
      p_firebase_uid: decoded.uid,
      p_email: decoded.email,
      p_role: role,
      p_full_name: name.trim(),
      p_organization: organization.trim(),
      p_extra: extra.trim(),
    });
    if (error) {
      const message = error.message ?? "";
      if (message.includes("existing Hirevia record") || message.includes("already linked") || message.includes("already uses")) {
        return respond({ error: "An existing Hirevia record uses this email. Please sign in through the existing-account migration process or contact support." }, 409, origin);
      }
      if (message.includes("Only Student") || message.includes("required") || message.includes("too long") || message.includes("valid company")) {
        return respond({ error: message }, 400, origin);
      }
      console.error("Firebase provisioning RPC failed", error);
      return respond({ error: "Account setup could not be completed safely. Please retry or contact support." }, 500, origin);
    }
    const profile = Array.isArray(data) ? data[0] : data;
    if (!profile?.profile_id || !profile?.profile_role) throw new Error("Provisioning did not return a profile.");

    const user = await auth.getUser(decoded.uid);
    await auth.setCustomUserClaims(decoded.uid, { ...(user.customClaims ?? {}), role: "authenticated" });

    return respond({
      created: true,
      profileId: profile.profile_id,
      profileRole: profile.profile_role,
      refreshFirebaseToken: true,
    }, 200, origin);
  } catch (error) {
    console.error("firebase-provision-account failed", error);
    return respond({ error: "Account setup could not be completed safely. Please retry or contact support." }, 500, origin);
  }
});
