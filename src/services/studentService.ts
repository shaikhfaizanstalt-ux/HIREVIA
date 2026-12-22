import { firebaseSupabase as supabase } from '../lib/supabase';
import type { Database } from '../types/database';

export type StudentProfilePatch = Database['public']['Tables']['students']['Update'];

/** Updates only the student row belonging to the currently authenticated profile. */
export async function updateOwnStudentProfile(
  profileId: string,
  patch: StudentProfilePatch
): Promise<void> {
  const { data, error } = await supabase
    .from('students')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('profile_id', profileId)
    .select('id')
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('Your student profile could not be found or updated.');
}
