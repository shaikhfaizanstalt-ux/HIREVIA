import React, { useEffect, useState } from 'react';
import { Globe, MapPin, Save } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useApp } from '../../context/AppContext';

export const RecruiterCompanyProfile: React.FC = () => {
  const { activeCompany, updateCompanyProfile, pushToast } = useApp();

  const [name, setName] = useState(activeCompany.name);
  const [industry, setIndustry] = useState(activeCompany.industry);
  const [location, setLocation] = useState(activeCompany.location);
  const [website, setWebsite] = useState(activeCompany.website);
  const [size, setSize] = useState(activeCompany.size);
  const [description, setDescription] = useState(activeCompany.description);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setName(activeCompany.name);
    setIndustry(activeCompany.industry);
    setLocation(activeCompany.location);
    setWebsite(activeCompany.website);
    setSize(activeCompany.size);
    setDescription(activeCompany.description);
  }, [activeCompany.id, activeCompany.name, activeCompany.industry, activeCompany.location, activeCompany.website, activeCompany.size, activeCompany.description]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !industry.trim()) {
      pushToast('Company name and industry are required.', 'error');
      return;
    }
    const initials = name
      .trim()
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    setIsSaving(true);
    await updateCompanyProfile(activeCompany.id, {
      name: name.trim(),
      initials,
      industry: industry.trim(),
      location: location.trim(),
      website: website.trim(),
      size: size.trim(),
      description: description.trim(),
    });
    setIsSaving(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Company Profile</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Manage how your organization appears to graduating students and university placement cells.
          </p>
        </div>
        <StatusIndicator status={activeCompany.verified ? 'Verified' : 'Pending'} />
      </div>

      {/* Identity Overview */}
      <section
        className="rounded-xl border p-6 flex flex-col sm:flex-row sm:items-center gap-5"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div
          className="w-16 h-16 rounded-xl flex items-center justify-center text-xl font-extrabold shrink-0"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-contrast)',
          }}
        >
          {activeCompany.initials}
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-bold">{activeCompany.name}</h2>
          <div
            className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span>{activeCompany.industry}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {activeCompany.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" />
              {activeCompany.website}
            </span>
          </div>
        </div>
      </section>

      {/* Edit Form */}
      <form
        onSubmit={handleSave}
        className="rounded-xl border p-6 space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-color)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <h3 className="text-base font-bold">Organization Details</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Company Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border px-3.5 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Industry
            </label>
            <input
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full rounded-lg border px-3.5 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Headquarters Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full rounded-lg border px-3.5 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Company Website
            </label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="w-full rounded-lg border px-3.5 py-2 text-sm outline-none"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            Organization Size
          </label>
          <input
            type="text"
            value={size}
            onChange={(e) => setSize(e.target.value)}
            className="w-full rounded-lg border px-3.5 py-2 text-sm outline-none"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            Company Description
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border px-3.5 py-2 text-sm outline-none"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          />
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-contrast)',
          }}
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Saving…' : 'Save Company Profile'}</span>
        </button>
      </form>
    </div>
  );
};
