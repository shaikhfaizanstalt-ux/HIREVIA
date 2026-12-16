import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  Building2,
  CheckSquare,
  ClipboardCheck,
  LayoutDashboard,
  Settings,
  Users,
} from 'lucide-react';
import { DashboardLayout, NavItem } from '../../components/DashboardLayout';
import { RoleSettingsView } from '../../components/RoleSettingsView';
import { useApp } from '../../context/AppContext';
import { firebaseSupabase as supabase } from '../../lib/supabase';
import { auth } from '../../lib/firebase';
import { AdminAnalytics } from './AdminAnalytics';
import { AdminAssessments } from './AdminAssessments';
import { AdminDashboard } from './AdminDashboard';
import { AdminColleges } from './AdminColleges';
import { AdminJobApprovals } from './AdminJobApprovals';
import { AdminRecruiters } from './AdminRecruiters';
import { AdminUsers } from './AdminUsers';

export const AdminShell: React.FC = () => {
  const { jobs } = useApp();
  const [accessState, setAccessState] = useState<'checking' | 'allowed' | 'denied'>('checking');

  useEffect(() => {
    let active = true;
    const verifyAdminAccess = async () => {
      const user = auth.currentUser;
      if (!user?.email) { if (active) setAccessState('denied'); return; }
      const { data: profile, error } = await supabase.from('profiles').select('id, role, account_status').eq('email', user.email.trim().toLowerCase()).maybeSingle();
      if (active) setAccessState(!error && profile?.role === 'admin' && profile.account_status === 'Active' ? 'allowed' : 'denied');
    };
    void verifyAdminAccess();
    return () => { active = false; };
  }, []);

  if (accessState === 'checking') return <div className="min-h-screen grid place-items-center" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-secondary)' }}>Checking administrator access…</div>;
  if (accessState === 'denied') return <Navigate to="/login" replace />;
  const pendingCount = jobs.filter((j) => j.approvalStatus === 'Pending').length;

  const navItems: NavItem[] = [
    { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
    { label: 'Users', to: '/admin/users', icon: Users },
    { label: 'Recruiters', to: '/admin/recruiters', icon: Briefcase },
    { label: 'College Directory', to: '/admin/colleges', icon: Building2 },
    { label: 'Job Approvals', to: '/admin/approvals', icon: CheckSquare, badge: pendingCount },
    { label: 'Assessments', to: '/admin/assessments', icon: ClipboardCheck },
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ];

  return (
    <DashboardLayout role="admin" roleLabel="Platform Admin" navItems={navItems}>
      <Routes>
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="recruiters" element={<AdminRecruiters />} />
        <Route path="colleges" element={<AdminColleges />} />
        <Route path="approvals" element={<AdminJobApprovals />} />
        <Route path="assessments" element={<AdminAssessments />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="settings" element={<RoleSettingsView role="admin" />} />
      </Routes>
    </DashboardLayout>
  );
};
