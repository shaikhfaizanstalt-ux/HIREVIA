import React from 'react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';

export const AdminRecruiters: React.FC = () => {
  const { companies, jobs, toggleCompanyVerified, setAccountStatus } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Recruiter Verification & Accounts</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Verify corporate hiring domains and manage employer access across HireReady.
        </p>
      </div>

      <div
        className="rounded-xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className="border-b text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-secondary)',
                }}
              >
                <th className="py-3 px-4">Company & Contact</th>
                <th className="py-3 px-4">Industry & Location</th>
                <th className="py-3 px-4">Jobs</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4">Account</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm" style={{ borderColor: 'var(--border-color)' }}>
              {companies.map((c) => {
                const jobCount = jobs.filter((j) => j.companyId === c.id).length;
                return (
                  <tr key={c.id} style={{ borderColor: 'var(--border-color)' }}>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {c.recruiterName} · {c.recruiterEmail}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {c.industry} · {c.location}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums">{jobCount}</td>
                    <td className="py-3.5 px-4">
                      <StatusIndicator status={c.verified ? 'Verified' : 'Pending'} />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusIndicator status={c.accountStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleCompanyVerified(c.id)}
                          className="rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                          style={{
                            backgroundColor: c.verified ? 'var(--bg-secondary)' : 'var(--accent-primary)',
                            color: c.verified ? 'var(--text-primary)' : 'var(--accent-contrast)',
                            border: c.verified ? '1px solid var(--border-color)' : 'none',
                          }}
                        >
                          {c.verified ? 'Revoke Verify' : 'Verify Recruiter'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAccountStatus(
                              'company',
                              c.id,
                              c.accountStatus === 'Active' ? 'Suspended' : 'Active'
                            )
                          }
                          className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                          style={{
                            borderColor: 'var(--border-color)',
                            color:
                              c.accountStatus === 'Active'
                                ? 'var(--status-danger)'
                                : 'var(--status-success)',
                          }}
                        >
                          {c.accountStatus === 'Active' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
