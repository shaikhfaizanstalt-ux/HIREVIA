import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CalendarRange, CheckCircle2, GraduationCap, Percent, TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';

export const CollegeDashboard: React.FC = () => {
  const { activeCollege, students, drives, companies, applications, theme } = useApp();

  // All calculations are restricted to this college's cohort, even though
  // the database also enforces institution-level row access with RLS.
  const collegeStudents = students.filter((student) => student.collegeId === activeCollege.id);
  const studentIds = new Set(collegeStudents.map((student) => student.id));
  const cohortApplications = applications.filter((application) => studentIds.has(application.studentId));
  const collegeDrives = drives.filter((drive) => drive.collegeId === activeCollege.id);
  const activeDrives = collegeDrives.filter((drive) => drive.status === 'Active' || drive.status === 'Upcoming');
  const partnerCompanyIds = new Set(collegeDrives.flatMap((drive) => drive.companyIds));
  const partnerCompanyCount = companies.filter((company) => partnerCompanyIds.has(company.id)).length;

  const placedCount = collegeStudents.filter((student) => student.placementStatus === 'Placed').length;
  const preparingCount = collegeStudents.filter((student) => student.placementStatus !== 'Placed').length;
  const placementPct = collegeStudents.length > 0 ? Math.round((placedCount / collegeStudents.length) * 100) : 0;

  // Build the six-month chart from this institution's actual applications.
  const monthlyPlacementSeries = Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date();
    monthDate.setDate(1);
    monthDate.setMonth(monthDate.getMonth() - (5 - index));
    const monthApps = cohortApplications.filter((application) => {
      const appliedAt = new Date(application.appliedAt);
      return appliedAt.getFullYear() === monthDate.getFullYear() && appliedAt.getMonth() === monthDate.getMonth();
    });
    return {
      month: monthDate.toLocaleDateString(undefined, { month: 'short' }),
      shortlisted: monthApps.filter((application) => application.status === 'Shortlisted' || application.status === 'Interview Scheduled').length,
      offers: monthApps.filter((application) => application.status === 'Selected' || application.status === 'Accepted').length,
    };
  });

  const axisColor = theme === 'dark' ? '#A3ADA0' : '#777E76';
  const gridColor = theme === 'dark' ? '#414A40' : '#D9DDD2';
  const strokePrimary = theme === 'dark' ? '#789982' : '#426B50';
  const strokeSecondary = theme === 'dark' ? '#B6F542' : '#789982';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{activeCollege.name || 'College Workspace'}</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Placement Cell Coordinator: {activeCollege.coordinatorName} · {activeCollege.location}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Link to="/college/reports" className="rounded-lg border px-4 py-2 text-sm font-semibold" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
            Placement Reports
          </Link>
          <Link to="/college/drives" className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>
            Manage Drives <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[
          { label: 'Registered Students', value: collegeStudents.length, icon: GraduationCap },
          { label: 'Students Placed', value: placedCount, icon: CheckCircle2 },
          { label: 'Students Preparing', value: preparingCount, icon: TrendingUp },
          { label: 'Active / Upcoming Drives', value: activeDrives.length, icon: CalendarRange },
          { label: 'Partner Companies', value: partnerCompanyCount, icon: Building2 },
          { label: 'Placement Rate', value: placementPct + '%', icon: Percent },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-xl border p-4" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium leading-tight" style={{ color: 'var(--text-secondary)' }}>{kpi.label}</span>
                <Icon className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border p-6 lg:col-span-7" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">Monthly Placement Activity</h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>Shortlists and offers from this institution’s student applications</p>
            </div>
            <Link to="/college/reports" className="text-xs font-semibold hover:underline" style={{ color: 'var(--accent-primary)' }}>All Reports</Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyPlacementSeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} />
                <YAxis allowDecimals={false} stroke={axisColor} fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-primary)', fontSize: '12px' }} />
                <Area type="monotone" dataKey="shortlisted" name="Shortlisted / Interviewing" stroke={strokePrimary} fill={strokePrimary} fillOpacity={0.14} strokeWidth={2} />
                <Area type="monotone" dataKey="offers" name="Offers" stroke={strokeSecondary} fill={strokeSecondary} fillOpacity={0.22} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border p-6 lg:col-span-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold">Campus Placement Drives</h2>
            <Link to="/college/drives" className="text-xs font-semibold hover:underline" style={{ color: 'var(--accent-primary)' }}>View all</Link>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {collegeDrives.length === 0 ? (
              <p className="py-5 text-sm" style={{ color: 'var(--text-secondary)' }}>No placement drives have been published by this institution yet.</p>
            ) : collegeDrives.map((drive) => (
              <div key={drive.id} className="space-y-1 py-3.5 first:pt-1 last:pb-1" style={{ borderColor: 'var(--border-color)' }}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold">{drive.title}</p>
                  <StatusIndicator status={drive.status} />
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Date: <span className="font-mono tabular-nums">{drive.driveDate}</span> · {drive.companyIds.length} Companies · {drive.selectedCount} Selected
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
