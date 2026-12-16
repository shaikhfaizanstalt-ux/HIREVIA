import { firebaseSupabase as supabase } from '../lib/supabase';
import type { Database } from '../types/database';

type JobInsert = Database['public']['Tables']['jobs']['Insert'];
type JobUpdate = Database['public']['Tables']['jobs']['Update'];

export async function createRecruiterJob(input: JobInsert) {
  const { data, error } = await supabase.from('jobs').insert({
    ...input,
    is_active: false,
    approval_status: 'Pending',
  }).select('*, companies(name, initials)').single();
  if (error) throw error;
  return data;
}

export async function updateRecruiterJob(jobId: string, companyId: string, patch: JobUpdate) {
  const { data, error } = await supabase.from('jobs')
    .update(patch).eq('id', jobId).eq('company_id', companyId)
    .select('*, companies(name, initials)').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('The job was not found or you do not have permission.');
  return data;
}

export async function closeRecruiterJob(jobId: string, companyId: string) {
  const { data, error } = await supabase.from('jobs')
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq('id', jobId).eq('company_id', companyId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('The job was not found or you do not have permission.');
}
