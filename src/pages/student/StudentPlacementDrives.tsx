import React from 'react';
import { CalendarDays, Building2, GraduationCap } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';

export const StudentPlacementDrives: React.FC = () => {
  const { activeStudent, drives, companies } = useApp();
  const today = new Date().toISOString().slice(0, 10);
  const institutionDrives = drives
    .filter((drive) => drive.collegeId === activeStudent.collegeId && drive.status !== 'Completed' && drive.driveDate >= today)
    .sort((a, b) => a.driveDate.localeCompare(b.driveDate));

  const companyNames = (ids: string[]) => ids
    .map((id) => companies.find((company) => company.id === id)?.name)
    .filter((name): name is string => Boolean(name));

  const eligibilityFor = (drive: typeof institutionDrives[number]) => {
    if (!activeStudent.collegeId) return { eligible: false, reason: 'Your student account is not linked to an institution yet.' };
    if (!activeStudent.eligibleForDrives) return { eligible: false, reason: 'Your institution has not enabled placement-drive eligibility for your account yet.' };
    if (!drive.eligibleDepartments.includes(activeStudent.department)) return { eligible: false, reason: 'Your department is not included in this drive.' };
    if (activeStudent.cgpa < drive.minCgpa) return { eligible: false, reason: `Minimum CGPA is ${drive.minCgpa}; your verified CGPA is ${activeStudent.cgpa || 'not available'}.` };
    return { eligible: true, reason: 'You meet the institution’s current eligibility criteria.' };
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Campus Placement Drives</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Drives published by {activeStudent.collegeName || 'your institution'} appear here. Eligibility is based on your verified academic record.
        </p>
      </div>

      {!activeStudent.collegeId ? (
        <div className="rounded-xl border p-6 text-sm" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
          Your account is not currently linked to an institution. Contact your institution coordinator or support to correct your affiliation.
        </div>
      ) : institutionDrives.length === 0 ? (
        <div className="rounded-xl border p-8 text-center" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <CalendarDays className="mx-auto mb-3 h-8 w-8" style={{ color: 'var(--text-secondary)' }} />
          <h2 className="font-semibold">No upcoming campus drives</h2>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>When your institution publishes a placement drive, it will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {institutionDrives.map((drive) => {
            const eligibility = eligibilityFor(drive);
            const names = companyNames(drive.companyIds);
            return (
              <article key={drive.id} className="space-y-4 rounded-xl border p-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold">{drive.title}</h2>
                    <p className="mt-1 flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      <CalendarDays className="h-3.5 w-3.5" /> {drive.driveDate}
                    </p>
                  </div>
                  <StatusIndicator status={drive.status} />
                </div>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{drive.description}</p>
                <div className="space-y-2 text-xs">
                  <p className="flex items-start gap-2"><Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span><strong>Companies:</strong> {names.length ? names.join(' · ') : 'Company details unavailable'}</span></p>
                  <p className="flex items-start gap-2"><GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span><strong>Eligible departments:</strong> {drive.eligibleDepartments.join(' · ')}</span></p>
                  <p><strong>Minimum CGPA:</strong> {drive.minCgpa}</p>
                </div>
                <div className="rounded-lg border p-3 text-xs" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>
                  <p className="font-semibold" style={{ color: eligibility.eligible ? 'var(--status-success)' : 'var(--text-primary)' }}>
                    {eligibility.eligible ? 'You meet the listed eligibility criteria' : 'Eligibility not met'}
                  </p>
                  <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>{eligibility.reason}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
