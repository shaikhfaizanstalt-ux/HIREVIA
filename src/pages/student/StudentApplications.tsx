import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FastForward, Trash2 } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';
import { ApplicationStatus } from '../../types';

const STATUS_ORDER: ApplicationStatus[] = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

export const StudentApplications: React.FC = () => {
  const {
    activeStudent,
    applications,
    jobs,
    session,
    updateApplicationStatus,
    withdrawApplication,
  } = useApp();
  const [filterStatus, setFilterStatus] = useState<'All' | ApplicationStatus>('All');

  const myApps = applications.filter((a) => a.studentId === activeStudent.id);
  const filteredApps =
    filterStatus === 'All' ? myApps : myApps.filter((a) => a.status === filterStatus);

  const handleDemoAdvance = (appId: string, currentStatus: ApplicationStatus) => {
    const idx = STATUS_ORDER.indexOf(currentStatus);
    const next = STATUS_ORDER[(idx + 1) % STATUS_ORDER.length];
    updateApplicationStatus(
      appId,
      next,
      next === 'Interview Scheduled' ? '2026-12-11 · 2:00 PM PST' : undefined
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Applications</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Track every job application across screening, interviews, and offers. Status changes made by recruiters sync here immediately.
          </p>
        </div>
        <Link
          to="/student/jobs"
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-contrast)',
          }}
        >
          <span>Explore More Roles</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(['All', ...STATUS_ORDER] as const).map((st) => {
          const count =
            st === 'All' ? myApps.length : myApps.filter((a) => a.status === st).length;
          const active = filterStatus === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className="px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? 'var(--bg-card)' : 'var(--bg-secondary)',
                borderColor: active ? 'var(--accent-primary)' : 'var(--border-color)',
                color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
              }}
            >
              {st} ({count})
            </button>
          );
        })}
      </div>

      {/* Applications Table */}
      <div
        className="rounded-xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {filteredApps.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold">No applications in this status</p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Apply to approved jobs in Find Jobs to populate your tracker.
            </p>
          </div>
        ) : (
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
                  <th className="py-3 px-4">Role & Company</th>
                  <th className="py-3 px-4">Type & Location</th>
                  <th className="py-3 px-4">Applied On</th>
                  <th className="py-3 px-4">Current Status</th>
                  <th className="py-3 px-4">Interview / Notes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y text-sm" style={{ borderColor: 'var(--border-color)' }}>
                {filteredApps.map((app) => {
                  const job = jobs.find((j) => j.id === app.jobId);
                  if (!job) return null;
                  return (
                    <tr key={app.id} style={{ borderColor: 'var(--border-color)' }}>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold">{job.title}</p>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                          {job.companyName} · {job.compensation}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {job.type} · {job.location}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums">
                        {app.appliedAt}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusIndicator status={app.status} />
                      </td>
                      <td className="py-3.5 px-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {app.interviewDate ? (
                          <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                            {app.interviewDate}
                          </span>
                        ) : (
                          <span className="line-clamp-1 max-w-[200px]">{app.coverNote}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {!session && (
                            <button
                              type="button"
                              onClick={() => handleDemoAdvance(app.id, app.status)}
                              title="Advance status (demo simulation)"
                              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                              style={{
                                backgroundColor: 'var(--bg-secondary)',
                                borderColor: 'var(--border-color)',
                              }}
                            >
                              <FastForward className="w-3 h-3" style={{ color: 'var(--accent-primary)' }} />
                              <span>Next Stage</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => withdrawApplication(app.id)}
                            aria-label="Withdraw application"
                            title="Withdraw application"
                            className="p-1.5 rounded-lg border cursor-pointer"
                            style={{
                              borderColor: 'var(--border-color)',
                              color: 'var(--status-danger)',
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
