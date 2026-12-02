import React from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  CalendarRange,
  GraduationCap,
  LayoutDashboard,
  Settings,
} from 'lucide-react';
import { DashboardLayout, NavItem } from '../../components/DashboardLayout';
import { RoleSettingsView } from '../../components/RoleSettingsView';
import { CollegeCompanies } from './CollegeCompanies';
import { CollegeDashboard } from './CollegeDashboard';
import { CollegeDrives } from './CollegeDrives';
import { CollegeReports } from './CollegeReports';
import { CollegeStudents } from './CollegeStudents';

export const CollegeShell: React.FC = () => {
  const navItems: NavItem[] = [
    { label: 'Dashboard', to: '/college', icon: LayoutDashboard },
    { label: 'Students', to: '/college/students', icon: GraduationCap },
    { label: 'Placement Drives', to: '/college/drives', icon: CalendarRange },
    { label: 'Companies', to: '/college/companies', icon: Building2 },
    { label: 'Reports', to: '/college/reports', icon: BarChart3 },
    { label: 'Settings', to: '/college/settings', icon: Settings },
  ];

  return (
    <DashboardLayout role="college" roleLabel="College Cell" navItems={navItems}>
      <Routes>
        <Route index element={<CollegeDashboard />} />
        <Route path="students" element={<CollegeStudents />} />
        <Route path="drives" element={<CollegeDrives />} />
        <Route path="companies" element={<CollegeCompanies />} />
        <Route path="reports" element={<CollegeReports />} />
        <Route path="settings" element={<RoleSettingsView role="college" />} />
      </Routes>
    </DashboardLayout>
  );
};
