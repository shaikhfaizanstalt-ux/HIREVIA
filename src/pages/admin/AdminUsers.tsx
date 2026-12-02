import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';

export const AdminUsers: React.FC = () => {
  const { students, setAccountStatus } = useApp();
  const [query, setQuery] = useState('');

  const filtered = students.filter((s) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.collegeName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Student Accounts</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Manage registered student accounts across partner institutions.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-secondary)' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student or college..."
            className="w-full rounded-lg border pl-9 pr-3 py-2 text-xs outline-none"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
            }}
          />
        </div>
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
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">College & Dept</th>
                <th className="py-3 px-4">CGPA</th>
                <th className="py-3 px-4">Placement</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm" style={{ borderColor: 'var(--border-color)' }}>
              {filtered.map((s) => (
                <tr key={s.id} style={{ borderColor: 'var(--border-color)' }}>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {s.email}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    {s.collegeName} · {s.department}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono tabular-nums">{s.cgpa.toFixed(1)}</td>
                  <td className="py-3.5 px-4">
                    <StatusIndicator status={s.placementStatus} />
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusIndicator status={s.accountStatus} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setAccountStatus(
                          'student',
                          s.id,
                          s.accountStatus === 'Active' ? 'Suspended' : 'Active'
                        )
                      }
                      className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color:
                          s.accountStatus === 'Active'
                            ? 'var(--status-danger)'
                            : 'var(--status-success)',
                      }}
                    >
                      {s.accountStatus === 'Active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
