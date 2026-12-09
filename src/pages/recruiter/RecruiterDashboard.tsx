import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  PlusCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';

export const RecruiterDashboard: React.FC = () => {
  const { activeCompany, jobs, applications, students, theme } = useApp();

  const companyJobs = jobs.filter((j) => j.companyId === activeCompany.id);
  const companyJobIds = new Set(companyJobs.map((j) => j.id));
  const companyApps = applications.filter((a) => companyJobIds.has(a.jobId));

  const activeJobCount = companyJobs.filter(
    (j) => j.isActive && j.approvalStatus === 'Approved'
  ).length;
  const shortlistedCount = companyApps.filter(
    (a) =>
      a.status === 'Shortlisted' ||
      a.status === 'Interview Scheduled' ||
      a.status === 'Selected'
  ).length;

  const pipelineStages = [
    'Applied',
    'Under Review',
    'Shortlisted',
    'Interview Scheduled',
    'Selected',
    'Accepted',
  ] as const;

  const funnelData = pipelineStages.map((stage) => ({
    stage: stage === 'Interview Scheduled' ? 'Interview' : stage,
    count: companyApps.filter((a) => a.status === stage).length,
  }));

  const chartAxisColor = theme === 'dark' ? '#A3ADA0' : '#777E76';
  const chartGridColor = theme === 'dark' ? '#414A40' : '#D9DDD2';
  const chartBarColor = theme === 'dark' ? '#789982' : '#426B50';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {activeCompany.name} Recruiting
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Welcome, {activeCompany.recruiterName} · {activeCompany.industry} · {activeCompany.location}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/recruiter/applicants"
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
            }}
          >
            <span>Review Applicants</span>
          </Link>
          <Link
            to="/recruiter/jobs"
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast)',
            }}
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post Job</span>
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Job Postings',
            value: companyJobs.length,
            sub: `${companyJobs.filter((j) => j.approvalStatus === 'Pending').length} pending review`,
            icon: Briefcase,
          },
          {
            label: 'Active Approved Jobs',
            value: activeJobCount,
            sub: 'Live in Student Job Portal',
            icon: CheckCircle2,
          },
          {
            label: 'Total Applicants',
            value: companyApps.length,
            sub: 'Across all open & past roles',
            icon: Users,
          },
          {
            label: 'Shortlisted & Advancing',
            value: shortlistedCount,
            sub: 'Shortlisted, Interview, Selected',
            icon: Sparkles,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border p-5"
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
              <p className="text-xs mt-1.5" style={{ color: 'var(--text-secondary)' }}>
                {kpi.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          className="lg:col-span-6 rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold">Recruitment Pipeline Funnel</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Candidate distribution across hiring stages
              </p>
            </div>
            <Link
              to="/recruiter/analytics"
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--accent-primary)' }}
            >
              Full analytics
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis dataKey="stage" stroke={chartAxisColor} fontSize={12} tickLine={false} />
                <YAxis allowDecimals={false} stroke={chartAxisColor} fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill={chartBarColor} radius={[6, 6, 0, 0]} barSize={34} />
              </BarChart>
            </ResponsiveContainer>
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
            <h2 className="text-base font-bold">Recent Applications</h2>
            <Link
              to="/recruiter/applicants"
              className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
              style={{ color: 'var(--accent-primary)' }}
            >
              <span>Manage all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {companyApps.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: 'var(--text-secondary)' }}>
              No applications received yet.
            </p>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {companyApps.slice(0, 5).map((app) => {
                const student = students.find((s) => s.id === app.studentId);
                const job = companyJobs.find((j) => j.id === app.jobId);
                if (!student || !job) return null;
                return (
                  <div
                    key={app.id}
                    className="py-3 flex items-center justify-between gap-3"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{student.name}</p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                        {job.title} · {student.department} (CGPA {student.cgpa})
                      </p>
                    </div>
                    <StatusIndicator status={app.status} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
