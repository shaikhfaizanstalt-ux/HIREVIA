import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';
import { JobApprovalStatus } from '../../types';

export const AdminJobApprovals: React.FC = () => {
  const { jobs, setJobApproval } = useApp();
  const [filter, setFilter] = useState<'All' | JobApprovalStatus>('Pending');

  const filtered =
    filter === 'All' ? jobs : jobs.filter((j) => j.approvalStatus === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Job Posting Approvals</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Approve or reject employer job listings. Approved listings appear immediately in the Student Job Portal.
          </p>
        </div>

        <div
          className="inline-flex p-1 rounded-lg border"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          {(['Pending', 'Approved', 'Rejected', 'All'] as const).map((tab) => {
            const count =
              tab === 'All' ? jobs.length : jobs.filter((j) => j.approvalStatus === tab).length;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className="px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: filter === tab ? 'var(--bg-card)' : 'transparent',
                  color: filter === tab ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                {tab} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="rounded-xl border p-10 text-center space-y-2"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          <p className="text-sm font-semibold">No job postings in {filter} state</p>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Switch tabs above to inspect approved or rejected postings.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((job) => (
            <article
              key={job.id}
              className="rounded-xl border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-bold">{job.title}</h2>
                  <StatusIndicator status={job.approvalStatus} />
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {job.companyName} · {job.type} · {job.location} · {job.compensation}
                </p>
                <p className="text-xs leading-relaxed max-w-3xl">{job.description}</p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Eligibility: {job.eligibilityCriteria}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {job.approvalStatus !== 'Approved' && (
                  <button
                    type="button"
                    onClick={() => setJobApproval(job.id, 'Approved')}
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                )}
                {job.approvalStatus !== 'Rejected' && (
                  <button
                    type="button"
                    onClick={() =>
                      setJobApproval(
                        job.id,
                        'Rejected',
                        'Requires clearer compensation and eligibility terms.'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--status-danger)',
                    }}
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
