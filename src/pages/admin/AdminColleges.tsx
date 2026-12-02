import React from 'react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';

export const AdminColleges: React.FC = () => {
  const { colleges, students, drives, toggleCollegeVerified, setAccountStatus } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">College Accounts</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Verify partner university placement offices and manage institutional access.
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
                <th className="py-3 px-4">Institution & Coordinator</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Students / Drives</th>
                <th className="py-3 px-4">Accreditation</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm" style={{ borderColor: 'var(--border-color)' }}>
              {colleges.map((col) => {
                const stuCount = students.filter((s) => s.collegeId === col.id).length;
                const drvCount = drives.filter((d) => d.collegeId === col.id).length;
                return (
                  <tr key={col.id} style={{ borderColor: 'var(--border-color)' }}>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold">{col.name}</p>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {col.coordinatorName} · {col.coordinatorEmail}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {col.location}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums">
                      {stuCount} students · {drvCount} drives
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusIndicator status={col.verified ? 'Verified' : 'Pending'} />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusIndicator status={col.accountStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleCollegeVerified(col.id)}
                          className="rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                          style={{
                            backgroundColor: col.verified ? 'var(--bg-secondary)' : 'var(--accent-primary)',
                            color: col.verified ? 'var(--text-primary)' : 'var(--accent-contrast)',
                            border: col.verified ? '1px solid var(--border-color)' : 'none',
                          }}
                        >
                          {col.verified ? 'Unverify' : 'Verify College'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAccountStatus(
                              'college',
                              col.id,
                              col.accountStatus === 'Active' ? 'Suspended' : 'Active'
                            )
                          }
                          className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                          style={{
                            borderColor: 'var(--border-color)',
                            color:
                              col.accountStatus === 'Active'
                                ? 'var(--status-danger)'
                                : 'var(--status-success)',
                          }}
                        >
                          {col.accountStatus === 'Active' ? 'Suspend' : 'Activate'}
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
