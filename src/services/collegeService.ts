import { supabase } from '../lib/supabase';
import type { Database } from '../types/database';

export interface CollegeDirectoryEntry {
  id: string;
  name: string;
  verified: boolean;
}

/** Returns verified, active colleges available for student affiliation. */
export async function listVerifiedColleges(): Promise<CollegeDirectoryEntry[]> {
  const { data, error } = await supabase
    .from('colleges')
    .select('id, name, verified')
    .eq('verified', true)
    .eq('account_status', 'Active')
    .order('name', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createCollegePlacementDrive(input: Database['public']['Tables']['placement_drives']['Insert']) {
  const { data, error } = await supabase.from('placement_drives')
    .insert(input).select('*').single();
  if (error) throw error;
  return data;
}
