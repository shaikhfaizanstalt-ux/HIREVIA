import React, { useState } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';
import { JobListing, JobType, WorkMode } from '../../types';
const syncEligibilityMinimumCgpa = (criteria: string, minCgpa: number): string => {
  const minimumLabel = `Min CGPA ${minCgpa.toFixed(1)}`;
  const existing = criteria.trim();
  const cgpaPattern = /(?:minimum|min(?:imum)?)\\s*cgpa\\s*[:≥>=]*\\s*\\d+(?:\\.\\d+)?/i;
  return cgpaPattern.test(existing)
    ? existing.replace(cgpaPattern, minimumLabel)
    : [existing, minimumLabel].filter(Boolean).join(' · ');
};


export const RecruiterManageJobs: React.FC = () => {
  const { activeCompany, jobs, applications, createJob, updateJob, deleteJob, pushToast, session } = useApp();

  const [tab, setTab] = useState<'active' | 'expired' | 'pending'>('active');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobListing | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [type, setType] = useState<JobType>('Full-Time');
  const [workMode, setWorkMode] = useState<WorkMode>('Hybrid');
  const [location, setLocation] = useState('San Francisco, CA');
  const [compensation, setCompensation] = useState('$110,000 / year');
  const [skillsInput, setSkillsInput] = useState('TypeScript, React, Node.js');
  const [minCgpa, setMinCgpa] = useState('7.5');
  const [eligibilityCriteria, setEligibilityCriteria] = useState(
    '2026 Batch · CS / IT · Minimum CGPA 7.5'
  );
  const [deadline, setDeadline] = useState('2027-01-15');
  const [description, setDescription] = useState('');
  const [publishMode, setPublishMode] = useState<'Approved' | 'Pending'>('Approved');

  const companyJobs = jobs.filter((j) => j.companyId === activeCompany.id);
  const visibleJobs = companyJobs.filter((j) => {
    if (tab === 'pending') return j.approvalStatus === 'Pending' || j.approvalStatus === 'Rejected';
    if (tab === 'expired') return !j.isActive && j.approvalStatus === 'Approved';
    return j.isActive && j.approvalStatus === 'Approved';
  });

  const openCreateModal = () => {
    setEditingJob(null);
    setTitle('');
    setType('Full-Time');
    setWorkMode('Hybrid');
    setLocation(activeCompany.location);
    setCompensation('$112,000 / year');
    setSkillsInput('TypeScript, React, PostgreSQL');
    setMinCgpa('7.5');
    setEligibilityCriteria('2026 Graduates · CS / IT / ECE · Min CGPA 7.5');
    setDeadline('2027-01-20');
    setDescription('');
    setPublishMode('Approved');
    setModalOpen(true);
  };

  const openEditModal = (job: JobListing) => {
    setEditingJob(job);
    setTitle(job.title);
    setType(job.type);
    setWorkMode(job.workMode);
    setLocation(job.location);
    setCompensation(job.compensation);
    setSkillsInput(job.requiredSkills.join(', '));
    setMinCgpa(String(job.minCgpa));
    setEligibilityCriteria(job.eligibilityCriteria);
    setDeadline(job.deadline);
    setDescription(job.description);
    setPublishMode(job.approvalStatus === 'Pending' ? 'Pending' : 'Approved');
    setModalOpen(true);
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      pushToast('Please provide a job title and role description.', 'error');
      return;
    }

    const parsedSkills = skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedMinCgpa = Number(minCgpa);
    if (minCgpa.trim() === '' || !Number.isFinite(parsedMinCgpa) || parsedMinCgpa < 0 || parsedMinCgpa > 10) {
      pushToast('Minimum CGPA must be a number between 0 and 10.', 'error');
      return;
    }
    const syncedEligibilityCriteria = syncEligibilityMinimumCgpa(eligibilityCriteria, parsedMinCgpa);

    const saved = editingJob
      ? await updateJob(editingJob.id, {
          title: title.trim(),
          type,
          workMode,
          location: location.trim(),
          compensation: compensation.trim(),
          requiredSkills: parsedSkills,
          minCgpa: parsedMinCgpa,
          eligibilityCriteria: syncedEligibilityCriteria,
          deadline,
          description: description.trim(),
        })
      : await createJob({
          companyId: activeCompany.id,
          companyName: activeCompany.name,
          companyInitials: activeCompany.initials,
          title: title.trim(),
          type,
          workMode,
          location: location.trim(),
          compensation: compensation.trim(),
          requiredSkills: parsedSkills,
          eligibilityCriteria: syncedEligibilityCriteria,
          minCgpa: parsedMinCgpa,
          deadline,
          description: description.trim(),
          responsibilities: [
            'Collaborate with senior engineers on production architecture and testing.',
            'Deliver well-documented, peer-reviewed code across sprints.',
          ],
          isActive: true,
          approvalStatus: publishMode,
        });

    if (saved) setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Manage Job Postings</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Create, edit, or close openings. Approved and active jobs appear in the Student Job Portal.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-contrast)',
          }}
        >
          <Plus className="w-4 h-4" />
          <span>Create Job Posting</span>
        </button>
      </div>

      {/* Tabs */}
      <div
        className="inline-flex p-1 rounded-lg border"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-color)',
        }}
      >
        {(
          [
            { id: 'active', label: `Active (${companyJobs.filter((j) => j.isActive && j.approvalStatus === 'Approved').length})` },
            { id: 'expired', label: `Closed / Expired (${companyJobs.filter((j) => !j.isActive && j.approvalStatus === 'Approved').length})` },
            { id: 'pending', label: `Pending / Moderation (${companyJobs.filter((j) => j.approvalStatus !== 'Approved').length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className="px-3.5 py-1.5 rounded text-xs font-semibold whitespace-nowrap cursor-pointer"
            style={{
              backgroundColor: tab === t.id ? 'var(--bg-card)' : 'transparent',
              color: tab === t.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Job Cards */}
      {visibleJobs.length === 0 ? (
        <div
          className="rounded-xl border p-10 text-center space-y-2"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
          }}
        >
          <p className="text-sm font-semibold">No jobs in this category</p>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Create a new job posting or switch tabs to inspect existing roles.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleJobs.map((job) => {
            const applicantCount = applications.filter((a) => a.jobId === job.id).length;
            return (
              <article
                key={job.id}
                className="rounded-xl border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-base font-bold">{job.title}</h2>
                    <StatusIndicator
                      status={
                        job.approvalStatus !== 'Approved'
                          ? job.approvalStatus
                          : job.isActive
                          ? 'Active'
                          : 'Expired'
                      }
                    />
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {job.type} · {job.workMode} · {job.location} · {job.compensation} · Deadline:{' '}
                    <span className="font-mono tabular-nums">{job.deadline}</span>
                  </p>
                  <p className="text-xs">
                    <span style={{ color: 'var(--text-secondary)' }}>Skills: </span>
                    {job.requiredSkills.join(' · ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <span
                    className="font-mono tabular-nums text-xs font-semibold mr-2"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    {applicantCount} Applicants
                  </span>

                  <button
                    type="button"
                    onClick={() => updateJob(job.id, { isActive: !job.isActive })}
                    className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    {job.isActive ? 'Mark Expired' : 'Re-activate'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(job)}
                    className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteJob(job.id)}
                    aria-label={`Close ${job.title}`}
                    title="Close job posting"
                    className="p-1.5 rounded-lg border cursor-pointer"
                    style={{
                      borderColor: 'var(--border-color)',
                      color: 'var(--status-danger)',
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div
            className="w-full max-w-2xl rounded-xl border p-6 space-y-4 max-h-[90vh] overflow-y-auto"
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
              <h2 className="text-lg font-bold">
                {editingJob ? 'Edit Job Posting' : 'Publish New Job Posting'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close job form"
                className="p-1.5 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveJob} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Job Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Junior Platform Engineer"
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Job Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as JobType)}
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Internship">Internship</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Work Mode
                  </label>
                  <select
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  >
                    <option value="Hybrid">Hybrid</option>
                    <option value="Remote">Remote</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Deadline
                  </label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none font-mono"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Salary / Stipend
                  </label>
                  <input
                    type="text"
                    value={compensation}
                    onChange={(e) => setCompensation(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Required Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={skillsInput}
                    onChange={(e) => setSkillsInput(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Minimum CGPA
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={minCgpa}
                    onChange={(e) => setMinCgpa(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none tabular-nums"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Eligibility Criteria Summary
                </label>
                <input
                  type="text"
                  value={eligibilityCriteria}
                  onChange={(e) => setEligibilityCriteria(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Role Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe team mission, engineering stack, and impact..."
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
                />
              </div>

              {!editingJob && (
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    Publishing Workflow
                  </label>
                  {session ? (
                    <p className="rounded-lg border px-3 py-2 text-xs" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                      All recruiter job postings are submitted for admin approval before appearing in the Student Job Portal.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPublishMode('Approved')}
                      className="rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor:
                          publishMode === 'Approved' ? 'var(--bg-secondary)' : 'transparent',
                        borderColor:
                          publishMode === 'Approved' ? 'var(--accent-primary)' : 'var(--border-color)',
                      }}
                    >
                      Publish to Student Portal Immediately
                    </button>
                    <button
                      type="button"
                      onClick={() => setPublishMode('Pending')}
                      className="rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor:
                          publishMode === 'Pending' ? 'var(--bg-secondary)' : 'transparent',
                        borderColor:
                          publishMode === 'Pending' ? 'var(--accent-primary)' : 'var(--border-color)',
                      }}
                    >
                      Send to Admin Approval Queue
                    </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg px-5 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  {editingJob ? 'Save Updates' : session ? 'Submit for Approval' : 'Publish Posting'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
