import React, { useEffect, useState } from 'react';
import {
  Edit3,
  Eye,
  FileText,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StatusIndicator } from '../../components/StatusIndicator';
import { supabase } from '../../lib/supabase';

export const StudentProfile: React.FC = () => {
  const { activeStudent, updateStudentProfile, pushToast, session } = useApp();
  const [avatarUrl, setAvatarUrl] = useState('');

  useEffect(() => {
    let active = true;
    if (!session?.userId) return;
    void (supabase as any).from('profiles').select('avatar_url').eq('id', session.userId).maybeSingle()
      .then(({ data }: { data: { avatar_url?: string | null } | null }) => { if (active) setAvatarUrl(data?.avatar_url || ''); });
    const handleAvatarUpdated = (event: Event) => setAvatarUrl((event as CustomEvent<string>).detail || '');
    window.addEventListener('hirevia:avatar-updated', handleAvatarUpdated);
    return () => { active = false; window.removeEventListener('hirevia:avatar-updated', handleAvatarUpdated); };
  }, [session?.userId]);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(activeStudent.name);
  const [email, setEmail] = useState(activeStudent.email);
  const [phone, setPhone] = useState(activeStudent.phone);
  const [collegeName, setCollegeName] = useState(activeStudent.collegeName);
  const [department, setDepartment] = useState(activeStudent.department);
  const [graduationYear, setGraduationYear] = useState(String(activeStudent.graduationYear));
  const [cgpa, setCgpa] = useState(String(activeStudent.cgpa));
  const [headline, setHeadline] = useState(activeStudent.headline);
  const [bio, setBio] = useState(activeStudent.bio);

  const [newTechSkill, setNewTechSkill] = useState('');
  const [newSoftSkill, setNewSoftSkill] = useState('');
  const [resumePreviewOpen, setResumePreviewOpen] = useState(false);

  // Add education entry state
  const [eduDegree, setEduDegree] = useState('');
  const [eduInst, setEduInst] = useState('');
  const [eduYears, setEduYears] = useState('');
  const [eduGpa, setEduGpa] = useState('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      pushToast('Name and email cannot be empty.', 'error');
      return;
    }
    const parsedCgpa = Math.min(10, Math.max(0, Number(cgpa) || activeStudent.cgpa));
    const parsedYear = Number(graduationYear) || activeStudent.graduationYear;

    updateStudentProfile(activeStudent.id, {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      collegeName: collegeName.trim(),
      department: department.trim(),
      graduationYear: parsedYear,
      cgpa: parsedCgpa,
      headline: headline.trim(),
      bio: bio.trim(),
    });
    setEditing(false);
  };

  const handleAddTechSkill = () => {
    const trimmed = newTechSkill.trim();
    if (!trimmed) return;
    if (activeStudent.technicalSkills.includes(trimmed)) {
      pushToast('Skill already listed.', 'info');
      return;
    }
    updateStudentProfile(activeStudent.id, {
      technicalSkills: [...activeStudent.technicalSkills, trimmed],
    });
    setNewTechSkill('');
  };

  const handleRemoveTechSkill = (skill: string) => {
    updateStudentProfile(activeStudent.id, {
      technicalSkills: activeStudent.technicalSkills.filter((s) => s !== skill),
    });
  };

  const handleAddSoftSkill = () => {
    const trimmed = newSoftSkill.trim();
    if (!trimmed) return;
    if (activeStudent.softSkills.includes(trimmed)) return;
    updateStudentProfile(activeStudent.id, {
      softSkills: [...activeStudent.softSkills, trimmed],
    });
    setNewSoftSkill('');
  };

  const handleRemoveSoftSkill = (skill: string) => {
    updateStudentProfile(activeStudent.id, {
      softSkills: activeStudent.softSkills.filter((s) => s !== skill),
    });
  };

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    updateStudentProfile(activeStudent.id, {
      resumeFileName: file.name,
      resumeUpdatedAt: 'Dec 01, 2026',
    });
  };

  const handleAddEducation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eduDegree.trim() || !eduInst.trim()) {
      pushToast('Enter degree and institution name.', 'error');
      return;
    }
    updateStudentProfile(activeStudent.id, {
      education: [
        ...activeStudent.education,
        {
          degree: eduDegree.trim(),
          institution: eduInst.trim(),
          yearRange: eduYears.trim() || '2022 - 2026',
          gpa: eduGpa.trim() || '8.5 / 10.0',
        },
      ],
    });
    setEduDegree('');
    setEduInst('');
    setEduYears('');
    setEduGpa('');
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Career Profile</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Keep your academic record, technical stack, and resume current for campus recruiters.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          style={{
            backgroundColor: editing ? 'var(--bg-secondary)' : 'var(--accent-primary)',
            borderColor: 'var(--border-color)',
            color: editing ? 'var(--text-primary)' : 'var(--accent-contrast)',
          }}
        >
          {editing ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
          <span>{editing ? 'Cancel Editing' : 'Edit Profile'}</span>
        </button>
      </div>

      {/* Header Identity Card */}
      <section
        className="rounded-xl border p-6"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        {!editing ? (
          <div className="flex flex-col md:flex-row gap-6 items-start">
            {avatarUrl ? (
              <img src={avatarUrl} alt={activeStudent.name} className="w-24 h-24 rounded-xl object-cover border shrink-0" style={{ borderColor: 'var(--border-color)' }} />
            ) : (
              <div className="w-24 h-24 rounded-xl border shrink-0 grid place-items-center text-2xl font-bold" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)', color: 'var(--accent-primary)' }} aria-label={activeStudent.name + ' default profile picture'}>
                {activeStudent.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">{activeStudent.name}</h2>
                  <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--accent-primary)' }}>
                    {activeStudent.headline}
                  </p>
                </div>
                <StatusIndicator status={activeStudent.placementStatus} />
              </div>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {activeStudent.bio}
              </p>
              <div
                className="pt-3 border-t grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div>
                  <span className="block" style={{ color: 'var(--text-secondary)' }}>
                    Email
                  </span>
                  <span className="font-medium break-all">{activeStudent.email}</span>
                </div>
                <div>
                  <span className="block" style={{ color: 'var(--text-secondary)' }}>
                    Phone
                  </span>
                  <span className="font-medium tabular-nums">{activeStudent.phone}</span>
                </div>
                <div>
                  <span className="block" style={{ color: 'var(--text-secondary)' }}>
                    College & Dept
                  </span>
                  <span className="font-medium">
                    {activeStudent.collegeName} · {activeStudent.department}
                  </span>
                </div>
                <div>
                  <span className="block" style={{ color: 'var(--text-secondary)' }}>
                    Batch & CGPA
                  </span>
                  <span className="font-medium tabular-nums">
                    Class of {activeStudent.graduationYear} · {activeStudent.cgpa} / 10.0
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <h2 className="text-base font-bold">Edit Personal & Academic Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Phone
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  College
                </label>
                <input
                  type="text"
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: 'var(--border-color)',
                  }}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    Graduation Year
                  </label>
                  <input
                    type="number"
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                    CGPA (out of 10)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={cgpa}
                    onChange={(e) => setCgpa(e.target.value)}
                    className="w-full rounded-lg border px-3 py-2 text-sm outline-none tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                    }}
                  />
                </div>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Career Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Summary Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Resume Upload & Preview */}
      <section
        className="rounded-xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="flex items-start gap-3">
          <FileText className="w-5 h-5 mt-0.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
          <div>
            <h2 className="text-base font-bold">Resume Document</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              Active file: <strong style={{ color: 'var(--text-primary)' }}>{activeStudent.resumeFileName}</strong> · Updated {activeStudent.resumeUpdatedAt}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setResumePreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Resume</span>
          </button>
          <label
            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-contrast)',
            }}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload New PDF</span>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={handleResumeUpload}
              className="hidden"
            />
          </label>
        </div>
      </section>

      {/* Skills Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section
          className="rounded-xl border p-6 space-y-4"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-base font-bold">Technical Skills</h2>
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {activeStudent.technicalSkills.map((skill) => (
              <div
                key={skill}
                className="py-2 flex items-center justify-between text-sm"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTechSkill(skill)}
                  aria-label={`Remove ${skill}`}
                  className="p-1 rounded hover:opacity-75 cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-2">
            <input
              type="text"
              value={newTechSkill}
              onChange={(e) => setNewTechSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTechSkill();
                }
              }}
              placeholder="Add skill (e.g. Kubernetes)"
              className="flex-1 rounded-lg border px-3 py-2 text-xs outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            />
            <button
              type="button"
              onClick={handleAddTechSkill}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast)',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </section>

        <section
          className="rounded-xl border p-6 space-y-4"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <h2 className="text-base font-bold">Soft Skills & Collaboration</h2>
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {activeStudent.softSkills.map((skill) => (
              <div
                key={skill}
                className="py-2 flex items-center justify-between text-sm"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <span>{skill}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveSoftSkill(skill)}
                  aria-label={`Remove ${skill}`}
                  className="p-1 rounded hover:opacity-75 cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-2">
            <input
              type="text"
              value={newSoftSkill}
              onChange={(e) => setNewSoftSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSoftSkill();
                }
              }}
              placeholder="Add soft skill (e.g. Public Speaking)"
              className="flex-1 rounded-lg border px-3 py-2 text-xs outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            />
            <button
              type="button"
              onClick={handleAddSoftSkill}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-secondary)',
                color: 'var(--accent-contrast)',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </section>
      </div>

      {/* Education Details */}
      <section
        className="rounded-xl border p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <h2 className="text-base font-bold">Education History</h2>
        <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
          {activeStudent.education.map((edu, idx) => (
            <div
              key={`${edu.degree}-${idx}`}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div>
                <p className="text-sm font-semibold">{edu.degree}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {edu.institution} · {edu.yearRange}
                </p>
              </div>
              <span className="font-mono text-xs font-semibold tabular-nums">
                Score: {edu.gpa}
              </span>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleAddEducation}
          className="pt-4 border-t grid grid-cols-1 sm:grid-cols-4 gap-3"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <input
            type="text"
            value={eduDegree}
            onChange={(e) => setEduDegree(e.target.value)}
            placeholder="Degree / Certification"
            className="rounded-lg border px-3 py-2 text-xs outline-none"
            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
          />
          <input
            type="text"
            value={eduInst}
            onChange={(e) => setEduInst(e.target.value)}
            placeholder="Institution"
            className="rounded-lg border px-3 py-2 text-xs outline-none"
            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
          />
          <input
            type="text"
            value={eduYears}
            onChange={(e) => setEduYears(e.target.value)}
            placeholder="Years (e.g. 2024 - 2026)"
            className="rounded-lg border px-3 py-2 text-xs outline-none"
            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={eduGpa}
              onChange={(e) => setEduGpa(e.target.value)}
              placeholder="GPA / %"
              className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
              style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
            />
            <button
              type="submit"
              className="rounded-lg px-3 py-2 text-xs font-semibold shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-contrast)',
              }}
            >
              Add
            </button>
          </div>
        </form>
      </section>

      {/* Resume Preview Modal */}
      {resumePreviewOpen && (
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
                <h3 className="text-base font-bold">Resume Preview</h3>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {activeStudent.resumeFileName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResumePreviewOpen(false)}
                aria-label="Close resume preview"
                className="p-1.5 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className="rounded-lg border p-5 space-y-4 text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div>
                <h4 className="text-lg font-bold">{activeStudent.name}</h4>
                <p style={{ color: 'var(--text-secondary)' }}>
                  {activeStudent.email} · {activeStudent.phone} · {activeStudent.collegeName}
                </p>
              </div>
              <div>
                <p className="font-bold uppercase tracking-wider text-[11px] mb-1">Summary</p>
                <p>{activeStudent.bio}</p>
              </div>
              <div>
                <p className="font-bold uppercase tracking-wider text-[11px] mb-1">Education</p>
                {activeStudent.education.map((e, i) => (
                  <p key={i}>
                    <strong>{e.degree}</strong> — {e.institution} ({e.yearRange}) · {e.gpa}
                  </p>
                ))}
              </div>
              <div>
                <p className="font-bold uppercase tracking-wider text-[11px] mb-1">
                  Technical Stack
                </p>
                <p>{activeStudent.technicalSkills.join(' · ')}</p>
              </div>
              <div>
                <p className="font-bold uppercase tracking-wider text-[11px] mb-1">Soft Skills</p>
                <p>{activeStudent.softSkills.join(' · ')}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
