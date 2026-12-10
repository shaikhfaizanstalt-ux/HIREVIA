import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';

export const CollegeReports: React.FC = () => {
  const { activeCollege, students, companies, jobs, applications, theme } = useApp();
  // The database RLS scopes college accounts; this second filter keeps report
  // calculations institution-bound even if a future data loader is broadened.
  const collegeStudents = students.filter((student) => student.collegeId === activeCollege.id);
  const collegeStudentIds = new Set(collegeStudents.map((student) => student.id));
  const collegeApplications = applications.filter((application) => collegeStudentIds.has(application.studentId));

  // 1. Department-wise placements
  const deptMap = new Map<string, { placed: number; total: number }>();
  collegeStudents.forEach((s) => {
    const prev = deptMap.get(s.department) || { placed: 0, total: 0 };
    deptMap.set(s.department, {
      placed: prev.placed + (s.placementStatus === 'Placed' ? 1 : 0),
      total: prev.total + 1,
    });
  });
  const deptChartData = Array.from(deptMap.entries()).map(([dept, stats]) => ({
    dept: dept.split(' ')[0],
    placed: stats.placed,
    preparing: stats.total - stats.placed,
  }));

  // 2. Company-wise hiring
  const companyHiringData = companies.map((c) => {
    const cJobIds = new Set(jobs.filter((j) => j.companyId === c.id).map((j) => j.id));
    const cApps = collegeApplications.filter((a) => cJobIds.has(a.jobId));
    return {
      company: c.name.split(' ')[0],
      shortlisted: cApps.filter(
        (a) => a.status === 'Shortlisted' || a.status === 'Interview Scheduled'
      ).length,
      hired: cApps.filter((a) => (a.status === 'Selected' || a.status === 'Accepted')).length,
    };
  });

  // 3. Student placement status
  const statusPieData = [
    {
      name: 'Placed',
      value: collegeStudents.filter((s) => s.placementStatus === 'Placed').length,
    },
    {
      name: 'Interviewing',
      value: collegeStudents.filter((s) => s.placementStatus === 'Interviewing').length,
    },
    {
      name: 'Preparing',
      value: collegeStudents.filter((s) => s.placementStatus === 'Preparing').length,
    },
  ];

  // 2. Real monthly application activity (no seeded demo chart values).
  const monthlyPlacementSeries = Array.from({ length: 6 }, (_, index) => {
    const monthDate = new Date();
    monthDate.setDate(1);
    monthDate.setMonth(monthDate.getMonth() - (5 - index));
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const monthApplications = collegeApplications.filter((application) => {
      const applied = new Date(application.appliedAt);
      return applied.getFullYear() === year && applied.getMonth() === month;
    });
    return {
      month: monthDate.toLocaleDateString(undefined, { month: 'short' }),
      applications: monthApplications.length,
      offers: monthApplications.filter((application) => application.status === 'Selected' || application.status === 'Accepted').length,
    };
  });

  const palette =
    theme === 'dark'
      ? ['#789982', '#426B50', '#B6F542', '#A3ADA0']
      : ['#426B50', '#789982', '#8BBF32', '#777E76'];
  const axisColor = theme === 'dark' ? '#A3ADA0' : '#777E76';
  const gridColor = theme === 'dark' ? '#414A40' : '#D9DDD2';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Placement Analytics & Reports</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Institution-only outcomes, monthly application activity, company hiring volume, and student readiness breakdown.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Department-wise Placements */}
        <section
          className="rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-base font-bold">Department-Wise Placements</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
            Placed vs preparing cohort counts across departments
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="dept" stroke={axisColor} fontSize={12} tickLine={false} />
                <YAxis allowDecimals={false} stroke={axisColor} fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="placed" name="Placed" stackId="a" fill={palette[0]} />
                <Bar dataKey="preparing" name="Preparing / Active" stackId="a" fill={palette[1]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 2. Monthly Placement Activity */}
        <section
          className="rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-base font-bold">Monthly Placement Activity</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
            Actual applications and offers from this institution over the last 6 months
          </p>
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
                  dataKey="applications"
                  name="Applications"
                  stroke={palette[2]}
                  fill={palette[2]}
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="offers"
                  name="Offers Issued"
                  stroke={palette[0]}
                  fill={palette[0]}
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 3. Company-wise Hiring */}
        <section
          className="rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-base font-bold">Company-Wise Hiring</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
            Active shortlists and final selections per recruiting partner
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={companyHiringData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="company" stroke={axisColor} fontSize={12} tickLine={false} />
                <YAxis allowDecimals={false} stroke={axisColor} fontSize={12} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="shortlisted" name="Interviewing / Shortlisted" fill={palette[1]} radius={[4, 4, 0, 0]} />
                <Bar dataKey="hired" name="Selected" fill={palette[0]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 4. Student Placement Status */}
        <section
          className="rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-base font-bold">Student Placement Status</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
            Current cohort distribution across placement stages
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {statusPieData.map((_, idx) => (
                      <Cell key={idx} fill={palette[idx % palette.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      color: 'var(--text-primary)',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3">
              {statusPieData.map((entry, idx) => (
                <div
                  key={entry.name}
                  className="flex items-center justify-between border-b pb-2 text-xs"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <span className="flex items-center gap-2 font-medium">
                    <span
                      className="w-3 h-3 rounded-sm inline-block"
                      style={{ backgroundColor: palette[idx % palette.length] }}
                    />
                    <span>{entry.name}</span>
                  </span>
                  <span className="font-mono tabular-nums font-bold">{entry.value} students</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
