import React, { useState } from 'react';
import { firebaseSupabase as supabase } from '../../lib/supabase';
import { FileText, Search, X } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';
import { ApplicationStatus, StudentRecord } from '../../types';

const STATUS_OPTIONS: ApplicationStatus[] = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Accepted',
  'Rejected',
];

export const RecruiterApplicants: React.FC = () => {
  const { activeCompany, jobs, applications, students, updateApplicationStatus, session, pushToast } = useApp();

  const companyJobs = jobs.filter((j) => j.companyId === activeCompany.id);
  const companyJobIds = new Set(companyJobs.map((j) => j.id));
  const companyApps = applications.filter((a) => companyJobIds.has(a.jobId));

  const [jobFilter, setJobFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');
  const [query, setQuery] = useState('');
  const [resumeStudent, setResumeStudent] = useState<StudentRecord | null>(null);
  const [resumePreviewUrl, setResumePreviewUrl] = useState('');
  const [resumeLoadingStudentId, setResumeLoadingStudentId] = useState<string | null>(null);

  const handleViewResume = async (student: StudentRecord) => {
    if (!session || session.role !== 'recruiter') {
      pushToast('Sign in with a recruiter account to view applicant resumes.', 'error');
      return;
    }
    const path = student.resumeFileName;
    if (!path || !student.profileId || !path.startsWith(student.profileId + '/')) {
      pushToast('This applicant has not uploaded a PDF resume yet.', 'info');
      return;
    }
    setResumeLoadingStudentId(student.id);
    try {
      const { data, error } = await supabase.storage.from('student-resumes').createSignedUrl(path, 300);
      if (error || !data?.signedUrl) throw error || new Error('Secure resume preview is unavailable.');
      setResumeStudent(student);
      setResumePreviewUrl(data.signedUrl);
    } catch (error) {
      pushToast(error instanceof Error ? error.message : 'Could not open this resume.', 'error');
    } finally {
      setResumeLoadingStudentId(null);
    }
  };

  const filtered = companyApps.filter((app) => {
    const student = students.find((s) => s.id === app.studentId);
    const job = companyJobs.find((j) => j.id === app.jobId);
    if (!student || !job) return false;
    const matchesJob = jobFilter === 'All' || app.jobId === jobFilter;
    const matchesStatus = statusFilter === 'All' || app.status === statusFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      student.name.toLowerCase().includes(q) ||
      student.collegeName.toLowerCase().includes(q) ||
      student.technicalSkills.some((s) => s.toLowerCase().includes(q));
    return matchesJob && matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Applicant Management</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Review candidate profiles, inspect resumes, and update application statuses. Changes sync immediately to students.
        </p>
      </div>

      {/* Filters */}
      <div
        className="rounded-xl border p-4 flex flex-col md:flex-row gap-3"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-secondary)' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search candidate name, skill, or college..."
            className="w-full rounded-lg border pl-10 pr-4 py-2 text-sm outline-none"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          />
        </div>

        <select
          value={jobFilter}
          onChange={(e) => setJobFilter(e.target.value)}
          aria-label="Filter by job"
          className="rounded-lg border px-3 py-2 text-xs font-medium outline-none"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <option value="All">All Company Roles ({companyJobs.length})</option>
          {companyJobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'All' | ApplicationStatus)}
          aria-label="Filter by status"
          className="rounded-lg border px-3 py-2 text-xs font-medium outline-none"
          style={{
            backgroundColor: 'var(--bg-secondary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <option value="All">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Applicants Table */}
      <div
        className="rounded-xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold">No applicants match your filter</p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Adjust your search criteria or select a different job posting.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className="border-b text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Applied Role</th>
                  <th className="py-3 px-4">Skills</th>
                  <th className="py-3 px-4">Applied</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions & Stage Update</th>
                </tr>
              </thead>
              <tbody className="divide-y text-sm" style={{ borderColor: 'var(--border-color)' }}>
                {filtered.map((app) => {
                  const student = students.find((s) => s.id === app.studentId)!;
                  const job = companyJobs.find((j) => j.id === app.jobId)!;
                  return (
                    <tr key={app.id} style={{ borderColor: 'var(--border-color)' }}>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold">{student.name}</p>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                          {student.department} · {student.collegeName} · CGPA {student.cgpa}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium">{job.title}</td>
                      <td className="py-3.5 px-4 text-xs max-w-[220px]" style={{ color: 'var(--text-secondary)' }}>
                        {student.technicalSkills.slice(0, 4).join(' · ')}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums">
                        {app.appliedAt}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusIndicator status={app.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleViewResume(student)}
                            disabled={resumeLoadingStudentId === student.id || !student.resumeFileName}
                            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-50"
                            style={{
                              backgroundColor: 'var(--bg-secondary)',
                              borderColor: 'var(--border-color)',
                            }}
                          >
                            <FileText className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                            <span>{resumeLoadingStudentId === student.id ? 'Opening…' : student.resumeFileName ? 'Resume' : 'No resume'}</span>
                          </button>

                          <select
                            aria-label={`Update status for ${student.name}`}
                            value={app.status}
                            onChange={(e) => {
                              const next = e.target.value as ApplicationStatus;
                              void updateApplicationStatus(app.id, next);
                            }}
                            className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none cursor-pointer"
                            style={{
                              backgroundColor: 'var(--bg-secondary)',
                              borderColor: 'var(--border-color)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Candidate Resume Preview Modal */}
      {resumeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div
            className="w-full max-w-2xl rounded-xl border p-6 space-y-4 max-h-[85vh] overflow-y-auto"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              boxShadow: 'var(--shadow-elevated)',
            }}
          >
            <div
              className="flex items-center justify-between pb-3 border-b"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div>
                <h2 className="text-lg font-bold">{resumeStudent.name} — Resume Preview</h2>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {resumeStudent.resumeFileName} · Updated {resumeStudent.resumeUpdatedAt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => { setResumeStudent(null); setResumePreviewUrl(''); }}
                aria-label="Close resume modal"
                className="p-1.5 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex justify-end">
                <a
                  href={resumePreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold hover:underline"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Open / download PDF
                </a>
              </div>
              <iframe
                src={resumePreviewUrl}
                title={resumeStudent.name + ' resume'}
                className="w-full h-[65vh] rounded-lg border"
                style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
