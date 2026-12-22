import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import { getPasswordPolicyError, PASSWORD_REQUIREMENTS } from '../utils/passwordPolicy';

interface AuthPageProps {
  initialMode: 'login' | 'register';
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode }) => {
  const { loginWithPassword, registerWithPassword, pushToast } = useApp();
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
  const [regRole, setRegRole] = useState<'student' | 'recruiter'>('student');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regOrg, setRegOrg] = useState('');
  const [regExtra, setRegExtra] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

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
          : 'Please enter your company name.'
      );
      return;
    }
    const passwordPolicyError = getPasswordPolicyError(regPassword);
    if (passwordPolicyError) {
      setRegError(passwordPolicyError);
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
        setRegSuccess('Check your inbox for a Firebase verification email. Verify your address, then sign in with your new Firebase password.');
        pushToast('Firebase email verification is required before you can sign in.', 'info');
      } else {
        setRegSuccess(`Account created for ${regName}. Opening your ${regRole} workspace...`);
        pushToast(`Welcome to Hirevia, ${regName}!`);
        window.setTimeout(() => navigate(`/${regRole}`), 700);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Registration failed. Please try again.';
      const normalized = message.toLowerCase();
      if (normalized.includes('email rate limit') || normalized.includes('rate limit exceeded')) {
        setRegError('Too many emails have been requested for HireVia. Please wait before trying again, or contact support if the problem continues.');
      } else if (normalized.includes('already uses this email')) {
        setRegError('An existing HireVia profile uses this email. If the address is yours, verify it and sign in to link your existing profile. No existing profile data is replaced.');
      } else if (normalized.includes('database error saving new user')) {
        setRegError('HireVia could not complete account setup. No account should be used until registration succeeds. Please wait a moment and contact support if this continues.');
      } else {
        setRegError(message);
      }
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
        <div className="w-full max-w-2xl">
          {/* Left Panel: Mode Switch & Form */}
          <div
            className="rounded-xl border p-6 sm:p-8"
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
                  <h1 className="text-2xl font-bold tracking-tight">Sign in to Hirevia</h1>
                  <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                    Sign in with the email address and password you registered with.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Account Role
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['student', 'recruiter', 'admin'] as UserRole[]).map((r) => (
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
                  <h1 className="text-2xl font-bold tracking-tight">Create a Hirevia Account</h1>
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
                      Full Name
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
                      {regRole === 'student' ? 'College / University' : 'Company Name'}
                    </label>
                    <input
                      id="reg-org"
                      type="text"
                      value={regOrg}
                      onChange={(e) => setRegOrg(e.target.value)}
                      placeholder={regRole === 'student' ? 'Your college or university' : 'Company name'}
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
                      {regRole === 'student' ? 'Department / Major' : 'Industry Sector'}
                    </label>
                    <input
                      id="reg-extra"
                      type="text"
                      value={regExtra}
                      onChange={(e) => setRegExtra(e.target.value)}
                      placeholder={regRole === 'student' ? 'Computer Science' : 'Software & FinTech'}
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
                      placeholder="Create a strong password"
                      autoComplete="new-password"
                      minLength={8}
                      required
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
                      autoComplete="new-password"
                      minLength={8}
                      required
                      className="w-full rounded-lg border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </div>
                </div>

                <div className="rounded-lg p-3 text-xs" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
                  <p className="font-semibold mb-1">Password must have:</p>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {PASSWORD_REQUIREMENTS.map((requirement) => <li key={requirement}>{requirement}</li>)}
                  </ul>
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


        </div>
      </main>
    </div>
  );
};
