import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applyActionCode } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { BrandLogo } from '../components/BrandLogo';

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState('Confirming your email address…');

  useEffect(() => {
    let cancelled = false;
    const finishConfirmation = async () => {
      const params = new URLSearchParams(window.location.search);
      const mode = params.get('mode');
      const actionCode = params.get('oobCode');
      if (mode !== 'verifyEmail' || !actionCode) {
        setMessage('This email verification link is invalid or has expired. Please request a new one.');
        window.setTimeout(() => { if (!cancelled) navigate('/login', { replace: true }); }, 1800);
        return;
      }
      try {
        await applyActionCode(auth, actionCode);
        if (cancelled) return;
        setMessage('Email verified successfully. Sign in to open your Hirevia workspace.');
        window.setTimeout(() => { if (!cancelled) navigate('/login?confirmed=1', { replace: true }); }, 1200);
      } catch {
        if (cancelled) return;
        setMessage('This email verification link is invalid, expired, or already used. Please sign in or request a new link.');
        window.setTimeout(() => { if (!cancelled) navigate('/login', { replace: true }); }, 1800);
      }
    };
    void finishConfirmation();
    return () => { cancelled = true; };
  }, [navigate]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-5 px-6 text-center"
      style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-primary)' }}>
      <BrandLogo />
      <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>{message}</div>
    </main>
  );
};