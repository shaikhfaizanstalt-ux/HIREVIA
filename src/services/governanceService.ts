import { supabase } from '../lib/supabase';
import type { AccountStatus } from '../types';

export async function updateGovernedAccountStatus(
  entity: 'student' | 'company' | 'college',
  id: string,
  accountStatus: AccountStatus
) {
  const { data, error } = await (supabase as any).rpc('admin_set_account_status', {
    p_entity: entity,
    p_record_id: id,
    p_status: accountStatus,
  });
  if (error) throw error;
  if (!data) throw new Error('Account status update returned no result.');
  return {
    target: { name: data.name as string },
    action: data.action as string,
  };
}

export async function setOrganizationVerification(
  entity: 'company' | 'college',
  id: string,
  verified: boolean,
  actor: { id: string; name: string }
) {
  const table = entity === 'company' ? 'companies' : 'colleges';
  const { data, error } = await (supabase as any).from(table)
    .update({ verified, updated_at: new Date().toISOString() }).eq('id', id)
    .select('id, name').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Organization was not found or could not be updated.');
  const action = `${verified ? 'Verified' : 'Revoked verification for'} ${entity} "${data.name}" (record ${id})`;
  const { error: auditError } = await supabase.from('platform_activities').insert({
    actor_profile_id: actor.id, actor: actor.name, role: 'admin', action,
  });
  return { data, action, auditError };
}

export async function updateModerationReport(reportId: string, status: 'Resolved' | 'Dismissed') {
  const { data, error } = await supabase.from('reports')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', reportId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Report was not found or could not be updated.');
}
