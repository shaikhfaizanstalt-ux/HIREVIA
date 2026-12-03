import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';

interface AuthPageProps {
  initialMode: 'login' | 'register';
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode }) => {
  const { loginAsRole, loginWithPassword, registerWithPassword, pushToast } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // Login form state
  const [loginRole, setLoginRole] = useState<UserRole>('student');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Registration form state
  const [regRole, setRegRole] = useState<'student' | 'recruiter' | 'college'>('student');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regOrg, setRegOrg] = useState('');
  const [regExtra, setRegExtra] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const demoAccounts: {
    role: UserRole;
    label: string;
    email: string;
    name: string;
    desc: string;
    icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  }[] = [
    {
      role: 'student',
      label: 'Student',
      name: 'Maya Lin',
      email: 'maya.lin@northbridgetech.edu',
      desc: 'CS Senior · Profile, Jobs & Assessments',
      icon: GraduationCap,
    },
    {
      role: 'recruiter',
      label: 'Recruiter',
      name: 'Daniel Mercer',
      email: 'daniel.mercer@veloracloud.example.com',
      desc: 'Velora Cloud · Jobs & Applicants',
      icon: Briefcase,
    },
    {
      role: 'college',
      label: 'College',
      name: 'Dr. Elena Rostova',
      email: 'placement@northbridgetech.edu',
      desc: 'Northbridge Tech · Drives & Reports',
      icon: Building2,
    },
    {
      role: 'admin',
      label: 'Admin',
      name: 'Platform Administrator',
      email: 'admin@hireready.demo',
      desc: 'Approvals, Users & Governance',
      icon: ShieldCheck,
    },
  ];

  const handleSelectDemoLogin = (account: (typeof demoAccounts)[number]) => {
    setLoginRole(account.role);
    setLoginEmail(account.email);
    setLoginPassword('');
    loginAsRole(account.role);
    pushToast(`Signed in to ${account.label} workspace as ${account.name}.`);
    navigate(`/${account.role}`);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail)) {
      setLoginError('Please enter a valid email address.');
      return;
    }
    if (loginPassword.length < 6) {
      setLoginError('Password must be at least 6 characters.');
      return;
    }
    setIsSubmitting(true);
    try {
      await loginWithPassword(loginEmail.trim(), loginPassword, loginRole);
      pushToast(`Signed in to your ${loginRole} workspace.`);
      navigate(`/${loginRole}`);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'Sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');

    if (!regName.trim()) {
      setRegError('Please enter your full name.');
      return;
    }
    if (!regEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail)) {
      setRegError('Please enter a valid email address.');
      return;
    }
    if (!regOrg.trim()) {
      setRegError(
        regRole === 'student'
          ? 'Please enter your college or university name.'
          : regRole === 'recruiter'
          ? 'Please enter your company name.'
          : 'Please enter your institution name.'
      );
      return;
    }
    if (regPassword.length < 6) {
      setRegError('Password must be at least 6 characters long.');
      return;
    }
    if (regPassword !== regConfirm) {
      setRegError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await registerWithPassword({
        role: regRole,
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        organization: regOrg.trim(),
        extra: regExtra.trim(),
      });
      if (result.needsEmailConfirmation) {
        setRegSuccess('Your account request was received. Check your email and confirm the address before signing in.');
        pushToast('Registration received. Email confirmation is required.', 'info');
      } else {
        setRegSuccess(`Account created for ${regName}. Opening your ${regRole} workspace...`);
        pushToast(`Welcome to Hirevia, ${regName}!`);
        window.setTimeout(() => navigate(`/${regRole}`), 700);
      }
    } catch (error) {
      setRegError(error instanceof Error ? error.message : 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-primary)' }}
    >
      {/* Header */}
      <header
        className="border-b px-4 sm:px-8 h-16 flex items-center justify-between"
        style={{
          backgroundColor: 'var(--bg-secondary)',
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
          <span aria-hidden="true" style={{ color: 'var(--border-color)' }}>
            /
          </span>
          <Link to="/">
            <BrandLogo size="sm" />
          </Link>
        </div>
        <ThemeToggle showLabel />
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Panel: Mode Switch & Form */}
          <div
            className="lg:col-span-7 rounded-xl border p-6 sm:p-8"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              boxShadow: 'var(--shadow-elevated)',
            }}
          >
            {/* Segmented Mode Tabs */}
            <div
              className="inline-flex p-1 rounded-lg border mb-6"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  navigate('/login');
                }}
                className="px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor: mode === 'login' ? 'var(--bg-card)' : 'transparent',
                  color: mode === 'login' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  navigate('/register');
                }}
                className="px-4 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor: mode === 'register' ? 'var(--bg-card)' : 'transparent',
                  color: mode === 'register' ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                Create Account
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">Sign in to HireReady</h1>
                  <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                    Sign in with the email address and password you registered with.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Account Role
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['student', 'recruiter', 'college', 'admin'] as UserRole[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setLoginRole(r);
                          setLoginError('');
                        }}
                        className="py-2 px-3 rounded-lg border text-xs font-semibold capitalize cursor-pointer transition-colors"
                        style={{
                          backgroundColor: loginRole === r ? 'var(--bg-secondary)' : 'transparent',
                          borderColor:
                            loginRole === r ? 'var(--accent-primary)' : 'var(--border-color)',
                          color: loginRole === r ? 'var(--accent-primary)' : 'var(--text-primary)',
                        }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password (min 6 chars)"
                    className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                {loginError && (
                  <p className="text-xs font-medium" style={{ color: 'var(--status-danger)' }}>
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <span>{isSubmitting ? 'Signing In…' : 'Sign In to Dashboard'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">Create a HireReady Account</h1>
                  <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                    Create a real account using your email address and a password.
                  </p>
                </div>

                {/* Role Selection */}
                <div>
                  <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                    I am registering as a
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'student', label: 'Student' },
                        { id: 'recruiter', label: 'Recruiter' },
                        { id: 'college', label: 'College Cell' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setRegRole(opt.id);
                          setRegError('');
                        }}
                        className="py-2.5 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors"
                        style={{
                          backgroundColor: regRole === opt.id ? 'var(--bg-secondary)' : 'transparent',
                          borderColor:
                            regRole === opt.id ? 'var(--accent-primary)' : 'var(--border-color)',
                          color: regRole === opt.id ? 'var(--accent-primary)' : 'var(--text-primary)',
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {regRole === 'college' ? 'Coordinator Full Name' : 'Full Name'}
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Email Address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="alex@domain.com"
                      className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-org"
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {regRole === 'student'
                        ? 'College / University'
                        : regRole === 'recruiter'
                        ? 'Company Name'
                        : 'Institution Name'}
                    </label>
                    <input
                      id="reg-org"
                      type="text"
                      value={regOrg}
                      onChange={(e) => setRegOrg(e.target.value)}
                      placeholder={
                        regRole === 'student'
                          ? 'Northbridge Institute of Technology'
                          : regRole === 'recruiter'
                          ? 'Acme Cloud Inc.'
                          : 'Horizon University'
                      }
                      className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-extra"
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {regRole === 'student'
                        ? 'Department / Major'
                        : regRole === 'recruiter'
                        ? 'Industry Sector'
                        : 'City & State'}
                    </label>
                    <input
                      id="reg-extra"
                      type="text"
                      value={regExtra}
                      onChange={(e) => setRegExtra(e.target.value)}
                      placeholder={
                        regRole === 'student'
                          ? 'Computer Science'
                          : regRole === 'recruiter'
                          ? 'Software & FinTech'
                          : 'Austin, TX'
                      }
                      className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-pass"
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Password
                    </label>
                    <input
                      id="reg-pass"
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-confirm"
                      className="block text-xs font-medium mb-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Confirm Password
                    </label>
                    <input
                      id="reg-confirm"
                      type="password"
                      value={regConfirm}
                      onChange={(e) => setRegConfirm(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                {regError && (
                  <p className="text-xs font-medium" style={{ color: 'var(--status-danger)' }}>
                    {regError}
                  </p>
                )}

                {regSuccess && (
                  <p
                    className="text-xs font-medium inline-flex items-center gap-1.5"
                    style={{ color: 'var(--status-success)' }}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{regSuccess}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold cursor-pointer transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <span>{isSubmitting ? 'Creating Account…' : 'Complete Registration'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>

          {/* Right Panel: Instant Demo Accounts */}
          <div
            className="lg:col-span-5 rounded-xl border p-6 space-y-4"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div>
              <h2 className="text-base font-bold">Local Demo Preview</h2>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Optional prototype preview only. Demo access does not create or authenticate a Supabase account.
              </p>
            </div>

            <div className="space-y-2.5">
              {demoAccounts.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => handleSelectDemoLogin(acc)}
                    className="w-full text-left rounded-lg border p-3.5 transition-colors hover:opacity-95 cursor-pointer flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                    }}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <Icon className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold">{acc.label}</span>
                          <span className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                            · {acc.name}
                          </span>
                        </div>
                        <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
                          {acc.desc}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
