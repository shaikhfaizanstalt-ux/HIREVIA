import { firebaseSupabase as supabase } from '../lib/supabase';
import type { Database } from '../types/database';

type ApplicationUpdate = Database['public']['Tables']['applications']['Update'];

export async function createStudentApplication(studentId: string, jobId: string, coverNote: string) {
  const { data, error } = await supabase.from('applications').insert({
    student_id: studentId,
    job_id: jobId,
    cover_note: coverNote.trim() || 'Excited to contribute my engineering skills to your team.',
  }).select('*').single();
  if (error) throw error;
  return data;
}

export async function updateApplicationRecord(applicationId: string, patch: ApplicationUpdate) {
  const { data, error } = await supabase.from('applications')
    .update(patch).eq('id', applicationId).select('*').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('The application was not found or permission was denied.');
  return data;
}

export async function withdrawStudentApplication(applicationId: string, studentId: string) {
  const { data, error } = await supabase.from('applications')
    .delete().eq('id', applicationId).eq('student_id', studentId)
    .select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('The application was not found or permission was denied.');
}
