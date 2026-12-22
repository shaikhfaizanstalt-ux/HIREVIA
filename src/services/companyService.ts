import { firebaseSupabase as supabase } from '../lib/supabase';
import type { Database } from '../types/database';

export type CompanyProfilePatch = Database['public']['Tables']['companies']['Update'];

export async function updateOwnCompanyProfile(companyId: string, patch: CompanyProfilePatch) {
  const { data, error } = await supabase.from('companies')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', companyId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Your recruiter organization could not be found or updated.');
}
