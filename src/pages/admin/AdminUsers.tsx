import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';

interface AcademicDraft {
  cgpa: string;
  graduationYear: string;
}

export const AdminUsers: React.FC = () => {
  const { students, setAccountStatus, updateStudentAcademicRecord } = useApp();
  const [query, setQuery] = useState('');
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AcademicDraft>({ cgpa: '', graduationYear: '' });
  const [savingStudentId, setSavingStudentId] = useState<string | null>(null);

  const filtered = students.filter((s) => {
    const q = query.trim().toLowerCase();
    return !q || s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) || s.collegeName.toLowerCase().includes(q);
  });

  const startEditing = (studentId: string, cgpa: number, graduationYear: number) => {
    setEditingStudentId(studentId);
    setDraft({
      cgpa: Number.isFinite(cgpa) && cgpa > 0 ? String(cgpa) : '',
      graduationYear: graduationYear > 0 ? String(graduationYear) : '',
    });
  };

  const saveAcademicRecord = async (studentId: string) => {
    const cgpa = Number(draft.cgpa);
    const graduationYear = Number(draft.graduationYear);
    if (!draft.cgpa.trim() || !Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) {
      window.alert('Enter a valid CGPA between 0 and 10.');
      return;
    }
    if (!draft.graduationYear.trim() || !Number.isInteger(graduationYear) || graduationYear < 2000 || graduationYear > 2100) {
      window.alert('Enter a valid expected graduation year.');
      return;
    }

    setSavingStudentId(studentId);
    try {
      const saved = await updateStudentAcademicRecord(studentId, { cgpa, graduationYear });
      if (saved) setEditingStudentId(null);
    } finally {
      setSavingStudentId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Student Accounts</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Manage registered student accounts and verified academic records.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-secondary)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student or college..."
            aria-label="Search student or college"
            className="w-full rounded-lg border pl-9 pr-3 py-2 text-xs outline-none"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}
          />
        </div>
      </div>

      <div className="rounded-xl border overflow-hidden" style={{
        backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)',
      }}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b text-xs font-semibold" style={{
                backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)',
              }}>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">College & Dept</th>
                <th className="py-3 px-4">CGPA</th>
                <th className="py-3 px-4">Graduation Year</th>
                <th className="py-3 px-4">Placement</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm" style={{ borderColor: 'var(--border-color)' }}>
              {filtered.map((s) => {
                const isEditing = editingStudentId === s.id;
                const isSaving = savingStudentId === s.id;
                return (
                  <tr key={s.id} style={{ borderColor: 'var(--border-color)' }}>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold">{s.name}</p>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{s.email}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs">{s.collegeName} · {s.department}</td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums">
                      {isEditing ? (
                        <input
                          type="number" min="0" max="10" step="0.01" inputMode="decimal"
                          aria-label={`CGPA for ${s.name}`} value={draft.cgpa}
                          onChange={(e) => setDraft((current) => ({ ...current, cgpa: e.target.value }))}
                          className="w-24 rounded-md border px-2 py-1"
                          style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                        />
                      ) : s.cgpa > 0 ? s.cgpa.toFixed(2) : 'Not set'}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono tabular-nums">
                      {isEditing ? (
                        <input
                          type="number" min="2000" max="2100" step="1" inputMode="numeric"
                          aria-label={`Graduation year for ${s.name}`} value={draft.graduationYear}
                          onChange={(e) => setDraft((current) => ({ ...current, graduationYear: e.target.value }))}
                          className="w-28 rounded-md border px-2 py-1"
                          style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                        />
                      ) : s.graduationYear > 0 ? s.graduationYear : 'Not set'}
                    </td>
                    <td className="py-3.5 px-4"><StatusIndicator status={s.placementStatus} /></td>
                    <td className="py-3.5 px-4"><StatusIndicator status={s.accountStatus} /></td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        {isEditing ? (
                          <>
                            <button type="button" disabled={isSaving} onClick={() => void saveAcademicRecord(s.id)}
                              className="rounded-lg px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                              style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>
                              {isSaving ? 'Saving…' : 'Save'}
                            </button>
                            <button type="button" disabled={isSaving} onClick={() => setEditingStudentId(null)}
                              className="rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
                              style={{ borderColor: 'var(--border-color)' }}>Cancel</button>
                          </>
                        ) : (
                          <>
                            <button type="button" onClick={() => startEditing(s.id, s.cgpa, s.graduationYear)}
                              className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                              style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}>
                              Edit academics
                            </button>
                            <button type="button" onClick={() => setAccountStatus('student', s.id, s.accountStatus === 'Active' ? 'Suspended' : 'Active')}
                              className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                              style={{
                                backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)',
                                color: s.accountStatus === 'Active' ? 'var(--status-danger)' : 'var(--status-success)',
                              }}>
                              {s.accountStatus === 'Active' ? 'Suspend' : 'Reactivate'}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
                  No students match your search.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
        Academic changes are saved to the student record in Supabase and are restricted to authorized administrators.
      </p>
    </div>
  );
};
