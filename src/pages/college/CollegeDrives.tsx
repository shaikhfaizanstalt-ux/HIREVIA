import React, { useState } from 'react';
import { Calendar, Plus, X } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';

export const CollegeDrives: React.FC = () => {
  const {
    activeCollege,
    drives,
    companies,
    applications,
    jobs,
    createPlacementDrive,
    pushToast,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [driveDate, setDriveDate] = useState(() => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
  const [minCgpa, setMinCgpa] = useState('7.5');
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [selectedDepts, setSelectedDepts] = useState<string[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [description, setDescription] = useState('');

  const toggleCompany = (id: string) => {
    setSelectedCompanies((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const toggleDept = (dept: string) => {
    setSelectedDepts((prev) =>
      prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept]
    );
  };

  const handleCreateDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().slice(0, 10);
    const minimumCgpa = Number(minCgpa);
    if (!title.trim() || selectedCompanies.length === 0 || selectedDepts.length === 0) {
      pushToast('Enter a drive title and select at least one company and department.', 'error');
      return;
    }
    if (!driveDate || driveDate < today) {
      pushToast('Choose a placement-drive date that is today or later.', 'error');
      return;
    }
    if (!Number.isFinite(minimumCgpa) || minimumCgpa < 0 || minimumCgpa > 10) {
      pushToast('Minimum CGPA must be between 0 and 10.', 'error');
      return;
    }
    setIsCreating(true);
    const saved = await createPlacementDrive({
      collegeId: activeCollege.id,
      title: title.trim(),
      driveDate,
      companyIds: selectedCompanies,
      eligibleDepartments: selectedDepts,
      minCgpa: minimumCgpa,
      status: 'Upcoming',
      description: description.trim() || 'Campus recruitment drive organized via Hirevia.',
    });
    setIsCreating(false);
    if (!saved) return;
    setModalOpen(false);
    setTitle('');
    setDescription('');
    setSelectedCompanies([]);
    setSelectedDepts([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Placement Drives</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Organize multi-company campus drives and monitor shortlisted and selected student counts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-contrast)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Create Placement Drive</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {drives.filter((drv) => drv.collegeId === activeCollege.id).map((drv) => {
          const participating = companies.filter((c) => drv.companyIds.includes(c.id));
          const relatedJobIds = new Set(
            jobs.filter((j) => drv.companyIds.includes(j.companyId)).map((j) => j.id)
          );
          const relatedApps = applications.filter((a) => relatedJobIds.has(a.jobId));

          return (
            <article
              key={drv.id}
              className="rounded-xl border p-6 space-y-4"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">{drv.title}</h2>
                  <p className="text-xs mt-1 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
                    <Calendar className="w-3.5 h-3.5" />
                    <span className="font-mono tabular-nums">{drv.driveDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>Min CGPA {drv.minCgpa}</span>
                  </p>
                </div>
                <StatusIndicator status={drv.status} />
              </div>

              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {drv.description}
              </p>

              <div className="text-xs space-y-1.5">
                <p>
                  <span style={{ color: 'var(--text-secondary)' }}>Participating Companies: </span>
                  <span className="font-semibold">
                    {participating.map((c) => c.name).join(' · ')}
                  </span>
                </p>
                <p>
                  <span style={{ color: 'var(--text-secondary)' }}>Eligible Departments: </span>
                  <span>{drv.eligibleDepartments.join(' · ')}</span>
                </p>
              </div>

              <div
                className="pt-3 border-t grid grid-cols-3 gap-3 text-center"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div>
                  <p className="text-lg font-bold font-mono tabular-nums">
                    {Math.max(drv.registeredStudentIds.length, relatedApps.length)}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    Applications
                  </p>
                </div>
                <div>
                  <p
                    className="text-lg font-bold font-mono tabular-nums"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    {drv.shortlistedCount}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    Shortlisted
                  </p>
                </div>
                <div>
                  <p
                    className="text-lg font-bold font-mono tabular-nums"
                    style={{ color: 'var(--status-success)' }}
                  >
                    {drv.selectedCount}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    Selected
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Create Drive Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div
            className="w-full max-w-xl rounded-xl border p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              boxShadow: 'var(--shadow-elevated)',
            }}
          >
            <div
              className="flex items-center justify-between pb-3 border-b"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h2 className="text-lg font-bold">Schedule Campus Placement Drive</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close drive form"
                className="p-1.5 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDrive} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Drive Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Spring Systems & FinTech Hiring Week"
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Drive Date
                  </label>
                  <input
                    type="date"
                    value={driveDate}
                    onChange={(e) => setDriveDate(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm font-mono outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Minimum CGPA
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={minCgpa}
                    onChange={(e) => setMinCgpa(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm tabular-nums outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Participating Companies
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {companies.map((c) => (
                    <label
                      key={c.id}
                      className="flex items-center gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer"
                      style={{
                        backgroundColor: selectedCompanies.includes(c.id)
                          ? 'var(--bg-secondary)'
                          : 'transparent',
                        borderColor: selectedCompanies.includes(c.id)
                          ? 'var(--accent-primary)'
                          : 'var(--border-color)',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedCompanies.includes(c.id)}
                        onChange={() => toggleCompany(c.id)}
                        className="accent-[var(--accent-primary)]"
                      />
                      <span className="truncate">{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Eligible Departments
                </label>
                <div className="flex flex-wrap gap-2">
                  {activeCollege.departments.map((d) => {
                    const active = selectedDepts.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => toggleDept(d)}
                        className="rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--bg-secondary)' : 'transparent',
                          borderColor: active ? 'var(--accent-primary)' : 'var(--border-color)',
                          color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        }}
                      >
                        {d}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Drive Notes
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Instructions for participating students and recruiters..."
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="rounded-lg px-5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  {isCreating ? 'Creating…' : 'Create Drive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
