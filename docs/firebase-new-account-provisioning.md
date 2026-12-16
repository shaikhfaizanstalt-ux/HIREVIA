# Firebase new-account provisioning

This stage adds a server-verified path for brand-new student and recruiter registrations. It does not change production until the migration and Edge Function are reviewed and explicitly deployed.

## Flow

1. The browser creates the Firebase Authentication account.
2. Firebase sends its built-in verification email. No separate email provider or Firebase Cloud Functions are used.
3. The browser retains only the non-secret registration fields (name, requested role, organization, optional extra) in local storage until verification and sign-in. Passwords and Firebase tokens are never stored there.
4. On sign-in, the browser obtains a Firebase ID token. The Edge Function verifies signature, revocation, issuer, audience, and `email_verified` using Firebase Admin.
5. The function calls `public.provision_firebase_profile` using the Supabase service-role key. The SQL routine validates fields, serializes concurrent registration attempts, creates the profile plus student/recruiter organization records, and inserts the Firebase UID mapping in one database transaction.
6. The function sets Firebase's required custom claim `role: authenticated`. The browser refreshes its ID token before using the Firebase-authenticated Supabase client.

The requested application role is accepted only as a registration choice and is restricted to `student` or `recruiter`. It is stored in `profiles.role`; it does not grant administrator access. Email and UID are always derived from the verified Firebase token, never from the request body.

## Existing records

If the email already belongs to a HIREVIA profile or student record, new-account provisioning refuses to create or merge anything. The user must use the separate existing-account linking flow or contact support. The routine is idempotent for a Firebase UID already provisioned.

## Supabase Edge Function configuration

Configure only on the feature branch / intended test environment before rollout:

- `FIREBASE_SERVICE_ACCOUNT_JSON`: Firebase service-account JSON for project `hirevia-3c9a6`.
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service-role secret.
- `APP_ALLOWED_ORIGIN`: exact HIREVIA frontend origin, no trailing slash.
- Supabase automatically supplies `SUPABASE_URL`.

Because the function receives a Firebase ID token rather than a Supabase Auth JWT, its API gateway setting must be `verify_jwt = false` for this function only. The function itself performs strict Firebase Admin token verification. Do not disable internal verification and do not disable JWT verification globally.

## Email

Firebase Authentication's built-in verification and password-reset templates are used. Firebase Auth does not automatically send HIREVIA-specific application notifications. No separate email service is introduced in this migration stage.

## Safety / rollout

- Do not run the migration on production until reviewed and approved.
- Do not deploy the Edge Function until secrets, allowed origin, gateway setting, and Firebase Admin credentials are configured.
- No Firebase Cloud Functions, Blaze upgrade, billing enablement, or paid service is required by this design.
- Test duplicate emails, unverified email, wrong Firebase project, suspended profiles, duplicate submissions, concurrent requests, student signup, recruiter signup, and retry after a successful database transaction but failed custom-claim update.
- The existing Supabase Auth application flow remains active until the full frontend auth-state migration is separately completed and tested.
