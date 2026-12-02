import React, { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';

interface RoleSettingsViewProps {
  role: UserRole;
}

export const RoleSettingsView: React.FC<RoleSettingsViewProps> = ({ role }) => {
  const { theme, setTheme, resetDemoData, pushToast, session } = useApp();
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [digestAlerts, setDigestAlerts] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleSavePrefs = (e: React.FormEvent) => {
    e.preventDefault();
    pushToast('Workspace preferences saved.');
  };

  const handlePasswordUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      pushToast('New password must be at least 6 characters.', 'error');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    pushToast('Demo security credentials updated.');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Workspace Settings</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Manage theme appearance, notification routing, and prototype demonstration state for your {role} account.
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

      {/* Notification Preferences */}
      <form
        onSubmit={handleSavePrefs}
        className="rounded-xl border p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div>
          <h2 className="text-base font-semibold">Notification Preferences</h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            Signed in as {session?.email || `${role}@hireready.demo`}
          </p>
        </div>

        <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
          <div>
            <span className="block text-sm font-medium">Real-time status alerts</span>
            <span className="block text-xs" style={{ color: 'var(--text-secondary)' }}>
              Receive in-app updates when applications, approvals, or drives change.
            </span>
          </div>
          <input
            type="checkbox"
            checked={emailAlerts}
            onChange={(e) => setEmailAlerts(e.target.checked)}
            className="w-4 h-4 accent-[var(--accent-primary)]"
          />
        </label>

        <label
          className="flex items-center justify-between gap-4 py-2 border-t cursor-pointer"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div>
            <span className="block text-sm font-medium">Weekly placement digest</span>
            <span className="block text-xs" style={{ color: 'var(--text-secondary)' }}>
              Summary of upcoming deadlines, assessments, and cohort benchmarks.
            </span>
          </div>
          <input
            type="checkbox"
            checked={digestAlerts}
            onChange={(e) => setDigestAlerts(e.target.checked)}
            className="w-4 h-4 accent-[var(--accent-primary)]"
          />
        </label>

        <div className="pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast)',
            }}
          >
            <Save className="w-4 h-4" />
            <span>Save Preferences</span>
          </button>
        </div>
      </form>

      {/* Password Simulation */}
      <form
        onSubmit={handlePasswordUpdate}
        className="rounded-xl border p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <h2 className="text-base font-semibold">Account Security (Demo)</h2>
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
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          Update Password
        </button>
      </form>

      {/* Reset Demo Data */}
      <section
        className="rounded-xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div>
          <h2 className="text-base font-semibold">Reset Demonstration Data</h2>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            Restore all sample students, jobs, applications, assessments, and drives to initial state.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Demo State</span>
        </button>
      </section>
    </div>
  );
};
