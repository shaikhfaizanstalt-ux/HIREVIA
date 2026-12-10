import React from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  Bell,\n  CalendarDays,
  Briefcase,
  ClipboardCheck,
  BookOpen,
  FileCheck2,
  LayoutDashboard,
  Settings,
  User,
} from 'lucide-react';
import { DashboardLayout, NavItem } from '../../components/DashboardLayout';
import { RoleSettingsView } from '../../components/RoleSettingsView';
import { useApp } from '../../context/AppContext';
import { StudentApplications } from './StudentApplications';
import { StudentAssessments } from './StudentAssessments';
import { StudentDashboard } from './StudentDashboard';
import { StudentJobs } from './StudentJobs';
import { StudentInterviewPrep } from './StudentInterviewPrep';
import { StudentNotifications } from './StudentNotifications';\nimport { StudentPlacementDrives } from './StudentPlacementDrives';
import { StudentProfile } from './StudentProfile';

export const StudentShell: React.FC = () => {
  const { notifications } = useApp();
  const unreadCount = notifications.filter(
    (n) => n.recipientRole === 'student' && !n.read
  ).length;

  const navItems: NavItem[] = [
    { label: 'Dashboard', to: '/student', icon: LayoutDashboard },
    { label: 'My Profile', to: '/student/profile', icon: User },
    { label: 'Find Jobs', to: '/student/jobs', icon: Briefcase },\n    { label: 'Campus Drives', to: '/student/drives', icon: CalendarDays },
    { label: 'My Applications', to: '/student/applications', icon: FileCheck2 },
    { label: 'Assessments', to: '/student/assessments', icon: ClipboardCheck },
    { label: 'Interview Prep', to: '/student/interview-prep', icon: BookOpen },
    { label: 'Notifications', to: '/student/notifications', icon: Bell, badge: unreadCount },
    { label: 'Settings', to: '/student/settings', icon: Settings },
  ];

  return (
    <DashboardLayout role="student" roleLabel="Student" navItems={navItems}>
      <Routes>
        <Route index element={<StudentDashboard />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="jobs" element={<StudentJobs />} />\n        <Route path="drives" element={<StudentPlacementDrives />} />
        <Route path="applications" element={<StudentApplications />} />
        <Route path="assessments" element={<StudentAssessments />} />
        <Route path="interview-prep" element={<StudentInterviewPrep />} />
        <Route path="notifications" element={<StudentNotifications />} />
        <Route path="settings" element={<RoleSettingsView role="student" />} />
      </Routes>
    </DashboardLayout>
  );
};
