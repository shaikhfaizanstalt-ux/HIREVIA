import { supabase } from '../lib/supabase';
import type { AccountStatus } from '../types';

export async function updateGovernedAccountStatus(
  entity: 'student' | 'company' | 'college',
  id: string,
  accountStatus: AccountStatus,
  actor: { id: string; name: string }
) {
  const table = entity === 'student' ? 'students' : entity === 'company' ? 'companies' : 'colleges';
  const { data: target, error: targetError } = await (supabase as any)
    .from(table).select('id, profile_id, name').eq('id', id).maybeSingle();
  if (targetError) throw targetError;
  if (!target) throw new Error('Account record was not found.');

  const { error: updateError } = await (supabase as any).from(table)
    .update({ account_status: accountStatus, updated_at: new Date().toISOString() }).eq('id', id);
  if (updateError) throw updateError;

  let profileIds: string[] = target.profile_id ? [target.profile_id] : [];
  if (entity === 'company') {
    const { data: memberships, error } = await supabase.from('company_memberships')
      .select('profile_id').eq('company_id', id);
    if (error) throw error;
    profileIds = [...new Set([...profileIds, ...(memberships || []).map((membership) => membership.profile_id)])];
  }
  if (profileIds.length) {
    const { error } = await supabase.from('profiles')
      .update({ account_status: accountStatus, updated_at: new Date().toISOString() })
      .in('id', profileIds);
    if (error) throw error;
  }

  const action = `${accountStatus === 'Suspended' ? 'Suspended' : 'Activated'} ${entity} account "${target.name}" (record ${id})`;
  const { error: auditError } = await supabase.from('platform_activities').insert({
    actor_profile_id: actor.id, actor: actor.name, role: 'admin', action,
  });
  return { target, action, auditError };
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
