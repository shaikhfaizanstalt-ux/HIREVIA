import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import { supabase } from '../lib/supabase';

interface RoleSettingsViewProps {
  role: UserRole;
}

export const RoleSettingsView: React.FC<RoleSettingsViewProps> = ({ role }) => {
  const { theme, setTheme, pushToast, session } = useApp();
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.email || !session.userId) {
      pushToast('Your signed-in account could not be confirmed.', 'error');
      return;
    }
    if (!currentPassword) {
      pushToast('Enter your current password to continue.', 'error');
      return;
    }
    if (newPassword.length < 8) {
      pushToast('Choose a new password with at least 8 characters.', 'error');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const { data: authData, error: reauthError } = await supabase.auth.signInWithPassword({
        email: session.email,
        password: currentPassword,
      });
      if (reauthError || !authData.user || authData.user.id !== session.userId) {
        throw new Error('The current password could not be verified.');
      }
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;
      setCurrentPassword('');
      setNewPassword('');
      pushToast('Your account password was updated successfully.');
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'Password update failed. Please try again.', 'error');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Workspace Settings</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Manage appearance and account security for your {role} workspace.
        </p>
      </div>

      {/* Appearance */}
      <section
        className="rounded-xl border p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div>
          <h2 className="text-base font-semibold">Theme & Display</h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            Selection is persisted in your browser across all portals.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(['dark', 'light'] as const).map((mode) => {
            const active = theme === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className="text-left rounded-lg border p-4 transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--bg-secondary)' : 'transparent',
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-color)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold capitalize">{mode} Theme</span>
                  {active && (
                    <span className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                  {mode === 'dark'
                    ? 'Graphite & Sage (#191B19) with electric lime highlights.'
                    : 'Ivory & Forest Green (#F3F3EB) with warm sage accents.'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <section
        className="rounded-xl border p-6 space-y-2"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
      >
        <h2 className="text-base font-semibold">Notifications</h2>
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          In-app notifications are available from the bell icon in your workspace header. Read and unread status is saved to your account.
        </p>
      </section>

      {/* Account Password */}
      <form
        onSubmit={handlePasswordUpdate}
        className="rounded-xl border p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <h2 className="text-base font-semibold">Account Security</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={isUpdatingPassword}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium cursor-pointer disabled:opacity-50"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          {isUpdatingPassword ? 'Updating…' : 'Update Password'}
        </button>
      </form>

    </div>
  );
};
