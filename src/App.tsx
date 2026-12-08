/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastContainer } from './components/ToastContainer';
import { AppProvider } from './context/AppContext';

const AuthPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.AuthPage })));
const AuthCallbackPage = lazy(() => import('./pages/AuthCallbackPage').then((module) => ({ default: module.AuthCallbackPage })));
const LandingPage = lazy(() => import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })));
const AdminShell = lazy(() => import('./pages/admin/AdminShell').then((module) => ({ default: module.AdminShell })));
const CollegeShell = lazy(() => import('./pages/college/CollegeShell').then((module) => ({ default: module.CollegeShell })));
const RecruiterShell = lazy(() => import('./pages/recruiter/RecruiterShell').then((module) => ({ default: module.RecruiterShell })));
const StudentShell = lazy(() => import('./pages/student/StudentShell').then((module) => ({ default: module.StudentShell })));
const OwnerShell = lazy(() => import('./pages/owner/OwnerShell').then((module) => ({ default: module.OwnerShell })));

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen grid place-items-center text-sm"
      style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-secondary)' }}
    >
      Loading HireVia…
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage initialMode="login" />} />
            <Route path="/register" element={<AuthPage initialMode="register" />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/student/*" element={<StudentShell />} />
            <Route path="/recruiter/*" element={<RecruiterShell />} />
            <Route path="/college/*" element={<CollegeShell />} />
            <Route path="/admin/*" element={<AdminShell />} />
            <Route path="/owner/*" element={<OwnerShell />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
