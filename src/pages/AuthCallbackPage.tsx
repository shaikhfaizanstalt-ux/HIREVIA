import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { BrandLogo } from '../components/BrandLogo';

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState('Confirming your email and opening your Hirevia workspace…');

  useEffect(() => {
    let cancelled = false;

    const finishConfirmation = async () => {
      // Supabase's client detects the confirmation code in the URL and stores
      // the resulting session before getSession resolves.
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

      if (cancelled) return;

      if (sessionError || !sessionData.session?.user) {
        setMessage('Your email link was opened, but no active session was found. Please sign in.');
        window.setTimeout(() => {
          if (!cancelled) navigate('/login?confirmed=1', { replace: true });
        }, 1200);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', sessionData.session.user.id)
        .maybeSingle();

      if (cancelled) return;

      if (profileError || !profile) {
        setMessage('Your email is confirmed, but your Hirevia profile is not ready yet. Please sign in or contact support.');
        window.setTimeout(() => {
          if (!cancelled) navigate('/login?profile_pending=1', { replace: true });
        }, 1600);
        return;
      }

      navigate(`/${profile.role}`, { replace: true });
    };

    void finishConfirmation();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-5 px-6 text-center"
      style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-primary)' }}>
      <BrandLogo />
      <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>{message}</div>
    </main>
  );
};
