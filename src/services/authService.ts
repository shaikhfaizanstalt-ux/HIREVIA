import { legacySupabaseAuth as supabase } from '../lib/supabase';

export async function signInWithPassword(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  if (!data.user) throw new Error('Sign-in did not return a user. Please try again.');
  return data.user;
}

export async function registerWithPassword(input: {
  role: 'student' | 'recruiter';
  name: string;
  email: string;
  password: string;
  organization: string;
  extra: string;
}) {
  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
      data: {
        role: input.role,
        full_name: input.name.trim(),
        organization: input.organization.trim(),
        additional_info: input.extra.trim(),
      },
    },
  });
  if (error) throw error;
  if (!data.user) throw new Error('Supabase did not return a user after registration.');
  return { needsEmailConfirmation: !data.session };
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
