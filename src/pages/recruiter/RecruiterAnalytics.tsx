import React from 'react';
import {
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

export const RecruiterAnalytics: React.FC = () => {
  const { activeCompany, jobs, applications, students, theme } = useApp();

  const companyJobs = jobs.filter((j) => j.companyId === activeCompany.id);
  const companyJobIds = new Set(companyJobs.map((j) => j.id));
  const companyApps = applications.filter((a) => companyJobIds.has(a.jobId));

  const perJobData = companyJobs.map((j) => ({
    role: j.title.split('—')[0].trim().slice(0, 18),
    applicants: companyApps.filter((a) => a.jobId === j.id).length,
    shortlisted: companyApps.filter(
      (a) =>
        a.jobId === j.id &&
        (a.status === 'Shortlisted' || a.status === 'Interview Scheduled' || a.status === 'Selected')
    ).length,
  }));

  const collegeMap = new Map<string, number>();
  companyApps.forEach((a) => {
    const stu = students.find((s) => s.id === a.studentId);
    if (!stu) return;
    collegeMap.set(stu.collegeName, (collegeMap.get(stu.collegeName) || 0) + 1);
  });
  const collegeData = Array.from(collegeMap.entries()).map(([name, value]) => ({
    name: name.split(' ').slice(0, 2).join(' '),
    value,
  }));

  const palette =
    theme === 'dark'
      ? ['#789982', '#426B50', '#B6F542', '#A3ADA0']
      : ['#426B50', '#789982', '#8BBF32', '#777E76'];
  const axisColor = theme === 'dark' ? '#A3ADA0' : '#777E76';
  const gridColor = theme === 'dark' ? '#414A40' : '#D9DDD2';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Recruitment Analytics</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Applicant volume, shortlist conversion, and campus source breakdown for {activeCompany.name}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          className="lg:col-span-7 rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-base font-bold">Applicants & Shortlists by Role</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
            Live count across active and closed postings
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perJobData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="role" stroke={axisColor} fontSize={12} tickLine={false} />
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
                <Bar dataKey="applicants" name="Total Applicants" fill={palette[0]} radius={[5, 5, 0, 0]} />
                <Bar dataKey="shortlisted" name="Advancing" fill={palette[1]} radius={[5, 5, 0, 0]} />
              </BarChart>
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
          <h2 className="text-base font-bold">Campus Source Distribution</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
            Share of applicants by partner college
          </p>
          {collegeData.length === 0 ? (
            <p className="text-xs py-16 text-center" style={{ color: 'var(--text-secondary)' }}>
              No applicant data available yet.
            </p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={collegeData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {collegeData.map((_, idx) => (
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
          )}
          <div className="space-y-1.5 mt-2">
            {collegeData.map((c, idx) => (
              <div key={c.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-sm inline-block"
                    style={{ backgroundColor: palette[idx % palette.length] }}
                  />
                  <span>{c.name}</span>
                </span>
                <span className="font-mono tabular-nums font-semibold">{c.value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
