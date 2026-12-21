import React, { useState } from 'react';

import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { useApp } from '../context/AppContext';
import { auth } from '../lib/firebase';
import { UserRole } from '../types';
import { getPasswordPolicyError, PASSWORD_REQUIREMENTS } from '../utils/passwordPolicy';


interface RoleSettingsViewProps {
  role: UserRole;
}

export const RoleSettingsView: React.FC<RoleSettingsViewProps> = ({ role }) => {
  const { theme, setTheme, pushToast, session } = useApp();
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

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

    const passwordPolicyError = getPasswordPolicyError(newPassword);
    if (passwordPolicyError) {
      pushToast(passwordPolicyError, 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      pushToast('The new password and confirmation do not match.', 'error');
      return;
    }

    if (newPassword === currentPassword) {
      pushToast('Choose a password different from your current password.', 'error');
      return;
    }

    setIsUpdatingPassword(true);

    try {
      const user = auth.currentUser;

      if (!user?.email || user.email.toLowerCase() !== session.email.toLowerCase()) {
        throw new Error('Your Firebase account could not be confirmed. Please sign in again.');
      }

      const credential = EmailAuthProvider.credential(user.email, currentPassword);

      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      pushToast('Your account password was updated successfully.');
    } catch (error) {
      pushToast(
        error instanceof Error ? error.message : 'Password update failed. Please try again.',
        'error'
      );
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
        <div>
          <h2 className="text-base font-semibold">Account Security</h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            Verify your current password before choosing a new one. No email is required for this change.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="current-password" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Current Password
            </label>
            <input
              id="current-password"
              type="password"
              autoComplete="current-password"
              required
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
            <label htmlFor="new-password" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="confirm-password" className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Confirm New Password
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>
        <div className="rounded-lg p-3 text-xs" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
          <p className="font-semibold mb-1">Password must have:</p>
          <ul className="list-disc pl-5 space-y-0.5">
            {PASSWORD_REQUIREMENTS.map((requirement) => <li key={requirement}>{requirement}</li>)}
          </ul>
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
