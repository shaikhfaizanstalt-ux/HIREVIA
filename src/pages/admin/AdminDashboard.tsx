import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  Building2,
  CheckSquare,
  GraduationCap,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminDashboard: React.FC = () => {
  const {
    students,
    companies,
    colleges,
    jobs,
    reports,
    activities,
  } = useApp();

  const pendingJobs = jobs.filter((j) => j.approvalStatus === 'Pending');
  const unverifiedRecruiters = companies.filter((c) => !c.verified);
  const openReports = reports.filter((r) => r.status === 'Open');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Platform Administration
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Monitor ecosystem health, verify partner organizations, and review pending job approvals.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/admin/analytics"
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
            }}
          >
            <span>Reports Queue ({openReports.length})</span>
          </Link>
          <Link
            to="/admin/approvals"
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast)',
            }}
          >
            <span>Review Approvals ({pendingJobs.length})</span>
          </Link>
        </div>
      </div>

      {/* 5 Core KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Students', value: students.length, icon: GraduationCap, to: '/admin/users' },
          { label: 'Total Recruiters', value: companies.length, icon: Users, to: '/admin/recruiters' },
          { label: 'Total Colleges', value: colleges.length, icon: Building2, to: '/admin/colleges' },
          { label: 'Job Listings', value: jobs.length, icon: Briefcase, to: '/admin/approvals' },
          {
            label: 'Pending Approvals',
            value: pendingJobs.length + unverifiedRecruiters.length,
            icon: CheckSquare,
            to: '/admin/approvals',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              to={kpi.to}
              className="rounded-xl border p-5 transition-colors hover:opacity-95"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {kpi.label}
                </span>
                <Icon className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
              </div>
              <p className="text-2xl font-bold tabular-nums mt-2">{kpi.value}</p>
            </Link>
          );
        })}
      </div>

      {/* Action Queues + Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          className="lg:col-span-6 rounded-xl border p-6 space-y-4"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Pending Governance Actions</h2>
            <Link
              to="/admin/approvals"
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--accent-primary)' }}
            >
              Open queue
            </Link>
          </div>

          <div className="space-y-3">
            {pendingJobs.map((job) => (
              <div
                key={job.id}
                className="rounded-lg border p-3.5 flex items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{job.title}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    {job.companyName} · Posted {job.postedAt}
                  </p>
                </div>
                <Link
                  to="/admin/approvals"
                  className="text-xs font-semibold whitespace-nowrap hover:underline"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Review
                </Link>
              </div>
            ))}

            {openReports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-lg border p-3.5 flex items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <div className="min-w-0 flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--status-warning)' }} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">
                      {rep.targetType}: {rep.targetName}
                    </p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                      {rep.reason}
                    </p>
                  </div>
                </div>
                <Link
                  to="/admin/analytics"
                  className="text-xs font-semibold whitespace-nowrap hover:underline"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Moderate
                </Link>
              </div>
            ))}

            {pendingJobs.length === 0 && openReports.length === 0 && (
              <p className="text-xs py-6 text-center" style={{ color: 'var(--text-secondary)' }}>
                All approval and moderation queues are clear.
              </p>
            )}
          </div>
        </section>

        <section
          className="lg:col-span-6 rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold">Platform Activity Log</h2>
            <Activity className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {activities.slice(0, 7).map((act) => (
              <div
                key={act.id}
                className="py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-4"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div className="min-w-0">
                  <p className="text-xs">
                    <span className="font-semibold">{act.actor}</span>{' '}
                    <span className="uppercase text-[10px] font-mono" style={{ color: 'var(--accent-primary)' }}>
                      ({act.role})
                    </span>
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {act.action}
                  </p>
                </div>
                <span className="text-[11px] shrink-0" style={{ color: 'var(--text-secondary)' }}>
                  {act.timestamp}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
