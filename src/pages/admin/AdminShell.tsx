import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  Building2,
  CheckSquare,
  ClipboardCheck,
  BrainCircuit,
  BookOpen,
  LayoutDashboard,
  Settings,
  Users,
} from 'lucide-react';
import { DashboardLayout, NavItem } from '../../components/DashboardLayout';
import { RoleSettingsView } from '../../components/RoleSettingsView';
import { useApp } from '../../context/AppContext';
import { supabase } from '../../lib/supabase';
import { AdminAnalytics } from './AdminAnalytics';
import { AdminAssessments } from './AdminAssessments';
import { AdminAITopicReview } from './AdminAITopicReview';
import { AdminInterviewPrepReview } from './AdminInterviewPrepReview';
import { AdminDashboard } from './AdminDashboard';
import { AdminColleges } from './AdminColleges';
import { AdminJobApprovals } from './AdminJobApprovals';
import { AdminRecruiters } from './AdminRecruiters';
import { AdminUsers } from './AdminUsers';

export const AdminShell: React.FC = () => {
  const { jobs, session, authReady } = useApp();
  const [accessState, setAccessState] = useState<'checking' | 'allowed' | 'denied'>('checking');

  useEffect(() => {
    let active = true;
    if (!authReady) return;
    const verifyAdminAccess = async () => {
      if (!session?.userId || session.role !== 'admin') {
        if (active) setAccessState('denied');
        return;
      }
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('role, account_status')
        .eq('id', session.userId)
        .maybeSingle();
      if (active) setAccessState(!error && profile?.role === 'admin' && profile.account_status === 'Active' ? 'allowed' : 'denied');
    };
    void verifyAdminAccess();
    return () => { active = false; };
  }, [authReady, session?.role, session?.userId]);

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
    { label: 'Manage Topics', to: '/admin/ai-topic-review', icon: BrainCircuit },
    { label: 'Interview Prep Review', to: '/admin/interview-prep-review', icon: BookOpen },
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
        <Route path="ai-topic-review" element={<AdminAITopicReview />} />
        <Route path="interview-prep-review" element={<AdminInterviewPrepReview />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="settings" element={<RoleSettingsView role="admin" />} />
      </Routes>
    </DashboardLayout>
  );
};
