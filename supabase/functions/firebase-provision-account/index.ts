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

    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) throw new Error("Supabase server credentials are not configured.");
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const normalizedEmail = decoded.email.trim().toLowerCase();

    // Pending onboarding details are server-side, bound to this verified Firebase
    // UID, and expire after 48 hours. No client-supplied role/profile data is trusted.
    const { data: pending, error: pendingError } = await db
      .from("firebase_pending_registrations")
      .select("email, role, full_name, organization, extra, expires_at")
      .eq("firebase_uid", decoded.uid)
      .maybeSingle();
    if (pendingError) throw pendingError;
    const hasPending = Boolean(pending);
    if (pending && new Date(pending.expires_at).getTime() <= Date.now()) {
      await db.from("firebase_pending_registrations").delete().eq("firebase_uid", decoded.uid);
      return respond({ error: "Your registration details expired. Please restart registration or contact support." }, 410, origin);
    }
    if (pending && (pending.email !== normalizedEmail ||
        !["student", "recruiter"].includes(pending.role) ||
        !pending.full_name?.trim() || !pending.organization?.trim())) {
      return respond({ error: "Saved registration details do not match this verified account. Contact support." }, 409, origin);
    }

    // If no pending registration exists, this is an existing-account migration.
    // Find exactly one matching profile and link it without changing its role/data.
    const { data: existingProfiles, error: profileLookupError } = await db
      .from("profiles")
      .select("id, role, account_status, email")
      .ilike("email", normalizedEmail);
    if (profileLookupError) throw profileLookupError;
    const exactMatches = (existingProfiles ?? []).filter((p) => p.email?.trim().toLowerCase() === normalizedEmail);
    if (exactMatches.length > 1) {
      return respond({ error: "More than one Hirevia profile matches this email. Contact support; no accounts were merged." }, 409, origin);
    }

    if (exactMatches.length === 1) {
      const existing = exactMatches[0];
      if (pending && existing.role !== pending.role) {
        return respond({ error: "An existing Hirevia account uses this email with a different role. Sign in using the existing-account migration process." }, 409, origin);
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
      if (hasPending) {
        await db.from("firebase_pending_registrations").delete().eq("firebase_uid", decoded.uid);
      }
      return respond({
        created: true,
        linked: true,
        linkedExisting: true,
        profileId: existing.id,
        profileRole: existing.role,
        refreshFirebaseToken: true,
      }, 200, origin);
    }

    if (!pending) {
      return respond({ error: "No pending registration was found for this Firebase account. If you already have a Hirevia account, contact support to complete account linking." }, 404, origin);
    }

    const { data, error } = await db.rpc("provision_firebase_profile", {
      p_firebase_uid: decoded.uid,
      p_email: normalizedEmail,
      p_role: pending.role,
      p_full_name: pending.full_name,
      p_organization: pending.organization,
      p_extra: pending.extra ?? "",
    });
    if (error) {
      const message = error.message ?? "";
      if (message.includes("existing Hirevia record") || message.includes("already linked") || message.includes("already uses")) {
        return respond({ error: "An existing Hirevia record uses this email. Please use the existing-account migration process or contact support." }, 409, origin);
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
    await db.from("firebase_pending_registrations").delete().eq("firebase_uid", decoded.uid);

    return respond({
      created: true,
      linked: false,
      profileId: profile.profile_id,
      profileRole: profile.profile_role,
      refreshFirebaseToken: true,
    }, 200, origin);
  } catch (error) {
    console.error("firebase-provision-account failed", error);
    return respond({ error: "Account setup could not be completed safely. Please retry or contact support." }, 500, origin);
  }
});
