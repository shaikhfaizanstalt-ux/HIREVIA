import React from 'react';
import { Globe, MapPin } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';

export const CollegeCompanies: React.FC = () => {
  const { companies, jobs, applications } = useApp();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Partner Companies</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Participating hiring organizations across campus drives and open job listings.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {companies.map((c) => {
          const companyJobs = jobs.filter((j) => j.companyId === c.id);
          const companyJobIds = new Set(companyJobs.map((j) => j.id));
          const companyApps = applications.filter((a) => companyJobIds.has(a.jobId));
          const hiredCount = companyApps.filter((a) => a.status === 'Selected').length;

          return (
            <article
              key={c.id}
              className="rounded-xl border p-5 flex flex-col justify-between gap-4"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-10 h-10 rounded-lg flex items-center justify-center text-sm font-bold shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--accent-primary)',
                      }}
                    >
                      {c.initials}
                    </span>
                    <div>
                      <h2 className="text-base font-bold">{c.name}</h2>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {c.industry}
                      </p>
                    </div>
                  </div>
                  <StatusIndicator status={c.verified ? 'Verified' : 'Pending'} />
                </div>

                <p className="text-xs leading-relaxed line-clamp-3" style={{ color: 'var(--text-secondary)' }}>
                  {c.description}
                </p>

                <div className="text-xs space-y-1" style={{ color: 'var(--text-secondary)' }}>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{c.location}</span>
                  </p>
                  <p className="flex items-center gap-1.5 truncate">
                    <Globe className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{c.website}</span>
                  </p>
                </div>
              </div>

              <div
                className="pt-3 border-t grid grid-cols-3 gap-2 text-center text-xs"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div>
                  <p className="font-mono tabular-nums font-bold">{companyJobs.length}</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    Roles
                  </p>
                </div>
                <div>
                  <p className="font-mono tabular-nums font-bold">{companyApps.length}</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    Applicants
                  </p>
                </div>
                <div>
                  <p
                    className="font-mono tabular-nums font-bold"
                    style={{ color: 'var(--status-success)' }}
                  >
                    {hiredCount}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    Offers
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
