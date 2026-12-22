import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Crown } from 'lucide-react';
import { DashboardLayout, NavItem } from '../../components/DashboardLayout';
import { firebaseSupabase as supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import { OwnerDashboard } from './OwnerDashboard';

export const OwnerShell: React.FC = () => {
  const [access, setAccess] = useState<'checking' | 'allowed' | 'denied'>('checking');

  useEffect(() => {
    let active = true;
    const verify = async () => {
      const user = auth.currentUser;
      if (!user) { if (active) setAccess('denied'); return; }
      const { error } = await (supabase as any).rpc('owner_list_profiles');
      if (active) setAccess(error ? 'denied' : 'allowed');
    };
    void verify();
    return () => { active = false; };
  }, []);

  if (access === 'checking') return <div className="min-h-screen grid place-items-center" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-secondary)' }}>Checking Project Owner access…</div>;
  if (access === 'denied') return <Navigate to="/login" replace />;

  const navItems: NavItem[] = [{ label: 'Governance', to: '/owner', icon: Crown }];
  // Project Owner is a separate governance permission; the owner account keeps its normal Student role.
  return <DashboardLayout role="student" roleLabel="Project Owner" navItems={navItems}><OwnerDashboard /></DashboardLayout>;
};
