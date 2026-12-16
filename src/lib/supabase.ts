import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

interface SupabaseEnvConfig {
  url: string;
  publishableKey: string;
}

function validateSupabaseEnv(): SupabaseEnvConfig {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

  const missing: string[] = [];
  if (!url) {
    missing.push('VITE_SUPABASE_URL');
  }
  if (!publishableKey) {
    missing.push('VITE_SUPABASE_PUBLISHABLE_KEY');
  }

  if (missing.length > 0) {
    throw new Error(
      `[Hirevia Supabase] Missing required environment variable(s): ${missing.join(
        ', '
      )}. Add them to .env.local (see .env.example).`
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url!);
  } catch {
    throw new Error(
      '[Hirevia Supabase] VITE_SUPABASE_URL must be a valid URL (e.g. https://your-project-ref.supabase.co).'
    );
  }

  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    throw new Error(
      '[Hirevia Supabase] VITE_SUPABASE_URL must use http:// or https://.'
    );
  }

  return {
    url: url!,
    publishableKey: publishableKey!,
  };
}

const { url: supabaseUrl, publishableKey: supabasePublishableKey } =
  validateSupabaseEnv();

export const legacySupabaseAuth: SupabaseClient<Database> = createClient<Database>(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

// All application database access must carry the Firebase ID token.
import { auth as firebaseAuth } from './firebase';

export const firebaseSupabase: SupabaseClient<Database> = createClient<Database>(
  supabaseUrl,
  supabasePublishableKey,
  {
    accessToken: async () => {
      const user = firebaseAuth.currentUser;
      return user ? user.getIdToken() : null;
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);

// Default export for database consumers: Firebase ID token -> Supabase RLS.
export const supabase = firebaseSupabase;
