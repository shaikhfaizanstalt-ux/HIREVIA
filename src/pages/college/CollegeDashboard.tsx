import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CalendarRange,
  CheckCircle2,
  GraduationCap,
  Percent,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';
import { MONTHLY_PLACEMENT_SERIES } from '../../data/mockData';

export const CollegeDashboard: React.FC = () => {
  const { activeCollege, students, drives, companies, applications, theme } = useApp();

  // Include all students in campus view, highlighting college cohort
  const collegeStudents = students.filter((s) => s.collegeId === activeCollege.id);
  const placedCount = collegeStudents.filter((s) => s.placementStatus === 'Placed').length;
  const preparingCount = collegeStudents.filter((s) => s.placementStatus !== 'Placed').length;
  const activeDrives = drives.filter(
    (d) => d.collegeId === activeCollege.id && (d.status === 'Active' || d.status === 'Upcoming')
  );
  const placementPct =
    collegeStudents.length > 0
      ? Math.round((placedCount / collegeStudents.length) * 100)
      : 0;

  const axisColor = theme === 'dark' ? '#A3ADA0' : '#777E76';
  const gridColor = theme === 'dark' ? '#414A40' : '#D9DDD2';
  const strokePrimary = theme === 'dark' ? '#789982' : '#426B50';
  const strokeSecondary = theme === 'dark' ? '#B6F542' : '#789982';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {activeCollege.name}
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Placement Cell Coordinator: {activeCollege.coordinatorName} · {activeCollege.location}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/college/reports"
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
            }}
          >
            <span>Placement Reports</span>
          </Link>
          <Link
            to="/college/drives"
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast)',
            }}
          >
            <span>Manage Drives</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* 6 Required KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          { label: 'Registered Students', value: collegeStudents.length, icon: GraduationCap },
          { label: 'Students Placed', value: placedCount, icon: CheckCircle2 },
          { label: 'Students Preparing', value: preparingCount, icon: TrendingUp },
          { label: 'Active / Upcoming Drives', value: activeDrives.length, icon: CalendarRange },
          { label: 'Partner Companies', value: partnerCompanyCount, icon: Building2 },
          { label: 'Placement Rate', value: `${placementPct}%`, icon: Percent },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border p-4"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium leading-tight" style={{ color: 'var(--text-secondary)' }}>
                  {kpi.label}
                </span>
                <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              </div>
              <p className="text-2xl font-bold tabular-nums mt-2">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Chart + Drive List */}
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
              <h2 className="text-base font-bold">Monthly Placement Activity</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Shortlists and offers from this institution’s student applications
              </p>
            </div>
            <Link
              to="/college/reports"
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--accent-primary)' }}
            >
              All 4 reports
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyPlacementSeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} />
                <YAxis stroke={axisColor} fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="shortlisted"
                  name="Shortlisted"
                  stroke={strokePrimary}
                  fill={strokePrimary}
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="offers"
                  name="Offers"
                  stroke={strokeSecondary}
                  fill={strokeSecondary}
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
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
            <h2 className="text-base font-bold">Campus Placement Drives</h2>
            <Link
              to="/college/drives"
              className="text-xs font-semibold hover:underline"
              style={{ color: 'var(--accent-primary)' }}
            >
              View all
            </Link>
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {collegeDrives.map((drv) => (
              <div
                key={drv.id}
                className="py-3.5 first:pt-1 last:pb-1 space-y-1"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold">{drv.title}</p>
                  <StatusIndicator status={drv.status} />
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Date: <span className="font-mono tabular-nums">{drv.driveDate}</span> ·{' '}
                  {drv.companyIds.length} Companies · {drv.selectedCount} Selected
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
