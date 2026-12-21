import React from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  BookOpen,
  Building2,
  LayoutDashboard,
  ClipboardCheck,
  Settings,
  Users,
} from 'lucide-react';
import { DashboardLayout, NavItem } from '../../components/DashboardLayout';
import { RoleSettingsView } from '../../components/RoleSettingsView';
import { useApp } from '../../context/AppContext';
import { RecruiterAnalytics } from './RecruiterAnalytics';
import { RecruiterApplicants } from './RecruiterApplicants';
import { RecruiterCompanyProfile } from './RecruiterCompanyProfile';
import { RecruiterDashboard } from './RecruiterDashboard';
import { RecruiterManageJobs } from './RecruiterManageJobs';
import { RecruiterManageAssessments } from './RecruiterManageAssessments';
import { RecruiterInterviewPrep } from './RecruiterInterviewPrep';

export const RecruiterShell: React.FC = () => {
  const { activeCompany, jobs, applications } = useApp();
  const companyJobIds = new Set(
    jobs.filter((j) => j.companyId === activeCompany.id).map((j) => j.id)
  );
  const newApplicantCount = applications.filter(
    (a) => companyJobIds.has(a.jobId) && a.status === 'Applied'
  ).length;

  const navItems: NavItem[] = [
    { label: 'Dashboard', to: '/recruiter', icon: LayoutDashboard },
    { label: 'Company Profile', to: '/recruiter/company', icon: Building2 },
    { label: 'Manage Jobs', to: '/recruiter/jobs', icon: Briefcase },
    { label: 'Manage Assessments', to: '/recruiter/assessments', icon: ClipboardCheck },
    { label: 'Interview Prep Management', to: '/recruiter/interview-prep', icon: BookOpen },
    { label: 'Applicants', to: '/recruiter/applicants', icon: Users, badge: newApplicantCount },
    { label: 'Analytics', to: '/recruiter/analytics', icon: BarChart3 },
    { label: 'Settings', to: '/recruiter/settings', icon: Settings },
  ];

  return (
    <DashboardLayout role="recruiter" roleLabel="Recruiter" navItems={navItems}>
      <Routes>
        <Route index element={<RecruiterDashboard />} />
        <Route path="company" element={<RecruiterCompanyProfile />} />
        <Route path="jobs" element={<RecruiterManageJobs />} />
        <Route path="assessments" element={<RecruiterManageAssessments />} />
        <Route path="interview-prep" element={<RecruiterInterviewPrep />} />
        <Route path="applicants" element={<RecruiterApplicants />} />
        <Route path="analytics" element={<RecruiterAnalytics />} />
        <Route path="settings" element={<RoleSettingsView role="recruiter" />} />
      </Routes>
    </DashboardLayout>
  );
};
