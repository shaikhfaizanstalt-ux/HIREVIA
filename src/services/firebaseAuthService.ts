import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword,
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
  handleCodeInApp: false,
});

export async function firebaseSignIn(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  if (!credential.user.emailVerified) {
    await firebaseSignOut(auth);
    throw new Error('Please verify your email address using the link sent by Firebase before signing in.');
  }
  return credential.user;
}

export async function firebaseRegister(input: FirebaseRegistrationInput): Promise<void> {
  const credential = await createUserWithEmailAndPassword(
    auth,
    input.email.trim(),
    input.password,
  );

  // Store onboarding details as untrusted pending metadata only. The server-side
  // provisioning flow must validate the requested role before creating DB rows.
  await credential.user.getIdToken(true);
  await sendEmailVerification(credential.user, actionCodeSettings());

  // Keep the account signed out until email ownership is proven and the
  // server-side account-link/provisioning flow is ready.
  await firebaseSignOut(auth);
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
