import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { firebaseSupabase } from '../lib/supabase';

export interface FirebaseRegistrationInput {
  email: string;
  password: string;
  name: string;
  role: 'student' | 'recruiter';
  organization: string;
  extra: string;
}

const actionCodeSettings = () => ({
  url: `${window.location.origin}/auth/callback`,
  handleCodeInApp: true,
});

const PENDING_REGISTRATION_KEY = 'hirevia.firebase.pending-registration';

type PendingRegistration = Omit<FirebaseRegistrationInput, 'password'>;

async function completeFirebaseProvisioning(user: User): Promise<{
  profileId: string;
  profileRole: 'student' | 'recruiter' | 'admin';
}> {
  const rawPending = window.localStorage.getItem(PENDING_REGISTRATION_KEY);
  const token = await user.getIdToken(true);

  if (rawPending) {
    let pending: PendingRegistration;
    try { pending = JSON.parse(rawPending) as PendingRegistration; }
    catch {
      window.localStorage.removeItem(PENDING_REGISTRATION_KEY);
      throw new Error('Saved registration details are invalid. Please contact Hirevia support.');
    }
    const { data, error } = await firebaseSupabase.functions.invoke('firebase-provision-account', {
      body: pending,
      headers: { Authorization: `Bearer ${token}` },
    });
    if (error) throw new Error(error.message || 'Could not finish creating your Hirevia profile.');
    if (!data?.created || typeof data.profileId !== 'string') throw new Error(data?.error || 'The server did not confirm account creation.');
    window.localStorage.removeItem(PENDING_REGISTRATION_KEY);
    await user.getIdToken(true);
    return { profileId: data.profileId, profileRole: data.profileRole };
  }

  const { data, error } = await firebaseSupabase.functions.invoke('firebase-link-account', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (error) throw new Error(error.message || 'Could not link your existing Hirevia account.');
  if (!data?.linked || typeof data.profileId !== 'string') throw new Error(data?.error || 'The server did not confirm account linking.');
  await user.getIdToken(true);
  return { profileId: data.profileId, profileRole: data.profileRole };
}

export async function firebaseSignIn(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  if (!credential.user.emailVerified) {
    await firebaseSignOut(auth);
    throw new Error('Please verify your email address using the link sent by Firebase before signing in.');
  }
  try {
    await completeFirebaseProvisioning(credential.user);
    return credential.user;
  } catch (error) {
    await firebaseSignOut(auth);
    throw error;
  }
}
export async function firebaseRegister(input: FirebaseRegistrationInput): Promise<void> {
  const credential = await createUserWithEmailAndPassword(
    auth,
    input.email.trim(),
    input.password,
  );

  await updateProfile(credential.user, { displayName: input.name.trim() });
  // Retain only non-secret onboarding fields until email verification. The
  // server derives UID/email from the verified token and validates every field.
  const pending: PendingRegistration = {
    email: input.email.trim().toLowerCase(),
    name: input.name.trim(),
    role: input.role,
    organization: input.organization.trim(),
    extra: input.extra.trim(),
  };
  window.localStorage.setItem(PENDING_REGISTRATION_KEY, JSON.stringify(pending));
  try {
    await sendEmailVerification(credential.user, actionCodeSettings());
  } finally {
    await firebaseSignOut(auth);
  }
}

export async function firebaseSendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim(), actionCodeSettings());
}

export async function firebaseCompleteEmailVerificationLinking(): Promise<{
  profileId: string;
  profileRole: 'student' | 'recruiter' | 'admin';
}> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in to Firebase after verifying your email, then retry account linking.');

  await user.reload();
  if (!user.emailVerified) {
    throw new Error('Your email address is not verified yet. Open the Firebase verification email first.');
  }

  const token = await user.getIdToken(true);
  const { data, error } = await firebaseSupabase.functions.invoke('firebase-link-account', {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (error) throw new Error(error.message || 'Could not link your Hirevia account.');
  if (!data?.linked || typeof data.profileId !== 'string') {
    throw new Error(data?.error || 'The server did not confirm account linking.');
  }

  // The server has just installed the required Supabase Postgres role claim.
  await user.getIdToken(true);
  return {
    profileId: data.profileId,
    profileRole: data.profileRole,
  };
}

export async function firebaseChangePassword(newPassword: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('You are not signed in.');
  await updatePassword(user, newPassword);
}

export async function firebaseSignOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}
