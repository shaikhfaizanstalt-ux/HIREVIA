import React from 'react';
import {
  Area,
  AreaChart,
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
import { MONTHLY_PLACEMENT_SERIES } from '../../data/mockData';

export const AdminAnalytics: React.FC = () => {
  const { students, companies, colleges, jobs, reports, resolveReport, theme } = useApp();

  const entityCounts = [
    { group: 'Students', count: students.length },
    { group: 'Recruiters', count: companies.length },
    { group: 'Colleges', count: colleges.length },
    { group: 'Jobs', count: jobs.length },
  ];

  const axisColor = theme === 'dark' ? '#A3ADA0' : '#777E76';
  const gridColor = theme === 'dark' ? '#414A40' : '#D9DDD2';
  const primaryColor = theme === 'dark' ? '#789982' : '#426B50';
  const secondaryColor = theme === 'dark' ? '#B6F542' : '#789982';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Platform Analytics & Content Moderation</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          System-wide volume metrics and reported item resolution queue.
        </p>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section
          className="rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-base font-bold">Monthly Platform Activity</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
            Applications and offers processed across all partner colleges
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_PLACEMENT_SERIES} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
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
                  stroke={primaryColor}
                  fill={primaryColor}
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="offers"
                  name="Offers"
                  stroke={secondaryColor}
                  fill={secondaryColor}
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section
          className="rounded-xl border p-6"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-base font-bold">Active Ecosystem Entities</h2>
          <p className="text-xs mt-0.5 mb-4" style={{ color: 'var(--text-secondary)' }}>
            Live count of demonstration records across modules
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={entityCounts} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="group" stroke={axisColor} fontSize={12} tickLine={false} />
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
                <Bar dataKey="count" fill={primaryColor} radius={[6, 6, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Reported Content Queue */}
      <section
        className="rounded-xl border p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div>
          <h2 className="text-base font-bold">Reported Content & Compliance Queue</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Review flagged postings or profiles submitted by coordinators and recruiters
          </p>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
          {reports.map((rep) => (
            <div
              key={rep.id}
              className="py-4 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-4"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-bold">
                    {rep.targetType}: {rep.targetName}
                  </span>
                  <StatusIndicator status={rep.status} />
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Reported by {rep.reportedBy} · <span className="font-mono tabular-nums">{rep.createdAt}</span>
                </p>
                <p className="text-xs">{rep.reason}</p>
              </div>

              {rep.status === 'Open' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => resolveReport(rep.id, 'Resolved')}
                    className="rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                    }}
                  >
                    Mark Resolved
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveReport(rep.id, 'Dismissed')}
                    className="rounded-lg border px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
