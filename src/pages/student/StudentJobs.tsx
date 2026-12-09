import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { JobListing, JobType, WorkMode } from '../../types';

export const StudentJobs: React.FC = () => {
  const { jobs, applications, activeStudent, applyToJob } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | JobType>('All');
  const [modeFilter, setModeFilter] = useState<'All' | WorkMode>('All');
  const [eligibleOnly, setEligibleOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'deadline'>('newest');

  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const approvedJobs = jobs.filter(
    (j) => j.isActive && j.approvalStatus === 'Approved' && j.deadline >= today
  );

  useEffect(() => {
    const paramJobId = searchParams.get('job');
    if (paramJobId) {
      const found = approvedJobs.find((j) => j.id === paramJobId);
      if (found) setSelectedJob(found);
    }
  }, [searchParams, jobs]);

  const filteredJobs = approvedJobs.filter((job) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      job.title.toLowerCase().includes(q) ||
      job.companyName.toLowerCase().includes(q) ||
      job.location.toLowerCase().includes(q) ||
      job.requiredSkills.some((s) => s.toLowerCase().includes(q));
    const matchesType = typeFilter === 'All' || job.type === typeFilter;
    const matchesMode = modeFilter === 'All' || job.workMode === modeFilter;
    const matchesEligible = !eligibleOnly || activeStudent.cgpa >= job.minCgpa;
    return matchesQuery && matchesType && matchesMode && matchesEligible;
  });

  const sortedJobs = [...filteredJobs].sort((a, b) => {
    if (sortBy === 'deadline') return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
  });

  const hasApplied = (jobId: string) =>
    applications.some((a) => a.jobId === jobId && a.studentId === activeStudent.id);

  const handleOpenJob = (job: JobListing) => {
    setSelectedJob(job);
    setCoverNote('');
  };

  const handleCloseJob = () => {
    setSelectedJob(null);
    if (searchParams.get('job')) {
      setSearchParams({});
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    setIsApplying(true);
    try {
      const res = await applyToJob(selectedJob.id, coverNote);
      if (res.ok) setCoverNote('');
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Find Jobs & Internships</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Explore {approvedJobs.length} approved campus and early-career openings. New roles posted by recruiters appear here live.
        </p>
      </div>

      {/* Search & Filters */}
      <div
        className="rounded-xl border p-4 space-y-3"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-secondary)' }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by job title, company, skill (e.g. React, Python), or city..."
              className="w-full rounded-lg border pl-10 pr-4 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Type Filter */}
            <div
              className="inline-flex p-1 rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              {(['All', 'Full-Time', 'Internship'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className="px-3 py-1 rounded text-xs font-semibold whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: typeFilter === t ? 'var(--bg-card)' : 'transparent',
                    color: typeFilter === t ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {t}
                </button>
              ))}
            </div>

            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as 'All' | WorkMode)}
              aria-label="Filter by work mode"
              className="rounded-lg border px-3 py-2 text-xs font-medium outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="All">All Work Modes</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="On-site">On-site</option>
            </select>

            <label className="inline-flex items-center gap-2 text-xs font-medium px-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={eligibleOnly}
                onChange={(e) => setEligibleOnly(e.target.checked)}
                className="accent-[var(--accent-primary)]"
              />
              <span>Eligible for my CGPA ({activeStudent.cgpa})</span>
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'deadline')}
              aria-label="Sort job listings"
              className="rounded-lg border px-3 py-2 text-xs font-medium outline-none"
              style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
            >
              <option value="newest">Newest first</option>
              <option value="deadline">Deadline soonest</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results List */}
      {filteredJobs.length === 0 ? (
        <div
          className="rounded-xl border p-10 text-center space-y-2"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          <p className="text-base font-semibold">No openings match your current filters</p>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Try clearing your keyword search or disabling the CGPA filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTypeFilter('All');
              setModeFilter('All');
              setEligibleOnly(false);
            }}
            className="mt-2 rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sortedJobs.map((job) => {
            const applied = hasApplied(job.id);
            const eligible = activeStudent.cgpa >= job.minCgpa;
            return (
              <article
                key={job.id}
                className="rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--accent-primary)',
                        }}
                      >
                        {job.companyInitials}
                      </span>
                      <div className="min-w-0">
                        <h2 className="text-base font-bold truncate">{job.title}</h2>
                        <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                          {job.companyName} · {job.type} · {job.workMode}
                        </p>
                      </div>
                    </div>
                    {applied && (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold shrink-0"
                        style={{ color: 'var(--status-success)' }}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Applied</span>
                      </span>
                    )}
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums font-medium">
                      <Briefcase className="w-3.5 h-3.5" />
                      {job.compensation}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      Deadline: {job.deadline}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                    {job.description}
                  </p>

                  {/* Clean unboxed skill metadata */}
                  <div className="text-xs">
                    <span style={{ color: 'var(--text-secondary)' }}>Skills: </span>
                    <span className="font-medium">{job.requiredSkills.join(' · ')}</span>
                  </div>
                </div>

                <div
                  className="pt-3 border-t flex items-center justify-between gap-3"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <span
                    className="text-xs font-medium"
                    style={{
                      color: eligible ? 'var(--accent-secondary)' : 'var(--status-warning)',
                    }}
                  >
                    {eligible ? `Eligible (Min CGPA ${job.minCgpa})` : `Requires CGPA ${job.minCgpa}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenJob(job)}
                    className="rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: applied ? 'var(--bg-secondary)' : 'var(--accent-primary)',
                      color: applied ? 'var(--text-primary)' : 'var(--accent-contrast)',
                      border: applied ? '1px solid var(--border-color)' : 'none',
                    }}
                  >
                    {applied ? 'View Details' : 'View & Apply'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Job Details & Application Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div
            className="w-full max-w-2xl rounded-xl border p-6 space-y-5 max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              boxShadow: 'var(--shadow-elevated)',
            }}
          >
            <div
              className="flex items-start justify-between gap-4 pb-4 border-b"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="flex items-center gap-3">
                <span
                  className="w-11 h-11 rounded-lg flex items-center justify-center text-sm font-bold shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  {selectedJob.companyInitials}
                </span>
                <div>
                  <h2 className="text-lg font-bold">{selectedJob.title}</h2>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {selectedJob.companyName} · {selectedJob.location} ({selectedJob.workMode}) ·{' '}
                    {selectedJob.compensation}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseJob}
                aria-label="Close job details"
                className="p-1.5 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Role Overview
                </h3>
                <p className="leading-relaxed">{selectedJob.description}</p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Key Responsibilities
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-sm">
                  {selectedJob.responsibilities.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>

              <div
                className="rounded-lg border p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div>
                  <span className="block" style={{ color: 'var(--text-secondary)' }}>
                    Eligibility Criteria
                  </span>
                  <span className="font-semibold">{selectedJob.eligibilityCriteria}</span>
                </div>
                <div>
                  <span className="block" style={{ color: 'var(--text-secondary)' }}>
                    Required Skills
                  </span>
                  <span className="font-semibold">{selectedJob.requiredSkills.join(' · ')}</span>
                </div>
                <div>
                  <span className="block" style={{ color: 'var(--text-secondary)' }}>
                    Application Deadline
                  </span>
                  <span className="font-mono tabular-nums font-semibold">{selectedJob.deadline}</span>
                </div>
                <div>
                  <span className="block" style={{ color: 'var(--text-secondary)' }}>
                    Attached Profile Resume
                  </span>
                  <span className="font-semibold">{activeStudent.resumeFileName}</span>
                </div>
              </div>
            </div>

            {hasApplied(selectedJob.id) ? (
              <div
                className="rounded-lg border p-4 flex items-center justify-between"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--status-success)' }}>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>You have already submitted an application for this role.</span>
                </div>
                <button
                  type="button"
                  onClick={handleCloseJob}
                  className="rounded-lg border px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleApply} className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                <label className="block text-xs font-semibold">
                  Quick Pitch / Cover Note for {selectedJob.companyName}
                </label>
                <textarea
                  rows={3}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Highlight relevant coursework, projects, or internships..."
                  className="w-full rounded-lg border px-3.5 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleCloseJob}
                    className="rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isApplying}
                    className="rounded-lg px-5 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }}
                  >
                    {isApplying ? 'Submitting…' : 'Submit Application'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
