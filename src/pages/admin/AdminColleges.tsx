import React, { useMemo, useState } from 'react';
import { Building2, Search, ShieldCheck, ShieldX } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminColleges: React.FC = () => {
  const { colleges, toggleCollegeVerified } = useApp();
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return colleges.filter((college) =>
      !term || college.name.toLowerCase().includes(term) ||
      college.location.toLowerCase().includes(term)
    ).sort((a, b) => a.name.localeCompare(b.name));
  }, [colleges, query]);

  const verifiedCount = colleges.filter((college) => college.verified).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">College Directory</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Maintain recognised college names and verify institution records submitted by students. Colleges do not have accounts or workspaces.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border p-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Directory entries</p>
          <p className="text-2xl font-bold mt-1">{colleges.length}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Verified</p>
          <p className="text-2xl font-bold mt-1">{verifiedCount}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Awaiting review</p>
          <p className="text-2xl font-bold mt-1">{colleges.length - verifiedCount}</p>
        </div>
      </div>

      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
        <div className="p-4 border-b flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
            <h2 className="font-semibold text-sm">Recognised institutions</h2>
          </div>
          <label className="relative block w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search college or location"
              className="w-full rounded-lg border py-2 pl-9 pr-3 text-sm outline-none"
              style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }} />
          </label>
        </div>

        {filtered.length === 0 ? (
          <p className="p-8 text-sm text-center" style={{ color: 'var(--text-secondary)' }}>No colleges match this search.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                <tr>
                  <th className="px-4 py-3 font-medium">College</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Departments</th>
                  <th className="px-4 py-3 font-medium">Verification</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((college) => (
                  <tr key={college.id} className="border-t" style={{ borderColor: 'var(--border-color)' }}>
                    <td className="px-4 py-3 font-medium">{college.name}</td>
                    <td className="px-4 py-3">{college.location || '—'}</td>
                    <td className="px-4 py-3">{college.departments?.length ? college.departments.join(', ') : '—'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        {college.verified ? <ShieldCheck className="w-4 h-4" /> : <ShieldX className="w-4 h-4" />}
                        {college.verified ? 'Verified' : 'Pending'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => void toggleCollegeVerified(college.id)}
                        className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                        style={{ borderColor: 'var(--border-color)', color: 'var(--accent-primary)' }}>
                        {college.verified ? 'Revoke' : 'Verify'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
