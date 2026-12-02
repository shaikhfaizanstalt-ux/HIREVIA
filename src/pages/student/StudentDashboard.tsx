import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Sparkles,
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

export const StudentDashboard: React.FC = () => {
  const {
    activeStudent,
    jobs,
    applications,
    assessments,
    attempts,
    activities,
    theme,
  } = useApp();

  const myApps = applications.filter((a) => a.studentId === activeStudent.id);
  const shortlistedCount = myApps.filter(
    (a) =>
      a.status === 'Shortlisted' ||
      a.status === 'Interview Scheduled' ||
      a.status === 'Selected'
  ).length;
  const myAttempts = attempts.filter((at) => at.studentId === activeStudent.id);
  const completedIds = new Set(myAttempts.map((a) => a.assessmentId));
  const upcomingAssessments = assessments.filter(
    (asm) => asm.isActive && !completedIds.has(asm.id)
  );

  // Compute dynamic profile completion %
  const completionChecks = [
    Boolean(activeStudent.name),
    Boolean(activeStudent.email),
    Boolean(activeStudent.phone),
    Boolean(activeStudent.bio && activeStudent.bio.length > 20),
    activeStudent.education.length > 0,
    activeStudent.technicalSkills.length >= 4,
    activeStudent.softSkills.length >= 2,
    Boolean(activeStudent.resumeFileName),
  ];
  const profileCompletion = Math.round(
    (completionChecks.filter(Boolean).length / completionChecks.length) * 100
  );

  const avgSkillScore = Math.round(
    activeStudent.skillProgress.reduce((acc, s) => acc + s.score, 0) /
      Math.max(1, activeStudent.skillProgress.length)
  );

  const recommendedJobs = jobs
    .filter((j) => j.isActive && j.approvalStatus === 'Approved')
    .filter((j) => !myApps.some((a) => a.jobId === j.id))
    .slice(0, 3);

  const chartAxisColor = theme === 'dark' ? '#A3ADA0' : '#777E76';
  const chartGridColor = theme === 'dark' ? '#414A40' : '#D9DDD2';
  const chartBarColor = theme === 'dark' ? '#789982' : '#426B50';

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {activeStudent.name.split(' ')[0]}
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {activeStudent.department} · {activeStudent.collegeName} · Class of {activeStudent.graduationYear}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/student/assessments"
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
            }}
          >
            <ClipboardCheck className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
            <span>Take Assessment</span>
          </Link>
          <Link
            to="/student/jobs"
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast)',
            }}
          >
            <span>Browse Jobs</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* 4 Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Profile Completion
            </span>
            <FileText className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2">{profileCompletion}%</p>
          <div
            className="mt-3 h-1.5 w-full rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--bg-secondary)' }}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${profileCompletion}%`,
                backgroundColor: 'var(--accent-neon)',
              }}
            />
          </div>
        </div>

        <div
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Total Applications
            </span>
            <Briefcase className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2">{myApps.length}</p>
          <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
            Synced across active openings
          </p>
        </div>

        <div
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Shortlisted & Interviews
            </span>
            <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2">{shortlistedCount}</p>
          <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
            Active recruiter pipeline stages
          </p>
        </div>

        <div
          className="rounded-xl border p-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Pending Assessments
            </span>
            <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--accent-secondary)' }} />
          </div>
          <p className="text-2xl font-bold tabular-nums mt-2">{upcomingAssessments.length}</p>
          <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
            {myAttempts.length} completed benchmarks
          </p>
        </div>
      </div>

      {/* Main Grid: Career Readiness Chart + Skill Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          className="lg:col-span-7 rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-bold">Career Readiness Overview</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Competency benchmark across core technical and aptitude tracks
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Composite Avg
              </span>
              <p
                className="text-lg font-bold tabular-nums"
                style={{ color: 'var(--accent-primary)' }}
              >
                {avgSkillScore}%
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeStudent.skillProgress.map((s) => ({
                  name: s.skill.split(' ')[0],
                  fullName: s.skill,
                  score: s.score,
                }))}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis dataKey="name" stroke={chartAxisColor} fontSize={12} tickLine={false} />
                <YAxis domain={[0, 100]} stroke={chartAxisColor} fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="score" fill={chartBarColor} radius={[6, 6, 0, 0]} barSize={34} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Skill Progress & Upcoming Assessments */}
        <section
          className="lg:col-span-5 rounded-xl border p-6 flex flex-col justify-between space-y-5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div>
            <h2 className="text-base font-bold">Skill Progress</h2>
            <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
              Verified through profile & assessment history
            </p>
            <div className="space-y-3.5">
              {activeStudent.skillProgress.map((item) => (
                <div key={item.skill}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium truncate pr-2">{item.skill}</span>
                    <span className="font-mono tabular-nums font-semibold">{item.score}%</span>
                  </div>
                  <div
                    className="h-1.5 w-full rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-secondary)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.score}%`,
                        backgroundColor:
                          item.score >= 85 ? 'var(--accent-secondary)' : 'var(--accent-primary)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold">Next Recommended Assessment</span>
              <Link
                to="/student/assessments"
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--accent-primary)' }}
              >
                Open Centre
              </Link>
            </div>
            {upcomingAssessments[0] ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {upcomingAssessments[0].title} · {upcomingAssessments[0].durationMinutes} min ·{' '}
                {upcomingAssessments[0].difficulty}
              </p>
            ) : (
              <p className="text-xs" style={{ color: 'var(--status-success)' }}>
                All active assessments completed. Review results in the Assessment Centre.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Bottom Grid: Recommended Jobs & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          className="lg:col-span-7 rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold">Recommended Opportunities</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Active roles matching your CGPA ({activeStudent.cgpa}) and technical stack
              </p>
            </div>
            <Link
              to="/student/jobs"
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--accent-primary)' }}
            >
              View all jobs
            </Link>
          </div>

          {recommendedJobs.length === 0 ? (
            <p className="text-sm py-4" style={{ color: 'var(--text-secondary)' }}>
              You have applied to all currently recommended openings. Check Find Jobs for newly posted roles.
            </p>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {recommendedJobs.map((job) => (
                <div
                  key={job.id}
                  className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                        style={{
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--accent-primary)',
                        }}
                      >
                        {job.companyInitials}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold truncate">{job.title}</h3>
                        <p className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                          {job.companyName} · {job.location} · {job.compensation}
                        </p>
                      </div>
                    </div>
                  </div>
                  <Link
                    to={`/student/jobs?job=${job.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--accent-primary)',
                    }}
                  >
                    <span>Inspect Role</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <section
          className="lg:col-span-5 rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold">Application Snapshot & Activity</h2>
            <Link
              to="/student/applications"
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--accent-primary)' }}
            >
              Track all
            </Link>
          </div>

          <div className="space-y-3">
            {myApps.slice(0, 3).map((app) => {
              const job = jobs.find((j) => j.id === app.jobId);
              if (!job) return null;
              return (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 py-2 border-b"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{job.title}</p>
                    <p className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                      {job.companyName} · Applied {app.appliedAt}
                    </p>
                  </div>
                  <StatusIndicator status={app.status} />
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3">
            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--text-secondary)' }}>
              Recent Platform Updates
            </p>
            <div className="space-y-2">
              {activities.slice(0, 3).map((act) => (
                <div key={act.id} className="text-xs">
                  <span className="font-medium">{act.actor}</span>{' '}
                  <span style={{ color: 'var(--text-secondary)' }}>{act.action}</span>
                  <span className="block text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {act.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
