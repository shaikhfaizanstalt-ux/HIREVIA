import React, { useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';
import { StudentRecord } from '../../types';

export const CollegeStudents: React.FC = () => {
  const {
    students,
    toggleStudentEligibility,
    updateStudentPlacementStatus,
  } = useApp();

  const [query, setQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [eligFilter, setEligFilter] = useState<'All' | 'Eligible' | 'Not Eligible'>('All');
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);

  const departments = Array.from(new Set(students.map((s) => s.department)));
  const years = Array.from(new Set(students.map((s) => String(s.graduationYear)))).sort();

  const filtered = students.filter((s) => {
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.collegeName.toLowerCase().includes(q) ||
      s.technicalSkills.some((sk) => sk.toLowerCase().includes(q));
    const matchesDept = deptFilter === 'All' || s.department === deptFilter;
    const matchesYear = yearFilter === 'All' || String(s.graduationYear) === yearFilter;
    const matchesElig =
      eligFilter === 'All' ||
      (eligFilter === 'Eligible' && s.eligibleForDrives) ||
      (eligFilter === 'Not Eligible' && !s.eligibleForDrives);
    return matchesQ && matchesDept && matchesYear && matchesElig;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Student Directory & Eligibility</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Filter cohort records by department, graduation year, and placement drive eligibility.
        </p>
      </div>

      {/* Filters */}
      <div
        className="rounded-xl border p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="relative lg:col-span-2">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-secondary)' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student name, skill, or email..."
            className="w-full rounded-lg border pl-10 pr-4 py-2 text-sm outline-none"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          aria-label="Filter by department"
          className="rounded-lg border px-3 py-2 text-xs font-medium outline-none"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <option value="All">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
          aria-label="Filter by graduation year"
          className="rounded-lg border px-3 py-2 text-xs font-medium outline-none"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <option value="All">All Graduation Years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              Batch {y}
            </option>
          ))}
        </select>

        <select
          value={eligFilter}
          onChange={(e) => setEligFilter(e.target.value as 'All' | 'Eligible' | 'Not Eligible')}
          aria-label="Filter by drive eligibility"
          className="rounded-lg border px-3 py-2 text-xs font-medium outline-none"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <option value="All">All Eligibility</option>
          <option value="Eligible">Drive Eligible</option>
          <option value="Not Eligible">Not Eligible</option>
        </select>
      </div>

      {/* Table */}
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
                <th className="py-3 px-4">Department & Batch</th>
                <th className="py-3 px-4">CGPA</th>
                <th className="py-3 px-4">Drive Eligibility</th>
                <th className="py-3 px-4">Placement Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm" style={{ borderColor: 'var(--border-color)' }}>
              {filtered.map((s) => (
                <tr key={s.id} style={{ borderColor: 'var(--border-color)' }}>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {s.collegeName}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    {s.department} · <span className="font-mono tabular-nums">{s.graduationYear}</span>
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-xs font-semibold">
                    {s.cgpa.toFixed(1)}
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleStudentEligibility(s.id)}
                      className="cursor-pointer hover:underline"
                      title="Toggle drive eligibility"
                    >
                      <StatusIndicator status={s.eligibleForDrives ? 'Eligible' : 'Not Eligible'} />
                    </button>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      aria-label={`Placement status for ${s.name}`}
                      value={s.placementStatus}
                      onChange={(e) =>
                        updateStudentPlacementStatus(
                          s.id,
                          e.target.value as StudentRecord['placementStatus']
                        )
                      }
                      className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                      }}
                    >
                      <option value="Preparing">Preparing</option>
                      <option value="Interviewing">Interviewing</option>
                      <option value="Placed">Placed</option>
                    </select>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedStudent(s)}
                      className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                      }}
                    >
                      <Eye className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                      <span>Profile</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Profile Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div
            className="w-full max-w-xl rounded-xl border p-6 space-y-4 max-h-[85vh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              boxShadow: 'var(--shadow-elevated)',
            }}
          >
            <div
              className="flex items-start justify-between pb-3 border-b"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div>
                <h2 className="text-lg font-bold">{selectedStudent.name}</h2>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {selectedStudent.department} · Batch {selectedStudent.graduationYear} · CGPA{' '}
                  {selectedStudent.cgpa}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                aria-label="Close student profile"
                className="p-1.5 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm">{selectedStudent.bio}</p>
            <div className="text-xs space-y-2">
              <p>
                <span style={{ color: 'var(--text-secondary)' }}>Email: </span>
                {selectedStudent.email}
              </p>
              <p>
                <span style={{ color: 'var(--text-secondary)' }}>Technical Skills: </span>
                {selectedStudent.technicalSkills.join(' · ')}
              </p>
              <p>
                <span style={{ color: 'var(--text-secondary)' }}>Resume File: </span>
                {selectedStudent.resumeFileName}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
