import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, ShieldOff, Crown, RefreshCw, Lock } from 'lucide-react';
import { firebaseSupabase as supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';

type AccountRow = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  account_status: string;
  created_at: string;
};

export const OwnerDashboard: React.FC = () => {
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const mountedRef = useRef(true);

  const loadAccounts = async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: loadError } = await (supabase as any).rpc('owner_list_profiles');
      if (!mountedRef.current) return;
      if (loadError) setError(loadError.message);
      else setAccounts((data || []) as AccountRow[]);
    } catch (loadError) {
      if (mountedRef.current) {
        setError(loadError instanceof Error ? loadError.message : 'Could not load platform accounts. Please try again.');
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    const user = auth.currentUser;
    if (user?.email) {
      void supabase.from('profiles').select('id').eq('email', user.email.trim().toLowerCase()).maybeSingle().then(({ data, error: profileError }) => {
        if (!mountedRef.current) return;
        if (profileError) setError('Could not verify the current account. Refresh and try again.');
        else setCurrentUserId(data?.id || '');
      });
    } else {
      setError('Could not verify the current account. Refresh and try again.');
    }
    void loadAccounts();
    return () => { mountedRef.current = false; };
  }, []);

  const changeAdmin = async (account: AccountRow) => {
    const makeAdmin = account.role !== 'admin';
    const confirmed = window.confirm(
      makeAdmin
        ? 'Give this account platform administrator access?'
        : 'Remove administrator access from this account? Its original role will be restored.'
    );
    if (!confirmed) return;
    setWorkingId(account.id);
    setError('');
    setNotice('');
    try {
      const { error: changeError } = await (supabase as any).rpc('owner_set_platform_admin', {
        target_profile_id: account.id,
        make_admin: makeAdmin,
      });
      if (!mountedRef.current) return;
      if (changeError) {
        setError(`Could not ${makeAdmin ? 'grant' : 'remove'} administrator access: ${changeError.message}`);
      } else {
        setNotice(makeAdmin ? `${account.full_name || account.email} is now a Platform Admin.` : `Admin access removed from ${account.full_name || account.email}.`);
        await loadAccounts();
      }
    } catch (changeError) {
      if (mountedRef.current) {
        setError(`Could not ${makeAdmin ? 'grant' : 'remove'} administrator access: ${changeError instanceof Error ? changeError.message : 'Please try again.'}`);
      }
    } finally {
      if (mountedRef.current) setWorkingId('');
    }
  };

  const admins = accounts.filter((account) => account.role === 'admin').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold mb-2" style={{ color: 'var(--accent-primary)' }}>
            <Crown className="w-4 h-4" /> Project Owner
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Project Governance</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Manage platform administrator access. Your Project Owner position is separate from the Admin role.
          </p>
        </div>
        <button type="button" onClick={() => void loadAccounts()} disabled={loading || Boolean(workingId)} aria-busy={loading} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}>
          <RefreshCw className="w-4 h-4" aria-hidden="true" /> {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border p-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Registered accounts</p>
          <p className="text-3xl font-bold mt-2">{accounts.length}</p>
        </div>
        <div className="rounded-xl border p-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Platform administrators</p>
          <p className="text-3xl font-bold mt-2">{admins}</p>
        </div>
      </div>

      <section className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div className="p-5 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <h2 className="font-bold">Account & Admin Access</h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Only the Project Owner can change platform administrator access.</p>
        </div>
        {error && <p role="alert" className="px-5 py-3 text-sm" style={{ color: 'var(--status-danger)' }}>{error}</p>}
        {notice && <p role="status" className="px-5 py-3 text-sm" style={{ color: 'var(--status-success, #22c55e)' }}>{notice}</p>}
        {loading ? (
          <p role="status" aria-live="polite" className="p-6 text-sm" style={{ color: 'var(--text-secondary)' }}>Loading platform accounts…</p>
        ) : accounts.length === 0 ? (
          <p className="p-6 text-sm" style={{ color: 'var(--text-secondary)' }}>No registered accounts found.</p>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {accounts.map((account) => (
              <div key={account.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{account.full_name || 'Unnamed account'}</p>
                  <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>{account.email}</p>
                  <p className="text-[11px] mt-1 capitalize" style={{ color: 'var(--text-secondary)' }}>Role: {account.role} · Status: {account.account_status || 'Active'}</p>
                </div>
                {account.id === currentUserId ? (
                  <span className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold" style={{ borderColor: 'var(--border-color)', color: 'var(--accent-primary)' }}>
                    <Lock className="w-4 h-4" /> Project Owner — protected
                  </span>
                ) : account.role === 'admin' ? (
                  <button type="button" disabled={workingId === account.id} onClick={() => void changeAdmin(account)} className="inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50" style={{ borderColor: 'var(--border-color)', color: 'var(--status-danger)' }}>
                    <ShieldOff className="w-4 h-4" /> {workingId === account.id ? 'Updating…' : 'Remove Admin'}
                  </button>
                ) : (
                  <button type="button" disabled={workingId === account.id} onClick={() => void changeAdmin(account)} className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>
                    <ShieldCheck className="w-4 h-4" /> {workingId === account.id ? 'Updating…' : 'Make Admin'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        Security note: this page cannot change the Project Owner account. Removing an admin restores the role the account had before it was promoted.
      </p>
    </div>
  );
};
