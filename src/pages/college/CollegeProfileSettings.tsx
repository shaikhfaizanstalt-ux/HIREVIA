import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const CollegeProfileSettings: React.FC = () => {
  const { activeCollege, updateCollegeProfile, pushToast } = useApp();
  const [name, setName] = useState(activeCollege.name);
  const [shortName, setShortName] = useState(activeCollege.shortName);
  const [location, setLocation] = useState(activeCollege.location);
  const [coordinatorName, setCoordinatorName] = useState(activeCollege.coordinatorName);
  const [coordinatorEmail, setCoordinatorEmail] = useState(activeCollege.coordinatorEmail);
  const [establishedYear, setEstablishedYear] = useState(String(activeCollege.establishedYear || ''));
  const [departments, setDepartments] = useState(activeCollege.departments.join(', '));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(activeCollege.name);
    setShortName(activeCollege.shortName);
    setLocation(activeCollege.location);
    setCoordinatorName(activeCollege.coordinatorName);
    setCoordinatorEmail(activeCollege.coordinatorEmail);
    setEstablishedYear(String(activeCollege.establishedYear || ''));
    setDepartments(activeCollege.departments.join(', '));
  }, [activeCollege]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const year = Number(establishedYear);
    const cleanDepartments = Array.from(new Set(departments.split(',').map((item) => item.trim()).filter(Boolean)));
    if (!name.trim() || !shortName.trim() || !location.trim() || !coordinatorName.trim() || !coordinatorEmail.trim()) {
      pushToast('Complete all required college and coordinator fields.', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(coordinatorEmail.trim())) {
      pushToast('Enter a valid coordinator email address.', 'error');
      return;
    }
    if (!Number.isInteger(year) || year < 1800 || year > new Date().getFullYear()) {
      pushToast('Enter a valid establishment year.', 'error');
      return;
    }
    if (cleanDepartments.length === 0) {
      pushToast('Add at least one department, separated by commas.', 'error');
      return;
    }

    setSaving(true);
    const saved = await updateCollegeProfile({
      name: name.trim(),
      shortName: shortName.trim(),
      location: location.trim(),
      coordinatorName: coordinatorName.trim(),
      coordinatorEmail: coordinatorEmail.trim(),
      establishedYear: year,
      departments: cleanDepartments,
    });
    setSaving(false);
    if (saved) pushToast('College profile updated successfully.');
  };

  const fieldClass = 'w-full rounded-lg border px-3 py-2.5 text-sm outline-none';
  const fieldStyle = { backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">College Profile Management</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Maintain the institution details and coordinator information used across HireVia.
        </p>
      </div>

      <form onSubmit={save} className="space-y-5 rounded-xl border p-6" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-color)', boxShadow: 'var(--shadow-card)' }}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium">College / Institution Name
            <input className={fieldClass} style={fieldStyle} value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">Short Name
            <input className={fieldClass} style={fieldStyle} value={shortName} onChange={(e) => setShortName(e.target.value)} required maxLength={30} />
          </label>
          <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Location
            <input className={fieldClass} style={fieldStyle} value={location} onChange={(e) => setLocation(e.target.value)} required maxLength={160} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">Coordinator Name
            <input className={fieldClass} style={fieldStyle} value={coordinatorName} onChange={(e) => setCoordinatorName(e.target.value)} required maxLength={100} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">Coordinator Email
            <input type="email" className={fieldClass} style={fieldStyle} value={coordinatorEmail} onChange={(e) => setCoordinatorEmail(e.target.value)} required maxLength={254} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">Established Year
            <input type="number" min="1800" max={new Date().getFullYear()} className={fieldClass} style={fieldStyle} value={establishedYear} onChange={(e) => setEstablishedYear(e.target.value)} required />
          </label>
          <label className="space-y-1.5 text-sm font-medium sm:col-span-2">Departments
            <textarea className={fieldClass} style={fieldStyle} rows={3} value={departments} onChange={(e) => setDepartments(e.target.value)} placeholder="Computer Science, Information Technology, Mechanical" required />
            <span className="block text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>Separate department names with commas. Student department filters use these names.</span>
          </label>
        </div>

        <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: 'var(--border-color)' }}>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Verification status: <strong>{activeCollege.verified ? 'Verified' : 'Pending verification'}</strong>. Only an administrator can change verification status.
          </p>
          <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60" style={{ backgroundColor: 'var(--accent-primary)', color: 'var(--accent-contrast)' }}>
            <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save College Profile'}
          </button>
        </div>
      </form>
    </div>
  );
};
