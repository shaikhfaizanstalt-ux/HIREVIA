import React from 'react';
import { Route, Routes } from 'react-router-dom';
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
import { AdminAnalytics } from './AdminAnalytics';
import { AdminAssessments } from './AdminAssessments';
import { AdminColleges } from './AdminColleges';
import { AdminDashboard } from './AdminDashboard';
import { AdminJobApprovals } from './AdminJobApprovals';
import { AdminRecruiters } from './AdminRecruiters';
import { AdminUsers } from './AdminUsers';

export const AdminShell: React.FC = () => {
  const { jobs } = useApp();
  const pendingCount = jobs.filter((j) => j.approvalStatus === 'Pending').length;

  const navItems: NavItem[] = [
    { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
    { label: 'Users', to: '/admin/users', icon: Users },
    { label: 'Recruiters', to: '/admin/recruiters', icon: Briefcase },
    { label: 'Colleges', to: '/admin/colleges', icon: Building2 },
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
