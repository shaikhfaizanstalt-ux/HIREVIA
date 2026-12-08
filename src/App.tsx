/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ToastContainer } from './components/ToastContainer';
import { AppProvider, useApp } from './context/AppContext';
import type { UserRole } from './types';

const AuthPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.AuthPage })));
const AuthCallbackPage = lazy(() => import('./pages/AuthCallbackPage').then((module) => ({ default: module.AuthCallbackPage })));
const LandingPage = lazy(() => import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })));
const AdminShell = lazy(() => import('./pages/admin/AdminShell').then((module) => ({ default: module.AdminShell })));
const CollegeShell = lazy(() => import('./pages/college/CollegeShell').then((module) => ({ default: module.CollegeShell })));
const RecruiterShell = lazy(() => import('./pages/recruiter/RecruiterShell').then((module) => ({ default: module.RecruiterShell })));
const StudentShell = lazy(() => import('./pages/student/StudentShell').then((module) => ({ default: module.StudentShell })));
const OwnerShell = lazy(() => import('./pages/owner/OwnerShell').then((module) => ({ default: module.OwnerShell })));

function ProtectedRoute({ roles, children }: { roles: UserRole[]; children: React.ReactNode }) {
  const { session, authReady } = useApp();
  const location = useLocation();
  if (!authReady) return <RouteLoadingFallback />;
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!roles.includes(session.role)) return <Navigate to={`/${session.role}`} replace />;
  return <>{children}</>;
}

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
            <Route path="/student/*" element={<ProtectedRoute roles={["student"]}><StudentShell /></ProtectedRoute>} />
            <Route path="/recruiter/*" element={<ProtectedRoute roles={["recruiter"]}><RecruiterShell /></ProtectedRoute>} />
            <Route path="/college/*" element={<ProtectedRoute roles={["college"]}><CollegeShell /></ProtectedRoute>} />
            <Route path="/admin/*" element={<ProtectedRoute roles={["admin"]}><AdminShell /></ProtectedRoute>} />
            <Route path="/owner/*" element={<OwnerShell />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
